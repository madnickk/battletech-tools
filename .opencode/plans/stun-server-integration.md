# STUN-Server Integration für WebRTC ICE Traversal

## Problem

Die WebRTC-Verbindung schlägt fehl mit:
```
WebRTC: ICE failed, your TURN server appears to be broken
```

PeerJS verwendet standardmäßig einen öffentlichen TURN-Server, der überlastet oder nicht erreichbar ist.

## Lösung: STUN-Server hinzufügen

STUN-Server (Session Traversal Utilities for NAT) helfen Browsern, ihre öffentliche IP-Adresse zu finden und NATs zu durchdringen. Sie sind kostenlos und öffentlich verfügbar.

### Erwartete Wirkung

- **Wenn beide Spieler nicht hinter restriktiven NATs sind**: STUN reicht aus, Verbindung funktioniert
- **Wenn beide Spieler hinter restriktiven NATs sind**: STUN reicht nicht, TURN wird benötigt

### STUN-Server-Optionen

1. **Google STUN Server** (empfohlen für Test)
   - `stun:stun.l.google.com:19302`
   - `stun:stun1.l.google.com:19302`
   - `stun:stun2.l.google.com:19302`
   - Kostenlos, zuverlässig, global verfügbar

2. **PeerJS STUN Server**
   - `stun:stun.peerjs.com:3478`
   - Offizieller PeerJS STUN-Server

## Implementierungsplan

### Schritt 1: STUN-Server-Konfiguration hinzufügen

**Datei**: `src/ui/classes/multiplayer-manager.ts`

**Änderung in `createRoom()` (Zeile 110-115)**:
```typescript
this._peer = new Peer("btt-" + this._roomCode, {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    }
});
```

**Änderung in `joinRoom()` (Zeile 158-163)**:
```typescript
this._peer = new Peer({
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    }
});
```

### Schritt 2: ICE Connection State Logging hinzufügen

Um besser zu verstehen, was passiert, fügen wir Logging für ICE-Events hinzu:

**In `createRoom()` nach Zeile 149**:
```typescript
this._peer.on("connection", (conn) => {
    conn.on("iceconnectionstatechange", () => {
        console.log("ICE connection state:", conn.iceConnectionState);
    });
    this._handleHostConnection(conn);
});
```

**In `joinRoom()` nach Zeile 168**:
```typescript
conn.on("iceconnectionstatechange", () => {
    console.log("ICE connection state:", conn.iceConnectionState);
});
```

### Schritt 3: Branch erstellen und testen

1. Branch erstellen: `test/stun-server-config`
2. Code-Änderungen vornehmen
3. Build und Deploy
4. Test mit zwei Browsern

## Test-Plan

### Test 1: Lokaler Test (localhost)

1. Zwei Browser-Fenster öffnen
2. Raum erstellen in Fenster 1
3. Raum beitreten in Fenster 2
4. Console-Logs prüfen:
   - ICE connection state sollte `connected` oder `completed` sein
   - Keine Fehlermeldungen

### Test 2: Online-Test (GitHub Pages)

1. https://madnickk.github.io/battletech-tools/multiplayer öffnen
2. Zwei Browser-Fenster (oder Browser + Inkognito)
3. Raum erstellen in Fenster 1
4. Raum beitreten in Fenster 2
5. Console-Logs prüfen

### Erwartete Ergebnisse

**Szenario A: STUN reicht aus**
- ICE connection state: `connected` oder `completed`
- Verbindung funktioniert
- Keine Fehlermeldungen
- **Ergebnis**: Problem gelöst, STUN-Server sind ausreichend

**Szenario B: STUN reicht nicht**
- ICE connection state: `failed` oder `disconnected`
- Fehlermeldung: `ICE failed` oder `TURN server credentials are invalid`
- **Ergebnis**: TURN-Server wird benötigt, weiter zu Phase 2

## Fallback-Strategie

Falls STUN nicht ausreicht (Szenario B):

### Phase 2: TURN-Server-Integration

1. **Twilio Network Traversal** (kostenlos bis 1 GB/Monat)
   - Account erstellen: https://www.twilio.com/try-twilio
   - TURN Server Credentials abrufen
   - In `.env` Datei speichern
   - Code anpassen

