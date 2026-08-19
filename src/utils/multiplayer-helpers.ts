import { IASForceExport } from "../classes/alpha-strike-force";
import { IMultiplayerPlayer } from "../ui/classes/multiplayer-manager";

/**
 * Extrahiert den Lance-Namen aus einer Force-Export-Struktur.
 * Priorität: force.customName → firstGroup.customName → firstGroup.name → firstGroup.groupLabel → fallback
 */
export function getLanceDisplayName(
    force: IASForceExport | null | undefined,
    fallback: string = "Aktuelle Lanze"
): string {
    if (!force) return fallback;
    if (force.customName) return force.customName;
    if (force.groups && force.groups.length > 0) {
        const firstGroup = force.groups[0];
        if (firstGroup.customName) return firstGroup.customName;
        if (firstGroup.name) return firstGroup.name;
        if (firstGroup.groupLabel) return firstGroup.groupLabel;
    }
    return fallback;
}

/**
 * Erstellt einen eindeutigen Key für eine Lanze basierend auf Peer-ID und Index.
 */
export function makeLanceKey(peerId: string, lanceIdx: number): string {
    return `${peerId}-${lanceIdx}`;
}

/**
 * Sortiert Spieler so, dass der lokale Spieler immer zuerst kommt.
 */
export function sortPlayersLocalFirst(
    players: IMultiplayerPlayer[],
    localPeerId: string
): IMultiplayerPlayer[] {
    return [...players].sort((a, b) => {
        const aIsLocal = a.peerId === localPeerId;
        const bIsLocal = b.peerId === localPeerId;
        if (aIsLocal && !bIsLocal) return -1;
        if (!aIsLocal && bIsLocal) return 1;
        return 0;
    });
}

/**
 * Kopiert Text in die Zwischenablage.
 */
export function copyToClipboard(text: string): Promise<void> {
    return navigator.clipboard.writeText(text);
}
