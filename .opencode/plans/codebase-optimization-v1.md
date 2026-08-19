# Codebase-Optimierungsplan

## Übersicht

Dieser Plan fasst die Ergebnisse der vier Analyse-Agents zusammen und definiert konkrete Refactorings zur Verbesserung der Code-Qualität, Reduktion von Duplikation und Optimierung der Architektur.

### Kennzahlen der Codebase

| Metrik | Wert |
|--------|------|
| Multiplayer-Komponenten | ~1.700 Zeilen (5 Dateien) |
| Roster-Komponenten | ~2.500 Zeilen (8 Dateien) |
| SCSS-Dateien | 24 (davon 7 leer) |
| Gesamte SCSS-Zeilen | ~3.270 |
| Magic Colors (sollten Variablen sein) | 20+ Vorkommen |
| Identifizierte Bugs | 3 |

### Geschätzte Reduktion
- **Duplizierter Code**: ~150-200 Zeilen eliminierbar (Multiplayer)
- **Roster-Komponenten**: ~750-1.000 Zeilen (~30-40%) reduzierbar
- **CSS**: ~240 Zeilen reduzierbar (`top-menu.scss` + `index.scss` Buttons)
- **Gesamt**: ~1.500-2.000 Zeilen weniger Code

---

## Phase 1: Sofort-Fixes (Bugs & Sicherheit)

### 🔴 1.1 Bug: Doppeltes `showRules`-Modal in `in-play.tsx`

**Datei**: `src/ui/pages/alpha-strike/roster/in-play.tsx:302-314`

**Problem**: Es gibt zwei Modals, die beide an `this.state.showRules` hängen. Der zweite Modal-Block ist ein Stub und liegt syntaktisch falsch innerhalb der `<h2>`-Map.

**Fix**: Den Stub-Modal-Block komplett entfernen.

```tsx
// ENTFERNEN (Zeilen 302-314):
{this.state.showRules ? (
<StandardModal title="Alpha Strike Quickstart Rules" show={true} onClose={this._closeRules}>
  <div className="text-center mb-3"><em>Alpha Strike: Commander's Edition</em></div>
  <p><strong>In Progress:</strong> Quickstart Rules and tables will be added here.</p>
  <p>Bitte kopiere den Text der Tabellen als Nachricht, um sie einzufügen.</p>
</StandardModal>
) : null}
```

### 🔴 1.2 Bug: Syntax-Fehler `color: 0` in `index.scss`

**Datei**: `src/index.scss` (Zeilen 676, 720, 750)

**Problem**: `color: 0;` ist ungültig. Sollte wahrscheinlich `color: $primaryTextColor` sein.

**Fix**: 
```scss
&:disabled {
    background-color: #222;
    border-color: #000;
    color: $primaryTextColor;  // War: color: 0;
}
```

### 🔴 1.3 Bug: Tippfehler `getTotaBV2` in `battlemech-force.ts:257`

**Datei**: `src/classes/battlemech-force.ts:257`

**Problem**: Methode `getTotaBV2()` hat einen Tippfehler. Es gibt bereits `getTotalBV2()` (Zeile 209).

**Fix**: Prüfen, ob `getTotaBV2` verwendet wird, und entweder umbenennen oder entfernen.

### 🔴 1.4 Bug: `getActiveMembers` zählt Groups statt Members

**Datei**: `src/classes/alpha-strike-force.ts:66`

**Problem**: 
```typescript
this.membersLabel = " (" + this.activeMembers + "/" + this.groups.length + ")";
```
Dies zählt die Anzahl der Groups, nicht die Anzahl der Members.

**Fix**:
```typescript
let totalMembers = 0;
for (const group of this.groups) totalMembers += group.members.length;
this.membersLabel = ` (${this.activeMembers}/${totalMembers})`;
```

### 🔴 1.5 Fehlende TypeScript-Exports

**Dateien**: 
- `src/classes/battlemech.ts:55` - `IArmorAllocation`
- `src/classes/battlemech.ts:81` - `IBMEquipmentExport`
- `src/ui/classes/multiplayer-manager.ts:479` - `IMultiplayerMessage`

**Problem**: Diese Interfaces werden in anderen Interfaces referenziert, sind aber nicht exportiert. Externe Konsumenten können sie nicht typisieren.

