# Couchlight

[English](README.md) · **Deutsch**

Eine ruhige, schnelle Startseite für Samsung-Fernseher mit Tizen: deine Apps, eine große Uhr und eine Landschaft, die sich nach Uhrzeit, Wetter und Mond richtet. Ohne Werbung und ohne Konto.

![Startseite an einem milden Tag](docs/tag-mild.jpg)

| Hitze am Abend | Starker Regen |
|---|---|
| ![Abend bei 31 Grad](docs/abend-heiss.jpg) | ![Starker Regen](docs/starker-regen.jpg) |
| **Schnee** | **Klare Nacht mit Polarlicht** |
| ![Schneefall](docs/schnee.jpg) | ![Polarlicht](docs/polarlicht.jpg) |
| **Knöpfe** | **Bildschirmschoner** |
| ![Zwei Reihen Knöpfe](docs/knoepfe.jpg) | ![Bildschirmschoner](docs/bildschirmschoner.jpg) |

Die Bilder zeigen die Seite im Browser mit Beispiel-Apps. Auf dem TV erscheinen deine installierten Apps mit ihren eigenen Symbolen.

Standardmäßig zeigt jede Kachel das Symbol, das der Fernseher für die jeweilige App mitbringt. Eigene Symbole und Farben kannst du in der `LOOK`-Tabelle in [`app/home.js`](app/home.js) eintragen: je App eine Hintergrundfarbe und, wenn du magst, eine Bilddatei im Ordner `app/icons/`. Fremde App-Logos sind aus rechtlichen Gründen nicht enthalten.

## Was es kann

- **Apps:** Reihenfolge ändern, Apps ausblenden und wieder einblenden
- **Lebendiger Hintergrund:** Sonnenstand, Mondphase, Wolken, Regen und Schnee in mehreren Stärken, Nebel, Gewitter, Frost, Hitze und Polarlicht in klaren Nächten
- **Weitere Hintergründe:** gezeichnete Motive oder ein eigenes Foto, das du per QR-Code vom Handy schickst
- **Bildschirmschoner:** kommt nach 5 Minuten ohne Tastendruck
- **Autostart:** erscheint nach dem Einschalten von selbst
- **Eingänge:** Fernsehen und HDMI direkt von der Startseite

## Leistung

- **Vorher:** Vom Einschalten dauerte es etwa 30 Sekunden, manchmal länger, bis Netflix startbar war (Schätzung des Besitzers, nicht gemessen). **Jetzt:** Nach dem Einschalten aus dem Standby ist die Startseite in rund 1,6 bis 6,4 Sekunden vorn (gemessen auf dem Test-TV), und die Apps stehen zur Auswahl. Das Hochfahren des Fernsehers selbst verkürzt Couchlight nicht; nach einem Stromausfall dauert es länger.
- Der lebendige Hintergrund läuft auf dem Test-TV (Baujahr 2019) mit 46–50 Bildern pro Sekunde, auch bei Regen oder Schnee.
- Der Bildschirmschoner rechnet seine Unschärfe nur einmal statt in jedem Bild. Auf dem Test-TV öffnet er sich beim ersten Mal in etwa 0,4 Sekunden.
- Es läuft nichts ohne Grund: ohne eingetragenen Ort baut die App keine Internetverbindung auf, und es gibt keine Werbung, kein Konto und keine Statistik.

Couchlight kann aber nicht abschalten, was der Fernseher selbst an Daten sammelt. Dafür musst du die Zustimmungen am TV ändern oder die betreffenden Server im Heimnetz sperren.

## Womit es getestet ist

Bisher nur mit **einem** Gerät: Samsung UE58RU7179 (Baujahr 2019, Tizen 5.0). Andere Modelle können funktionieren, das ist aber nicht geprüft. Besonders Autostart, Eingänge und die Home-Taste hängen vom Modell ab.

Benutzung auf eigene Gefahr. Das Projekt gehört nicht zu Samsung und wird nicht von Samsung unterstützt.

## Im Browser ansehen

Öffne `app/index.html` in Chrome. Pfeiltasten, Enter und Escape ersetzen die Fernbedienung. Es erscheinen Beispiel-Apps, die nichts öffnen.

## Auf dem TV installieren

Du brauchst [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html) und musst am TV den [Entwicklermodus](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) einschalten.

1. Lege in Tizen Studio ein eigenes Zertifikat an. Bewahre es gut auf: Updates nimmt der TV nur mit demselben Zertifikat an. Lade es nie irgendwo hoch.
2. Trag in `app/config.js` deinen Ort ein, wenn du Wetter möchtest.
3. Packe und signiere die App. `MEIN_PROFIL` ist der Name deines Zertifikatprofils:

   ```bash
   bash tools/packen.sh
   ```

   ```bash
   tizen package -t wgt -s MEIN_PROFIL -- dist/Couchlight.wgt
   ```

