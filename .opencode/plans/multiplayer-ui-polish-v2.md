# Multiplayer UI Polish v2 - Implementation Plan

## Issues to Fix

### 1. "Spiel verlassen" Button zentrieren
- **Aktuell**: Verwendet `ms-auto` Klasse (drückt nach rechts)
- **Problem**: Soll mittig angezeigt werden
- **Fix**: 
  - `ms-auto` Klasse entfernen
  - Button in einer eigenen Zeile anzeigen oder zentriert positionieren
  - Alternative: Button unterhalb des Top-Menus in einer eigenen Zeile

### 2. Raumcode bei Teilnehmern wird nicht angezeigt
- **Aktueller Code**: `multiplayer.tsx:264-273` zeigt `{this.state.roomCode || "—"}`
- **Problem**: Bei Teilnehmern ist `state.roomCode` möglicherweise leer
- **Mögliche Ursachen**:
  - `onRoomCreated` wird nur beim Host aufgerufen, nicht beim Client
  - Der Client bekommt den Room Code möglicherweise über `joinRoom`, aber nicht im State gespeichert
- **Fix**:
  - Fallback auf `this._manager?.roomCode` falls `state.roomCode` leer ist
  - Sicherstellen, dass `onRoomCreated` auch für Clients funktioniert

### 3. Look hat sich nicht verändert
- **Aktueller Code**: SCSS wurde geändert (`multiplayer.scss:59-95`)
- **Problem**: Die neuen Styles werden möglicherweise überschrieben
- **Mögliche Ursachen**:
  - `.border-accent` und `.border-remote` Klassen überschreiben die neuen Border-Styles
  - Bootstrap-Klassen haben höhere Spezifität
- **Fix**:
  - Sicherstellen, dass `.multiplayer-player-cards` korrekt gestylt wird
  - Inline-Styles verwenden oder CSS-Spezifität erhöhen
  - Die alten `border-accent`/`border-remote` Klassen durch neue Styles ersetzen

### 4. Reset-Button Position
- **Aktuell**: Reset-Button ist neben dem Lance-Header (links)
- **Gewünscht**: Reset-Button im Player-Header (rechte Seite, neben dem Collapse-Pfeil)
- **Fix**:
  - Reset-Button von der Lance-Ebene auf die Player-Header-Ebene verschieben
  - Layout: `[Player Name] [Reset Button] [Collapse-Pfeil]`

---

## Implementation Plan

### File Changes

1. **`src/ui/pages/multiplayer.tsx`** - Raumcode-Fallback, Verlassen-Button
2. **`src/ui/components/multiplayer-player-cards.tsx`** - Reset-Button Position
3. **`src/ui/pages/multiplayer.scss`** - Look-Anpassungen

---

## Step 1: "Spiel verlassen" Button zentrieren

**Option A: Button in eigene Zeile**
```tsx
{/* Top-Menu (ohne Verlassen-Button) */}
<header className="topmenu">
    <ul className="main-menu">
        {/* ... andere Buttons ... */}
        <li>
            <div className="room-code-inline" onClick={...}>
                {/* ... */}
            </div>
        </li>
    </ul>
</header>

{/* Verlassen-Button zentriert */}
<div className="text-center mb-3">
    <button
        className="btn btn-sm btn-leave-game"
        onClick={this.handleDisconnect}
        style={{ background: "#c00", borderColor: "#c00", color: "#fff" }}
    >
        Spiel verlassen
    </button>
</div>
```

**Option B: Im Top-Menu zentriert (mit Flexbox)**
```scss
.topmenu ul.main-menu {
    justify-content: center;
}
.btn-leave-game {
    margin-left: auto;
    margin-right: auto;
}
```

**Empfohlen**: Option A - sauberer und einfacher

---

## Step 2: Raumcode-Fallback für Teilnehmer

**File**: `src/ui/pages/multiplayer.tsx`

**Fix**: Verwende `this._manager?.roomCode` als Fallback

```tsx
const displayRoomCode = this.state.roomCode || this._manager?.roomCode || "";

// Im Top-Menu:
<span>Raumcode: <strong>{displayRoomCode || "—"}</strong></span>
```

**Zusätzlich**: Sicherstellen, dass `onRoomCreated` auch bei Clients aufgerufen wird. Prüfe den `joinRoom` Code:

Im `_getOrCreateManager` und `_attachCallbacks`:
```typescript
onRoomCreated: (roomCode) => {
    this.setState({ roomCode });
}
```

Dies wird bereits aufgerufen, wenn der Manager den Code hat. Aber möglicherweise wird es nur beim Host aufgerufen. Lass mich den `joinRoom` Code prüfen, um sicherzustellen, dass Clients auch `onRoomCreated` bekommen.

---

## Step 3: Look-Anpassungen (SCSS)

**File**: `src/ui/pages/multiplayer.scss`

**Aktuelles Problem**: Die alten Styles sind noch da, aber werden möglicherweise überschrieben.

**Fix**: Verwende `!important` oder inline styles für kritische Styles:

```scss
.multiplayer-player-cards {
    background: #222 !important;
    color: #fdfde3 !important;
    border-radius: 0.5rem !important;
    margin: 0 0 1rem 0 !important;
    border: solid 2px #555 !important;
    overflow: hidden !important;
    
    &.border-accent {
        border-color: #dfab2d !important;
    }
}

.player-header-local {
    background: #111 !important;
    color: #fdfde3 !important;
    border-bottom: solid 2px #dfab2d !important;
    padding: 0.5rem 1rem !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    cursor: pointer !important;
    
    h5 {
        margin: 0 !important;
    }
}

.player-header-remote {
    background: #111 !important;
    color: #fdfde3 !important;
    border-bottom: solid 2px #555 !important;
    padding: 0.5rem 1rem !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    cursor: pointer !important;
    
    h5 {
        margin: 0 !important;
    }
}
```

**Alternative**: Entferne die alten Klassen `border-accent`/`border-remote` aus dem JSX und verwende nur die neuen Styles.

---

## Step 4: Reset-Button Position ändern

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Aktuell**: Reset-Button ist neben dem Lance-Header (Zeile ~190-205)

**Neu**: Reset-Button im Player-Header (rechte Seite, neben dem Collapse-Pfeil)

**Fix**:
1. Entferne den Reset-Button aus der Lance-Schleife
2. Füge den Reset-Button im Player-Header hinzu (nur für lokale Spieler)

```tsx
{/* Collapsible Header */}
<div
    className={`p-3 d-flex align-items-center justify-content-between ${isLocalPlayer ? "player-header-local" : "player-header-remote"} cursor-pointer`}
    onClick={this._toggleCollapse}
    style={{ cursor: "pointer" }}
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
```

**Wichtig**: 
- Reset-Button nur für lokale Spieler
- `e.stopPropagation()` verhindert, dass der Klick den Header-Toggle auslöst
- Reset betrifft alle Lanzen des Spielers (nicht nur eine)

---

## Step 5: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - "Spiel verlassen" ist mittig
   - Raumcode wird bei Teilnehmern angezeigt
   - Look hat sich verändert (text-section Stil)
   - Reset-Button ist im Player-Header rechts
