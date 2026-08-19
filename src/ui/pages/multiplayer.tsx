import React from "react";
import { Link } from "react-router-dom";
import { FaArrowCircleLeft, FaBook, FaList, FaTh } from "react-icons/fa";
import { IAppGlobals } from "../app-router";
import MultiplayerManager, { EMultiplayerStatus, IMultiplayerLance, IMultiplayerPlayer, getMultiplayerManager, setMultiplayerManager } from "../classes/multiplayer-manager";
import MultiplayerLobby from "../components/multiplayer-lobby";
import MultiplayerPlayerCards from "../components/multiplayer-player-cards";
import MultiplayerStatus from "../components/multiplayer-status";
import StandardModal from "../components/standard-modal";
import UIPage from "../components/ui-page";
import { sortPlayersLocalFirst, copyToClipboard } from "../../utils/multiplayer-helpers";

export default class Multiplayer extends React.Component<IMultiplayerProps, IMultiplayerState> {

    constructor(props: IMultiplayerProps) {
        super(props);

        const existing = getMultiplayerManager();
        const canRestore = existing ? false : this._checkRestorable();

        const savedRoom = localStorage.getItem("multiplayer-room");
        const savedRole = localStorage.getItem("multiplayer-role");
        const roomExpired = !!(savedRoom && savedRole === "host" && !canRestore);

        this.state = {
            updated: false,
            status: EMultiplayerStatus.disconnected,
            roomCode: "",
            players: [],
            error: "",
            showRules: false,
            copyMessage: "",
            migrationMessage: "",
            canRestoreRoom: canRestore,
            roomExpired: roomExpired,
        };

        this.props.appGlobals.makeDocumentTitle("Multiplayer");

        if (existing && existing.isConnected) {
            this._manager = existing;
            setTimeout(() => {
                this.setState({
                    status: existing.status,
                    roomCode: existing.roomCode,
                    players: existing.players,
                });
            }, 0);
            this._attachCallbacks(existing);
        } else if (existing && existing.status === EMultiplayerStatus.migrating) {
            this._manager = existing;
            this._attachCallbacks(existing);
            this.setState({ status: EMultiplayerStatus.migrating });
        } else if (existing) {
            existing.disconnect();
            setMultiplayerManager(null);
        }
    }

    private _manager: MultiplayerManager | null = null;

    private _checkRestorable(): boolean {
        const tempManager = new MultiplayerManager({
            onStatusChange: () => {},
            onRoomCreated: () => {},
            onPlayerJoined: () => {},
            onPlayerLeft: () => {},
            onGameStateUpdate: () => {},
            onError: () => {},
        });
        const restorable = tempManager.isRestorableRoom();
        return restorable;
    }

    componentWillUnmount(): void {
    }

    private _getOrCreateManager = (): MultiplayerManager => {
        let manager = getMultiplayerManager();
        if (!manager) {
            manager = new MultiplayerManager({
                onStatusChange: (status) => {
                    this.setState({ status });
                },
                onRoomCreated: (roomCode) => {
                    this.setState({ roomCode, canRestoreRoom: false });
                },
                onPlayerJoined: () => {},
                onPlayerLeft: () => {},
                onGameStateUpdate: (players) => {
                    this.setState({ players });
                },
                onError: (error) => {
                    this.setState({ error });
                },
                onHostMigration: (newHostPeerId) => {
                    const isMe = this._manager?.localPeerId === newHostPeerId;
                    this.setState({
                        migrationMessage: isMe
                            ? "Du übernimmst die Rolle des Spielleiters..."
                            : "Spielleiter hat die Verbindung verlassen. Verbindung wird wiederhergestellt...",
                    });
                },
                onRoomRestored: () => {
                    this.setState({ migrationMessage: "" });
                },
            });
            setMultiplayerManager(manager);
        }
        this._manager = manager;
        return manager;
    }

