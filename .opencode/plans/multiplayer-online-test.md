# Multiplayer Online-Verbindung - Test-Phase

## Überblick

Der User möchte **zuerst einen schnellen Test** machen, um zu bestätigen, dass die Standard-Cloud (`0.peerjs.com`) das Problem ist. Falls der Test fehlschlägt, wird **Phase 1 (Trystero-Migration)** gestartet.

**Wichtig**: Der Test wird auf einem **eigenen Branch** durchgeführt, um den Hauptbranch nicht zu gefährden.

## Phase 0: Test auf eigenem Branch

### Schritt 1: Branch erstellen

**Ziel**: Isolierter Branch für den Test

**Befehle**:
```bash
git checkout multiplayer
git pull origin multiplayer
git checkout -b test/peerjs-websocket-fix
```

### Schritt 2: Code-Änderung für Test

**Datei**: `src/ui/classes/multiplayer-manager.ts`

**Änderung**: WebSocket-URL explizit setzen in beiden `new Peer()`-Aufrufen

**Vorher** (Zeilen 110 und 147):
```typescript
this._peer = new Peer("btt-" + this._roomCode);
// ...
this._peer = new Peer();
```

**Nachher**:
```typescript
// Zeile 110 (createRoom)
this._peer = new Peer("btt-" + this._roomCode, {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
});

// Zeile 147 (joinRoom)
this._peer = new Peer(undefined, {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
});
```

### Schritt 3: Debug-Logging hinzufügen

**Ziel**: Klare Diagnose, was passiert

**Datei**: `src/ui/classes/multiplayer-manager.ts`

**Änderung**: In den `on("error")` und `on("disconnected")` Handlern

```typescript
this._peer.on("error", (err) => {
    console.error("PeerJS Error Type:", err.type);
    console.error("PeerJS Error Message:", err.message);
    console.error("PeerJS Full Error:", err);
    this._setStatus(EMultiplayerStatus.error);
    this._callbacks?.onError(err.type === "unavailable-id"
        ? "Raumcode ist bereits vergeben. Bitte wähle einen anderen."
        : err.message);
});

this._peer.on("disconnected", () => {
    console.warn("PeerJS: Disconnected from signaling server");
});
```

### Schritt 4: Build & Deploy

**Befehle**:
```bash
npm run build
git add -A
git commit -m "test: Add explicit WebSocket URL for PeerJS cloud"
git push origin test/peerjs-websocket-fix
npm run deploy
```

### Schritt 5: Test durchführen

**Manuelle Tests** (auf GitHub Pages URL):

1. **Browser 1**: Öffne `https://madnickk.github.io/battletech-tools/multiplayer`
2. **Browser 1**: Klicke "Spiel erstellen"
3. **Browser 1**: Notiere den Raumcode
4. **Browser 2** (anderer Browser oder Inkognito): Öffne dieselbe URL
5. **Browser 2**: Gib den Raumcode ein und klicke "Beitreten"
6. **Browser 1 & 2**: Öffne die Browser-Konsole (F12)

**Erwartete Ergebnisse**:

**Szenario A (Standard-Cloud ist das Problem)**:
- Browser-Konsole zeigt: `WebSocket connection to wss://0.peerjs.com:443/... failed`
- Browser-Konsole zeigt: `PeerJS Error Type: network` oder `server-error`
- Verbindung schlägt fehl

**Szenario B (Standard-Cloud funktioniert)**:
- Verbindung wird hergestellt
- Keine WebSocket-Errors
- Multiplayer funktioniert über HTTPS

**Szenario C (Anderes Problem)**:
- Anderer Fehler in der Konsole
- Z.B. Mixed-Content, CORS, etc.

### Schritt 6: Ergebnis auswerten

**Falls Szenario A** (Standard-Cloud ist das Problem):
- → **Phase 1 starten**: Trystero-Migration
- Branch `test/peerjs-websocket-fix` löschen oder behalten
- Neuen Branch `feature/trystero-migration` erstellen

**Falls Szenario B** (Standard-Cloud funktioniert):
- Problem liegt woanders
- Weitere Diagnose nötig (Browser-spezifisch, Mixed-Content, etc.)