**Fix**: `export` vor `interface` hinzufügen.

### 🔴 1.6 Debug-Console-Logs entfernen

**Dateien**:
- `src/ui/components/multiplayer-lobby.tsx:381-388`
- `src/ui/components/multiplayer-player-cards.tsx:247-254`

**Problem**: Vergessene Debug-Ausgaben.

**Fix**: Die `console.log('[Lobby] Lance Debug:', ...)` und `console.log('[PlayerCards] Lance Debug:', ...)` Blöcke entfernen.

---

## Phase 2: Helper-Extraktionen (DRY-Refactoring)

### 🟠 2.1 Lance-Name-Extraktion zentralisieren

**Problem**: Identische Lookup-Kette `customName → firstGroup.name → firstGroup.groupLabel → fallback` an 4 Stellen.

**Neue Datei**: `src/utils/multiplayer-helpers.ts`

```typescript
import { IASForceExport } from "../classes/alpha-strike-force";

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

export function makeLanceKey(peerId: string, lanceIdx: number): string {
    return `${peerId}-${lanceIdx}`;
}
```

**Ersetzt**:
- `multiplayer-manager.ts:225-232` und `:258-265` (Manager)
- `multiplayer-lobby.tsx:372-379` (Lobby)
- `multiplayer-player-cards.tsx:238-245` (Player-Cards)
- `multiplayer-player-cards.tsx:63, 198, 220` (LanceKey)

### 🟠 2.2 Lance-Status-Berechnung zentralisieren

**Problem**: Identische Iteration über `force.groups → members` zur Berechnung von `activePoints`/`totalPoints` an 2 Stellen.

**Neue Methode auf `AlphaStrikeForce`**:

```typescript
// src/classes/alpha-strike-force.ts
public getActivePoints(): { active: number; total: number } {
    let active = 0;
    let total = 0;
    for (const group of this.groups) {
        for (const unit of group.members) {
            total += unit.currentPoints;
            if (!unit.isWrecked()) {
                active += unit.currentPoints;
            }
        }
    }
    return { active, total };
}
```

**Ersetzt**:
- `multiplayer-lobby.tsx:357-369`
- `multiplayer-player-cards.tsx:226-235`

### � 2.3 Lance-Factory-Funktionen

**Problem**: 5 nahezu identische Stellen, die `IMultiplayerLance` aus verschiedenen Force-Typen erzeugen.

**Neue Datei**: `src/utils/lance-factory.ts`

```typescript
import AlphaStrikeForce from "../classes/alpha-strike-force";
import { BattleMechForce } from "../classes/battlemech-force";
import { IMultiplayerLance } from "../ui/classes/multiplayer-manager";

export function buildASLanceFromForce(force: AlphaStrikeForce): IMultiplayerLance {
    return {
        cbtForce: null,
        asForce: force.export(),
        name: force.customName || getDefaultForceName(force),
    };
}

export function buildCBTLanceFromForce(force: BattleMechForce): IMultiplayerLance {
    return {
        cbtForce: force.export(),
        asForce: null,
        name: force.customName || "Classic BattleTech Force",
    };
}

export function buildASLanceFromFavorite(group: AlphaStrikeGroup, idx: number): IMultiplayerLance {
    return {
        cbtForce: null,
        asForce: { groups: [group.export()], uuid: group.uuid, lastUpdated: new Date(), turn: 1, phase: 0 },
        name: group.customName || group.getName(idx),
    };
}
```

**Ersetzt**:
- `multiplayer-lobby.tsx:17-24` (constructor)
- `multiplayer-lobby.tsx:68-78` (`handleAddCurrentAS`)
- `multiplayer-lobby.tsx:80-90` (`handleAddCurrentCBT`)
- `multiplayer-lobby.tsx:92-102` (`handleAddFavoriteAS`)
- `multiplayer-lobby.tsx:104-114` (`handleAddFavoriteCBT`)

### 🟠 2.4 Manager-Methoden konsolidieren

**Problem**: `updateMyForce` und `sendPlayStateUpdate` sind fast deckungsgleich.

**Datei**: `src/ui/classes/multiplayer-manager.ts`