    private _attachCallbacks(manager: MultiplayerManager): void {
        manager.setCallbacks({
            onStatusChange: (status: EMultiplayerStatus) => {
                this.setState({ status });
            },
            onRoomCreated: (roomCode: string) => {
                this.setState({ roomCode, canRestoreRoom: false });
            },
            onPlayerJoined: () => {},
            onPlayerLeft: () => {},
            onGameStateUpdate: (players: IMultiplayerPlayer[]) => {
                this.setState({ players });
            },
            onError: (error: string) => {
                this.setState({ error });
            },
            onHostMigration: (newHostPeerId: string) => {
                const isMe = manager.localPeerId === newHostPeerId;
                this.setState({
                    migrationMessage: isMe
                        ? "Du übernimmst die Rolle des Spielleiters..."
                        : "Spielleiter hat die Verbindung verlassen. Verbindung wird wiederhergestellt...",
                });
            },
            onRoomRestored: () => {
                this.setState({ migrationMessage: "" });
            },
        });
    }

    handleCreateRoom = (playerName: string, lances: IMultiplayerLance[]): void => {
        const manager = this._getOrCreateManager();
        manager.createRoom(playerName, lances);
        this.setState({ updated: true, canRestoreRoom: false });
    }

    handleJoinRoom = (roomCode: string, playerName: string, lances: IMultiplayerLance[]): void => {
        const manager = this._getOrCreateManager();
        manager.joinRoom(roomCode, playerName, lances);
        this.setState({ updated: true, canRestoreRoom: false });
    }

    handleRejoin = (): void => {
        const roomCode = localStorage.getItem("multiplayer-room");
        const name = localStorage.getItem("multiplayer-name");
        if (roomCode && name) {
            this.handleJoinRoom(roomCode, name, []);
        }
    }

    handleRestoreRoom = (playerName: string): void => {
        const manager = this._getOrCreateManager();
        const success = manager.restoreRoom(playerName);
        if (success) {
            this.setState({ canRestoreRoom: false });
        }
    }

    handleDismissRestore = (): void => {
        const tempManager = new MultiplayerManager({
            onStatusChange: () => {},
            onRoomCreated: () => {},
            onPlayerJoined: () => {},
            onPlayerLeft: () => {},
            onGameStateUpdate: () => {},
            onError: () => {},
        });
        tempManager.clearSavedGameState();
        this.setState({ canRestoreRoom: false });
    }

    handleDisconnect = (): void => {
        if (this._manager) {
            if (this._manager.isHost && this._manager.connectedPlayerCount > 0) {
                this._manager.leaveAsHost();
                setMultiplayerManager(null);
                this._manager = null;
            } else {
                this._manager.disconnect();
                setMultiplayerManager(null);
                this._manager = null;
            }
        }
        this.setState({
            status: EMultiplayerStatus.disconnected,
            roomCode: "",
            players: [],
            error: "",
            migrationMessage: "",
        });
    }

    handleCopyRoomCode = (): void => {
        if (this.state.roomCode) {
            copyToClipboard(this.state.roomCode);
            this.setState({ copyMessage: "Code kopiert!" });
            setTimeout(() => this.setState({ copyMessage: "" }), 2000);
        }
    }

    private _toggleCardMode = (): void => {
        let appSettings = this.props.appGlobals.appSettings;
        appSettings.alphaStrikeInPlayCardMode = !appSettings.alphaStrikeInPlayCardMode;
        this.props.appGlobals.saveAppSettings(appSettings);
    }