4. Verbinde den TV und installiere die App. `TV_ADRESSE` ist die Adresse des TVs im Heimnetz, `TV_NAME` steht in der Ausgabe von `sdb devices`:

   ```bash
   sdb connect TV_ADRESSE
   ```

   ```bash
   tizen install -n Couchlight.wgt -t TV_NAME -- dist
   ```

Für ein Update erhöhst du vorher die `version` in `app/config.xml`. Entfernen kannst du Couchlight wie jede andere App.

Kommt nach dem Einschalten trotzdem Samsungs Ansicht oder die letzte App, schalte in den TV-Einstellungen „Smart Hub automatisch starten“ und „Letzte App automatisch starten“ aus.

## Bedienung

| Taste | Wirkung |
|---|---|
| Links, rechts | App auswählen |
| OK | App öffnen |
| OK halten | App verschieben, Pfeil runter blendet sie aus |
| Pfeil runter | Knöpfe: Einstellungen, Hintergrund, HDMI und mehr |
| Zurück | eine Ebene zurück, auf der Startseite ohne Wirkung |

## Einstellungen

Alles steht mit Erklärung in [`app/config.js`](app/config.js).

| Eintrag | Bedeutung |
|---|---|
| `language` | Sprache der Oberfläche: `'de'` für Deutsch (Standard), `'en'` für Englisch |
| `place` | Ort fürs Wetter, zum Beispiel `{name: 'Berlin', lat: 52.52, lon: 13.41}`. `null` schaltet das Wetter ab |
| `first` | Apps, die anfangs vorn stehen |
| `select` | App, die beim Start ausgewählt ist |
| `background` | Hintergrund zu Beginn, `'winter'` ist der lebendige |
| `tv` | App für die Kachel TV, `''` ist das normale Fernsehen |
| `music` | leise Musik, `''` schaltet sie ab |
| `homeTone` | Home-Taste am Tastenton erkennen, `''` schaltet es ab |
| `hidden` | App-Namen, die nie erscheinen sollen |

## Datenschutz

- Couchlight sammelt nichts und hat keine Statistik.
- Ohne Ort geht die App nicht ins Internet. Mit Ort fragt sie das Wetter bei [Open-Meteo](https://open-meteo.com/) ab. Dabei werden die Koordinaten und wie bei jedem Abruf deine Internetadresse übertragen.
- Fotos gehen direkt vom Handy zum TV und bleiben dort. Der Empfang ist nur offen, solange der QR-Code zu sehen ist, höchstens 10 Minuten. Die Übertragung im WLAN ist nicht verschlüsselt.
- Der Hintergrunddienst schreibt ein kurzes Protokoll zur Fehlersuche, zum Beispiel wann welche App geöffnet wurde. Es bleibt auf dem TV.

## Bekannte Grenzen

- Direkt nach dem Einschalten kann kurz Samsungs Ansicht zu sehen sein. Nach einem Stromausfall dauert es länger, weil der TV erst hochfährt.
- Die Home-Taste lässt sich mit dieser App nicht fest umbelegen. Couchlight erkennt sie am Tastenton, das klappt nicht in jeder App.
- Einmal hat sich der Test-TV neu gestartet, als er 5 Sekunden nach dem Ausschalten wieder eingeschaltet wurde. Die Ursache ist unbekannt.
- Die Oberfläche gibt es nur auf Deutsch und Englisch. Umstellen kannst du sie mit `language` in `app/config.js`, Standard ist Deutsch.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `home.js`, `home.css` | Kacheln, Knöpfe, Bedienung |
| `tv.js` | Verbindung zum TV: Apps, Eingänge, Einstellungen |
| `dienst.js` | Hintergrunddienst: Autostart, Home-Taste, Fotos |
| `himmel.js`, `lebendig.js`, `scene.js` | Sonne, Mond, Wetter, Landschaft |
| `schoner.js` | Bildschirmschoner |
| `sprache.js` | alle Texte auf Deutsch und Englisch |
| `tools/musik.py` | berechnet die Hintergrundmusik |

## Lizenz und Dank

Couchlight steht unter der [MIT-Lizenz](LICENSE). Darin stecken Teile oder Ideen aus:

- [Free My TV](https://github.com/simbasjungles/free-my-tv), MIT
- [samsung-tizen-home-launcher](https://github.com/oghuzrustamli/samsung-tizen-home-launcher), MIT
- Schrift [Figtree](https://github.com/erikdkennedy/figtree), SIL Open Font License
- Wetterdaten von [Open-Meteo](https://open-meteo.com/), CC BY 4.0

Die Lizenztexte liegen in [`LICENSES`](LICENSES). Samsung und Tizen sind Marken ihrer Inhaber.