**Neue private Methoden**:

```typescript
private _findLocalPlayerIdx(): number {
    if (this._role === EMultiplayerRole.host) {
        return this._players.findIndex(p => p.isGM);
    }
    return this._players.findIndex(p => p.peerId === this._localPeerId);
}

private _replaceLocalPlayerLances(
    cbtForce: ICBTForceExport | null,
    asForce: IASForceExport | null,
    msgType: "lance-update" | "play-state-update"
): void {
    const asCustomName = getLanceDisplayName(asForce);
    const idx = this._findLocalPlayerIdx();
    if (idx < 0) return;
    
    const old = this._players[idx];
    const lance: IMultiplayerLance = { cbtForce, asForce, name: asCustomName };
    this._players = [
        ...this._players.slice(0, idx),
        { ...old, lances: [lance] },
        ...this._players.slice(idx + 1),
    ];
    
    if (this._role === EMultiplayerRole.host) {
        this._broadcastGameState();
    } else if (this._hostConnection) {
        this._send(this._hostConnection, { type: msgType, lances: [lance] });
    }
}
```

**Refactoring**: `updateMyForce` und `sendPlayStateUpdate` nutzen nur noch `_replaceLocalPlayerLances`.

### 🟠 2.5 Clipboard-Helper

**Problem**: `clipboard.writeText + setState(feedback) + setTimeout(reset, 2000)` an 2 Stellen.

**Neue Datei**: `src/utils/clipboard.ts`

```typescript
export function copyToClipboard(text: string): Promise<void> {
    return navigator.clipboard.writeText(text);
}
```

### 🟠 2.6 Spieler-Sortierung extrahieren

**Datei**: `src/ui/pages/multiplayer.tsx:314-319`

**Neue Datei**: `src/utils/multiplayer-helpers.ts`

```typescript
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
```

### 🟡 2.7 Generic `<AbilityModal>` Komponente

**Problem**: 4 fast identische Modals für `showSpecialAbility` und `showPilotAbility` in `multiplayer-player-cards.tsx` (Zeilen 131-167) und `in-play.tsx` (Zeilen 127-155).

**Neue Komponente**: `src/ui/components/ability-modal.tsx`

```tsx
interface IAbilityModalProps {
    show: boolean;
    onClose: () => void;
    title: string;
    pageNumber: string;
    description: string[];
    subtitle: string;
}

export const AbilityModal: React.FC<IAbilityModalProps> = (props) => (
    <StandardModal title={props.title} show={props.show} onClose={props.onClose}>
        <div className="text-center">
            <em>{props.subtitle}</em>
            {" - "}
            <span title="Alpha Strike Commander's Edition">p{props.pageNumber}</span>
        </div>
        {props.description.map((line, i) => <p key={i}>{line}</p>)}
    </StandardModal>
);
```

### 🟡 2.8 PreventDefault-Helper

**Problem**: 16 Vorkommen von `if(e && e.preventDefault) e.preventDefault()`.

**Neue Datei**: `src/utils/events.ts`

```typescript
export function safeHandler<T extends (...args: any[]) => any>(handler: T): T {
    return ((event: React.SyntheticEvent, ...args: any[]) => {
        if (event && event.preventDefault) event.preventDefault();
        return handler(event, ...args);
    }) as T;
}
```

### 🟡 2.9 Roster-Force-CRUD-Helper

**Problem**: 8× identisches `mutate + save`-Pattern in `_CurrentForceList.tsx`.

**Neue Datei**: `src/utils/force-crud.ts`

```typescript
export function mutateAndSaveASForce(
    appGlobals: IAppGlobals,
    mutation: (force: AlphaStrikeForce) => void
): void {
    if (appGlobals.currentASForce) {
        mutation(appGlobals.currentASForce);
        appGlobals.saveCurrentASForce(appGlobals.currentASForce);
    }
}
```

### 🟡 2.10 Lance-Header-Menu-Komponente

**Problem**: Identisches Header-Markup in `in-play.tsx`, `print.tsx`, `classic-battletech/roster/play.tsx`.

**Neue Komponente**: `src/ui/components/roster-top-menu.tsx`

