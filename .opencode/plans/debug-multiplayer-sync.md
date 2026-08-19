# Debug & Fix: Heat/Armor/Structure Visual Sync in Multiplayer

## Problem

**Critical Hits funktionieren** (Engine, Fire Controller etc. werden rot markiert bei allen Spielern).

**Heat, Armor, Structure funktionieren NICHT** (die visuellen Markierungen werden nur dem bearbeitenden Spieler angezeigt, nicht den anderen Spielern).

**Wichtig**: Die berechneten Werte (Damage, MV, TMM) ändern sich bei allen Spielern korrekt. Nur die visuellen Markierungen (grüne/gelbe/orange/rote Boxes für Heat, gefüllte Circles für Armor/Structure) werden nicht synchronisiert.

## Hypothesen (in Reihenfolge der Wahrscheinlichkeit)

### Hypothese 1: Der `_getForce` Cache verhindert die Aktualisierung der Unit-Referenzen
- Wenn der Cache den alten Force zurückgibt (gleiche Referenz), bekommt die SVG die gleichen Unit-Objekte
- React class components re-rendern zwar bei `setState`, aber die `asUnit` Prop hat die gleiche Referenz
- Möglicherweise sieht React die gleichen Props und optimiert das Rendering weg

### Hypothese 2: Die `force.export()` Methode exportiert nicht alle In-Play-Variablen korrekt
- Möglicherweise werden `currentHeat` und `currentArmor` korrekt exportiert, aber das Empfangen funktioniert nicht

### Hypothese 3: Das `_renderTick` State wird nicht korrekt propagiert
- Der `_forceRender()` wurde hinzugefügt, aber möglicherweise wird der State nicht korrekt an die SVG weitergegeben

### Hypothese 4: Es gibt einen Timing-Bug zwischen lokalem Update und Broadcast
- Möglicherweise wird der `_localForceExports` gelöscht, bevor der Broadcast ankommt

### Hypothese 5: Das `currentArmor`-Array wird beim Import nicht korrekt initialisiert
- Im `importUnit()` wird `currentArmor` nur gesetzt, wenn `incomingMechData.currentArmor` truthy ist
- Ein leeres Array `[]` ist truthy, aber möglicherweise gibt es einen Edge Case

## Debug-Plan (Schritt für Schritt)

### Schritt 1: Logging hinzufügen
Füge console.log-Statements hinzu, um den Datenfluss zu verstehen:

1. **Im SVG** (`_save`): Was wird gespeichert?
2. **In `MultiplayerPlayerCards._handleSave`**: Was wird exportiert? Welcher Timestamp?
3. **In `_getForce`**: Welcher Force wird zurückgegeben? Cache hit oder miss?
4. **Im Multiplayer-Manager** (`_broadcastGameState`): Was wird gesendet?
5. **Im Client-Empfang** (`_handleClientMessage`): Was wird empfangen?

### Schritt 2: Cache testen (ohne Cache)
Teste, ob das Problem ohne den `_getForce` Cache auftritt:

```typescript
private _getForce(lanceKey: string, asForceExport: IASForceExport, isLocalPlayer: boolean): AlphaStrikeForce {
    const localExport = isLocalPlayer ? this._localForceExports.get(lanceKey) : undefined;
    const effectiveExport = localExport || asForceExport;
    return new AlphaStrikeForce(effectiveExport); // IMMER neuen Force erstellen
}
```

Wenn das ohne Cache funktioniert, liegt das Problem definitiv im Cache.

### Schritt 3: Polling-Lösung (Workaround)
Falls das Cache-Problem schwer zu beheben ist, füge einen Polling-Mechanismus hinzu:

```typescript
componentDidMount(): void {
    this._syncInterval = setInterval(() => {
        this.forceUpdate();
    }, 1000); // Jede Sekunde prüfen
}

componentWillUnmount(): void {
    if (this._syncInterval) {
        clearInterval(this._syncInterval);
    }
}
```

Das ist nicht ideal (ineffizient), aber es würde das Problem umgehen.

### Schritt 4: Direkte Synchronisation ohne Cache
Eine sauberere Lösung: Den Cache komplett entfernen und bei jedem Render einen neuen Force erstellen:

```typescript
private _getForce(lanceKey: string, asForceExport: IASForceExport, isLocalPlayer: boolean): AlphaStrikeForce {
    const localExport = isLocalPlayer ? this._localForceExports.get(lanceKey) : undefined;
    const effectiveExport = localExport && 
        new Date(localExport.lastUpdated).getTime() > new Date(asForceExport.lastUpdated || 0).getTime()
        ? localExport : asForceExport;
    
    return new AlphaStrikeForce(effectiveExport);
}
```