**Falls Szenario C** (Anderes Problem):
- Spezifische Lösung basierend auf dem Fehler entwickeln

## Phase 1: Trystero-Migration (FALLBACK)

Falls der Test zeigt, dass die Standard-Cloud das Problem ist, wird Phase 1 gestartet.

### Schritt 1: Neuen Branch erstellen

```bash
git checkout multiplayer
git checkout -b feature/trystero-migration
```

### Schritt 2: Trystero installieren

```bash
npm install trystero
```

### Schritt 3: Multiplayer-Manager refactoren

**Datei**: `src/ui/classes/multiplayer-manager.ts`

**Strategie**: Inkrementelles Refactoring, um den Hauptcode intakt zu lassen

**Schritt 3a**: Trystero-Imports hinzufügen

```typescript
import { joinRoom } from 'trystero/nostr';
```

**Schritt 3b**: Trystero-Konstanten definieren

```typescript
const TRYSTERO_APP_ID = 'battletech-tools-madnickk';
const TRYSTERO_NOSTR_RELAYS = [
    'wss://nostr-01.yakihonne.com',
    'wss://nostr-02.yakihonne.com',
    'wss://relay.snort.social',
    'wss://relay.damus.io',
];
```

**Schritt 3c**: Trystero-Wrapper-Methoden erstellen

```typescript
private _tryRoom: any = null;
private _tryForceUpdate: any = null;
private _tryGameState: any = null;
private _tryJoin: any = null;

private _initTrystero(roomCode: string) {
    this._tryRoom = joinRoom(
        { appId: TRYSTERO_APP_ID, relays: TRYSTERO_NOSTR_RELAYS },
        roomCode
    );
    
    this._tryForceUpdate = this._tryRoom.makeAction('force-update');
    this._tryGameState = this._tryRoom.makeAction('game-state');
    this._tryJoin = this._tryRoom.makeAction('join');
    
    // Peer-Events
    this._tryRoom.onPeerJoin((peerId: string) => {
        console.log('Trystero: Peer joined', peerId);
        this._handleTrysteroPeerJoin(peerId);
    });
    
    this._tryRoom.onPeerLeave((peerId: string) => {
        console.log('Trystero: Peer left', peerId);
        this._handleTrysteroPeerLeave(peerId);
    });
    
    // Action-Events
    this._tryForceUpdate.onMessage((data: any, peerId: string) => {
        this._handleTrysteroMessage('force-update', data, peerId);
    });
    
    this._tryGameState.onMessage((data: any, peerId: string) => {
        this._handleTrysteroMessage('game-state', data, peerId);
    });
    
    this._tryJoin.onMessage((data: any, peerId: string) => {
        this._handleTrysteroMessage('join', data, peerId);
    });
}
```

**Schritt 3d**: Trystero-Handler implementieren

```typescript
private _handleTrysteroPeerJoin(peerId: string) {
    const newPlayer: IMultiplayerPlayer = {
        peerId,
        name: 'Spieler',
        isGM: false,
        lances: [],
    };
    this._players.push(newPlayer);
    this._callbacks?.onPlayerJoined(newPlayer);
    this._callbacks?.onGameStateUpdate(this._players);
}

private _handleTrysteroPeerLeave(peerId: string) {
    this._players = this._players.filter(p => p.peerId !== peerId);
    this._callbacks?.onPlayerLeft(peerId);
    this._callbacks?.onGameStateUpdate(this._players);
}

private _handleTrysteroMessage(type: string, data: any, peerId: string) {
    switch (type) {
        case 'join':
            // Neuer Spieler joint
            break;
        case 'force-update':
            // Spieler hat Force geupdatet
            const player = this._players.find(p => p.peerId === peerId);
            if (player) {
                player.lances = data.lances;
                this._callbacks?.onGameStateUpdate(this._players);
            }
            break;
        case 'game-state':
            // Kompletter Game-State
            this._players = data.players;
            this._callbacks?.onGameStateUpdate(this._players);
            break;
    }
}
```

