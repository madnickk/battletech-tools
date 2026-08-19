# GitHub Pages Deployment-Anleitung

## Übersicht

Diese Anleitung erklärt, wie du das BattleTech-Tools-Projekt auf GitHub Pages als Progressive Web App (PWA) bereitstellst und live testen kannst.

### Voraussetzungen

- GitHub-Account
- Git ist lokal installiert
- Node.js (>= 14) und npm sind lokal installiert
- Du hast bereits Commits zum Repository gemacht

---

## Schritt 1: Vorbereitung

### 1.1 Repository-Konfiguration prüfen

Öffne `package.json` und stelle sicher, dass die `homepage`-Eigenschaft korrekt gesetzt ist:

```json
{
  "homepage": "https://jdgwf.github.io/battletech-tools",
  "name": "battletech-tools",
  "version": "0.7.0"
}
```

Die `homepage` definiert die URL, unter der die App auf GitHub Pages erreichbar ist.

### 1.2 gh-pages Package installieren

Das Projekt verwendet `gh-pages` für das Deployment. Falls noch nicht geschehen:

```bash
npm install --save-dev gh-pages
```

In `package.json` sollte bereits ein `deploy`-Skript existieren:

```json
{
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d build"
  }
}
```

Falls nicht, füge es hinzu.

---

## Schritt 2: GitHub Pages aktivieren

### 2.1 Repository auf GitHub öffnen

1. Gehe zu deinem GitHub-Repository: `https://github.com/jdgwf/battletech-tools`
2. Klicke auf **Settings** (Zahnrad-Symbol)

### 2.2 Pages-Einstellungen konfigurieren

1. Scrolle zum Abschnitt **Pages** (links im Menü)
2. Unter **Source** wähle **Deploy from a branch**
3. Unter **Branch** wähle **gh-pages** und **/(root)**
4. Klicke **Save**

GitHub zeigt dir nun die zukünftige URL: `https://jdgwf.github.io/battletech-tools/`

---

## Schritt 3: Lokal bauen und testen

### 3.1 Production-Build erstellen

```bash
npm run build
```

Dies erstellt einen optimierten Production-Build im `build/`-Verzeichnis.

### 3.2 Build lokal testen (optional)

```bash
npx serve -s build
```

Öffne `http://localhost:5000` im Browser und teste die App.

### 3.3 Häufige Build-Fehler

Falls der Build fehlschlägt:

- **TypeScript-Errors**: Führe `npm run build` aus und behebe alle Typ-Fehler
- **Missing Dependencies**: `npm install`
- **Out of Memory**: `NODE_OPTIONS=--max-old-space-size=4096 npm run build`

---

## Schritt 4: Auf GitHub Pages deployen

### 4.1 Standard-Deployment

```bash
npm run deploy
```

Dies führt automatisch:
1. `npm run build` (predeploy-Hook)
2. Pusht den `build/`-Ordner in den `gh-pages`-Branch

### 4.2 Manuelles Deployment (Alternative)

Falls `npm run deploy` nicht funktioniert:

```bash
# Build erstellen
npm run build

# gh-pages Branch manuell erstellen
git checkout -b gh-pages
git add -f build
git commit -m "Deploy to GitHub Pages"
git subtree push --prefix build origin gh-pages
git checkout main  # Zurück zum main-Branch
```

---

## Schritt 5: Deployment überprüfen

### 5.1 Auf GitHub warten

1. Gehe zu **Settings → Pages**
2. Warte, bis der Status "Your site is live at..." anzeigt
3. Dies dauert normalerweise 1-2 Minuten

### 5.2 URL aufrufen

Öffne: `https://jdgwf.github.io/battletech-tools/`

### 5.3 Bei Problemen

Falls die Seite nicht lädt:

1. **Cache leeren**: Strg+Shift+R (Chrome/Firefox)
2. **Inkognito-Modus**: Teste ohne Cache
3. **Browser-Konsole**: F12 → Console auf Errors prüfen
4. **GitHub-Actions**: Repository → Actions → Prüfe, ob der Build erfolgreich war

---

## Schritt 6: PWA-Features testen

Das Projekt ist eine Progressive Web App (PWA). Du kannst folgende Features testen:

### 6.1 Installation als App

