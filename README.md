# Zuglotse – Dein Schachkompass (Webapp)

**Zuglotse** ist eine mobile-first Webanwendung zur Analyse von Schachstellungen. Sie läuft **vollständig clientseitig im Browser** – ohne Server-Backend, ohne Datenbank und ohne Registrierung. Am bequemsten ist sie als Home-Screen-App auf dem iPhone, sie funktioniert aber genauso auf iPad und Desktop.

[App öffnen](https://astromatz.github.io/zuglotse/) · [Screenshot einlesen](#screenshot-einlesen) · [Technische Übergabe](HANDOVER.md)

<p align="center">
  <img src="docs/screenshots/03-analyse.png" alt="Zuglotse: Analyse mit Kandidatenzügen und Pfeilen auf dem Brett" width="260">
  &nbsp;
  <img src="docs/screenshots/02-zuege-antippen.png" alt="Zuglotse: Figur antippen zeigt ihre möglichen Züge als graue Punkte" width="260">
  &nbsp;
  <img src="docs/screenshots/04-brett-bleibt-sichtbar.png" alt="Zuglotse: Das Brett bleibt beim Scrollen sichtbar" width="260">
</p>

## ✨ Funktionen

* **Stellung aufbauen** – Starte mit allen Figuren, setze einzelne Figuren per Palette oder füge eine FEN ein.
* **Screenshot einlesen** – Importiere digitale Schachbretter direkt im Browser. Das funktioniert auch ohne KI-Schlüssel. Die Vorschau und die Figurenauswahl zeigen dieselben deckenden Figuren wie das Arbeitsbrett.
* **Foto analysieren** – Für ein fotografiertes Schachbrett kannst du mit eigenem Schlüssel Gemini oder OpenAI nutzen.
* **Zwei Modi – „Aufbauen“ und „Spielen“:** Beim Aufbauen werden Figuren frei gesetzt, versetzt und entfernt, das Zugrecht ist umschaltbar. Beim Spielen zieht nur die Seite am Zug, und zwar regelkonform: Figur antippen → graue Punkte zeigen die möglichen Züge → Zielfeld antippen (inklusive Rochade, En passant und Umwandlungsauswahl).
* **Eine Hauptschaltfläche unter dem Brett:** Sie zeigt immer den sinnvollsten nächsten Schritt – Stellungsfehler beheben, analysieren, laufende Analyse abbrechen oder den besten Zug spielen.
* **Stellungsfehler auf dem Brett:** Fehlt ein König, steht ein Bauer auf der Grundreihe oder steht die falsche Seite im Schach, werden die Felder rot markiert und die Korrektur liegt auf der Hauptschaltfläche. Rochade und En passant hält die App automatisch plausibel (einsehbar unter „Details“).
* **Analyse mit Stockfish:** Die Engine läuft lokal als WebAssembly im Browser und liefert die drei besten Kandidatenzüge mit Bewertung, Pfeilen auf dem Brett und Hauptvariante. Ein Tipp auf einen Variantenzug zeigt die Stellung dazu als Vorschau.
* **Dialog statt Einbahnstraße:** Aufbauen, analysieren, einen Zug spielen („Diesen Zug spielen“), den Gegenzug selbst ziehen, neu analysieren – alles auf einem Arbeitsbrett. Ändert sich die Stellung, wird die Analyse als veraltet ausgeblendet (eine laufende Berechnung wird abgebrochen). Mit „Zurücknehmen“ geht es Schritt für Schritt zurück; kommt man auf die analysierte Stellung zurück, ist die Analyse sofort wieder gültig.
* **Brett und Bedienung im Blick:** Auf dem Smartphone bleibt das Brett oben am Bildschirm stehen, während du die Erläuterungen liest (umschaltbar zwischen groß und kompakt). Im Aufbau bleibt mehr Platz für die Figurenpalette. Ab Tablet-Breite und im breiten Smartphone-Querformat steht das Brett links, die Analyse rechts; bei sehr geringer Höhe lässt sich alles frei scrollen. Die Kandidaten sind kompakt auswählbar, gespielt wird mit der Hauptschaltfläche unter dem Brett.
* **Erklärungen:** Deterministische deutsche Stellungskommentare und Eröffnungsprinzipien – ohne KI und ohne Netzwerk. Solange eine Seite noch in der Ausgangsaufstellung steht, zeigt der Eröffnungs-Tutor „Noch offen“; die Gesamtnote in Prozent erscheint erst, wenn die Seite mindestens drei Figuren oder Bauern bewegt hat.
* **Optionale KI-Erklärung:** Anbindung von Google Gemini oder OpenAI über den eigenen API-Schlüssel (Bring Your Own Key). Der Schlüssel bleibt im lokalen Browser-Speicher (`localStorage`). Anfragen haben eine Zeitbegrenzung; beim Wechseln der Stellung oder des Arbeitsbereichs werden überholte Fotoantworten verworfen.
* **Verlauf:** Analysierte Stellungen werden lokal gespeichert und lassen sich wieder öffnen. Export als FEN oder PGN.

## 🖼️ Ansichten

| Start | Analyse (veraltet nach einem Zug) |
|:---:|:---:|
| <img src="docs/screenshots/01-start.png" alt="Startseite" width="260"> | <img src="docs/screenshots/05-analyse-veraltet.png" alt="Nach einem gespielten Zug ist die Analyse ausgeblendet und „Neu analysieren“ erscheint" width="260"> |

**Desktop / iPad:** Brett links, Analyse rechts.

<img src="docs/screenshots/06-desktop.png" alt="Zuglotse am Desktop: Brett links, Kandidatenzüge rechts" width="720">

## Screenshot einlesen

<img src="docs/screenshots/07-screenshot-import.png" alt="Vorschau einer erkannten Stellung mit deckenden weißen Figuren und getrennter Auswahl für Ausrichtung und Zugrecht" width="300">

Wähle auf der Startseite **Screenshot einlesen** und öffne eine PNG-, JPEG-, WebP- oder AVIF-Datei. Alternativ kannst du ein kopiertes Bild mit Strg+V bzw. ⌘V einfügen. Das gesamte 8×8-Brett sollte gerade und unverdeckt zu sehen sein. Der Browser sucht das Raster auch in einer Handyansicht mit Rändern. Der Import funktioniert ohne API-Schlüssel und sendet das Bild an keinen Server.

Die Erkennung vergleicht Figurenumrisse, unter anderem für klassische 2D-Bretter und die runden Duolingo-Figuren. Ungewohnte Designs, Pfeile und Animationen können zu Fehlern führen. Vergleiche die Vorschau über **Original zeigen** mit dem Bild. Orange umrahmte Felder sind unsicher. Tippe auf ein Feld, um es zu ändern.

Prüfe **Unten im Bild** und **Am Zug** getrennt. Das Zugrecht ist bei unklarem Schachstatus auf Weiß voreingestellt. Nach **Stellung übernehmen** kannst du Rochade und En passant unter **Details** einstellen. Nur bei der Startaufstellung werden die Rochaderechte automatisch aktiviert.

## 🔒 Datenschutz

Die App speichert die letzte Stellung, den Verlauf und die Einstellungen im Browser. **Screenshot einlesen** verarbeitet das Bild lokal und speichert nur die übernommene Stellung. Auch mit hinterlegtem KI-Schlüssel bleibt dieser Import lokal.

Bei **Foto analysieren** sendet der Browser das Bild an den gewählten Anbieter. Für KI-Erklärungen übermittelt er die Stellung und die Kandidatenzüge. Der Anbieter erhält bei diesen Anfragen auch deinen API-Schlüssel.

Ohne KI-Schlüssel verbindet sich die App nur mit GitHub, wo sie gehostet ist. Auch die Schriften liegen im Repo und werden nicht bei Google geladen.

---

## 🚀 Hosting auf GitHub Pages

Ein Push auf `main` startet den [Pages-Workflow](.github/workflows/deploy.yml). Er prüft die Tests, erstellt den statischen Export mit dem Pfad `/zuglotse` und veröffentlicht `out/`. Den aktuellen Stand findest du unter [GitHub Actions](https://github.com/astromatz/zuglotse/actions/workflows/deploy.yml).

> **API-Schlüssel auf dem iPhone:** Der Schlüssel liegt in `localStorage` (`zuglotse_ai_v1`). Safari und die Home-Screen-App haben getrennte Speicher; ein Schlüssel aus Safari fehlt also in der Home-Screen-App und umgekehrt. Wird das Home-Screen-Symbol gelöscht und neu angelegt, beginnt der Speicher leer. In einem Safari-Tab kann iOS den Speicher nach 7 Tagen ohne Besuch löschen. Die App bittet deshalb per `navigator.storage.persist()` um dauerhaften Speicher und zeigt in den Einstellungen unter dem Schlüssel, seit wann der Speicher besteht (`zuglotse_storage_since_v1`). Springt dieses Datum auf heute, hat das System den Speicher gelöscht. Dagegen hilft nur die **Sicherung** in den Einstellungen: „Sichern“ legt Schlüssel, Verlauf und Einstellungen als JSON-Datei ab (iPhone: Teilen-Menü → „In Dateien sichern“), „Wiederherstellen“ liest sie wieder ein (auch direkt im Willkommensdialog nach einem Löschen). Die Datei enthält den API-Schlüssel im Klartext.

> **Hinweis für die Home-Screen-App auf dem iPhone:** Die App hat keinen Service Worker. Nach einem Update die App komplett aus dem App-Umschalter schließen und neu öffnen, dann läuft die neue Version.

---

## 🛠️ Lokale Entwicklung & Build

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Lokalen Entwicklungsserver starten
npm run dev
# Browser öffnen unter: http://localhost:3000

# 3. Statischen Export für GitHub Pages / Webhosting erstellen
npm run build
# Der fertige statische Build liegt anschließend im Ordner /out
```

Den statischen Build kannst du lokal mit `npx serve out` testen. Tests der Screenshot-Erkennung, der Stellungslogik, des Engine-Starts, der Abbruchbehandlung und der Anfrage-Zeitbegrenzung: `npm test` (Node ≥ 22). Stockfish wartet auf `uciok` und `readyok`; nach einem Lade- oder Worker-Fehler lässt sich die Analyse ohne Neuladen erneut starten. Die angezeigte Suchtiefe bleibt der jeweiligen Berechnung zugeordnet.

**Technik:** Next.js 16 (statischer Export), React 19, TypeScript, Tailwind CSS 3.4, [chess.js](https://github.com/jhlywa/chess.js) für Regeln und Zuggenerierung, [react-chessboard](https://github.com/Clariity/react-chessboard) für das Brett, Stockfish (WebAssembly, Web Worker).

---

## 📁 Projektstruktur

```text
├── HANDOVER.md                   # Entwicklungsstand und Prüfschritte
├── .github/workflows/deploy.yml   # Automatischer GitHub-Pages-Deploy
├── app/
│   ├── _components/
│   │   ├── chess-app.tsx          # Arbeitsbrett: Start, Aufbau, Analyse, Dialoge
│   │   ├── screenshot-import.tsx  # Screenshot prüfen und korrigieren
│   │   ├── piece-palette.tsx      # Figurenauswahl
│   │   └── mode-sheet.tsx         # Einstellungen / KI-Schlüssel
│   ├── fonts/                     # Schachsymbole und Textschriften (mitgebündelt)
│   ├── globals.css                # Farben, Tokens, Layout des festen Bretts
│   ├── layout.tsx                 # HTML-Grundgerüst & Metadaten
│   ├── manifest.ts                # Web-App-Manifest (Home-Screen)
│   ├── opengraph-image.tsx        # Social-Vorschaubild
│   └── page.tsx                   # Einstiegsseite
├── components/
│   ├── chess/                     # Brett, Kandidatenliste, Varianten, Erklärungen, Dialoge
│   └── ui/                        # Button, Dialog, Toasts
├── hooks/
│   ├── useChessBoard.ts           # Stellung, Tippen/Ziehen, Zurücknehmen
│   ├── useStockfish.ts            # Engine-Steuerung (Web Worker)
│   ├── useAiExplanation.ts        # Optionale KI-Erklärung
│   └── useHistory.ts              # Lokaler Verlauf
├── lib/
│   ├── chess-utils.ts             # FEN, Prüfungen, Zielfelder, Zugausführung
│   ├── local-commentary.ts        # Deutsche Stellungskommentare
│   ├── opening-principles.ts      # Eröffnungen & Prinzipien
│   ├── screenshot.ts              # Lokale Raster- und Figurenerkennung
│   ├── position-repair.ts         # Korrektur erkannter Fotostellungen
│   ├── ai-providers.ts            # Gemini / OpenAI
│   └── stockfish-worker.ts        # Auswertung der Engine-Ausgabe
├── docs/screenshots/              # Bilder für diese README
├── public/                        # Icons, Manifest-Bilder, Stockfish (.js/.wasm), .nojekyll
├── next.config.js                 # Static-Export & BasePath
└── tailwind.config.ts             # Designsystem
```

---

## 🔒 Besonderheiten für GitHub Pages

1. **`.nojekyll`:** GitHub Pages würde sonst Ordner mit Unterstrich (`_next/`) ignorieren. Die Datei liegt bereits in `public/`.
2. **WebAssembly & Web Worker:** Stockfish wird als Web Worker geladen. `hooks/useStockfish.ts` ermittelt die URL zur Laufzeit, sodass die Engine sowohl auf der Domain-Wurzel als auch unter `/<repo-name>/` funktioniert.

## 📜 Lizenzen

Stockfish steht unter der GPL. Die mitgelieferte Schachfigur-Schrift hat eine eigene Lizenz, siehe [`app/fonts/zuglotse-pieces-license.txt`](app/fonts/zuglotse-pieces-license.txt). DM Sans, Plus Jakarta Sans und JetBrains Mono stehen unter der SIL Open Font License 1.1; die Lizenztexte liegen daneben in `app/fonts/`.
