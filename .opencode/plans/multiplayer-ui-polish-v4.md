# Multiplayer UI Polish v4 - Implementation Plan

## Issues to Fix

### 1. Karten anderer Spieler sollen im Roster-Look sein
- **Aktuell**: `border-remote` hat `border-color: #555` (grau)
- **Problem**: Remote-Karten sehen anders aus als lokale
- **Fix**: Beide Karten sollen `text-section` Stil haben, aber mit unterschiedlichen Akzentfarben
- **Alternative**: Beide Karten bekommen den gelben Border (#dfab2d), aber unterschiedliche Header

### 2. Header soll wie `<h2>` in `text-section` sein
- **Aktuell**: Player-Header hat eigenen Stil
- **Gewünscht**: Genau wie `text-section h2`:
  - `background: $headerFooterBackground` (#111)
  - `color: $headerFontColor` (#fff) - weiß auf schwarz
  - `border-bottom: solid 2px $primaryBG` (#dfab2d)
  - `padding: 0 1rem .125rem 1rem`
- **Wichtig**: Für lokale Spieler: gelbe Border, für remote: graue Border

### 3. Lanze wie `<fieldset>` mit `<legend>` anzeigen
- **Aktuell**: `<h6 className="lance-name mb-2">{lance.name}</h6>`
- **Gewünscht**: `<fieldset className="fieldset"><legend>LanceGroup #1</legend>`
- **Roster-Stil** (`index.scss:211`):
  ```scss
  .fieldset {
      border: solid 2px $secondaryBG;
      border-radius: .5rem;
      margin: 0 0 1rem 0;
      padding: 0 1rem 1rem 1rem;
      legend {
          background: $secondaryBG;
          color: $secondaryTextColor;
          padding: 0 .5rem;
          margin: 0 0 0 .5rem;
          border-radius: .25rem;
          font-size: .9rem;
      }
  }
  ```

### 4. CBT-Info entfernen
- **Aktuell**: `<small className="lance-info">CBT: ...</small>`
- **Gewünscht**: Komplett entfernen
- **Fix**: Block entfernen

### 5. Multiplayer Lobby: Lanze-Name anzeigen
- **Aktuell**: `<strong>{lance.name}</strong>` zeigt den Standard-Namen
- **Problem**: Wenn der User einen Custom-Namen ("Custom Lance Name") eingegeben hat, soll dieser angezeigt werden
- **Aktuell**: `lance.name` ist bereits `force.customName || _getForceDefaultName(force)` (siehe multiplayer-lobby.tsx:22)
- **Fix**: Bereits korrekt - `lance.name` enthält den Custom-Namen
- **Verifikation**: Prüfen, ob der Name korrekt angezeigt wird

---

## Implementation Plan

### File Changes

1. **`src/ui/components/multiplayer-player-cards.tsx`** - fieldset/legend Struktur
2. **`src/ui/pages/multiplayer.scss`** - Header-Styles, fieldset-Styles

---

## Step 1: Karten anderer Spieler im Roster-Look

**File**: `src/ui/pages/multiplayer.scss`

**Fix**: `border-remote` soll auch gelben Border haben, aber grauen Header-Border:

```scss
.multiplayer-player-cards {
    // ... bestehende Styles ...
    
    &.border-remote {
        border-color: #dfab2d !important; // Gleiche Border-Farbe wie lokale
    }
}
```

**Alternative**: Unterschiedliche Border-Farben beibehalten, aber beide Karten im `text-section` Stil:
```scss
&.border-accent {
    border-color: #dfab2d !important;
}

&.border-remote {
    border-color: #888 !important; // Helleres Grau statt #555
}
```

**Empfohlen**: Beide Karten bekommen gelben Border (#dfab2d), aber unterschiedliche Header-Borders.

---

## Step 2: Player-Header wie `<h2>` in `text-section`

**File**: `src/ui/pages/multiplayer.scss`

**Fix**: Player-Header soll genau wie `text-section h2` gestylt sein:

```scss
.player-header-local {
    background: $headerFooterBackground !important;  // #111
    color: $headerFontColor !important;  // #fff - weiß
    border-bottom: solid 2px $primaryBG !important;  // #dfab2d
    padding: 0 1rem 0.125rem 1rem !important;
    border-top-right-radius: .5rem !important;
    border-top-left-radius: .5rem !important;
    margin: 0 0 1rem 0 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    cursor: pointer !important;
    
    h5 {
        margin: 0 !important;
        color: $headerFontColor !important;
    }
}

.player-header-remote {
    background: $headerFooterBackground !important;
    color: $headerFontColor !important;
    border-bottom: solid 2px #555 !important;  // Grau für remote
    // ... rest gleich
}
```

---

## Step 3: Lanze wie `<fieldset>` mit `<legend>`

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Änderung**: HTML-Struktur von `<h6>` auf `<fieldset><legend>` umstellen:

```tsx
// VORHER:
<div key={lanceIdx} className="mb-3">
    <h6 className="lance-name mb-2">{lance.name}</h6>
    {this.renderASForceGroups(force, lanceKey, isLocalPlayer, appGlobals)}
    {/* ... */}
</div>

// NACHHER:
<fieldset key={lanceIdx} className="fieldset">
    <legend>{lance.name}</legend>
    {this.renderASForceGroups(force, lanceKey, isLocalPlayer, appGlobals)}
    {/* ... */}
</fieldset>
```

**Wichtig**: `key` muss auf das `<fieldset>` verschoben werden, und `mb-3` wird durch `.fieldset` margin ersetzt.

---

## Step 4: CBT-Info entfernen

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Änderung**: Den ganzen Block entfernen:

```tsx
// ENTFERNEN:
{lance.cbtForce && (
    <div className="mt-2">
        <small className="lance-info">
            CBT: {lance.cbtForce.groups.length} Gruppe(n), ...
        </small>
    </div>
)}
```

---

## Step 5: fieldset/legend Styles

**File**: `src/ui/pages/multiplayer.scss`

**Fix**: Stelle sicher, dass `.fieldset` korrekt gestylt ist (entweder von index.scss geerbt oder lokal):

```scss
.multiplayer-player-cards {
    .fieldset {
        border: solid 2px $secondaryBG !important;  // #725616
        border-radius: .5rem !important;
        margin: 0 0 1rem 0 !important;
        padding: 0 1rem 1rem 1rem !important;
        
        legend {
            background: $secondaryBG !important;
            color: $secondaryTextColor !important;  // #333
            padding: 0 .5rem !important;
            margin: 0 0 0 .5rem !important;
            border-radius: .25rem !important;
            font-size: .9rem !important;
        }
    }
}
```

**Hinweis**: Die `.fieldset` Klasse wird bereits in `index.scss:211` definiert. Wir müssen sicherstellen, dass sie innerhalb von `.multiplayer-player-cards` korrekt angewendet wird.

---

## Step 6: Lance-Name alte Styles entfernen

**File**: `src/ui/pages/multiplayer.scss`

**Fix**: Die alten `.lance-name` Styles entfernen, da `<legend>` jetzt verwendet wird:

```scss
.multiplayer-player-cards {
    // ENTFERNEN:
    // .lance-name { ... }
    // .lance-info { ... }
    
    // HINZUFÜGEN:
    .fieldset {
        // ... siehe Step 5
    }
}
```

---

## Step 7: Verifikation Lobby-Namen

**File**: `src/ui/components/multiplayer-lobby.tsx`

**Aktuell** (Zeile 365): `<strong>{lance.name}</strong>`

**Prüfen**: `lance.name` wird bereits aus `force.customName || _getForceDefaultName(force)` generiert (Zeile 22). Wenn der User einen Custom-Namen eingegeben hat, wird dieser angezeigt.

**Falls der Name nicht angezeigt wird**: Möglicherweise wird `lance.name` nicht korrekt gesetzt. Prüfen, ob `force.customName` korrekt gespeichert wird.

**Fix (falls nötig)**: Sicherstellen, dass der Custom-Name aus dem `<input>` "Custom Lance Name" korrekt in `force.customName` gespeichert wird.

---

## Step 8: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - Beide Spieler-Karten haben den gleichen Look
   - Header ist weiß auf schwarz mit gelbem Border
   - Lanzen werden als fieldset/legend angezeigt
   - CBT-Info ist weg
   - Lobby zeigt Custom-Namen an
