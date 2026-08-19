import React from "react";
import { FiRefreshCcw } from "react-icons/fi";
import AlphaStrikeForce, { IASForceExport } from "../../classes/alpha-strike-force";
import { IMultiplayerPlayer, getMultiplayerManager } from "../classes/multiplayer-manager";
import { IAppGlobals } from "../app-router";
import AlphaStrikeUnitSVG from "./svg/alpha-strike-unit-svg";
import StandardModal from "./standard-modal";
import { IASSpecialAbility, getSpecialAbilityTypeName } from "../../data/alpha-strike-special-abilities";
import { IASPilotAbility } from "../../data/alpha-strike-pilot-abilities";
import { saveCurrentASForce } from "../../dataSaves";

export default class MultiplayerPlayerCards extends React.Component<IMultiplayerPlayerCardsProps, IMultiplayerPlayerCardsState> {

    constructor(props: IMultiplayerPlayerCardsProps) {
        super(props);
        this.state = {
            collapsed: false,
            showSpecialAbility: null,
            showPilotAbility: null,
        };
    }

    private _forces: Map<string, AlphaStrikeForce> = new Map();
    private _forceLastUpdated: Map<string, number> = new Map();
    private _localForceExports: Map<string, IASForceExport> = new Map();

    private _getForce(lanceKey: string, asForceExport: IASForceExport, isLocalPlayer: boolean): AlphaStrikeForce {
        const localExport = isLocalPlayer ? this._localForceExports.get(lanceKey) : undefined;
        const effectiveExport = localExport &&
            new Date(localExport.lastUpdated).getTime() > new Date(asForceExport.lastUpdated || 0).getTime()
            ? localExport : asForceExport;

        const cached = this._forces.get(lanceKey);
        const cachedTimestamp = this._forceLastUpdated.get(lanceKey) || 0;
        const newTimestamp = effectiveExport.lastUpdated
            ? new Date(effectiveExport.lastUpdated).getTime()
            : 0;

        if (cached && newTimestamp <= cachedTimestamp) {
            return cached;
        }

        const force = new AlphaStrikeForce(effectiveExport);
        this._forces.set(lanceKey, force);
        this._forceLastUpdated.set(lanceKey, newTimestamp || Date.now());

        if (localExport && new Date(asForceExport.lastUpdated || 0).getTime() >= new Date(localExport.lastUpdated).getTime()) {
            this._localForceExports.delete(lanceKey);
        }

        return force;
    }
    private _handleSave = (force: AlphaStrikeForce): void => {
        const exportData = force.export();
        this.props.appGlobals.currentASForce = force;
        saveCurrentASForce(this.props.appGlobals.appSettings, exportData);

        const manager = getMultiplayerManager();
        if (manager && manager.isConnected) {
            const { player } = this.props;
            player.lances.forEach((lance, lanceIdx) => {
                if (lance.asForce && lance.asForce.uuid === exportData.uuid) {
                    this._localForceExports.set(`${player.peerId}-${lanceIdx}`, exportData);
                }
            });
            const cbtForce = this.props.appGlobals.currentCBTForce?.export() || null;
            manager.schedulePlayStateUpdate(cbtForce, exportData);
        }

        this.forceUpdate();
    }

    private _handleReset = (force: AlphaStrikeForce): void => {
        this.props.appGlobals.openConfirmDialog(
            "Bestätigung",
            "Möchtest du alle Mechs dieser Lanze auf vollen Status zurücksetzen?",
            "Ja",
            "Nein",
            () => {
                for (const group of force.groups) {
                    for (const unit of group.members) {
                        if (unit && unit.reset) {
                            unit.reset();
                        }
                    }
                }
                this._handleSave(force);
            }
        );
    }

    private _showSpecialAbility = (
        e: React.FormEvent<HTMLAnchorElement>,
        ability: IASSpecialAbility,
    ): void => {
        if (e && e.preventDefault) e.preventDefault();
        this.setState({ showSpecialAbility: ability });
    }