```tsx
export const RosterTopMenu: React.FC<IRosterTopMenuProps> = ({ appGlobals, children }) => (
    <header className="topmenu">
        <ul className="main-menu">
            <li><Link to={`${process.env.PUBLIC_URL}/alpha-strike-roster`}><FaArrowCircleLeft /></Link></li>
            {children}
            <li className="logo">
                <a href={CONST_BATTLETECH_URL} target="_blank" rel="noopener noreferrer">
                    <BattleTechLogo />
                </a>
            </li>
        </ul>
    </header>
);
```

---

## Phase 3: CSS-Optimierung

### 🟢 3.1 Neue Variablen in `common.scss` ergänzen

```scss
// Neue Variablen
$colorBlack: #000;
$hoverLighten: #2a2a2a;
$phaseActiveBG: #0000AA;
$phaseActiveBGHover: #0000CC;
$phaseActiveDisabledBG: #224;
$phaseActiveDisabledBorder: #004;
$leavesGameBGHover: #a00;
$tableRowAlt: #444;
$currentFocusBG: #555;
$subtleBlackAlpha: rgba(0, 0, 0, 0.4);
$subtleWhiteAlpha08: rgba(255, 255, 255, 0.08);
$subtleWhiteAlpha15: rgba(255, 255, 255, 0.15);

// 4 ungenutzte Variablen entfernen:
// $fontSize, $darkenedGreenBG, $desaturatedSecondaryTextColor, $retroSecondaryTextColor
```

### 🟢 3.2 `index.scss` Button-Mixin

```scss
@mixin btn-variant($bg, $bg-hover, $text, $disabled-bg, $disabled-border) {
    background-color: $bg;
    border-color: $bg;
    color: $text;
    > svg { stroke: $text !important; fill: $text !important; color: $text !important; }
    &:active, &:focus {
        background-color: $bg !important;
        border-color: $bg !important;
        color: $text !important;
    }
    &:hover {
        background-color: $bg-hover;
        border-color: $bg-hover;
        color: $text;
    }
    &:disabled {
        background-color: $disabled-bg;
        border-color: $disabled-border;
        color: $primaryTextColor;  // Bug-Fix
    }
}

.btn-primary { @include btn-variant($primaryBG, $primaryBGHover, $primaryTextColor, #222, #000); }
.btn-secondary { @include btn-variant($secondaryBG, $secondaryBGHover, $primaryTextColor, #222, #000); }
.btn-phase-active { @include btn-variant($phaseActiveBG, $phaseActiveBGHover, $primaryTextColor, $phaseActiveDisabledBG, $phaseActiveDisabledBorder); }
```

**Spart**: ~120 Zeilen in `index.scss`, fixt den `color: 0` Bug.

### 🟢 3.3 `top-menu.scss` Border-Konsolidierung

**Vorher** (4 Zeilen, 4× dupliziert):
```scss
border-right: solid 2px $desaturatedPrimaryBG;
border-top: solid 2px $desaturatedPrimaryBG;
border-bottom: solid 2px $desaturatedPrimaryBG;
border-left: solid 2px $desaturatedPrimaryBG;
```

**Nachher** (1 Zeile):
```scss
border: solid 2px $desaturatedPrimaryBG;
```

**Spart**: ~120 Zeilen in `top-menu.scss`.

### 🟢 3.4 `multiplayer.scss` `.player-header-remote` deduplizieren

Da beide Klassen bit-identisch sind, kann `.player-header-local, .player-header-remote` als Selektor-Liste geschrieben werden – spart 17 Zeilen.

### 🟢 3.5 `multiplayer.scss` auf Variablen umstellen

Aktuell nutzt `multiplayer.scss` 4 Magic-Colors (`#dfab2d`, `#fdfde3`, `#222`, `#2a2a2a`), die alle bereits als Variablen existieren.

### 🟢 3.6 `critical-assignment-container.scss` `.card-title` Loop

```scss
@for $i from 1 through 10 {
    &.critical-height-#{$i} .card-title {
        height: $i * 15px;
        margin: 2px 2px ($i * 2) px 2px;
    }
}
```
**Spart**: 50 Zeilen (Z. 30-79 → 7 Zeilen).

### 🟢 3.7 7 leere SCSS-Dateien löschen

