import React from "react";
import MultiplayerManager, { EMultiplayerStatus, IMultiplayerPlayer } from "../classes/multiplayer-manager";

export default class MultiplayerStatus extends React.Component<IMultiplayerStatusProps, IMultiplayerStatusState> {

    constructor(props: IMultiplayerStatusProps) {
        super(props);
        this.state = {
            updated: false,
        };
    }

    render = (): JSX.Element => {
        const { manager } = this.props;
        if (!manager || manager.status === EMultiplayerStatus.disconnected) {
            return <></>;
        }

        const statusClass = manager.status === EMultiplayerStatus.connected
            ? "text-success"
            : manager.status === EMultiplayerStatus.error
                ? "text-danger"
                : manager.status === EMultiplayerStatus.migrating
                    ? "text-warning"
                    : "text-warning";

        return (
            <div className="multiplayer-status-bar mb-3 p-2 border rounded bg-dark">
                <div className="d-flex align-items-center justify-content-between">
                    <div>
                        <span className={`badge ${statusClass} me-2`}>
                            {manager.status === EMultiplayerStatus.connected ? "●" : "○"}
                        </span>
                        <strong>Multiplayer</strong>
                        {manager.isHost && (
                            <span className="badge bg-primary ms-2">Spielleiter</span>
                        )}
                        {!manager.isHost && (
                            <span className="badge bg-secondary ms-2">Spieler</span>
                        )}
                        <span className="text-muted ms-2">
                            Raum: {manager.roomCode}
                        </span>
                    </div>
                    <div>
                        <small className="text-muted">
                            {this.props.players.length} Spieler verbunden
                        </small>
                    </div>
                </div>
                {this.props.players.length > 0 && (
                    <div className="mt-2">
                        {this.props.players.map((player, index) => (
                            <span
                                key={player.peerId}
                                className={`badge me-1 ${player.isGM ? "bg-warning text-dark" : "bg-info text-dark"}`}
                            >
                                {player.name}
                                {player.peerId === manager.localPeerId && " (Du)"}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        );
    }
}

interface IMultiplayerStatusProps {
    manager: MultiplayerManager | null;
    players: IMultiplayerPlayer[];
}

interface IMultiplayerStatusState {
    updated: boolean;
}