1. Öffne die URL in Chrome/Edge
2. Klicke auf das **Install-Symbol** in der URL-Leiste
3. Die App wird als native App installiert
4. Sie funktioniert offline (mit Einschränkungen)

### 6.2 Offline-Modus testen

1. Öffne DevTools (F12) → **Application** → **Service Workers**
2. Prüfe, ob der Service Worker aktiv ist
3. Gehe offline (DevTools → Network → Offline)
4. Die App sollte weiterhin laden (aus dem Cache)

### 6.3 Multiplayer live testen

Da die App jetzt auf einer HTTPS-URL läuft, funktioniert WebRTC/PeerJS für Multiplayer:

1. Öffne die URL in zwei verschiedenen Browsern (oder Inkognito-Fenster)
2. Erstelle ein Multiplayer-Spiel in Fenster 1
3. Trete dem Spiel in Fenster 2 bei
4. Teste:
   - Heat Scale, Armor, Structure, Critical Hits
   - Reset-Button
   - "Spiel verlassen"
   - Custom-Lance-Namen

---

## Schritt 7: Updates deployen

### 7.1 Normaler Workflow

```bash
# 1. Änderungen committen
git add .
git commit -m "Beschreibung der Änderungen"

# 2. Auf main pushen
git push origin main

# 3. Deployen
npm run deploy
```

### 7.2 Automatisches Deployment mit GitHub Actions (Optional)

Erstelle `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./build
```

Damit wird bei jedem Push auf `main` automatisch deployed.

---

## Schritt 8: Custom Domain (Optional)

### 8.1 Domain kaufen und konfigurieren

1. Kaufe eine Domain (z.B. bei Namecheap, GoDaddy)
2. Gehe zu **Settings → Pages → Custom domain**
3. Gib deine Domain ein: `battletech.example.com`
4. Konfiguriere DNS:
   - **A-Record**: `185.199.108.153`
   - **CNAME-Record** für `www`: `jdgwf.github.io`

### 8.2 HTTPS erzwingen

Unter **Settings → Pages → Enforce HTTPS** aktivieren.

---

## Troubleshooting

### Problem: "Build failed"

```bash
# Cache leeren und neu installieren
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Problem: "404 Not Found" nach Deployment

- Stelle sicher, dass `homepage` in `package.json` korrekt ist
- Prüfe, ob `process.env.PUBLIC_URL` in allen Links/Routes verwendet wird
- Beispiel: `<Link to={`${process.env.PUBLIC_URL}/alpha-strike/roster`}>`

### Problem: "Service Worker verhindert Updates"

```javascript
// In DevTools → Application → Service Workers
// Klicke "Unregister" und dann "Update"
// Oder in production:
navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(registration => registration.unregister());
});
// Dann Strg+Shift+R zum Hard-Refresh
```

### Problem: "Multiplayer funktioniert nicht"

PeerJS/WebRTC benötigt:
- HTTPS (GitHub Pages bietet das automatisch)
- Eine stabile Internetverbindung
- STUN/TURN-Server funktionieren (PeerJS hat eigene)

Falls Probleme:
1. Prüfe die Browser-Konsole auf WebRTC-Errors
2. Teste mit verschiedenen Browsern
3. Prüfe, ob eine Firewall WebRTC blockiert

---

## Nützliche Befehle

```bash
# Lokaler Dev-Server
npm start

# Production-Build
npm run build

# Deploy zu GitHub Pages
npm run deploy

# gh-pages Branch löschen (falls Probleme)
git push origin --delete gh-pages

# Cache leeren
rm -rf node_modules build
npm install
npm run build
```

---

## Checkliste

- [ ] `homepage` in `package.json` korrekt gesetzt
- [ ] GitHub Pages in Repository-Settings aktiviert
- [ ] `npm run build` läuft fehlerfrei
- [ ] `npm run deploy` funktioniert
- [ ] URL `https://jdgwf.github.io/battletech-tools/` ist erreichbar
- [ ] Multiplayer funktioniert zwischen zwei Browsern
- [ ] Service Worker registriert (PWA-Features)
- [ ] Custom-Lance-Namen werden synchronisiert

---

## Links

- **GitHub Pages Docs**: https://docs.github.com/en/pages
- **gh-pages Tool**: https://github.com/tschaub/gh-pages
- **PWA Guide**: https://web.dev/progressive-web-apps/
- **PeerJS Docs**: https://peerjs.com/docs/
