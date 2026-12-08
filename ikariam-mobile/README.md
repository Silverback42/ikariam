# Ikariam Mobile

Eigene, fürs Handy gebaute Erweiterung für Ikariam. Sie zeigt auf einen Blick:

- **Stadt**: alle Gebäude als Raster mit Stufe, Ausbau-Status und freien Bauplätzen, statt die breite
  Stadtkarte hin und her zu schieben. Ein Tipp öffnet das Gebäude wie auf der Karte.
- **Insel**: Sägewerk, Luxusgut, Wunder und alle Städte als Liste mit Spieler, Allianz und Status
  (inaktiv/Urlaub). Ein Tipp wählt die Stadt wie auf der Inselkarte.
- **Gold**: Bestand und Bilanz pro Stunde direkt über dem Button, im Panel die Aufschlüsselung
  (Einnahmen, Unterhalt, Forscher) und „Gold reicht noch …“ bei negativer Bilanz.
- **Kein weißer Rand** mehr unter dem (querformatigen) Spiel beim Rauszoomen.
- **Spielfenster bis unten**: Mit „Seite anpassen“ reichen Fenster wie Militär oder Kampfberichte bis zum
  Bildschirmende (Schalter „Fenster bis unten verlängern“).
- **Ressourcen**: alle Städte als Karten mit Lagerbestand (hochgerechnet bis jetzt), Füllstandsbalken
  (rot ab 90 %), Produktion pro Stunde, „voll in …“ und „Wein reicht noch …“, plus Summe über alle Städte.
- **Militär**: Truppen und Schiffe pro Stadt und gesamt, roter Hinweis bei gemeldetem Angriff.
- **Hafen-Timer (⚓)**: Öffnest du nach einem gewonnenen Kampf den Kampfbericht, merkt sich das Skript
  Zielstadt und Uhrzeit. Es zeigt, wann die verbliebenen Schiffe (z. B. Tender) zurück sind (Standard 4 Std)
  und wann du spätestens ein Schiff von deiner nächstgelegenen Stadt losschicken musst
  (Reisezeit = 20 Min pro Insel bei Tempo 60; voreingestellt Dampframme, Tempo 40, mit Poseidons Brunnen Stufe 5 = +100 %; Tempo, Poseidon-Stufe und Puffer einstellbar). Drängt ein Timer, bekommt
  der runde Button ein ⚓ (orange: in 30 Min, rot: jetzt). Timer lassen sich auch von Hand starten.
  Das Schiff schickst du selbst los.
- **Generalsübersicht (⚔)**: Für Generäle. Öffnest du in der Botschaft die Generalsansicht („Angriffe auf
  Allianzmitglieder“ und „Militäraktionen“), zeigt der Tab alle Bewegungen auf einer Karte mit Ikariam-Koordinaten:
  rot = wir werden angegriffen, blau = wir greifen an, Pfeile vom Angreifer zum Ziel, Zahl = Anzahl Angriffe auf
  die Insel. Darunter die Liste pro Zielstadt mit Live-Countdown und Ankunftszeit, laufende Kämpfe zuerst.
  Filter „Auf uns“ / „Von uns“, Tipp auf eine Insel zeigt nur deren Angriffe. Koordinaten kommen aus deinen
  Städten, besuchten Inseln und der Mitgliederliste der Botschaft (einmal öffnen genügt, dann kennt das Skript
  alle Städte der Allianz); fehlt eine (meist Gegner), Stadt antippen und Insel öffnen.
- **Seite an Bildschirmbreite anpassen**: Schalter in den Einstellungen gegen das ständige Zoomen.

> **Nur lesen und anzeigen.** Das Skript liest ausschließlich Daten, die Ikariam ohnehin an deinen
> Browser schickt, und schickt selbst keine Anfragen. Es führt keine Spielaktionen aus (Bots verstoßen
> gegen die Gameforge-Regeln). Ein Tipp auf eine Stadt ist ein ganz normaler Spiel-Link.

| Stadt | Insel (dunkel) | Gold + Lager | Rauszoomen |
|---|---|---|---|
| ![](docs/screenshots/7-stadt.png) | ![](docs/screenshots/8-insel-dunkel.png) | ![](docs/screenshots/1-ressourcen.png) | ![](docs/screenshots/5-seite-angepasst.png) |

| Ressourcen | Nach Stadtwechsel mit Angriff | Militär (dunkel) | Einstellungen |
|---|---|---|---|
| ![](docs/screenshots/1-ressourcen.png) | ![](docs/screenshots/2-nach-stadtwechsel-angriff.png) | ![](docs/screenshots/3-militaer-dunkel.png) | ![](docs/screenshots/4-einstellungen.png) |

*(Screenshots aus der Testseite mit Beispieldaten.)*

## Installation auf dem Handy (Lemur Browser)

1. In Lemur den **Chrome Web Store** öffnen und **Tampermonkey** installieren.
2. Diese Adresse öffnen:
   `https://raw.githubusercontent.com/Silverback42/ikariam/HEAD/ikariam-mobile/dist/ikariam-mobile.user.js`
   Tampermonkey bietet die Installation an → **Installieren**.