    private _closeSpecialAbility = (e: React.FormEvent<HTMLButtonElement>): void => {
        if (e && e.preventDefault) e.preventDefault();
        this.setState({ showSpecialAbility: null });
    }

    private _showPilotAbility = (ability: IASPilotAbility): void => {
        this.setState({ showPilotAbility: ability });
    }

    private _closePilotAbility = (e: React.FormEvent<HTMLButtonElement>): void => {
        if (e && e.preventDefault) e.preventDefault();
        this.setState({ showPilotAbility: null });
    }

    private _toggleCollapse = (): void => {
        this.setState({ collapsed: !this.state.collapsed });
    }

    render(): JSX.Element {
        const { player, isLocalPlayer, appGlobals } = this.props;
        const { collapsed } = this.state;

        return (
            <div 
                className="multiplayer-player-cards mb-4"
                style={{ 
                    border: 'solid 2px #dfab2d',
                    borderRadius: '0.5rem',
                }}
            >
                {/* Modals */}
                {this.state.showSpecialAbility && (
                    <StandardModal
                        title={this.state.showSpecialAbility.rawTag + ": " + this.state.showSpecialAbility.name}
                        show={true}
                        onClose={this._closeSpecialAbility}
                    >
                        <div className="text-center">
                            <em>{getSpecialAbilityTypeName(this.state.showSpecialAbility.type)}</em>
                            {" - "}
                            <span title="Alpha Strike Commander's Edition">
                                p{this.state.showSpecialAbility.asce_page}
                            </span>
                        </div>
                        {this.state.showSpecialAbility.summary.map((line, lineIndex) => {
                            return <p key={lineIndex}>{line}</p>;
                        })}
                    </StandardModal>
                )}

                {this.state.showPilotAbility && (
                    <StandardModal
                        title={this.state.showPilotAbility.ability + " (" + this.state.showPilotAbility.cost + ")"}
                        show={true}
                        onClose={this._closePilotAbility}
                    >
                        <div className="text-center">
                            <em>Pilot Special Ability</em>
                            {" - "}
                            <span title="Alpha Strike Commander's Edition">
                                p{this.state.showPilotAbility.asce_page}
                            </span>
                        </div>
                        {this.state.showPilotAbility.summary.map((line, lineIndex) => {
                            return <p key={lineIndex}>{line}</p>;
                        })}
                    </StandardModal>
                )}

                {/* Collapsible Header */}
                <div
                    className={`d-flex align-items-center justify-content-between ${isLocalPlayer ? "player-header-local" : "player-header-remote"} cursor-pointer`}
                    onClick={this._toggleCollapse}
                    style={{ 
                        cursor: "pointer",
                        background: "#111",
                        color: "#fff",
                        borderBottom: "solid 2px #dfab2d",
                        padding: "0 1rem 0.125rem 1rem",
                        borderTopLeftRadius: "0.5rem",
                        borderTopRightRadius: "0.5rem",
                        margin: "0 0 1rem 0",
                    }}
                >
                    <h5 className="mb-0">
                        {player.name}
                        {isLocalPlayer && <span className="badge bg-primary ms-2">Du</span>}
                        {player.isGM && <span className="badge bg-warning text-dark ms-2">Spielleiter</span>}
                    </h5>
                    <div className="d-flex align-items-center gap-2">
                        {isLocalPlayer && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    // Reset alle Lanzen des Spielers
                                    player.lances.forEach((lance, lanceIdx) => {
                                        if (lance.asForce) {
                                            const lanceKey = `${player.peerId}-${lanceIdx}`;
                                            const force = this._getForce(lanceKey, lance.asForce, true);
                                            this._handleReset(force);
                                        }
                                    });
                                }}
                                title="Alle Mechs dieses Spielers zurücksetzen"
                            >
                                <FiRefreshCcw />&nbsp;Reset
                            </button>
                        )}
                        <span className="fs-4">{collapsed ? "\u25B6" : "\u25BC"}</span>
                    </div>
                </div>

                {/* Cards (collapsed or expanded) */}
                {!collapsed && (
                    <div className="p-3">
                        {player.lances.length === 0 ? (
                            <p className="lance-info"><em>Noch keine Lanzen gesendet.</em></p>
                        ) : (
                            player.lances.map((lance, lanceIdx) => {
                                const lanceKey = `${player.peerId}-${lanceIdx}`;
                                const asForceExport = lance.asForce;
                                if (!asForceExport) return null;

                                const force = this._getForce(lanceKey, asForceExport, isLocalPlayer);

                                let activePoints = 0;
                                let totalPoints = 0;
                                for (const group of force.groups) {
                                    for (const unit of group.members) {
                                        totalPoints += unit.currentPoints;
                                        if (!unit.isWrecked()) {
                                            activePoints += unit.currentPoints;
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

                                console.log('[PlayerCards] Lance Debug:', {
                                    lanceName,
                                    forceCustomName: lance.asForce?.customName,
                                    groupName: lance.asForce?.groups?.[0]?.name,
                                    groupLabel: lance.asForce?.groups?.[0]?.groupLabel,
                                    name: lance.name,
                                    asForce: lance.asForce ? 'exists' : 'null',
                                });

                                return (
                                    <fieldset key={lanceIdx} className="fieldset">
                                        <legend>{lanceName}</legend>
                                        <small className="lance-info d-block mb-1">
                                            Lance Status: {activePoints}/{totalPoints}
                                        </small>
                                        {this.renderASForceGroups(force, lanceKey, isLocalPlayer, appGlobals)}
                                    </fieldset>
                                );
                            })
                        )}
                    </div>
                )}
            </div>
        );
    }

    private renderASForceGroups(
        force: AlphaStrikeForce,
        lanceKey: string,
        isLocalPlayer: boolean,
        appGlobals: IAppGlobals,
    ): JSX.Element {
        const cardMode = appGlobals.appSettings.alphaStrikeInPlayCardMode;

        return (
            <>
                {force.groups.map((group, groupIdx) => {
                    if (group.members.length === 0) return null;
                    return (
                        <div key={groupIdx} className="mb-2">
                            {group.formationBonus && group.formationBonus.Name !== "None" && (
                                <small className="lance-info d-block mb-1">
                                    <strong>Bonus:</strong> <em>{group.formationBonus.Name}</em> - {group.formationBonus.BonusDescription}
                                </small>
                            )}
                                    <div className="row">
                                {group.members.map((unit, unitIdx) => (
                                    <div
                                        key={unitIdx}
                                        className={
                                            cardMode
                                                ? "col-sm-6 col-md-4 col-xl-3 mb-2 d-flex"
                                                : "col-12 mb-2"
                                        }
                                        style={cardMode ? { alignItems: "stretch" } : undefined}
                                    >
                                        <AlphaStrikeUnitSVG
                                            asUnit={unit}
                                            inPlay={isLocalPlayer}
                                            appGlobals={appGlobals}
                                            className={cardMode ? "w-100" : undefined}
                                            measurementsInHexes={appGlobals.appSettings.alphaStrikeMeasurementsInHexes}
                                            onSave={
                                                isLocalPlayer
                                                    ? () => this._handleSave(force)
                                                    : undefined
                                            }
                                            showSpecialAbility={
                                                isLocalPlayer ? this._showSpecialAbility : undefined
                                            }
                                            showPilotAbility={
                                                isLocalPlayer ? this._showPilotAbility : undefined
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </>
        );
    }
}

interface IMultiplayerPlayerCardsProps {
    player: IMultiplayerPlayer;
    isLocalPlayer: boolean;
    appGlobals: IAppGlobals;
}

interface IMultiplayerPlayerCardsState {
    collapsed: boolean;
    showSpecialAbility: IASSpecialAbility | null;
    showPilotAbility: IASPilotAbility | null;
}
