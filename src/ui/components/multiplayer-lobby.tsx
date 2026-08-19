import React from "react";
import AlphaStrikeForce from "../../classes/alpha-strike-force";
import { IAppGlobals } from "../app-router";
import MultiplayerManager, { EMultiplayerStatus, IMultiplayerLance } from "../classes/multiplayer-manager";
import { getLanceDisplayName, copyToClipboard } from "../../utils/multiplayer-helpers";
import { buildASLanceFromForce, buildCBTLanceFromForce, buildASLanceFromFavorite, buildCBTLanceFromFavorite } from "../../utils/lance-factory";

export default class MultiplayerLobby extends React.Component<IMultiplayerLobbyProps, IMultiplayerLobbyState> {

    private _restoreTimer: ReturnType<typeof setInterval> | null = null;

    constructor(props: IMultiplayerLobbyProps) {
        super(props);

        const savedRoom = localStorage.getItem("multiplayer-room");
        const savedName = localStorage.getItem("multiplayer-name");
        const savedRole = localStorage.getItem("multiplayer-role");

        const selectedLances: IMultiplayerLance[] = [];

        if (props.appGlobals.currentASForce) {
            const force = props.appGlobals.currentASForce;
            selectedLances.push({
                cbtForce: null,
                asForce: force.export(),
                name: getLanceDisplayName(force.export()),
            });
        }

        this.state = {
            playerName: savedName || "",
            roomCodeInput: "",
            selectedLances,
            mode: "choose",
            error: "",
            copied: false,
            savedRoomCode: savedRoom,
            savedRole: savedRole,
            restoreCountdown: props.canRestoreRoom ? 60 : null,
        };
    }

    componentDidMount(): void {
        if (this.props.canRestoreRoom) {
            this._startRestoreCountdown();
        }
    }

    componentWillUnmount(): void {
        if (this._restoreTimer) {
            clearInterval(this._restoreTimer);
        }
    }

    _startRestoreCountdown = (): void => {
        this._restoreTimer = setInterval(() => {
            if (this.state.restoreCountdown === null) return;
            if (this.state.restoreCountdown <= 1) {
                if (this._restoreTimer) {
                    clearInterval(this._restoreTimer);
                    this._restoreTimer = null;
                }
                this.handleRestoreRoom();
            } else {
                this.setState({ restoreCountdown: this.state.restoreCountdown - 1 });
            }
        }, 1000);
    }

    handleCreateRoom = (): void => {
        const name = this.state.playerName.trim();
        if (!name) {
            this.setState({ error: "Bitte gib deinen Namen ein." });
            return;
        }
        this.props.onCreateRoom(name, this.state.selectedLances);
        this.setState({ mode: "waiting" });
    }

    handleJoinRoom = (): void => {
        const name = this.state.playerName.trim();
        const code = this.state.roomCodeInput.trim().toUpperCase();
        if (!name) {
            this.setState({ error: "Bitte gib deinen Namen ein." });
            return;
        }
        if (!code || code.length < 4) {
            this.setState({ error: "Bitte gib einen gültigen Raumcode ein." });
            return;
        }
        this.props.onJoinRoom(code, name, this.state.selectedLances);
        this.setState({ mode: "connecting" });
    }

    handleRejoin = (): void => {
        this.props.onRejoin();
        this.setState({ mode: "connecting" });
    }

    handleRestoreRoom = (): void => {
        if (this._restoreTimer) {
            clearInterval(this._restoreTimer);
            this._restoreTimer = null;
        }
        const name = this.state.playerName.trim();
        if (!name) {
            this.setState({ error: "Bitte gib deinen Namen ein." });
            return;
        }
        this.props.onRestoreRoom(name);
        this.setState({ mode: "waiting", restoreCountdown: null });
    }

    handleDismissRestore = (): void => {
        if (this._restoreTimer) {
            clearInterval(this._restoreTimer);
            this._restoreTimer = null;
        }
        this.props.onDismissRestore();
        this.setState({ restoreCountdown: null });
    }

