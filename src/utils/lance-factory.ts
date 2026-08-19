import AlphaStrikeForce, { IASForceExport } from "../classes/alpha-strike-force";
import AlphaStrikeGroup from "../classes/alpha-strike-group";
import { BattleMechForce, ICBTForceExport } from "../classes/battlemech-force";
import { BattleMechGroup } from "../classes/battlemech-group";
import { IMultiplayerLance } from "../ui/classes/multiplayer-manager";
import { getLanceDisplayName } from "./multiplayer-helpers";

/**
 * Erstellt eine Multiplayer-Lance aus einer Alpha Strike Force.
 */
export function buildASLanceFromForce(force: AlphaStrikeForce): IMultiplayerLance {
    return {
        cbtForce: null,
        asForce: force.export(),
        name: getLanceDisplayName(force.export()),
    };
}

/**
 * Erstellt eine Multiplayer-Lance aus einer Classic BattleTech Force.
 */
export function buildCBTLanceFromForce(force: BattleMechForce): IMultiplayerLance {
    return {
        cbtForce: force.export(),
        asForce: null,
        name: force.customName || "Classic BattleTech Force",
    };
}

/**
 * Erstellt eine Multiplayer-Lance aus einer gespeicherten Alpha Strike Gruppe (Favorite).
 */
export function buildASLanceFromFavorite(group: AlphaStrikeGroup, idx: number): IMultiplayerLance {
    const asForce: IASForceExport = {
        groups: [group.export()],
        uuid: group.uuid,
        lastUpdated: new Date(),
        turn: 1,
        phase: 0,
    };
    return {
        cbtForce: null,
        asForce,
        name: group.customName || group.getName(idx),
    };
}

/**
 * Erstellt eine Multiplayer-Lance aus einer gespeicherten Classic BattleTech Gruppe (Favorite).
 */
export function buildCBTLanceFromFavorite(group: BattleMechGroup, idx: number): IMultiplayerLance {
    const cbtForce: ICBTForceExport = {
        groups: [group.export()],
        uuid: group.uuid,
        lastUpdated: new Date(),
        heatApplied: false,
        turn: 1,
        phase: 0,
        hideHelp: false,
    };
    return {
        cbtForce,
        asForce: null,
        name: group.customName || group.getName(idx),
    };
}
