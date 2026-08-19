# Multiplayer Online-Verbindung Fix - Analyse und Lösungsplan

## Problem

Das Multiplayer-System funktioniert **lokal** (über `localhost`), aber **nicht online** über `https://madnickk.github.io/battletech-tools/multiplayer`. Konkret: Wenn ein Spieler einen Raum erstellt, kann kein zweiter Spieler diesem Raum beitreten.

## Root Cause Analyse

### 1. PeerJS Standard-Broker (`0.peerjs.com`)

Im Code (`multiplayer-manager.ts:110` und `:147`) wird `new Peer()` ohne jegliche Konfiguration aufgerufen:

```typescript
// Zeile 110 (Host)
this._peer = new Peer("btt-" + this._roomCode);

// Zeile 147 (Client)
this._peer = new Peer();
```

Dies bedeutet:
- **Standard-Broker**: `0.peerjs.com` (von PeerJS öffentlich gehostet)
- **Keine STUN/TURN-Server**: WebRTC kann NATs/Firewalls nicht durchdringen
- **Keine Custom-Optionen**: HTTPS-Einschränkungen werden nicht gehandhabt

### 2. Bekannte Probleme mit PeerJS Standard-Cloud

- Die PeerJS-Cloud (`0.peerjs.com`) wird von DigitalOcean gehostet
- **Seit 2024 gibt es häufige Ausfälle** und Verbindungsprobleme
- Browser-Blockaden: Manche Browser/Firewalls blockieren die Verbindung
- HTTPS-Mixed-Content-Probleme: GitHub Pages ist HTTPS, PeerJS-Cloud ist HTTP (manche Browser blockieren das)

### 3. Browser-Konsole Fehler (vermutet)

Der User wird wahrscheinlich folgende Fehler sehen:
- `Failed to load resource: net::ERR_CONNECTION_REFUSED` oder `ERR_CONNECTION_TIMED_OUT`
- `WebSocket connection to 'wss://0.peerjs.com:443/...' failed`
- `PeerJS: Error connecting to server`

## Lösungsoptionen

### Option A: Selbstgehosteter PeerJS-Server (EMPFOHLEN)

**Vorteile**:
- Volle Kontrolle über die Verbindung
- Funktioniert garantiert
- Keine externen Abhängigkeiten

**Nachteile**:
- Erfordert einen eigenen Server (z.B. Heroku, Render, Railway)
- Kosten: ~$0-7/Monat für einen kleinen Server
- Wartung: Server muss laufen

**Implementierung**:

1. **PeerJS-Server deployen** auf einem kostenlosen Cloud-Service:
   - [Render.com](https://render.com) (kostenloser Plan)
   - [Railway.app](https://railway.app) (kostenloses Kontingent)
   - [Heroku](https://heroku.com) (kostenloser Plan eingestellt, aber Eco-Dyno-Stunden)

2. **PeerJS-Server-Code** (eigene Datei):
   ```javascript
   // server.js
   const { PeerServer } = require('peer');
   const peerServer = PeerServer({
       port: 9000,
       path: '/',
       proxied: true,
       allow_discovery: true,
   });
   ```

3. **Im Manager konfigurieren**:
   ```typescript
   this._peer = new Peer("btt-" + this._roomCode, {
       host: 'peerjs.madnickk.workers.dev',  // Eigener Server
       port: 443,
       path: '/',
       secure: true,
   });
   ```

### Option B: Eigener PeerJS-Server auf Cloudflare Workers (KOSTENLOS)

**Vorteile**:
- Komplett kostenlos (Cloudflare Workers Free Tier: 100.000 Requests/Tag)
- Keine Server-Wartung
- HTTPS ist eingebaut
- Global verteilt

**Nachteile**:
- Komplexere Einrichtung
- Worker-Limits (10ms CPU-Time)

**Implementierung**:

1. **Cloudflare Worker erstellen**:
   ```javascript
   // worker.js
   export default {
       async fetch(request) {
           // WebSocket Upgrade für PeerJS
           // ... komplexe Logik
       }
   }
   ```

2. **Im Manager konfigurieren**:
   ```typescript
   this._peer = new Peer("btt-" + this._roomCode, {
       host: 'peerjs.madnickk.workers.dev',
       secure: true,
       path: '/peerjs',
   });
   ```

### Option C: Zu einem anderen Signaling-Server wechseln

**Optionen**:
- **Skyway**: WebRTC-SDK mit kostenlosem Tier (100.000 Minuten/Monat)
- **Twilio**: Video-SDK (kostenpflichtig, aber zuverlässig)
- **PeerJS-Server-Alternativen** wie `peerjs-server` auf npm

### Option D: TURN-Server hinzufügen (Workaround für Standard-Cloud)

**Nachteile**: 
- Löst nur das NAT-Traversal-Problem
- Die Standard-Cloud (`0.peerjs.com`) ist das eigentliche Problem, nicht NAT
- **NICHT EMPFOHLEN**, da es das Hauptproblem nicht löst

### Option E: WebSocket-URL explizit setzen (Debug-Versuch)

Testweise die WebSocket-URL explizit setzen:

```typescript
this._peer = new Peer("btt-" + this._roomCode, {
    host: '0.peerjs.com',
    port: 443,
    secure: true,
    path: '/',
});
```

**Vorteil**: Schneller Test, ob die Standard-Cloud überhaupt erreichbar ist
**Nachteil**: Löst das Problem wahrscheinlich nicht

## Empfohlener Plan: Option B (Cloudflare Workers)

Da du bereits einen GitHub-Account hast und Cloudflare Workers kostenlos ist, ist dies die beste Option:

### Schritt 1: Cloudflare Worker für PeerJS-Signaling

Cloudflare hat ein offizielles PeerJS-Worker-Template. Wir verwenden das:

```bash
# Install wrangler
npm install -g wrangler

# Login
wrangler login

# PeerJS Worker erstellen
wrangler init peerjs-server --type javascript

# PeerJS-Server-Code in wrangler.toml/worker.js einfügen
```

### Schritt 2: Worker deployen

```bash
wrangler deploy
```

Der Worker wird unter `peerjs.madnickk.workers.dev` erreichbar sein.

### Schritt 3: Manager konfigurieren

**Datei**: `src/ui/classes/multiplayer-manager.ts`

```typescript
// Konstanten hinzufügen
const PEERJS_HOST = 'peerjs.madnickk.workers.dev';
const PEERJS_PORT = 443;
const PEERJS_PATH = '/';

// In createRoom():
this._peer = new Peer("btt-" + this._roomCode, {
    host: PEERJS_HOST,
    port: PEERJS_PORT,
    path: PEERJS_PATH,
    secure: true,
});

// In joinRoom():
this._peer = new Peer(undefined, {
    host: PEERJS_HOST,
    port: PEERJS_PORT,
    path: PEERJS_PATH,
    secure: true,
});
```

### Schritt 4: Testen

1. App öffnen: `https://madnickk.github.io/battletech-tools/multiplayer`
2. Raum erstellen
3. Zweiter Browser: Raum beitreten
4. Console prüfen: Sollte keine `0.peerjs.com` Errors mehr zeigen

### Schritt 5: Optional - Debug-Logging hinzufügen

Falls das Problem weiterhin besteht:

```typescript
this._peer.on("error", (err) => {
    console.error("PeerJS Error Type:", err.type);
    console.error("PeerJS Error Message:", err.message);
    console.error("Full Error:", err);
    // ... existing error handling
});

this._peer.on("disconnected", () => {
    console.warn("PeerJS disconnected from signaling server");
});
```

## Geschätzte Aufwände

| Option | Aufwand | Kosten |
|--------|---------|--------|
| **B: Cloudflare Workers** | 1-2 Stunden | $0 (kostenlos) |
| A: Selbstgehosteter Server | 1-2 Stunden | $0-7/Monat |
| C: Anderer Signaling-Server | 1-3 Stunden | Variiert |
| D: TURN-Server | 30 Min (Workaround) | ~$0 |
| E: WebSocket-URL explizit | 15 Min (Debug) | $0 |

## Test-Plan

1. **Phase 1: Sofort-Diagnose** (5 Min)
   - Öffne https://madnickk.github.io/battletech-tools/multiplayer in zwei Browsern
   - Öffne Browser-Konsole (F12) in beiden
   - Klicke "Raum erstellen" in Browser 1
   - Klicke "Raum beitreten" in Browser 2 mit dem Code
   - Kopiere die exakten Fehlermeldungen

2. **Phase 2: Lösung umsetzen** (1-2 Stunden)
   - Cloudflare Worker erstellen und deployen
   - Manager konfigurieren
   - Build und Deploy zu GitHub Pages

3. **Phase 3: Validierung** (30 Min)
   - Test mit zwei Browsern über HTTPS
   - Test mit verschiedenen Netzwerken (WLAN, Mobile)
   - Console prüfen: Keine Fehler mehr

## Nächste Schritte

Ich empfehle:
1. **Zuerst die Diagnose** (Option E als schneller Test)
2. **Dann Cloudflare Workers** (Option B als dauerhafte Lösung)

Soll ich mit Option E (schneller Test) beginnen, um zu bestätigen, dass die Standard-Cloud das Problem ist?
