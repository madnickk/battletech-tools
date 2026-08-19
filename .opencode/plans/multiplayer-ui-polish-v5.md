# Multiplayer UI Polish v5 - Implementation Plan

## Issues to Fix

### 1. Player Cards Header ist nicht weiß auf schwarz
- **Aktuell**: SCSS hat `background: $headerFooterBackground` und `color: $headerFontColor`
- **Problem**: Die Styles werden möglicherweise von Bootstrap `p-3` Klasse oder anderen überschrieben
- **Mögliche Ursachen**:
  - Bootstrap `p-3` hat möglicherweise eigenen Background
  - Die `d-flex align-items-center justify-content-between` Klassen könnten den Stil beeinflussen
- **Fix**: Inline-Styles verwenden oder CSS-Spezifität mit `!important` sicherstellen

### 2. Lanze zeigt "Aktuelle Lanze" statt Custom Name
- **Aktuell**: Im `multiplayer-manager.ts` wird der Name hartcodiert:
  ```typescript
  const lance: IMultiplayerLance = { cbtForce, asForce, name: "Aktuelle Lanze" };
  ```
- **Problem**: Der Custom-Name (`force.customName`) geht verloren, wenn die Force über das Netzwerk synchronisiert wird
- **Fix**: Den Custom-Namen aus `asForce.customName` extrahieren und als Lance-Name verwenden

### 3. Lobby zeigt "1 Units" statt "Kell Hounds"
- **Aktuell**: In der Lobby wird `<strong>{lance.name}</strong>` angezeigt
- **Problem**: Der Name wird zwar aus `force.customName` geholt, aber...
- **Mögliche Ursache**: Der Custom-Name wird nicht im `<input>` gespeichert ODER der Name wird bei der Synchronisation überschrieben
- **Fix**: Sicherstellen, dass der Custom-Name korrekt gespeichert wird

---

## Analyse der Datenfluss

### Lobby (Initial):
1. User gibt Custom-Namen im `<input>` ein
2. `force.customName` wird gesetzt
3. `selectedLances.push({ ..., name: force.customName || defaultName })`
4. `handleCreateRoom`/`handleJoinRoom` sendet `selectedLances` an den Manager

### Manager (Initial):
1. `createRoom(playerName, initialLances)` speichert die Lances mit Custom-Namen
2. `_players[idx].lances = initialLances` (mit Custom-Namen)

### Manager (Update):
1. `updateMyForce()` setzt `name: "Aktuelle Lanze"` (PROBLEM!)
2. `sendPlayStateUpdate()` setzt `name: "Aktuelle Lanze"` (PROBLEM!)
3. Der Custom-Name geht verloren!

### Player Cards:
1. `_getForce()` lädt den Force aus dem Export
2. `<legend>{lance.name}</legend>` zeigt den Namen aus dem Lance-Objekt
3. Wenn der Name "Aktuelle Lanze" ist, wird das angezeigt

### Lösung:
Den Custom-Namen aus `asForce.customName` extrahieren und verwenden:
```typescript
const customName = asForce?.customName || "Aktuelle Lanze";
const lance: IMultiplayerLance = { cbtForce, asForce, name: customName };
```

---

## Implementation Plan

### File Changes

1. **`src/ui/classes/multiplayer-manager.ts`** - Custom-Name aus `asForce.customName` extrahieren
2. **`src/ui/components/multiplayer-player-cards.tsx`** - Header-Styles mit Inline-Styles
3. **`src/ui/pages/multiplayer.scss`** - Falls nötig, CSS-Spezifität erhöhen

---

## Step 1: Custom-Name in Manager extrahieren

**File**: `src/ui/classes/multiplayer-manager.ts`

**Änderung**: In `updateMyForce` und `sendPlayStateUpdate` den Custom-Namen aus `asForce.customName` extrahieren:

```typescript
// VORHER:
const lance: IMultiplayerLance = { cbtForce, asForce, name: "Aktuelle Lanze" };

// NACHHER:
const customName = asForce?.customName || "Aktuelle Lanze";
const lance: IMultiplayerLance = { cbtForce, asForce, name: customName };
```

**Betroffene Stellen**:
- `updateMyForce()` (Zeile 228, 239)
- `sendPlayStateUpdate()` (Zeile 251, 262)

**Wichtig**: Auch für CBT-Lanzen den Custom-Namen extrahieren:
```typescript
const cbtCustomName = cbtForce?.customName || "Classic BattleTech Force";
```

---

## Step 2: Player Cards Header weiß auf schwarz

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Änderung**: Inline-Styles für den Header hinzufügen, um Bootstrap zu überschreiben:

```tsx
<div
    className={`d-flex align-items-center justify-content-between cursor-pointer player-header ${isLocalPlayer ? "player-header-local" : "player-header-remote"}`}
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
```

**Wichtig**: 
- Bootstrap `p-3` entfernen (hat padding: 1rem)
- Alle relevanten Styles als inline-styles setzen
- `cursor-pointer` Klasse für Bootstrap-Cursor beibehalten

---

## Step 3: SCSS-Datei aktualisieren (falls nötig)

**File**: `src/ui/pages/multiplayer.scss`

**Falls die inline-styles nicht ausreichen**, die SCSS mit höherer Spezifität aktualisieren:

```scss
.multiplayer-player-cards {
    .player-header {
        background: $headerFooterBackground !important;
        color: $headerFontColor !important;
        border-bottom: solid 2px $primaryBG !important;
        padding: 0 1rem 0.125rem 1rem !important;
        border-top-left-radius: 0.5rem !important;
        border-top-right-radius: 0.5rem !important;
        margin: 0 0 1rem 0 !important;
    }
}
```

---

## Step 4: Lobby Custom-Name korrekt speichern

**File**: `src/ui/components/multiplayer-lobby.tsx`

**Prüfen**: 
- Zeile 22: `name: force.customName || MultiplayerLobby._getForceDefaultName(force)` ✓
- Zeile 74: `name: force.customName || MultiplayerLobby._getForceDefaultName(force)` ✓

**Falls der Custom-Name nicht gespeichert wird**:
- Prüfen, ob das `<input>` für "Custom Lance Name" `force.customName` aktualisiert
- Dies ist in `_CurrentForceList.tsx:188` zu finden

**Datei**: `src/ui/pages/alpha-strike/roster/_CurrentForceList.tsx`

```typescript
// Zeile 188:
value={asGroup.customName}
```

**Prüfen**: Wird `asGroup.customName` beim Tippen aktualisiert?

**Falls nicht**: `onChange` Handler hinzufügen, der `force.customName = event.target.value` setzt.

---

## Step 5: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - Player Cards Header ist weiß auf schwarz
   - Lanze zeigt Custom-Namen (z.B. "Kell Hounds")
   - Lobby zeigt Custom-Namen korrekt an
   - Custom-Name bleibt erhalten nach Synchronisation