2. **Metered TURN** (kostenlos bis 50 GB/Monat)
   - Alternative zu Twilio
   - Ähnliche Integration

3. **Trystero-Migration** (komplettes Refactoring)
   - Falls TURN-Server zu teuer oder unzuverlässig
   - Bessere Fallback-Mechanismen
   - Keine TURN-Server nötig

## Kosten-Analyse

### STUN-Server
- **Kosten**: $0 (kostenlos, öffentlich)
- **Aufwand**: 15-30 Min (Code-Änderung + Test)
- **Risiko**: Niedrig (einfache Konfigurationsänderung)

### TURN-Server (falls nötig)
- **Twilio**: Kostenlos bis 1 GB/Monat, danach ~$0.004/MB
- **Metered**: Kostenlos bis 50 GB/Monat
- **Aufwand**: 1-2 Std (Account + Code + Test)
- **Risiko**: Mittel (externe Abhängigkeit)

### Trystero (falls nötig)
- **Kosten**: $0 (kostenlos)
- **Aufwand**: 4-5 Std (komplettes Refactoring)
- **Risiko**: Hoch (viele Änderungen)

## Nächste Schritte

1. **Jetzt**: STUN-Server-Konfiguration auf Test-Branch
2. **Testen**: Mit zwei Browsern über GitHub Pages
3. **Auswerten**: ICE connection state prüfen
4. **Entscheiden**: 
   - Falls STUN reicht → Problem gelöst
   - Falls STUN nicht reicht → TURN-Server oder Trystero

## Code-Änderungen im Detail

### Datei: `src/ui/classes/multiplayer-manager.ts`

#### Änderung 1: createRoom() - STUN-Server hinzufügen

**Vorher** (Zeile 110-115):
```typescript
this._peer = new Peer("btt-" + this._roomCode, {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
});
```

**Nachher**:
```typescript
this._peer = new Peer("btt-" + this._roomCode, {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    }
});
```

#### Änderung 2: joinRoom() - STUN-Server hinzufügen

**Vorher** (Zeile 158-163):
```typescript
this._peer = new Peer({
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
});
```

**Nachher**:
```typescript
this._peer = new Peer({
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    }
});
```

#### Änderung 3: createRoom() - ICE Logging hinzufügen

**Nach Zeile 133** (nach `this._peer.on("connection", ...)`):
```typescript
this._peer.on("connection", (conn) => {
    conn.on("iceconnectionstatechange", () => {
        console.log("Host ICE connection state:", conn.iceConnectionState);
    });
    this._handleHostConnection(conn);
});
```

#### Änderung 4: joinRoom() - ICE Logging hinzufügen

**Nach Zeile 168** (nach `const conn = this._peer!.connect(...)`):
```typescript
conn.on("iceconnectionstatechange", () => {
    console.log("Client ICE connection state:", conn.iceConnectionState);
});
```

## Test-Ablauf

1. Branch erstellen: `git checkout -b test/stun-server-config`
2. Code-Änderungen vornehmen
3. Build: `npm run build`
4. Commit: `git commit -m "test: Add STUN servers for ICE traversal"`
5. Push: `git push origin test/stun-server-config`
6. Deploy: `npm run deploy`
7. Testen:
   - https://madnickk.github.io/battletech-tools/multiplayer öffnen
   - Zwei Browser-Fenster
   - Raum erstellen und beitreten
   - Console-Logs prüfen

## Erfolgskriterien

- [ ] ICE connection state ist `connected` oder `completed`
- [ ] Keine `ICE failed` Fehlermeldungen
- [ ] Verbindung funktioniert über GitHub Pages
- [ ] Zwei Browser können sich verbinden
- [ ] Spielzustand wird synchronisiert

## Zeitplan

- **Code-Änderung**: 15 Min
- **Build & Deploy**: 10 Min
- **Test**: 15 Min
- **Gesamt**: ~40 Min

## Risiken

- **STUN reicht nicht**: TURN-Server wird benötigt (zusätzliche 1-2 Std)
- **Google STUN-Server nicht erreichbar**: Andere STUN-Server verwenden
- **NAT-Traversal schlägt fehl**: TURN-Server oder Trystero-Migration nötig
