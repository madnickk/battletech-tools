# Multiplayer UI Polish - Implementation Plan

## Issues to Fix

### 1. Room Code wird nicht angezeigt
- **Aktueller Code**: `multiplayer.tsx:263-273` zeigt den Room Code mit "Raumcode: <strong>{roomCode}</strong>"
- **Problem**: Der Raumcode wird nicht angezeigt (User-Bericht)
- **Mögliche Ursache**: Die `roomCode` State-Variable wird nicht aktualisiert, wenn `onRoomCreated` aufgerufen wird (z.B. nach Reconnect)
- **Fix**: Prüfen, ob `roomCode` korrekt gesetzt wird, und sicherstellen, dass der Code im Top-Menu angezeigt wird

### 2. "Spiel verlassen" wird als weiße Schrift angezeigt
- **Aktueller Code**: `multiplayer.tsx:274-281` mit `btn-leave-game` Klasse
- **CSS**: `multiplayer.scss:114-124` definiert `btn-leave-game` als roten Button mit weißem Text
- **Problem**: Die `topmenu` CSS-Regel (`top-menu.scss:33-48`) setzt `color: $primaryBG` (#dfab2d, gelb) für `li span, a`, was möglicherweise den Button überschreibt
- **Fix**: CSS-Spezifität erhöhen oder den Button außerhalb der `li` mit `span`/`a` Selektoren platzieren

### 3. Kopieren-Button hinter Raumcode / Klick auf Raumcode kopiert
- **Aktueller Code**: `multiplayer.tsx:266-272` zeigt einen "Kopieren" Button
- **Problem**: Der Button steht nicht hinter dem Raumcode, und es gibt keine "Code kopiert" Nachricht
- **Option A**: Kopieren-Button hinter den Raumcode verschieben
- **Option B**: Klick auf Raumcode kopiert, mit kurzer "Code kopiert" Nachricht (empfohlen)
- **Fix**: Implementiere Option B - Klick auf Raumcode kopiert, mit Toast-Nachricht

### 4. Look der Multiplayer-Seite orientiert sich an Roster-Seite
- **Aktuelle Seite**: `multiplayer-player-cards` hat eigenen dunklen Stil (#1e1e1e)
- **Referenz-Seite**: Roster-Seite verwendet `text-section` mit `h2` Headers und `#222` Background
- **Fix**: 
  - `multiplayer-player-cards` in `text-section` Stil bringen (oder ähnlich)
  - Player-Headers in `text-section h2` Stil
  - Lance-Headers ebenfalls anpassen

### 5. Karten-Reihenfolge: Eigene Karten immer oben
- **Aktueller Code**: `multiplayer.tsx:304-311` mappt über `this.state.players`
- **Problem**: Die Reihenfolge der Spieler ist nicht garantiert (vom Multiplayer-Manager)
- **Fix**: Sortiere die Spieler so, dass der lokale Spieler immer zuerst kommt

### 6. Reset-Button für Multiplayer-Karten
- **Referenz**: `in-play.tsx:48-73` hat `resetGroup` Methode mit Confirm-Dialog
- **Fix**: 
  - Füge `resetGroup` zu `MultiplayerPlayerCards` hinzu
  - Reset-Button pro Spieler (nur für lokale Spieler)
  - Nach Reset: `_handleSave` aufrufen, um Synchronisation zu triggern

---

## Implementation Plan

### Files to Change

1. **`src/ui/pages/multiplayer.tsx`** - Top-Menu, Sortierung
2. **`src/ui/components/multiplayer-player-cards.tsx`** - Reset-Button, Styling
3. **`src/ui/pages/multiplayer.scss`** - CSS-Fixes
4. **`src/ui/components/multiplayer-player-cards.scss`** (neu) - Oder in multiplayer.scss integrieren

---

## Step 1: Fix Room Code Display

**File**: `src/ui/pages/multiplayer.tsx`

**Problem**: Der Raumcode wird möglicherweise nicht angezeigt, weil `this.state.roomCode` leer ist.

**Debugging**: Prüfe, ob `onRoomCreated` korrekt aufgerufen wird und `roomCode` setzt.

**Fix**: Stelle sicher, dass der Raumcode immer angezeigt wird, wenn `isInGame` true ist. Füge auch ein Fallback hinzu.

```typescript
// In _attachCallbacks und _getOrCreateManager:
onRoomCreated: (roomCode: string) => {
    this.setState({ roomCode });
    // Sicherstellen, dass auch der Manager den Code hat
    if (this._manager && this._manager.roomCode !== roomCode) {
        // Force update
        this.forceUpdate();
    }
}
```

**Top-Menu anpassen** (Zeile 263-273):
```typescript
<li>
    <div 
        className="room-code-inline" 
        onClick={this.handleCopyRoomCode}
        style={{ cursor: 'pointer' }}
        title="Klicken zum Kopieren"
    >
        <span>Raumcode: <strong>{this.state.roomCode || '—'}</strong></span>
        {this.state.copyMessage && (
            <span className="copy-feedback">{this.state.copyMessage}</span>
        )}
    </div>
</li>
```

**State erweitern** (Zeile 324-330):
```typescript
interface IMultiplayerState {
    updated: boolean;
    status: EMultiplayerStatus;
    roomCode: string;
    players: IMultiplayerPlayer[];
    error: string;
    showRules: boolean;
    copyMessage: string; // NEU
}
```

**Copy-Handler** (Zeile 130-134):
```typescript
handleCopyRoomCode = (): void => {
    if (this.state.roomCode) {
        navigator.clipboard.writeText(this.state.roomCode);
        this.setState({ copyMessage: 'Code kopiert!' });
        setTimeout(() => this.setState({ copyMessage: '' }), 2000);
    }
}
```

---

## Step 2: Fix "Spiel verlassen" Button Color

**File**: `src/ui/pages/multiplayer.scss`

**Problem**: Die `.topmenu li a/span` Regel (`top-menu.scss:33-48`) setzt `color: $primaryBG`, was den `.btn-leave-game` überschreibt.

**Fix**: Erhöhe die CSS-Spezifität für `.btn-leave-game`:

```scss
.topmenu .btn-leave-game {
    background: #c00;
    border-color: #c00;
    color: #fff !important;
    
    &:hover {
        background: #a00 !important;
        border-color: #a00 !important;
        color: #fff !important;
    }
}
```

**Wichtig**: `!important` ist hier OK, weil wir eine Bootstrap-Override brauchen.

---

## Step 3: Klick auf Raumcode kopiert

**Bereits in Step 1 implementiert**: `onClick={this.handleCopyRoomCode}` auf dem `room-code-inline` div.

**CSS für Feedback** (in `multiplayer.scss`):
```scss
.room-code-inline {
    // ... bestehende Styles ...
    cursor: pointer;
    
    .copy-feedback {
        margin-left: 0.5rem;
        color: $primaryBG;
        font-weight: bold;
        animation: fadeInOut 2s;
    }
}

@keyframes fadeInOut {
    0% { opacity: 0; }
    20% { opacity: 1; }
    80% { opacity: 1; }
    100% { opacity: 0; }
}
```

---

## Step 4: Multiplayer-Seite an Roster-Look anpassen

**File**: `src/ui/pages/multiplayer.scss`

**Ziel**: Die `multiplayer-player-cards` sollen wie `text-section` aussehen.

**Aktuell** (`multiplayer.scss:59-75`):
```scss
.multiplayer-player-cards {
    background: #1e1e1e;
    color: #fdfde3;
    transition: border-color 0.2s;
    // ...
}
```

**Neu**:
```scss
.multiplayer-player-cards {
    // Verwende text-section Stil
    border-radius: 0.5rem;
    margin: 0 0 1rem 0;
    border: solid 2px $primaryBG;
    background: $textSectionBG;
    color: $textSectionFG;
    overflow: hidden;
    
    .player-header {
        background: $headerFooterBackground;
        color: $headerFontColor;
        border-bottom: solid 2px $primaryBG;
        margin: 0 0 1rem 0;
        padding: 0 1rem 0.125rem 1rem;
        // ... etc.
    }
}
```

**Player-Headers anpassen** (`multiplayer-player-cards.tsx:145-156`):
```tsx
<div
    className={`player-header ${isLocalPlayer ? "player-header-local" : "player-header-remote"}`}
    onClick={this._toggleCollapse}
    style={{ cursor: "pointer" }}
>
    <h2 className="mb-0">
        {player.name}
        {isLocalPlayer && <span className="badge bg-primary ms-2">Du</span>}
        {player.isGM && <span className="badge bg-warning text-dark ms-2">Spielleiter</span>}
    </h2>
    <span className="fs-4">{collapsed ? "\u25B6" : "\u25BC"}</span>
</div>
```

**Lance-Headers anpassen** (`multiplayer-player-cards.tsx:172-186`):
```tsx
<div key={lanceIdx} className="lance-group mb-3">
    <h3 className="text-muted mb-2">{lance.name}</h3>
    {/* ... */}
</div>
```

---

## Step 5: Eigene Karten immer oben

**File**: `src/ui/pages/multiplayer.tsx`

**Aktuell** (Zeile 304-311):
```tsx
{this.state.players.map((player) => (
    <MultiplayerPlayerCards ... />
))}
```

**Neu**:
```tsx
const sortedPlayers = [...this.state.players].sort((a, b) => {
    const aIsLocal = a.peerId === this._manager?.localPeerId;
    const bIsLocal = b.peerId === this._manager?.localPeerId;
    if (aIsLocal && !bIsLocal) return -1;
    if (!aIsLocal && bIsLocal) return 1;
    return 0;
});

{sortedPlayers.map((player) => (
    <MultiplayerPlayerCards ... />
))}
```

---

## Step 6: Reset-Button für Multiplayer-Karten

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**1. Reset-Handler hinzufügen**:
```typescript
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
            this._handleSave(force); // Synchronisiert mit anderen Spielern
        }
    );
}
```

**2. Reset-Button im UI** (nach dem Player-Header, vor den Karten):
```tsx
{isLocalPlayer && (
    <div className="lance-actions">
        <button
            className="btn btn-primary btn-sm"
            onClick={() => this._handleReset(force)}
            title="Alle Mechs dieser Lanze zurücksetzen"
        >
            <FiRefreshCcw />&nbsp;Reset
        </button>
    </div>
)}
```

**Wichtig**: 
- Reset nur für lokale Spieler (`isLocalPlayer === true`)
- Pro Lance ein Reset-Button
- Nach Reset: `_handleSave` triggert Sync

**3. Import**:
```typescript
import { FiRefreshCcw } from "react-icons/fi";
```

---

## Step 7: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - Room Code wird angezeigt
   - "Spiel verlassen" ist rot
   - Klick auf Raumcode kopiert + "Code kopiert" Feedback
   - Karten des lokalen Spielers sind oben
   - Reset-Button funktioniert und synchronisiert
3. Visueller Vergleich mit Roster-Seite
