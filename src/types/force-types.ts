/**
 * Gemeinsame Basis-Interfaces für Force- und Group-Exporte.
 * Diese Interfaces definieren die gemeinsamen Felder zwischen Alpha Strike und Classic BattleTech.
 */

/**
 * Basis-Interface für alle Force-Exporte.
 * Enthält die gemeinsamen Felder, die sowohl für AS als auch CBT Forces gelten.
 */
export interface IForceExportBase {
    uuid: string;
    lastUpdated: Date;
    customName?: string;
    turn: number;
    phase: number;
}

/**
 * Basis-Interface für alle Group-Exporte.
 * Enthält die gemeinsamen Felder, die sowohl für AS als auch CBT Groups gelten.
 */
export interface IGroupExportBase {
    name: string;
    uuid: string;
    lastUpdated: Date;
    groupLabel: string;
    location?: string;
}

/**
 * Statische Default-Konstanten für Lance/Force-Namen.
 */
export const DEFAULT_GROUP_LABEL = "Lance";
export const DEFAULT_LANCE_NAME = "Aktuelle Lanze";
export const DEFAULT_AS_FORCE_NAME = "Alpha Strike Force";
export const DEFAULT_CBT_FORCE_NAME = "Classic BattleTech Force";