    render = (): JSX.Element => {
        const isInGame = this._manager && this._manager.isConnected;
        const isMigrating = this._manager && this._manager.status === EMultiplayerStatus.migrating;
        const cardMode = this.props.appGlobals.appSettings.alphaStrikeInPlayCardMode;

        return (
            <UIPage current="multiplayer" appGlobals={this.props.appGlobals}>
                {this.state.showRules && (
                    <StandardModal
                        title="Alpha Strike Quickstart Rules"
                        show={true}
                        onClose={(e) => { if (e && e.preventDefault) e.preventDefault(); this.setState({ showRules: false }); }}
                        className="modal-xl"
                    >
                        <div className="text-center mb-3">
                            <em>Alpha Strike: Commander's Edition</em>
                        </div>

                        <h5>Movement</h5>
                        <p>Each 'Mech has a Walk MP and a Run MP. During the Movement Phase, a 'Mech may Walk or Run (and optionally Jump). Walking costs 1 MP per hex, Running costs 1 MP per hex but adds +1 to the Target Number for enemies shooting at you. Jumping uses Jump MP and adds +1 TMM per hex jumped (max +3).</p>

                        <h5>Attacking</h5>
                        <p>To determine if an attack hits, roll 2D6 and compare to the Target Number (TN). The base TN is the attacker's Skill rating. Add modifiers for range (Short +0, Medium +1, Long +2, Extreme +3), movement of the target (+1 to +3 based on TMM), and other modifiers. If the roll equals or exceeds the TN, the attack hits.</p>

                        <h5>Damage</h5>
                        <p>Alpha Strike uses a simplified damage system. Each weapon has a Short/Medium/Long damage value. When a hit is scored, apply the damage for the appropriate range band. Damage is applied first to Armor, then to Structure. When all Structure is gone, the unit is Destroyed.</p>

                        <h5>Heat</h5>
                        <p>Some 'Mechs generate Heat when attacking. Heat is tracked on the Heat Scale. At Heat 1+, the unit suffers -2" movement per heat level. At Heat 3+, the unit must make a Shutdown roll (roll 2D6: 4+ stays on, 1-3 shuts down). Shutdown 'Mechs can be targeted freely.</p>

                        <hr />
                        <h5>Critical Hits Table (p. 50)</h5>
                        <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                                <thead>
                                    <tr>
                                        <th>2D6</th>
                                        <th>'Mech*</th>
                                        <th>ProtoMech</th>
                                        <th>Vehicle</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr><td>2</td><td>Ammo Hit</td><td>Weapon Hit</td><td>Ammo Hit</td></tr>
                                    <tr><td>3</td><td>Engine Hit</td><td>Weapon Hit</td><td>Crew Stunned</td></tr>
                                    <tr><td>4</td><td>Fire Control Hit</td><td>Fire Control Hit</td><td>Fire Control Hit</td></tr>
                                    <tr><td>5</td><td>No Critical Hit</td><td>MP Hit</td><td>Fire Control Hit</td></tr>
                                    <tr><td>6</td><td>Weapon Hit</td><td>No Critical Hit</td><td>No Critical Hit</td></tr>
                                    <tr><td>7</td><td>MP Hit</td><td>MP Hit</td><td>No Critical Hit</td></tr>
                                    <tr><td>8</td><td>Weapon Hit</td><td>No Critical Hit</td><td>No Critical Hit</td></tr>
                                    <tr><td>9</td><td>No Critical Hit</td><td>MP Hit</td><td>Weapon Hit</td></tr>
                                    <tr><td>10</td><td>Fire Control Hit</td><td>Unit Destroyed</td><td>Weapon Hit</td></tr>
                                    <tr><td>11</td><td>Engine Hit</td><td>Weapon Hit</td><td>Crew Killed</td></tr>
                                    <tr><td>12</td><td>Unit Destroyed</td><td>Weapon Hit</td><td>Engine Hit</td></tr>
                                </tbody>
                            </table>
                        </div>
                        <small className="text-muted">* Roll twice for critical hits on IndustrialMechs, and apply both critical hits.</small>

                        <hr />
                        <h5>To-Hit Modifiers</h5>
                        <div className="table-responsive">
                            <table className="table table-bordered table-sm">
                                <thead>
                                    <tr>
                                        <th>Condition</th>
                                        <th>Modifier</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr><td>Attacker Skill (Green)</td><td>4</td></tr>
                                    <tr><td>Attacker Skill (Regular)</td><td>3</td></tr>
                                    <tr><td>Attacker Skill (Veteran)</td><td>2</td></tr>
                                    <tr><td>Attacker Skill (Elite)</td><td>1</td></tr>
                                    <tr><td>Range: Short</td><td>+0</td></tr>
                                    <tr><td>Range: Medium</td><td>+1</td></tr>
                                    <tr><td>Range: Long</td><td>+2</td></tr>
                                    <tr><td>Range: Extreme</td><td>+3</td></tr>
                                    <tr><td>Target TMM 1</td><td>+1</td></tr>
                                    <tr><td>Target TMM 2</td><td>+2</td></tr>
                                    <tr><td>Target TMM 3</td><td>+3</td></tr>
                                    <tr><td>Target TMM 4+</td><td>+4</td></tr>
                                    <tr><td>Running target</td><td>+1</td></tr>
                                    <tr><td>Jumping target</td><td>+1 per hex (max +3)</td></tr>
                                    <tr><td>Prone target (mech)</td><td>-2</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </StandardModal>
                )}

                {isMigrating && (
                    <div className="alert alert-warning text-center m-3">
                        <strong>Verbindung wird wiederhergestellt...</strong>
                        <br />
                        {this.state.migrationMessage || "Bitte warten..."}
                    </div>
                )}

                {isInGame && (
                    <header className="topmenu">
                        <ul className="main-menu">
                            <li>
                                <Link
                                    to={`${process.env.PUBLIC_URL}/alpha-strike/roster`}
                                    title="Zum Alpha Strike Roster"
                                >
                                    <FaArrowCircleLeft />
                                </Link>
                            </li>
                            <li>
                                <button
                                    className="btn btn-link"
                                    onClick={this._toggleCardMode}
                                    title={cardMode ? "Switch to list mode" : "Switch to showing 2+ cards per row"}
                                    style={{ cursor: "pointer" }}
                                >
                                    {cardMode ? <FaList /> : <FaTh />}
                                </button>
                            </li>
                            <li>
                                <button
                                    className="btn btn-link"
                                    onClick={() => this.setState({ showRules: true })}
                                    title="Quickstart Rules & Tables"
                                    style={{ cursor: "pointer" }}
                                >
                                    <FaBook />
                                </button>
                            </li>
                            <li>
                                <div 
                                    className="room-code-inline" 
                                    onClick={this.handleCopyRoomCode}
                                    style={{ cursor: "pointer" }}
                                    title="Klicken zum Kopieren"
                                >
                                    <span>Raumcode: <strong>{this.state.roomCode || this._manager?.roomCode || "—"}</strong></span>
                                    {this.state.copyMessage && (
                                        <span className="copy-feedback">{this.state.copyMessage}</span>
                                    )}
                                </div>
                            </li>
                            <li className="ms-auto d-flex align-items-center">
                                <button
                                    className="btn btn-sm btn-leave-game"
                                    onClick={this.handleDisconnect}
                                    style={{ 
                                        background: "#c00",
                                        borderColor: "#c00",
                                        color: "#fff",
                                    }}
                                >
                                    Spiel verlassen
                                </button>
                            </li>
                        </ul>
                    </header>
                )}

                {!isInGame && !isMigrating ? (
                    <>
                        {this.state.roomExpired && (
                            <div className="alert alert-warning m-3">
                                <strong>Raum wurde geschlossen.</strong> Der Raum konnte nicht wiederhergestellt werden (zu lange inaktiv oder manuell verlassen). Bitte erstelle einen neuen Raum.
                            </div>
                        )}
                        <MultiplayerLobby
                            appGlobals={this.props.appGlobals}
                            manager={this._manager}
                            error={this.state.error}
                            canRestoreRoom={this.state.canRestoreRoom}
                            onCreateRoom={this.handleCreateRoom}
                            onJoinRoom={this.handleJoinRoom}
                            onRejoin={this.handleRejoin}
                            onDisconnect={this.handleDisconnect}
                            onRestoreRoom={this.handleRestoreRoom}
                            onDismissRestore={this.handleDismissRestore}
                        />
                    </>
                ) : isMigrating ? null : (
                    <>
                        <MultiplayerStatus
                            manager={this._manager}
                            players={this.state.players}
                        />

                        {sortPlayersLocalFirst(this.state.players, this._manager?.localPeerId || "").map((player) => (
                            <MultiplayerPlayerCards
                                key={player.peerId}
                                player={player}
                                isLocalPlayer={player.peerId === this._manager?.localPeerId}
                                appGlobals={this.props.appGlobals}
                            />
                        ))}
                    </>
                )}
            </UIPage>
        );
    }

}

interface IMultiplayerProps {
    appGlobals: IAppGlobals;
}

interface IMultiplayerState {
    updated: boolean;
    status: EMultiplayerStatus;
    roomCode: string;
    players: IMultiplayerPlayer[];
    error: string;
    showRules: boolean;
    copyMessage: string;
    migrationMessage: string;
    canRestoreRoom: boolean;
    roomExpired: boolean;
}