Das ist weniger effizient, aber korrekt.

### Schritt 5: State-basiertes Re-Render
Statt den Cache zu verwenden, speichere den aktuellen Force im State:

```typescript
interface IMultiplayerPlayerCardsState {
    collapsed: boolean;
    showSpecialAbility: IASSpecialAbility | null;
    showPilotAbility: IASPilotAbility | null;
    forces: Map<string, AlphaStrikeForce>;
}
```

Wenn `_handleSave` aufgerufen wird, setze den neuen Force im State:
```typescript
this.setState(prevState => {
    const newForces = new Map(prevState.forces);
    newForces.set(lanceKey, new AlphaStrikeForce(exportData));
    return { forces: newForces };
});
```

Das erzwingt ein Re-Render, weil sich der State ändert.

## Empfohlener Lösungsansatz

1. **Zuerst Logging hinzufügen** (Schritt 1), um das Problem zu identifizieren
2. **Dann den Cache testen** (Schritt 2), um zu bestätigen, dass das Cache das Problem ist
3. **Falls bestätigt**: Den Cache reparieren oder entfernen (Schritt 4 oder 5)

## Konkrete Implementierung (Schritt 1: Logging)

### Datei: `src/ui/components/multiplayer-player-cards.tsx`

In `_handleSave`:
```typescript
private _handleSave = (force: AlphaStrikeForce): void => {
    const exportData = force.export();
    console.log('[Multiplayer] _handleSave called', {
        uuid: exportData.uuid,
        lastUpdated: exportData.lastUpdated,
        currentHeat: exportData.groups[0]?.members[0]?.currentHeat,
        currentArmor: exportData.groups[0]?.members[0]?.currentArmor,
    });
    // ... rest of the method
}
```

In `_getForce`:
```typescript
private _getForce(lanceKey: string, asForceExport: IASForceExport, isLocalPlayer: boolean): AlphaStrikeForce {
    console.log('[Multiplayer] _getForce called', {
        lanceKey,
        asForceExportTimestamp: asForceExport.lastUpdated,
        isLocalPlayer,
        hasLocalExport: !!this._localForceExports.get(lanceKey),
    });
    // ... rest of the method
}
```

### Datei: `src/ui/classes/multiplayer-manager.ts`

In `_broadcastGameState`:
```typescript
private _broadcastGameState(): void {
    console.log('[Multiplayer] _broadcastGameState called', {
        playerCount: this._players.length,
        players: this._players.map(p => ({
            name: p.name,
            lanceCount: p.lances.length,
            lanceData: p.lances.map(l => ({
                asForceTimestamp: l.asForce?.lastUpdated,
                currentHeat: (l.asForce?.groups[0]?.members[0] as any)?.currentHeat,
            }))
        }))
    });
    // ... rest of the method
}
```

## Test-Strategie

1. **Build und Start**: `npm run build` und dann mit zwei Browser-Fenstern testen
2. **Heat-Test**: Spieler A klickt auf Heat 2 → prüfen, ob Spieler B die Markierung sieht
3. **Armor-Test**: Spieler A klickt auf Armor Circle → prüfen, ob Spieler B die Markierung sieht
4. **Logging-Analyse**: Browser-Konsole auf beiden Seiten öffnen und die Logs vergleichen

## Erwartete Erkenntnisse

Basierend auf der Analyse erwarte ich, dass:
- Die `asForceExport.lastUpdated` Timestamps identisch sind auf beiden Seiten
- Aber die `currentHeat` und `currentArmor` Werte unterschiedlich sind (Spieler B hat die alten Werte)

Das würde darauf hindeuten, dass:
- Entweder die Daten nicht korrekt exportiert werden
- Oder die Daten nicht korrekt importiert werden
- Oder die SVG die alten Werte anzeigt, weil der Cache die alten Unit-Referenzen zurückgibt

## Nächste Schritte nach Diagnose

Basierend auf den Logs können wir:
1. Den Cache reparieren (Timestamp-Vergleich korrekt machen)
2. Die Export-Methode reparieren (alle In-Play-Variablen korrekt exportieren)
3. Die Import-Methode reparieren (alle In-Play-Variablen korrekt importieren)
4. Eine alternative Synchronisations-Strategie implementieren
