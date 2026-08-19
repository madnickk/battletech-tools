import Peer, { DataConnection } from "peerjs";
import { ICBTForceExport } from "../../classes/battlemech-force";
import { IASForceExport } from "../../classes/alpha-strike-force";
import { getLanceDisplayName } from "../../utils/multiplayer-helpers";

// --- Singleton for persistent connection across navigation ---
let _globalManager: MultiplayerManager | null = null;

export function getMultiplayerManager(): MultiplayerManager | null {
    return _globalManager;
}

export function setMultiplayerManager(manager: MultiplayerManager | null): void {
    _globalManager = manager;
}

// --- Enums ---

export enum EMultiplayerRole {
    none = "none",
    host = "host",
    client = "client",
}

export enum EMultiplayerStatus {
    disconnected = "disconnected",
    connecting = "connecting",
    connected = "connected",
    error = "error",
}

// --- Lance Data ---

export interface IMultiplayerLance {
    cbtForce: ICBTForceExport | null;
    asForce: IASForceExport | null;
    name: string;
}

// --- Player ---

export interface IMultiplayerPlayer {
    peerId: string;
    name: string;
    isGM: boolean;
    lances: IMultiplayerLance[];
}

// --- Callbacks ---

export interface IMultiplayerCallbacks {
    onStatusChange: (status: EMultiplayerStatus) => void;
    onRoomCreated: (roomCode: string) => void;
    onPlayerJoined: (player: IMultiplayerPlayer) => void;
    onPlayerLeft: (peerId: string) => void;
    onGameStateUpdate: (players: IMultiplayerPlayer[]) => void;
    onError: (error: string) => void;
}

// --- localStorage Keys ---
const LS_ROOM = "multiplayer-room";
const LS_NAME = "multiplayer-name";
const LS_ROLE = "multiplayer-role";

// --- Manager ---

export default class MultiplayerManager {

    private _peer: Peer | null = null;
    private _connections: { [peerId: string]: DataConnection } = {};
    private _hostConnection: DataConnection | null = null;

    private _role: EMultiplayerRole = EMultiplayerRole.none;
    private _status: EMultiplayerStatus = EMultiplayerStatus.disconnected;
    private _roomCode: string = "";
    private _playerName: string = "";
    private _localPeerId: string = "";

    private _players: IMultiplayerPlayer[] = [];
    private _callbacks: IMultiplayerCallbacks | null = null;
    private _playStateUpdateTimer: ReturnType<typeof setTimeout> | null = null;

    get role(): EMultiplayerRole { return this._role; }
    get status(): EMultiplayerStatus { return this._status; }
    get roomCode(): string { return this._roomCode; }
    get playerName(): string { return this._playerName; }
    get localPeerId(): string { return this._localPeerId; }
    get players(): IMultiplayerPlayer[] { return [...this._players]; }
    get isConnected(): boolean { return this._status === EMultiplayerStatus.connected; }
    get isHost(): boolean { return this._role === EMultiplayerRole.host; }

    constructor(callbacks: IMultiplayerCallbacks) {
        this._callbacks = callbacks;
    }

    setCallbacks(callbacks: IMultiplayerCallbacks): void {
        this._callbacks = callbacks;
    }

    // --- Room Management ---

    createRoom(playerName: string, initialLances: IMultiplayerLance[] = [], customRoomCode?: string): void {
        this._role = EMultiplayerRole.host;
        this._playerName = playerName;
        this._roomCode = customRoomCode
            ? customRoomCode.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 6)
            : this._generateRoomCode();
        this._setStatus(EMultiplayerStatus.connecting);

