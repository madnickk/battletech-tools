# Fix: Heat Scale & Armor/Structure Visual Sync in Multiplayer

## Problem

**Critical Hits funktionieren**: Engine, Fire Controller etc. werden rot markiert und die Werte aktualisieren sich bei allen Spielern.

**Heat Scale funktioniert NICHT**: Wenn ein Spieler auf Heat klickt, ändert sich lokal die Farbe (grün/gelb/orange/rot). Die Werte (Damage, MV, TMM) ändern sich bei allen Spielern. Aber die visuelle Markierung (aktiver Heat-Wert) wird NICHT an andere Spieler übertragen.

**Armor/Structure funktioniert NICHT**: Wenn ein Spieler auf Armor/Structure Circles klickt, werden sie lokal rot gefüllt. Die Werte ändern sich bei allen Spielern. Aber die gefüllten Circles sind nicht für andere Spieler sichtbar.

## Root Cause

Die SVG-Komponente rendert:
- **Heat Scale**: Basierend auf `this.props.asUnit.currentHeat` (z.B. `currentHeat === 0` → grün)
- **Armor/Structure Dots**: Basierend auf `this.props.asUnit.currentArmor[currentCount]` und `this.props.asUnit.currentStructure[currentCount]`
- **Critical Hits**: Basierend auf `this.props.asUnit.engineHits`, `fireControlHits`, etc.

Alle diese Daten werden aus `this.props.asUnit` gelesen. Wenn die Daten sich ändern, muss die SVG-Komponente re-rendern.

**Warum Critical Hits funktionieren, aber Heat/Armor/Structure nicht:**

Der `_getForce` Cache in `MultiplayerPlayerCards` erstellt einen neuen Force, wenn der Timestamp sich ändert. Das passiert, wenn `_handleSave` aufgerufen wird. Aber der Cache-Check vergleicht `newTimestamp <= cachedTimestamp`. Wenn der Timestamp gleich ist, wird der gecachte Force zurückgegeben.

Das Problem ist: Wenn ein Spieler lokal auf Heat/Armor/Structure klickt, wird `_handleSave` aufgerufen. Das exportiert die Force mit `lastUpdated: new Date()`. Das wird in `_localForceExports` gespeichert und via `schedulePlayStateUpdate` gesendet. Dann wird `this.forceUpdate()` aufgerufen.

Aber der `asForceExport` in den Player-Props ist der ALTE Export (vom letzten Broadcast). Der neue Export ist in `_localForceExports`. Also wird der `localExport` verwendet. Ein neuer Force wird erstellt. Die Unit-Objekte sind neue Referenzen.

Das sollte funktionieren. Aber der User sagt, dass es nicht funktioniert.

**Das eigentliche Problem:**

Die SVG-Komponente rendert die Heat-Skala basierend auf `this.props.asUnit.currentHeat`. Aber `currentHeat` wird nicht korrekt synchronisiert. Die Werte (Damage, MV, TMM) ändern sich, weil `calcCurrentValues()` die `currentMove` Werte basierend auf `currentHeat` berechnet. Aber die visuelle Markierung (grüne Farbe) wird nicht synchronisiert, weil `currentHeat` nicht korrekt importiert wird.

**Lösung:**

Das Problem ist, dass die SVG-Komponente die Daten aus `this.props.asUnit` liest, aber `this.props.asUnit` sich nicht ändert, wenn die Daten synchronisiert werden. Die Daten werden korrekt exportiert und importiert, aber die SVG-Komponente re-rendert nicht korrekt.

Der `_forceRender()` Helper wurde hinzugefügt, um ein Re-Render zu erzwingen. Aber das Problem ist, dass die SVG-Komponente die Daten aus `this.props.asUnit` liest, und `this.props.asUnit` ist das gleiche Objekt (gleiche Referenz), wenn der Force nicht neu erstellt wird.

**Das eigentliche Problem ist der Cache-Check in `_getForce`:**