**Schritt 3e**: Trystero in createRoom integrieren

```typescript
createRoom(playerName: string, initialLances: IMultiplayerLance[] = [], customRoomCode?: string): void {
    this._role = EMultiplayerRole.host;
    this._playerName = playerName;
    this._roomCode = customRoomCode
        ? customRoomCode.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 6)
        : this._generateRoomCode();
    this._setStatus(EMultiplayerStatus.connecting);

    this._initTrystero(this._roomCode);
    
    // Host-Spieler hinzufügen
    const hostPlayer: IMultiplayerPlayer = {
        peerId: 'host',
        name: playerName,
        isGM: true,
        lances: initialLances,
    };
    this._players = [hostPlayer];
    
    // Status nach kurzer Verzögerung auf "connected" setzen
    setTimeout(() => {
        this._setStatus(EMultiplayerStatus.connected);
        this._callbacks?.onRoomCreated(this._roomCode);
        this._callbacks?.onGameStateUpdate(this._players);
    }, 1000);
}
```

**Schritt 3f**: Trystero in joinRoom integrieren

```typescript
joinRoom(roomCode: string, playerName: string, initialLances: IMultiplayerLance[] = []): void {
    this._role = EMultiplayerRole.client;
    this._playerName = playerName;
    this._roomCode = roomCode;
    this._setStatus(EMultiplayerStatus.connecting);

    this._initTrystero(roomCode);
    
    // Spieler hinzufügen
    const player: IMultiplayerPlayer = {
        peerId: 'client',
        name: playerName,
        isGM: false,
        lances: initialLances,
    };
    this._players = [player];
    
    // Join-Nachricht senden
    setTimeout(() => {
        this._tryJoin.send({
            name: playerName,
            lances: initialLances,
        });
        this._setStatus(EMultiplayerStatus.connected);
    }, 1000);
}
```

### Schritt 4: Build & Deploy

```bash
npm run build
git add -A
git commit -m "feat: Migrate from PeerJS to Trystero for reliable multiplayer"
git push origin feature/trystero-migration
npm run deploy
```

### Schritt 5: Test

1. **Browser 1**: Öffne GitHub Pages URL, erstelle Raum
2. **Browser 2**: Öffne dieselbe URL, trete Raum bei
3. **Prüfe**: Funktioniert die Verbindung?
4. **Console**: Keine Fehler?

## Phase 2: Cleanup (NACH erfolgreichem Test)

Falls Trystero funktioniert:

### Schritt 1: PeerJS entfernen

```bash
npm uninstall peerjs @types/peerjs
```

### Schritt 2: Branch aufräumen

```bash
git checkout multiplayer
git branch -D test/peerjs-websocket-fix
```

### Schritt 3: PR erstellen

```bash
# Falls alles funktioniert:
git checkout feature/trystero-migration
# Merge in main oder erstelle PR
```

## Geschätzte Aufwände

| Phase | Aufwand |
|-------|---------|
| Phase 0 (Test) | 15-30 Min |
| Phase 1 (Trystero-Migration) | 3-4 Std |
| Phase 2 (Cleanup) | 30 Min |
| **Gesamt (falls Trystero nötig)** | **4-5 Std** |
| **Gesamt (falls Test erfolgreich)** | **30 Min** |

## Risiken

- **Phase 0**: Minimal (nur Konfigurationsänderung)
- **Phase 1**: Mittel (komplettes Refactoring des Managers)
  - Mögliche Inkompatibilitäten mit bestehender Logik
  - Trystero API könnte sich unterscheiden
  - Reconnection-Logik muss neu implementiert werden

## Erfolgskriterien

- [ ] Zwei Browser können sich über GitHub Pages verbinden
- [ ] Spielzustand-Updates werden synchronisiert
- [ ] Keine Console-Errors
- [ ] Reconnection funktioniert nach Disconnect

## Nächste Schritte

1. **Jetzt**: Branch `test/peerjs-websocket-fix` erstellen
2. **Test durchführen** (15 Min)
3. **Ergebnis auswerten**
4. **Falls nötig**: Trystero-Migration starten