    handleAddCurrentAS = (): void => {
        const force = this.props.appGlobals.currentASForce;
        if (force) {
            const lance = buildASLanceFromForce(force);
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddCurrentCBT = (): void => {
        const force = this.props.appGlobals.currentCBTForce;
        if (force) {
            const lance = buildCBTLanceFromForce(force);
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddFavoriteAS = (index: number): void => {
        const group = this.props.appGlobals.favoriteASGroups[index];
        if (group) {
            const lance = buildASLanceFromFavorite(group, index);
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddFavoriteCBT = (index: number): void => {
        const group = this.props.appGlobals.favoriteCBTGroups[index];
        if (group) {
            const lance = buildCBTLanceFromFavorite(group, index);
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleRemoveLance = (index: number): void => {
        const newLances = [...this.state.selectedLances];
        newLances.splice(index, 1);
        this.setState({ selectedLances: newLances });
    }

    handleCopyRoomCode = (): void => {
        if (this.props.manager?.roomCode) {
            copyToClipboard(this.props.manager.roomCode).then(() => {
                this.setState({ copied: true });
                setTimeout(() => this.setState({ copied: false }), 2000);
            });
        }
    }

    handleNewLobby = (): void => {
        this.props.onDisconnect();
        this.setState({ mode: "choose", error: "" });
    }

    render = (): JSX.Element => {
        const { manager, appGlobals } = this.props;

        if (this.state.mode === "waiting" || this.state.mode === "connecting") {
            return (
                <div className="text-section lr-margin">
                    <h2>Spiel beitreten</h2>
                    <div className="section-content text-center">
                        {manager?.status === EMultiplayerStatus.connecting && (
                            <div className="alert alert-info">Verbindung wird hergestellt...</div>
                        )}
                        {manager?.status === EMultiplayerStatus.migrating && (
                            <div className="alert alert-warning">
                                <strong>Verbindung wird wiederhergestellt...</strong>
                                <br />
                                Ein neuer Spielleiter wird ermittelt.
                            </div>
                        )}
                        {manager?.status === EMultiplayerStatus.connected && manager?.isHost && (
                            <>
                                <div className="alert alert-success">Spiel erstellt! Teile den Code mit deinen Mitspielern:</div>
                                <div className="room-code-display">
                                    <span className="room-code">{manager.roomCode}</span>
                                    <button
                                        className="btn btn-sm btn-outline-secondary ms-2"
                                        onClick={this.handleCopyRoomCode}
                                    >
                                        {this.state.copied ? "Kopiert!" : "Kopieren"}
                                    </button>
                                </div>
                                <p className="mt-3 text-muted">
                                    Spieler verbinden sich automatisch, sobald sie den Code eingeben.
                                </p>
                            </>
                        )}
                        {manager?.status === EMultiplayerStatus.connected && !manager?.isHost && (
                            <div className="alert alert-success">
                                Verbunden mit Raum <strong>{manager.roomCode}</strong>
                            </div>
                        )}
                        {manager?.status === EMultiplayerStatus.error && (
                            <div className="alert alert-danger">
                                {this.props.error || "Verbindungsfehler"}
                            </div>
                        )}
                        {manager?.status === EMultiplayerStatus.disconnected && (
                            <div className="alert alert-warning">Verbindung getrennt.</div>
                        )}
                        {(manager?.status === EMultiplayerStatus.error || manager?.status === EMultiplayerStatus.disconnected) && (
                            <button className="btn btn-primary mt-3" onClick={this.handleNewLobby}>
                                Neue Lobby starten
                            </button>
                        )}
                        {manager?.status !== EMultiplayerStatus.error && manager?.status !== EMultiplayerStatus.disconnected && manager?.status !== EMultiplayerStatus.migrating && (
                            <button className="btn btn-secondary mt-3" onClick={this.props.onDisconnect}>
                                Verbindung trennen
                            </button>
                        )}
                    </div>
                </div>
            );
        }

        const hasCurrentAS = !!appGlobals.currentASForce;
        const hasCurrentCBT = !!appGlobals.currentCBTForce;
        const hasFavoritesAS = appGlobals.favoriteASGroups.length > 0;
        const hasFavoritesCBT = appGlobals.favoriteCBTGroups.length > 0;

        return (
            <div>
                {this.props.canRestoreRoom && this.state.restoreCountdown !== null && (
                    <div className="alert alert-info d-flex align-items-center justify-content-between mb-4">
                        <div>
                            <strong>Letztes Spiel gefunden.</strong> Automatische Wiederherstellung in {this.state.restoreCountdown} Sekunden...
                        </div>
                        <div>
                            <button className="btn btn-sm btn-primary me-2" onClick={this.handleRestoreRoom}>
                                Jetzt wiederherstellen
                            </button>
                            <button className="btn btn-sm btn-outline-secondary" onClick={this.handleDismissRestore}>
                                Abbrechen
                            </button>
                        </div>
                    </div>
                )}

                {this.state.savedRoomCode && !this.props.canRestoreRoom && (
                    <div className="alert alert-info d-flex align-items-center justify-content-between mb-4">
                        <div>
                            <strong>Vorheriges Spiel:</strong> Raum <strong>{this.state.savedRoomCode}</strong>
                            {this.state.savedRole === "host" && " (Spielleiter)"}
                        </div>
                        <button className="btn btn-sm btn-primary" onClick={this.handleRejoin}>
                            Spiel wieder beitreten
                        </button>
                    </div>
                )}

                <div className="row">
                    <div className="col-md-6 mb-4">
                        <div className="text-section lr-margin">
                            <h2>Spiel erstellen</h2>
                            <div className="section-content">
                                <div className="mb-3">
                                    <label className="form-label">Dein Name (Spielleiter)</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={this.state.playerName}
                                        onChange={(e) => this.setState({ playerName: e.target.value, error: "" })}
                                        placeholder="z.B. GM"
                                    />
                                </div>
                                <button
                                    className="btn btn-primary"
                                    onClick={this.handleCreateRoom}
                                >
                                    Spiel erstellen
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-6 mb-4">
                        <div className="text-section lr-margin">
                            <h2>Spiel beitreten</h2>
                            <div className="section-content">
                                <div className="mb-3">
                                    <label className="form-label">Dein Name</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={this.state.playerName}
                                        onChange={(e) => this.setState({ playerName: e.target.value, error: "" })}
                                        placeholder="z.B. Spieler 1"
                                    />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Raumcode</label>
                                    <input
                                        type="text"
                                        className="form-control text-uppercase"
                                        value={this.state.roomCodeInput}
                                        onChange={(e) => this.setState({ roomCodeInput: e.target.value.toUpperCase(), error: "" })}
                                        placeholder="z.B. ABC123"
                                        maxLength={6}
                                    />
                                </div>
                                <button
                                    className="btn btn-success"
                                    onClick={this.handleJoinRoom}
                                >
                                    Spiel beitreten
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-section lr-margin">
                    <h2>Lanzen auswählen</h2>
                    <div className="section-content">
                        <p className="text-muted">Wähle Lanzen aus, die du beim Beitreten/Erstellen senden möchtest.</p>

                        <div className="d-flex flex-wrap gap-2 mb-3">
                            {hasCurrentAS && (
                                <button className="btn btn-outline-primary" onClick={this.handleAddCurrentAS}>
                                    + Alpha Strike Lanze hinzufügen
                                </button>
                            )}
                            {hasCurrentCBT && (
                                <button className="btn btn-outline-info" onClick={this.handleAddCurrentCBT}>
                                    + Classic BattleTech Force
                                </button>
                            )}
                            {hasFavoritesAS && (
                                <div className="dropdown d-inline">
                                    <button className="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                                        + Gespeicherte AS-Lanze
                                    </button>
                                    <ul className="dropdown-menu">
                                        {appGlobals.favoriteASGroups.map((group, idx) => (
                                            <li key={group.uuid}>
                                                <button className="dropdown-item" onClick={() => this.handleAddFavoriteAS(idx)}>
                                                    {group.customName || group.getName(idx)}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {hasFavoritesCBT && (
                                <div className="dropdown d-inline">
                                    <button className="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                                        + Gespeicherte CBT-Lanze
                                    </button>
                                    <ul className="dropdown-menu">
                                        {appGlobals.favoriteCBTGroups.map((group, idx) => (
                                            <li key={group.uuid}>
                                                <button className="dropdown-item" onClick={() => this.handleAddFavoriteCBT(idx)}>
                                                    {group.customName || group.getName(idx)}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {!hasCurrentAS && !hasCurrentCBT && !hasFavoritesAS && !hasFavoritesCBT && (
                                <p className="text-muted mb-0">
                                    <em>Keine Lanzen vorhanden. Erstelle zuerst eine Lanze im Roster.</em>
                                </p>
                            )}
                        </div>

                        {this.state.selectedLances.length > 0 && (
                            <div className="selected-lances">
                                <strong>Ausgewählte Lanzen:</strong>
                                {this.state.selectedLances.map((lance, idx) => {
                                    const asUnitCount = lance.asForce
                                        ? lance.asForce.groups.reduce((s, g) => s + (g.members?.length || 0), 0)
                                        : 0;
                                    const cbtUnitCount = lance.cbtForce
                                        ? lance.cbtForce.groups.reduce((s, g) => s + g.units.length, 0)
                                        : 0;
                                    
                                    let activePoints = 0;
                                    let totalPoints = 0;
                                    if (lance.asForce) {
                                        const f = new AlphaStrikeForce(lance.asForce);
                                        for (const group of f.groups) {
                                            for (const unit of group.members) {
                                                totalPoints += unit.currentPoints;
                                                if (!unit.isWrecked()) {
                                                    activePoints += unit.currentPoints;
                                                }
                                            }
                                        }
                                    }
                                    
                                    const lanceName = getLanceDisplayName(lance.asForce, lance.name);
                                    
                                    return (
                                        <div key={idx} className="selected-lance-item d-flex align-items-center justify-content-between p-2 mt-1 mb-2 border rounded">
                                            <span>
                                                <strong>{lanceName}</strong>
                                                {lance.asForce && (
                                                    <small className="ms-2">
                                                        {asUnitCount} Units{totalPoints > 0 ? `, ${activePoints}/${totalPoints} pts` : ""}
                                                    </small>
                                                )}
                                                {lance.cbtForce && (
                                                    <small className="ms-2">
                                                        {cbtUnitCount} Mechs
                                                    </small>
                                                )}
                                                {lance.cbtForce && <span className="badge bg-info text-dark ms-1">CBT</span>}
                                                {lance.asForce && <span className="badge bg-success ms-1">AS</span>}
                                            </span>
                                            <button
                                                className="btn btn-sm btn-outline-danger"
                                                onClick={() => this.handleRemoveLance(idx)}
                                            >
                                                Entfernen
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {this.state.error && (
                    <div className="alert alert-danger mt-3">{this.state.error}</div>
                )}
                {manager?.status === EMultiplayerStatus.error && (
                    <div className="alert alert-danger mt-3">{this.props.error}</div>
                )}
            </div>
        );
    }
}

interface IMultiplayerLobbyProps {
    appGlobals: IAppGlobals;
    manager: MultiplayerManager | null;
    error: string;
    canRestoreRoom: boolean;
    onCreateRoom: (playerName: string, lances: IMultiplayerLance[]) => void;
    onJoinRoom: (roomCode: string, playerName: string, lances: IMultiplayerLance[]) => void;
    onRejoin: () => void;
    onDisconnect: () => void;
    onRestoreRoom: (playerName: string) => void;
    onDismissRestore: () => void;
}

interface IMultiplayerLobbyState {
    playerName: string;
    roomCodeInput: string;
    selectedLances: IMultiplayerLance[];
    mode: "choose" | "waiting" | "connecting";
    error: string;
    copied: boolean;
    savedRoomCode: string | null;
    savedRole: string | null;
    restoreCountdown: number | null;
}
