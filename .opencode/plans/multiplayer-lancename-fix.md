# Multiplayer LanceName Fix - Implementation Plan

## Issues to Fix

### 1. Lobby zeigt "1 Units" statt Custom-Namen
- **Aktuell**: `<strong>{lanceName}</strong>` wo `lanceName = lance.asForce?.customName || lance.name`
- **Problem**: Der Custom-Name wird nicht korrekt aus `force.customName` extrahiert
- **Mögliche Ursachen**:
  - `force.customName` wird beim Export nicht korrekt gespeichert
  - Die `customName` Property ist nicht in der Export-Schnittstelle
  - Der Custom-Name wird beim Speichern der Force nicht übernommen

### 2. Player Cards Legend zeigt "1 Units" statt Custom-Namen
- **Aktuell**: `<legend>{lanceName}</legend>` wo `lanceName = lance.asForce?.customName || lance.name`
- **Problem**: Wie oben - der Custom-Name wird nicht korrekt extrahiert

### 3. Überflüssiger Block in Player Cards
- **Aktuell**: Es gibt möglicherweise einen Block `<small class="lance-info d-block mb-1">Lance: Dennis Kell Hounds</small>`
- **Problem**: Soll entfernt werden, da der Name bereits in der Legend steht

---

## Analyse

### Aktueller Stand:
1. **`IASForceExport` und `ICBTForceExport`** haben bereits `customName?: string` Property
2. **`export()` und `import()` Methoden** wurden bereits aktualisiert, um `customName` zu exportieren/importieren
3. **`multiplayer-manager.ts`** extrahiert bereits Custom-Name aus `asForce.customName`
4. **`multiplayer-lobby.tsx`** und **`multiplayer-player-cards.tsx`** verwenden bereits `lance.asForce?.customName || lance.name`

### Mögliche Probleme:
1. **Der Custom-Name wird nicht gespeichert**: `_CurrentForceList.tsx` muss `force.customName` korrekt aktualisieren
2. **Der Custom-Name wird nicht exportiert**: Möglicherweise wird `force.export()` aufgerufen, bevor `customName` gesetzt wurde
3. **Timing-Problem**: Der Custom-Name wird gesetzt, aber die Force wird exportiert, bevor die State-Updates durch sind

---

## Implementation Plan

### File Changes

1. **`src/ui/pages/alpha-strike/roster/_CurrentForceList.tsx`** - Sicherstellen, dass Custom-Name gespeichert wird
2. **`src/ui/pages/alpha-strike/roster/in-play.tsx`** - Prüfen, ob Custom-Name beim In-Play-Modus gespeichert wird
3. **`src/ui/components/multiplayer-lobby.tsx`** - Sicherstellen, dass Custom-Name korrekt extrahiert wird
4. **`src/ui/components/multiplayer-player-cards.tsx`** - Sicherstellen, dass Custom-Name korrekt extrahiert wird

---

## Step 1: Custom-Name Speicherung prüfen

**Datei**: `src/ui/pages/alpha-strike/roster/_CurrentForceList.tsx`

**Prüfen**: 
- Zeile 188: `value={asGroup.customName}`
- Zeile 187: `onChange={(event) => this.renameGroup(event.currentTarget.value, asGroupIndex)}`

**Methode `renameGroup`** muss `asGroup.customName` aktualisieren. Lass mich die Methode finden.

**Datei**: `src/ui/pages/alpha-strike/roster/_CurrentForceList.tsx`

**Methode**: `renameGroup` (wahrscheinlich Zeile ~50-60)

```typescript
renameGroup = (newName: string, groupIndex: number) => {
    // ... code ...
    asGroup.customName = newName;
    // ... save force ...
}
```

**Fix**: Sicherstellen, dass `asGroup.customName` korrekt gesetzt wird.

---

## Step 2: Custom-Name beim In-Play-Modus prüfen

**Datei**: `src/ui/pages/alpha-strike/roster/in-play.tsx`

**Prüfen**: 
- Ob der Custom-Name beim In-Play-Modus angezeigt wird
- Ob der Custom-Name beim Speichern übernommen wird

**Falls nötig**: Custom-Name Input-Feld hinzufügen oder bestehendes verwenden.

---

## Step 3: Lobby Custom-Name korrekt extrahieren

**Datei**: `src/ui/components/multiplayer-lobby.tsx`

**Prüfen**: Zeile 371: `const lanceName = lance.asForce?.customName || lance.name;`

**Falls Custom-Name nicht funktioniert**: 
- Prüfen, ob `force.customName` beim Export gespeichert wird
- Prüfen, ob `force.export()` den Custom-Name enthält

**Test**: 
```typescript
console.log('Force customName:', force.customName);
console.log('Export customName:', force.export().customName);
```

---

## Step 4: Player Cards Custom-Name korrekt extrahieren

**Datei**: `src/ui/components/multiplayer-player-cards.tsx`

**Prüfen**: Zeile 237: `const lanceName = lance.asForce?.customName || lance.name;`

**Falls Custom-Name nicht funktioniert**: 
- Prüfen, ob `force.export().customName` den korrekten Wert hat
- Prüfen, ob `force.import()` den Custom-Name korrekt lädt

---

## Step 5: Überflüssigen Block entfernen

**Datei**: `src/ui/components/multiplayer-player-cards.tsx`

**Prüfen**: Es gibt möglicherweise einen Block `<small class="lance-info d-block mb-1">Lance: Dennis Kell Hounds</small>`

**Falls vorhanden**: Entfernen.

**Suche nach**:
```typescript
{lance.asForce?.customName && (
    <small className="lance-info d-block mb-1">
        Lance: {lance.asForce.customName}
    </small>
)}
```

---

## Step 6: Debug-Logging hinzufügen

**Datei**: `src/ui/components/multiplayer-lobby.tsx` und `multiplayer-player-cards.tsx`

**Temporär**: Logging hinzufügen, um zu sehen, was passiert:

```typescript
console.log('Lance:', lance);
console.log('asForce:', lance.asForce);
console.log('customName:', lance.asForce?.customName);
console.log('lanceName:', lanceName);
```

**Test**: 
1. Custom-Name eingeben
2. Zur Lobby gehen
3. Console prüfen
4. Wenn Custom-Name undefined ist, ist das Problem beim Speichern
5. Wenn Custom-Name korrekt ist, aber lanceName falsch, ist das Problem beim Anzeigen

---

## Step 7: Build & Test

1. `npm run build` ausführen
2. Mit zwei Browser-Fenstern testen:
   - Custom-Name eingeben
   - Zur Lobby gehen
   - Custom-Name wird angezeigt
   - Multiplayer-Spiel starten
   - Legend zeigt Custom-Namen
   - Überflüssiger Block ist weg
