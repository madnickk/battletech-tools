import React from "react";
import AlphaStrikeForce from "../../classes/alpha-strike-force";
import { IAppGlobals } from "../app-router";
import MultiplayerManager, { EMultiplayerStatus, IMultiplayerLance } from "../classes/multiplayer-manager";

export default class MultiplayerLobby extends React.Component<IMultiplayerLobbyProps, IMultiplayerLobbyState> {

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
                name: force.customName || MultiplayerLobby._getForceDefaultName(force),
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
        };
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

    handleAddCurrentAS = (): void => {
        const force = this.props.appGlobals.currentASForce;
        if (force) {
            const lance: IMultiplayerLance = {
                cbtForce: null,
                asForce: force.export(),
                name: force.customName || MultiplayerLobby._getForceDefaultName(force),
            };
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddCurrentCBT = (): void => {
        const force = this.props.appGlobals.currentCBTForce;
        if (force) {
            const lance: IMultiplayerLance = {
                cbtForce: force.export(),
                asForce: null,
                name: force.customName || "Classic BattleTech Force",
            };
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddFavoriteAS = (index: number): void => {
        const group = this.props.appGlobals.favoriteASGroups[index];
        if (group) {
            const lance: IMultiplayerLance = {
                cbtForce: null,
                asForce: { groups: [group.export()], uuid: group.uuid, lastUpdated: new Date(), turn: 1, phase: 0 },
                name: group.customName || group.getName(index),
            };
            this.setState({ selectedLances: [...this.state.selectedLances, lance] });
        }
    }

    handleAddFavoriteCBT = (index: number): void => {
        const group = this.props.appGlobals.favoriteCBTGroups[index];
        if (group) {
            const lance: IMultiplayerLance = {
                cbtForce: { groups: [group.export()], uuid: group.uuid, lastUpdated: new Date(), heatApplied: false, turn: 1, phase: 0, hideHelp: false },
                asForce: null,
                name: group.customName || group.getName(index),
            };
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
            navigator.clipboard.writeText(this.props.manager.roomCode).then(() => {
                this.setState({ copied: true });
                setTimeout(() => this.setState({ copied: false }), 2000);
            });
        }
    }

    handleNewLobby = (): void => {
        this.props.onDisconnect();
        this.setState({ mode: "choose", error: "" });
    }

    private static _getForceDefaultName(force: any): string {
        let unitCount = 0;
        if (force.groups) {
            for (const group of force.groups) {
                unitCount += group.members ? group.members.length : 0;
            }
        }
        return unitCount > 0 ? `${unitCount} Units` : "Alpha Strike Force";
    }

    private _getForceDisplayName(force: any): string {
        const name = force.customName || MultiplayerLobby._getForceDefaultName(force);
        const points = force.getTotalPoints ? force.getTotalPoints() : 0;
        return points > 0 ? `${name} (${points} pts)` : name;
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
                        {manager?.status !== EMultiplayerStatus.error && manager?.status !== EMultiplayerStatus.disconnected && (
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
                {this.state.savedRoomCode && (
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
                    {/* Create Game */}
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

                    {/* Join Game */}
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

                {/* Lance Selection */}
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
                                    
                                    // Hole den Lance-Namen: zuerst force.customName, dann den ersten Gruppennamen, dann den Default-Namen
                                    let lanceName = lance.asForce?.customName;
                                    if (!lanceName && lance.asForce?.groups && lance.asForce.groups.length > 0) {
                                        const firstGroup = lance.asForce.groups[0];
                                        lanceName = firstGroup.name || firstGroup.groupLabel || lance.name;
                                    }
                                    if (!lanceName) {
                                        lanceName = lance.name;
                                    }
                                    
                                    console.log('[Lobby] Lance Debug:', {
                                        lanceName,
                                        forceCustomName: lance.asForce?.customName,
                                        groupName: lance.asForce?.groups?.[0]?.name,
                                        groupLabel: lance.asForce?.groups?.[0]?.groupLabel,
                                        name: lance.name,
                                        asForce: lance.asForce ? 'exists' : 'null',
                                    });
                                    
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
    onCreateRoom: (playerName: string, lances: IMultiplayerLance[]) => void;
    onJoinRoom: (roomCode: string, playerName: string, lances: IMultiplayerLance[]) => void;
    onRejoin: () => void;
    onDisconnect: () => void;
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
}