3. Ikariam öffnen. Unten rechts erscheint ein runder Button. Einmal durch alle Städte wechseln,
   dann ist die Ressourcen-Übersicht gefüllt. Für die Militär-Übersicht je Stadt einmal
   „Truppen in der Stadt“ öffnen (oder in der Militär-Karte auf den Stadtnamen tippen).
4. ikaeasy kann parallel aktiv bleiben oder auf dem Handy deaktiviert werden.

**Updates** holt Tampermonkey automatisch über `@updateURL`. Dafür muss dieses Repo **öffentlich** sein.
Ist es privat, funktioniert die Raw-Adresse nicht: Dann die Datei `dist/ikariam-mobile.user.js` aufs Handy
laden und in Tampermonkey über *Hilfsprogramme → Aus Datei importieren* installieren (und bei neuen
Versionen genauso aktualisieren).

### Alternative: als Erweiterung laden

`dist/ikariam-mobile-extension.zip` (bzw. der Ordner `dist/extension/`) ist eine Manifest-V3-Erweiterung
mit demselben Code. In Lemur unter Erweiterungen den Entwicklermodus einschalten und die .zip bzw.
den entpackten Ordner laden. Updates gibt es auf diesem Weg nur von Hand.

## Wenn etwas nicht stimmt: Debug-Export

Ikariams interne Feldnamen konnten beim Bauen nicht am echten Spiel geprüft werden. Falls Werte fehlen
oder falsch sind:

1. Panel öffnen → **Einstellungen** → **Rohdaten kopieren** (oder **Teilen**).
2. Den Text an Claude schicken. Sicherheitsschlüssel wie `actionRequest` werden vorher entfernt.
   Enthalten sind Stadtnamen, Bestände und die letzten Spielantworten.

Am meisten hilft ein Export direkt nach einem Stadtwechsel und einer direkt nach dem Öffnen von
„Truppen in der Stadt“.

## Entwicklung

Kein Bundler, keine Abhängigkeiten (nur Node ≥ 18; Playwright für die Vorschau).

```bash
cd ikariam-mobile
npm run build     # dist/ neu erzeugen (nach jeder Änderung an src/ und vor dem Commit!)
npm test          # Berechnungen und Parser mit Fixtures (node --test)
npm run preview   # Mock-Seite im Pixel-7-Profil, Prüfungen + Screenshots nach docs/screenshots/
```

| Datei | Aufgabe |
|---|---|
| `src/features/harbor.js` | Hafen-Timer: Reisezeit, nächste Stadt, Anzeige. Kampfberichte liest `capture.js`. |
| `src/core/capture.js` | Liest `ikariam.model`, Kopfzeile und mitgelesene AJAX-Antworten. **Alle Feldnamen stehen hier.** |
| `src/core/storage.js` | `localStorage`, getrennt pro Welt (Hostname) |
| `src/core/model.js` | Reine Rechenfunktionen: Hochrechnung, „voll in“, „Wein reicht“, Formatierung |
| `src/features/*.js` | Stadt-Raster, Insel-Liste, Gold, Ressourcen- und Militär-Karten |
| `src/ui/panel.js`, `styles.css` | Button, Vollbild-Panel, Tabs, Einstellungen (Shadow-DOM) |
| `src/ui/viewport.js` | Viewport-Schalter und Ausgleich des Seiten-Zooms fürs Panel |
| `build.mjs` | Fügt alles zusammen, schreibt Userscript-Header, `manifest.json` und .zip |

Für eine neue Version `version` in `package.json` erhöhen und `npm run build` ausführen,
sonst erkennt Tampermonkey das Update nicht.

## Bekannte Annahmen (noch am echten Spiel zu prüfen)

- Produktion in `ikariam.model` ist pro Sekunde (`resourceProduction`, `tradegoodProduction`),
  Weinverbrauch (`wineSpendings`) pro Stunde. Wenn vorhanden, gewinnen die Stundenwerte aus der Kopfzeile.
- Gold: `gold`, `income`, `upkeep` (negativ), `scientistsUpkeep` (negativ), `godGoldResult`, `badTaxAccountant`
  in `ikariam.model` bzw. `headerData`, Raten pro Stunde.
- Stadt/Insel: `ikariam.backgroundView.screen.data` bzw. `updateBackgroundData` (`position[]` mit `building`,
  `name`, `level`, `canUpgrade`; Insel `cities[]` mit `type`, `ownerName`, `ownerAllyTag`, `state`).
  Kartenelemente `#js_CityPosition{n}Link` / `#js_cityLocation{n}Link`, sonst normaler Spiel-Link.
- Weißer Rand: Hintergrund von `html` wird dunkel; mit „Seite anpassen“ ist Rauszoomen auf volle Breite begrenzt.
- Angriff = Klasse des Militärberaters enthält `alert` (z. B. `normalalert`).
- Stadt-Links: `?view=city&cityId=…`, Truppen: `?view=cityMilitary&activeTab=tabUnits&cityId=…`.
- Truppentabellen: Zeile mit Einheiten (`title`), darunter Zeile mit Anzahlen. Einheiten-IDs `s3xx`
  sind Landtruppen, `s2xx` Schiffe.

Lizenz: MIT. Ideen zu den Feldnamen stammen aus dem MIT-lizenzierten
[IkaEasy 0.6](https://github.com/vltansky/IkaEasy); es wurde kein Code übernommen.