        this._peer = new Peer("btt-" + this._roomCode, {
            host: '0.peerjs.com',
            port: 443,
            path: '/',
            secure: true,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                    { urls: 'stun:stun2.l.google.com:19302' }
                ]
            }
        });

        this._peer.on("open", (id) => {
            this._localPeerId = id;
            this._setStatus(EMultiplayerStatus.connected);

            const hostPlayer: IMultiplayerPlayer = {
                peerId: id,
                name: playerName,
                isGM: true,
                lances: initialLances,
            };
            this._players = [hostPlayer];
            this._saveConnectionData();
            this._callbacks?.onRoomCreated(this._roomCode);
            this._callbacks?.onGameStateUpdate(this._players);
        });

        this._peer.on("connection", (conn) => {
            conn.on("iceStateChanged", () => {
                console.log("Host ICE connection state changed");
            });
            this._handleHostConnection(conn);
        });

        this._peer.on("error", (err) => {
            console.error("PeerJS Error Type:", err.type);
            console.error("PeerJS Error Message:", err.message);
            console.error("PeerJS Full Error:", err);
            this._setStatus(EMultiplayerStatus.error);
            this._callbacks?.onError(err.type === "unavailable-id"
                ? "Raumcode ist bereits vergeben. Bitte wähle einen anderen."
                : err.message);
        });

        this._peer.on("disconnected", () => {
            console.warn("PeerJS: Disconnected from signaling server");
        });
    }

    joinRoom(roomCode: string, playerName: string, initialLances: IMultiplayerLance[] = []): void {
        this._role = EMultiplayerRole.client;
        this._playerName = playerName;
        this._roomCode = roomCode;
        this._setStatus(EMultiplayerStatus.connecting);

        this._peer = new Peer({
            host: '0.peerjs.com',
            port: 443,
            path: '/',
            secure: true,
            config: {
                iceServers: [
                    { urls: 'stun:stun.l.google.com:19302' },
                    { urls: 'stun:stun1.l.google.com:19302' },
                    { urls: 'stun:stun2.l.google.com:19302' }
                ]
            }
        });

        this._peer.on("open", () => {
            this._localPeerId = this._peer!.id;
            const hostPeerId = "btt-" + roomCode;
            const conn = this._peer!.connect(hostPeerId, { reliable: true });

            conn.on("iceStateChanged", () => {
                console.log("Client ICE connection state changed");
            });

            conn.on("open", () => {
                this._hostConnection = conn;
                this._setStatus(EMultiplayerStatus.connected);

                this._send(conn, {
                    type: "join",
                    name: playerName,
                    lances: initialLances,
                });
                this._saveConnectionData();
            });

            conn.on("data", (data) => {
                this._handleClientMessage(data as IMultiplayerMessage);
            });

            conn.on("close", () => {
                console.warn("Host connection closed");
                this._setStatus(EMultiplayerStatus.disconnected);
                this._callbacks?.onError("Verbindung zum Spielleiter verloren");
            });

            conn.on("error", (err) => {
                console.error("Host connection error:", err);
                this._setStatus(EMultiplayerStatus.error);
                this._callbacks?.onError("Verbindungsfehler zum Spielleiter");
            });
        });

        this._peer.on("error", (err) => {
            console.error("Multiplayer PeerJS error:", err);
            this._setStatus(EMultiplayerStatus.error);
            this._callbacks?.onError(err.type === "peer-unavailable"
                ? "Raum nicht gefunden. Überprüfe den Code."
                : err.message);
        });
    }

    // --- Lance Management ---

    addLance(lance: IMultiplayerLance): void {
        if (this._role === EMultiplayerRole.host) {
            const hostPlayer = this._players.find(p => p.isGM);
            if (hostPlayer) {
                hostPlayer.lances.push(lance);
            }
            this._broadcastGameState();
        } else if (this._hostConnection) {
            this._send(this._hostConnection, {
                type: "add-lance",
                lances: [lance],
            });
        }
    }

    removeLance(lanceIndex: number): void {
        if (this._role === EMultiplayerRole.host) {
            const hostPlayer = this._players.find(p => p.isGM);
            if (hostPlayer && hostPlayer.lances[lanceIndex]) {
                hostPlayer.lances.splice(lanceIndex, 1);
            }
            this._broadcastGameState();
        } else if (this._hostConnection) {
            this._send(this._hostConnection, {
                type: "remove-lance",
                lanceIndex,
            });
        }
    }

    updateMyForce(cbtForce: ICBTForceExport | null, asForce: IASForceExport | null): void {
        const asCustomName = getLanceDisplayName(asForce);
        
        if (this._role === EMultiplayerRole.host) {
            const idx = this._players.findIndex(p => p.isGM);
            if (idx >= 0) {
                const old = this._players[idx];
                const lance: IMultiplayerLance = { cbtForce, asForce, name: asCustomName };
                this._players = [
                    ...this._players.slice(0, idx),
                    { ...old, lances: [lance] },
                    ...this._players.slice(idx + 1),
                ];
            }
            this._broadcastGameState();
        } else if (this._hostConnection) {
            this._send(this._hostConnection, {
                type: "lance-update",
                lances: [{ cbtForce, asForce, name: asCustomName }],
            });
        }
    }

    // --- Auto-Sync Play State (debounced) ---

    sendPlayStateUpdate(cbtForce: ICBTForceExport | null, asForce: IASForceExport | null): void {
        const asCustomName = getLanceDisplayName(asForce);
        
        if (this._role === EMultiplayerRole.host) {
            const idx = this._players.findIndex(p => p.peerId === this._localPeerId);
            if (idx >= 0) {
                const old = this._players[idx];
                const lance: IMultiplayerLance = { cbtForce, asForce, name: asCustomName };
                this._players = [
                    ...this._players.slice(0, idx),
                    { ...old, lances: [lance] },
                    ...this._players.slice(idx + 1),
                ];
            }
            this._broadcastGameState();
        } else if (this._hostConnection) {
            this._send(this._hostConnection, {
                type: "play-state-update",
                lances: [{ cbtForce, asForce, name: asCustomName }],
            });
        }
    }

    schedulePlayStateUpdate(cbtForce: ICBTForceExport | null, asForce: IASForceExport | null): void {
        if (this._playStateUpdateTimer) {
            clearTimeout(this._playStateUpdateTimer);
        }
        this._playStateUpdateTimer = setTimeout(() => {
            this._playStateUpdateTimer = null;
            this.sendPlayStateUpdate(cbtForce, asForce);
        }, 300);
    }

    // --- Disconnect ---

    disconnect(): void {
        if (this._playStateUpdateTimer) {
            clearTimeout(this._playStateUpdateTimer);
            this._playStateUpdateTimer = null;
        }

        if (this._role === EMultiplayerRole.host) {
            this._broadcast({ type: "leave" });
        } else if (this._hostConnection) {
            this._send(this._hostConnection, { type: "leave" });
        }

        if (this._peer) {
            this._peer.destroy();
            this._peer = null;
        }

        this._connections = {};
        this._hostConnection = null;
        this._role = EMultiplayerRole.none;
        this._status = EMultiplayerStatus.disconnected;
        this._roomCode = "";
        this._playerName = "";
        this._localPeerId = "";
        this._players = [];
        this._clearConnectionData();
    }

    // --- Reconnection helpers ---

    hasSavedConnection(): boolean {
        return !!(localStorage.getItem(LS_ROOM) && localStorage.getItem(LS_NAME));
    }

    getSavedRoomCode(): string | null {
        return localStorage.getItem(LS_ROOM);
    }

    getSavedPlayerName(): string | null {
        return localStorage.getItem(LS_NAME);
    }

    getSavedRole(): string | null {
        return localStorage.getItem(LS_ROLE);
    }

    // --- Host: handle incoming client connections ---

    private _handleHostConnection(conn: DataConnection): void {
        const peerId = conn.peer;
        this._connections[peerId] = conn;

        conn.on("data", (data) => {
            const msg = data as IMultiplayerMessage;

            if (msg.type === "join") {
                const newPlayer: IMultiplayerPlayer = {
                    peerId,
                    name: msg.name || "Spieler",
                    isGM: false,
                    lances: msg.lances || [],
                };
                this._players.push(newPlayer);

                this._send(conn, {
                    type: "game-state",
                    players: this._players,
                } as IMultiplayerMessage);
                this._broadcastExcept(peerId, {
                    type: "game-state",
                    players: this._players,
                } as IMultiplayerMessage);

                this._callbacks?.onPlayerJoined(newPlayer);
                this._callbacks?.onGameStateUpdate(this._players);
            } else if (msg.type === "lance-update" || msg.type === "add-lance" || msg.type === "play-state-update") {
                const player = this._players.find(p => p.peerId === peerId);
                if (player) {
                    if (msg.type === "add-lance" && msg.lances) {
                        player.lances.push(...msg.lances);
                    } else if ((msg.type === "lance-update" || msg.type === "play-state-update") && msg.lances) {
                        player.lances = msg.lances;
                    }
                }
                this._broadcastGameState();
            } else if (msg.type === "remove-lance") {
                const player = this._players.find(p => p.peerId === peerId);
                if (player && typeof msg.lanceIndex === "number" && player.lances[msg.lanceIndex]) {
                    player.lances.splice(msg.lanceIndex, 1);
                }
                this._broadcastGameState();
            } else if (msg.type === "leave") {
                this._removePlayer(peerId);
            }
        });

        conn.on("close", () => {
            delete this._connections[peerId];
            this._removePlayer(peerId);
        });
    }

    private _removePlayer(peerId: string): void {
        this._players = this._players.filter(p => p.peerId !== peerId);
        delete this._connections[peerId];

        this._broadcastGameState();
        this._callbacks?.onPlayerLeft(peerId);
    }

    // --- Client: handle incoming messages from host ---

    private _handleClientMessage(msg: IMultiplayerMessage): void {
        if (msg.type === "game-state" && msg.players) {
            this._players = msg.players;
            this._callbacks?.onGameStateUpdate(this._players);
        }
    }

    // --- Networking helpers ---

    private _broadcastGameState(): void {
        this._broadcast({
            type: "game-state",
            players: this._players,
        } as IMultiplayerMessage);
        this._callbacks?.onGameStateUpdate(this._players);
    }

    private _broadcast(msg: IMultiplayerMessage): void {
        for (const peerId in this._connections) {
            this._send(this._connections[peerId], msg);
        }
    }

    private _broadcastExcept(excludePeerId: string, msg: IMultiplayerMessage): void {
        for (const peerId in this._connections) {
            if (peerId !== excludePeerId) {
                this._send(this._connections[peerId], msg);
            }
        }
    }

    private _send(conn: DataConnection, msg: IMultiplayerMessage): void {
        if (conn.open) {
            conn.send(msg);
        }
    }

    // --- Status & Persistence ---

    private _setStatus(status: EMultiplayerStatus): void {
        this._status = status;
        this._callbacks?.onStatusChange(status);
    }

    private _saveConnectionData(): void {
        localStorage.setItem(LS_ROOM, this._roomCode);
        localStorage.setItem(LS_NAME, this._playerName);
        localStorage.setItem(LS_ROLE, this._role);
    }

    private _clearConnectionData(): void {
        localStorage.removeItem(LS_ROOM);
        localStorage.removeItem(LS_NAME);
        localStorage.removeItem(LS_ROLE);
    }

    private _generateRoomCode(): string {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let code = "";
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }
}

// --- Message Protocol ---

export interface IMultiplayerMessage {
    type: "join" | "lance-update" | "add-lance" | "remove-lance" | "game-state" | "leave" | "play-state-update";
    name?: string;
    lances?: IMultiplayerLance[];
    lanceIndex?: number;
    players?: IMultiplayerPlayer[];
}