```typescript
if (cached && newTimestamp <= cachedTimestamp) {
    return cached;
}
```

Wenn der `cachedTimestamp` gleich dem `newTimestamp` ist, wird der gecachte Force zurückgegeben. Das bedeutet, dass die Unit-Objekte die gleichen sind (gleiche Referenz). React vergleicht die Props shallow. Wenn `asUnit` das gleiche Objekt ist (gleiche Referenz), dann re-rendert React nicht.

Aber `_getForce` erstellt einen neuen Force mit neuen Unit-Objekten. Also sollte `asUnit` eine neue Referenz sein.

**Das Problem ist, dass der `localExport` gelöscht wird, nachdem der Force erstellt wurde:**

```typescript
if (localExport) {
    this._localForceExports.delete(lanceKey);
}
```

Das bedeutet, dass beim nächsten Re-Render der `localExport` nicht mehr da ist. Und der `asForceExport` aus den Player-Props ist immer noch der alte. Also wird der gecachte Force zurückgegeben.

**Die Lösung:**

Den `localExport` NICHT löschen, bis der Broadcast kommt und den `asForceExport` in den Player-Props aktualisiert. Dann wird der `localExport` gelöscht.

Oder: Den `localExport` immer verwenden, wenn er neuer ist als der `asForceExport` aus den Player-Props.

## Solution

1. **`_getForce` Cache-Logik anpassen**: Den `localExport` nicht sofort löschen, sondern erst, wenn der `asForceExport` aus den Player-Props den gleichen oder neueren Timestamp hat.

2. **SVG-Komponente Re-Render erzwingen**: Wenn `asUnit` sich ändert (neue Referenz), soll React die SVG-Komponente re-rendern. Das passiert automatisch, wenn `asUnit` eine neue Referenz ist.

3. **Testen**: Mit zwei Browser-Fenstern testen, ob Heat/Armor/Structure korrekt synchronisiert werden.

## Files to Change

### 1. `src/ui/components/multiplayer-player-cards.tsx`

**`_getForce` Cache-Logik anpassen** (line ~26-51):

```typescript
private _getForce(lanceKey: string, asForceExport: IASForceExport, isLocalPlayer: boolean): AlphaStrikeForce {
    const localExport = isLocalPlayer ? this._localForceExports.get(lanceKey) : undefined;
    const effectiveExport = localExport &&
        new Date(localExport.lastUpdated).getTime() > new Date(asForceExport.lastUpdated || 0).getTime()
        ? localExport : asForceExport;

    const cached = this._forces.get(lanceKey);
    const cachedTimestamp = this._forceLastUpdated.get(lanceKey) || 0;
    const newTimestamp = effectiveExport.lastUpdated
        ? new Date(effectiveExport.lastUpdated).getTime()
        : 0;

    if (cached && newTimestamp <= cachedTimestamp) {
        return cached;
    }

    const force = new AlphaStrikeForce(effectiveExport);
    this._forces.set(lanceKey, force);
    this._forceLastUpdated.set(lanceKey, newTimestamp || Date.now());

    // Nur löschen, wenn der asForceExport den gleichen oder neueren Timestamp hat
    if (localExport && new Date(asForceExport.lastUpdated || 0).getTime() >= new Date(localExport.lastUpdated).getTime()) {
        this._localForceExports.delete(lanceKey);
    }

    return force;
}
```

Das stellt sicher, dass der `localExport` verwendet wird, bis der Broadcast kommt und den `asForceExport` in den Player-Props aktualisiert.

## Verification

1. `npm run build` ausführen, um sicherzustellen, dass keine TypeScript-Fehler auftreten
2. Mit zwei Browser-Fenstern testen:
   - Heat Scale klicken → visuelle Markierung (grün/gelb/orange/rot) wird bei allen Spielern synchronisiert
   - Armor/Structure Circles klicken → gefüllte Circles werden bei allen Spielern synchronisiert
   - Critical Hits klicken → funktioniert wie bisher
