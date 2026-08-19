# Multiplayer UI Polish v3 - Implementation Plan

## Issues to Fix

### 1. "Spiel verlassen" Button Position
- **Aktuell**: In einer eigenen Zeile unter dem Top-Menu (text-center)
- **Gewünscht**: Wieder oben im Header, rechts, vertikal zentriert
- **Fix**: Zurück ins Top-Menu mit `ms-auto` Klasse und `align-items: center`

### 2. PlayerCards haben keine Umrandung mehr
- **Aktuell**: Bootstrap `border rounded` wurde entfernt
- **Problem**: Die Cards haben keine sichtbare Umrandung
- **Mögliche Ursache**: Die `!important` Border-Styles werden möglicherweise nicht angewendet
- **Fix**: Bootstrap-Klassen wieder hinzufügen ODER Inline-Styles verwenden

### 3. Schrift ist dunkel auf hell
- **Aktuell**: Lance-Header `<h6 className="text-muted">` ist dunkel auf hellem Hintergrund
- **Problem**: Die Text-Farbe ist nicht an das dunkle Theme angepasst
- **Fix**: Eigene CSS-Klasse für Lance-Header mit heller Farbe

### 4. Lanze-Name wird mit dunkler Schrift angezeigt
- **Aktuell**: `<h6 className="text-muted">` ist grau/dunkel
- **Fix**: Klasse `text-muted` entfernen und eigene Farbe setzen

### 5. 1:1 wie Roster-Seite `text-section`
- **Aktuell**: Eigene Styles für PlayerCards
- **Gewünscht**: Soll aussehen wie die Roster-Seite mit `text-section`
- **Roster-Stil** (`index.scss:506-527`):
  ```scss
  .text-section {
      border-radius: .5rem;
      margin: 0 0 1rem 0;
      border: solid 2px $primaryBG;
      background: $textSectionBG;
      color: $textSectionFG;
      h2 {
          background: $headerFooterBackground;
          color: $headerFontColor;
          border-top-right-radius: .5rem;
          border-top-left-radius: .5rem;
          border-bottom: solid 2px $primaryBG;
          margin: 0 0 1rem 0;
          padding: 0 1rem .125rem 1rem;
      }
      .section-content {
          padding: 0 .5rem;
      }
  }
  ```
- **Fix**: Verwende `text-section` Klasse direkt ODER kopiere die Styles

---

## Implementation Plan

### File Changes

1. **`src/ui/pages/multiplayer.tsx`** - Verlassen-Button zurück in Top-Menu
2. **`src/ui/components/multiplayer-player-cards.tsx`** - Bootstrap-Klassen, Text-Farben
3. **`src/ui/pages/multiplayer.scss`** - Komplett überarbeiten für 1:1 Roster-Stil

---

## Step 1: "Spiel verlassen" Button zurück in Top-Menu

**File**: `src/ui/pages/multiplayer.tsx`

**Änderung**: Entferne den separaten `<div>` und füge den Button zurück ins `<ul className="main-menu">` ein.

```tsx
{isInGame && (
    <header className="topmenu">
        <ul className="main-menu">
            {/* ... andere Buttons ... */}
            <li>
                <div className="room-code-inline" onClick={...}>
                    {/* ... */}
                </div>
            </li>
            <li className="ms-auto d-flex align-items-center">
                <button
                    className="btn btn-sm btn-leave-game"
                    onClick={this.handleDisconnect}
                    style={{ 
                        background: "#c00",
                        borderColor: "#c00",
                        color: "#fff",
                    }}
                >
                    Spiel verlassen
                </button>
            </li>
        </ul>
    </header>
)}
```

**Wichtig**: `ms-auto` für rechts, `d-flex align-items-center` für vertikale Zentrierung.

---

## Step 2: PlayerCards Umrandung wiederherstellen

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Option A: Bootstrap-Klassen wieder hinzufügen**
```tsx
<div className={`multiplayer-player-cards mb-4 border rounded ${isLocalPlayer ? "border-accent" : "border-remote"}`}>
```

**Option B: Inline-Styles verwenden**
```tsx
<div 
    className={`multiplayer-player-cards mb-4 ${isLocalPlayer ? "border-accent" : "border-remote"}`}
    style={{ 
        border: `solid 2px ${isLocalPlayer ? '#dfab2d' : '#555'}`,
        borderRadius: '0.5rem',
    }}
>
```

**Empfohlen**: Option B mit Inline-Styles, um sicherzustellen, dass die Border sichtbar ist.

---

## Step 3: Schrift-Farben für dunkles Theme

**File**: `src/ui/components/multiplayer-player-cards.tsx`

**Änderungen**:
1. `<h6 className="text-muted">` → `<h6 className="lance-name">` mit eigener Farbe
2. `<p className="text-muted">` → `<p className="lance-info">` mit eigener Farbe
3. Bootstrap-Klassen entfernen, die helle Farben erzwingen

```tsx
<h6 className="lance-name mb-2">{lance.name}</h6>

<small className="lance-info">
    CBT: {lance.cbtForce.groups.length} Gruppe(n), ...
</small>
```

---

## Step 4: 1:1 Roster-Stil in SCSS

**File**: `src/ui/pages/multiplayer.scss`

**Komplett überarbeiten**:

```scss
@use "../../common.scss" as *;

.multiplayer-player-cards {
    // Verwende text-section Stil
    border-radius: 0.5rem !important;
    margin: 0 0 1rem 0 !important;
    border: solid 2px $primaryBG !important;
    background: $textSectionBG !important;
    color: $textSectionFG !important;
    overflow: hidden !important;

    &.border-remote {
        border-color: #555 !important;
    }

    .lance-name {
        color: $textSectionFG !important;
        margin: 0 0 0.5rem 0 !important;
        padding: 0.5rem 1rem !important;
        background: $headerFooterBackground !important;
        border-bottom: solid 2px $primaryBG !important;
        border-radius: 0 !important;
    }

    .lance-info {
        color: $desaturatedFontColor !important;
    }

    h5 {
        margin: 0 !important;
    }
}

.player-header-local {
    background: $headerFooterBackground !important;
    color: $headerFontColor !important;
    border-bottom: solid 2px $primaryBG !important;
    padding: 0 1rem 0.125rem 1rem !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    cursor: pointer !important;
}

.player-header-remote {
    background: $headerFooterBackground !important;
    color: $headerFontColor !important;
    border-bottom: solid 2px #555 !important;
    padding: 0 1rem 0.125rem 1rem !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    cursor: pointer !important;
}
```

---

## Step 5: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - "Spiel verlassen" ist oben rechts, vertikal zentriert
   - PlayerCards haben sichtbare Umrandung
   - Lanze-Namen sind hell auf dunkel
   - Look ist 1:1 wie Roster-Seite
