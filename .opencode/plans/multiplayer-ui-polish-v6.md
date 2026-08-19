# Multiplayer UI Polish v6 - Implementation Plan

## Issues to Fix

### 1. Lobby zeigt falschen Namen
- **Aktuell**: `<strong>{lance.name}</strong>` zeigt den Lance-Namen
- **Problem**: Der Name ist "1 Units" statt dem Custom-Namen "Dennis Kell Hounds"
- **Root Cause**: Möglicherweise wird der Custom-Name nicht korrekt aus `force.customName` extrahiert
- **Fix**: Den Custom-Namen aus `lance.asForce?.customName` holen, falls vorhanden

### 2. Legend zeigt "1 Units" statt Custom-Name
- **Aktuell**: `<legend>{lance.name}</legend>` zeigt den Lance-Namen
- **Problem**: Soll "Dennis Kell Hounds" zeigen
- **Fix**: Den Custom-Namen aus `lance.asForce?.customName` holen

### Neues Feature: Lance Status anzeigen
- **Gewünscht**: "Lance Status: 10/15" (Gesamt-Punkte ohne Wrecked / Gesamt-Punkte)
- **Beispiel**: 2 Mechs mit 10 und 5 PV = 15 Gesamt-Punkte. Wenn ein Mech zerstört wird (Wrecked), wird der PV abgezogen: 10/15
- **Anzeige**: In dem Block mit `class="lance-info"` neben dem Lance-Namen

---

## Analyse

### Lobby (selected-lance-item):
- Zeile 363-386 zeigt `<strong>{lance.name}</strong>` und andere Infos
- Der Name sollte aus `lance.asForce?.customName` oder `lance.name` kommen
- Status sollte aus den Mechs der Force berechnet werden

### Player Cards (legend):
- Zeile 228 zeigt `<legend>{lance.name}</legend>`
- Der Name sollte aus `lance.asForce?.customName` oder `lance.name` kommen
- Status sollte aus den Mechs der Force berechnet werden

### Berechnung des Lance Status:
- **Gesamt-Punkte**: Summe aller `currentPoints` der Mechs in der Force
- **Aktive Punkte**: Summe aller `currentPoints` der Mechs, die NICHT wrecked sind (`!unit.isWrecked()`)
- **Format**: "10/15" (Aktive/Gesamt)

---

## Implementation Plan

### File Changes

1. **`src/ui/components/multiplayer-lobby.tsx`** - Custom-Name und Lance Status
2. **`src/ui/components/multiplayer-player-cards.tsx`** - Custom-Name und Lance Status

---

## Step 1: Helper-Funktion für Lance Status

**Datei**: Beide Komponenten oder eine Utility-Datei

**Funktion**: Berechnet aktive und Gesamt-Punkte

```typescript
function getLanceStatus(force: AlphaStrikeForce): { active: number, total: number } {
    let active = 0;
    let total = 0;
    
    for (const group of force.groups) {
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

---

## Step 2: Lobby Custom-Name und Status

**Datei**: `src/ui/components/multiplayer-lobby.tsx`

**Änderung**: In der `selected-lance-item` Anzeige:
1. Custom-Name aus `lance.asForce?.customName` holen
2. Lance Status berechnen und anzeigen

```tsx
// VORHER:
<strong>{lance.name}</strong>
{lance.asForce && (
    <small className="ms-2">
        {asUnitCount} Units{totalPoints > 0 ? `, ${totalPoints} pts` : ""}
    </small>
)}

// NACHHER:
<strong>{lance.asForce?.customName || lance.name}</strong>
{lance.asForce && (
    <small className="ms-2">
        {asUnitCount} Units, {activePoints}/{totalPoints} pts
    </small>
)}
```

**Vollständige Logik**:
```tsx
{this.state.selectedLances.map((lance, idx) => {
    const asUnitCount = lance.asForce
        ? lance.asForce.groups.reduce((s, g) => s + (g.members?.length || 0), 0)
        : 0;
    const cbtUnitCount = lance.cbtForce
        ? lance.cbtForce.groups.reduce((s, g) => s + g.units.length, 0)
        : 0;
    
    let activePoints = 0;
    let totalPoints = 0;
    if (lance.asForce) {
        const f = new AlphaStrikeForce(lance.asForce);
        for (const group of f.groups) {
            for (const unit of group.members) {
                totalPoints += unit.currentPoints;
                if (!unit.isWrecked()) {
                    activePoints += unit.currentPoints;
                }
            }
        }
    }
    
    const lanceName = lance.asForce?.customName || lance.name;
    
    return (
        <div key={idx} className="selected-lance-item d-flex align-items-center justify-content-between p-2 mt-1 mb-2 border rounded">
            <span>
                <strong>{lanceName}</strong>
                {lance.asForce && (
                    <small className="ms-2">
                        {asUnitCount} Units, {activePoints}/{totalPoints} pts
                    </small>
                )}
                {lance.cbtForce && (
                    <small className="ms-2">
                        {cbtUnitCount} Mechs
                    </small>
                )}
                {lance.cbtForce && <span className="badge bg-info text-dark ms-1">CBT</span>}
                {lance.asForce && <span className="badge bg-success ms-1">AS</span>}
            </span>
            <button
                className="btn btn-sm btn-outline-danger"
                onClick={() => this.handleRemoveLance(idx)}
            >
                Entfernen
            </button>
        </div>
    );
})}
```

---

## Step 3: Player Cards Custom-Name und Status

**Datei**: `src/ui/components/multiplayer-player-cards.tsx`

**Änderung**: In der `legend` und im `lance-info` Block:
1. Custom-Name aus `lance.asForce?.customName` holen
2. Lance Status berechnen und anzeigen

```tsx
// VORHER:
<fieldset key={lanceIdx} className="fieldset">
    <legend>{lance.name}</legend>
    {this.renderASForceGroups(force, lanceKey, isLocalPlayer, appGlobals)}
</fieldset>

// NACHHER:
{(() => {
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
    
    const lanceName = lance.asForce?.customName || lance.name;
    
    return (
        <fieldset key={lanceIdx} className="fieldset">
            <legend>{lanceName}</legend>
            <small className="lance-info d-block mb-1">
                Lance Status: {activePoints}/{totalPoints}
            </small>
            {this.renderASForceGroups(force, lanceKey, isLocalPlayer, appGlobals)}
        </fieldset>
    );
})()}
```

---

## Step 4: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - Lobby zeigt Custom-Namen statt "1 Units"
   - Legend zeigt Custom-Namen statt "1 Units"
   - Lance Status zeigt aktive/gesamt Punkte
   - Wenn ein Mech zerstört wird, sinkt der aktive Wert
