# Zuglotse – technische Übergabe

[Live-App](https://astromatz.github.io/zuglotse/) · [Bedienung](README.md#screenshot-einlesen) · [Veröffentlichungen](https://github.com/astromatz/zuglotse/actions/workflows/deploy.yml)

## Aktueller Stand

Zuglotse ist eine statische Next.js-App. Stockfish läuft als Web Worker im Browser. Seit [f188277](https://github.com/astromatz/zuglotse/commit/f188277e0dcd7236478de037d26fbda84f6b34a4) gibt es zwei getrennte Wege, eine Stellung aus einem Bild zu übernehmen.

| Einstieg | Verarbeitung | Datenfluss |
| --- | --- | --- |
| Screenshot einlesen | Digitale 2D-Bretter, Datei oder Zwischenablage | Lokale Pixelanalyse im Browser, auch bei aktivierter KI |
| Foto analysieren | Fotos über Gemini oder OpenAI | Bild und eigener Schlüssel gehen direkt an den gewählten Anbieter |

Der lokale Import hat keinen automatischen Wechsel zur KI. Bei einem Fehler kann der Nutzer das Brett enger zuschneiden oder eine andere Datei wählen.

## Vom Screenshot zum Arbeitsbrett

1. [ScreenshotImport](app/_components/screenshot-import.tsx) dekodiert das Bild, begrenzt die längste Seite auf 1.600 Pixel und liest die Pixel aus einem Canvas. Der Vergleich zeigt den erkannten Brettausschnitt.
2. [screenshot.ts](lib/screenshot.ts) sucht sieben innere Rasterlinien pro Achse und prüft das Wechselmuster der Feldfarben. Die Erkennung vergleicht pro Feld zwölf Breiten des Figurenumrisses mit hinterlegten Profilen. Für die Dame zählt die Farbe unterhalb der Krone.
3. Die Vorschau zeigt unsichere Treffer orange. Die Figurenverteilung liefert einen Vorschlag für die Blickrichtung. Eine Änderung von „Unten im Bild“ ordnet die Koordinaten neu zu. „Am Zug“ ist davon unabhängig. Weiß ist voreingestellt, außer die Stellungsprüfung erkennt, dass Schwarz am Zug sein muss.
4. Erst „Stellung übernehmen“ ersetzt in [ChessApp](app/_components/chess-app.tsx) den Arbeitsstand und setzt die Zugrücknahme zurück. Der Aufbau bleibt editierbar. En passant ist leer, Rochaderechte sind nur bei erkannter Startaufstellung aktiv.
5. [PieceIcon](components/chess/PieceIcon.tsx) verwendet die deckenden SVGs von react-chessboard für Vorschau, Figurenpalette und Umwandlung. Bei Änderungen weiße Figuren auf beiden Feldfarben prüfen.

## Lokal prüfen und veröffentlichen

Die GitHub-Action verwendet Node.js 22. Führe die folgenden Befehle im Projektverzeichnis aus. Mit `npm run dev` startest du anschließend die lokale Oberfläche.

```bash
npm install
npm test
GITHUB_ACTIONS=true GITHUB_REPOSITORY=astromatz/zuglotse npm run build
```

Der [Workflow](.github/workflows/deploy.yml) veröffentlicht nach einem Push auf `main` den Ordner `out/`. Nach erfolgreichem Deploy die Live-App unter dem Unterpfad `/zuglotse/` öffnen, eine Stellung importieren und die Stockfish-Analyse starten. Bei Ladefehlern die Anfragen für JavaScript und WASM unter diesem Pfad prüfen.

## Regressionstests und Grenzen

- [Automatisierte Tests](tests/screenshot.test.mts) erzeugen drei synthetische Rasterbilder. Sie prüfen die Figurenbelegung und Ausrichtung für ein gedrehtes grünes Brett mit Zugmarkierungen, ein Holzbrett und die Startstellung im dunklen Duolingo-Stil. Ein einfarbiges Bild und eine verdeckte Grundreihe sollen abgewiesen werden.
- Im Chromium-Test mit mobiler und großer Ansicht wurden Dateiauswahl, Zwischenablage, Abbruch, erneute Auswahl, Originalvergleich, Korrektur und Übernahme geprüft. Beim lokalen Import gab es keine externen Anfragen. Als zusätzliche reale Beispiele dienten [Duolingo-Spielanalysen](https://blog.duolingo.com/chess-game-review/) und [Rochadediagramme](https://blog.duolingo.com/how-to-castle-in-chess/).
- Die drei Vorlagen aus der Entwicklung wurden für die Tests nachgebildet. Die Originaldateien sind nicht Teil des Tests. Ein sinnvoller nächster Test ist ein echter dunkler Duolingo-Screenshot aus der iOS-Fotomediathek auf einem iPhone.
- Perspektive, verdeckte Felder, stark stilisierte Figuren und Pfeile können die Zuordnung verfälschen. Auch unmarkierte Felder mit dem Original vergleichen. Die Zuggeschichte lässt sich aus einem Einzelbild nicht zuverlässig ableiten.

## Lokale Daten

Die App speichert das Brett in `zuglotse_board_v1`, den Verlauf in `chess_history` und Einstellungen in `zuglotse_preferences_v1`. Safari und die iOS-Home-Screen-App können getrennte Speicher verwenden. [shared-key.ts](lib/shared-key.ts) schützt Schlüssel fremder Anbieter. Sicherungsdateien können den Schlüssel im Klartext enthalten und gehören nicht ins Repository.