`unallocated-equipment-list.scss`, `critical-allocation-section.scss`, `about.scss`, `ssw-sanity-check.scss`, `alpha-strike/roster/home.scss`, `alpha-strike/roster/in-play.scss`, `alpha-strike/unit-creator/home.scss` – alle 0 Zeilen.

### 🟢 3.8 `index.scss` aufteilen (1.454 Zeilen)

Aufteilen in:
- `src/scss/_global.scss`
- `src/scss/_bootstrap-overrides.scss`
- `src/scss/_theme-desaturated.scss`
- `src/scss/_theme-retro.scss`
- `src/scss/_print.scss`

### 🟢 3.9 Import-Stil vereinheitlichen

`multiplayer.scss` nutzt `@use`, alle anderen nutzen `@import`. Auf `@use` migrieren (Sass deprecated `@import`).

---

## Phase 4: Architektur-Verbesserungen

### 🟡 4.1 Interface-Hierarchie für Force/Group

**Neue Datei**: `src/types/force-types.ts`

```typescript
export interface IForceExportBase {
    uuid: string;
    lastUpdated: Date;
    customName?: string;
    turn: number;
    phase: number;
}

export interface IGroupExportBase {
    name: string;
    uuid: string;
    lastUpdated: Date;
    groupLabel: string;
    location?: string;
}

export interface IASForceExport extends IForceExportBase {
    groups: IASGroupExport[];
}

export interface ICBTForceExport extends IForceExportBase {
    groups: ICBTGroupExport[];
    heatApplied: boolean;
    hideHelp: boolean;
}
```

### 🟡 4.2 Statische Default-Konstanten

**Neue Datei**: `src/classes/group-constants.ts`

```typescript
export const DEFAULT_GROUP_LABEL = "Lance";
export const DEFAULT_LANCE_NAME = "Aktuelle Lanze";
export const DEFAULT_AS_FORCE_NAME = "Alpha Strike Force";
export const DEFAULT_CBT_FORCE_NAME = "Classic BattleTech Force";
```

### 🟡 4.3 Inkonsistenz `IASGroupExport.customName` lösen

`customName?: string` wird im Export nie gesetzt, im Import nie gelesen.

**Empfehlung**: 
- (a) Entfernen, da ungenutzt, **oder**
- (b) `name` durch `customName` ersetzen für Konsistenz

**Empfehlung**: Option (b) - `name` wird ohnehin mit `this.customName` befüllt.

### 🟢 4.4 Generic `IWreckable` Interface

```typescript
// src/types/unit-types.ts
export interface IWreckable {
    isWrecked(): boolean;
    getCurrentArmor(): number;
    getCurrentStructure(): number;
}
```

---

## Geschätzte Auswirkungen

| Metrik | Vorher | Nachher | Reduktion |
|--------|--------|---------|-----------|
| Multiplayer-Zeilen | ~1.700 | ~1.500 | ~200 |
| Roster-Zeilen | ~2.500 | ~1.800 | ~700 |
| SCSS-Zeilen | ~3.270 | ~2.800 | ~470 |
| TypeScript-Zeilen | ~500 | ~450 | ~50 |
| Magic Colors | 20+ | 5-10 | ~50% |
| Bekannte Bugs | 3 | 0 | 100% |
| **Gesamt** | **~7.970** | **~6.550** | **~1.420** |

---

## Reihenfolge der Umsetzung

1. **Phase 1** (Sofort-Fixes): ~2 Stunden
2. **Phase 2** (Helper-Extraktionen): ~4-6 Stunden
3. **Phase 3** (CSS-Optimierung): ~3-4 Stunden
4. **Phase 4** (Architektur): ~2-3 Stunden

**Gesamt**: ~11-15 Stunden

---

## Risiken

- **Breaking Changes**: Interface-Änderungen könnten Type-Errors verursachen → Build-Tests nach jedem Schritt
- **CSS-Regressionen**: Magic-Color-Ersetzungen könnten Layout verschieben → visuelle Tests
- **Performance**: Refactorings sollten die Performance nicht beeinträchtigen
- **Roster-Refactoring**: Hohes Risiko, da viele duplizierte Patterns in großem Umfang → Inkrementelles Vorgehen empfohlen
