# Couchlight

**English** · [Deutsch](README.de.md)

A calm, fast home screen for Samsung TVs running Tizen: your apps, a large clock and a landscape that follows the time of day, the weather and the moon. No ads, no account.

![Home screen on a mild day](docs/en/tag-mild.jpg)

| Hot evening | Heavy rain |
|---|---|
| ![Evening at 31 degrees](docs/en/abend-heiss.jpg) | ![Heavy rain](docs/en/starker-regen.jpg) |
| **Snow** | **Clear night with northern lights** |
| ![Snowfall](docs/en/schnee.jpg) | ![Northern lights](docs/en/polarlicht.jpg) |
| **Buttons** | **Screensaver** |
| ![Two rows of buttons](docs/en/knoepfe.jpg) | ![Screensaver](docs/en/bildschirmschoner.jpg) |

The pictures show the page in a browser with sample apps. On the TV you see your installed apps with their own icons.

By default each tile uses the icon that the TV provides for the app. You can set your own icons and colours in the `LOOK` table in [`app/home.js`](app/home.js): one background colour per app and, if you like, an image file in the `app/icons/` folder. Third-party app logos are not included for legal reasons.

## Features

- **Apps:** change the order, hide apps and bring them back
- **Living background:** position of the sun, moon phase, clouds, rain and snow in several strengths, fog, thunderstorms, frost, heat, and northern lights on clear nights
- **More backgrounds:** drawn scenes or your own photo, sent from your phone with a QR code
- **Screensaver:** starts after 5 minutes without a key press
- **Autostart:** appears by itself when the TV is switched on
- **Inputs:** live TV and HDMI straight from the home screen

## Performance

- **Before:** it took about 30 seconds from switching on, sometimes longer, until Netflix could be started (the owner's estimate, not measured). **Now:** after switching on from standby, the home screen is in front in about 1.6 to 6.4 seconds (measured on the test TV), with the apps there to select. Couchlight does not shorten the TV's own start-up; after a power cut it takes longer.
- The living background runs at 46–50 frames per second on the test TV (2019 model), even with rain or snow.
- The screensaver computes its blur only once, not every frame. On the test TV it opens in about 0.4 seconds the first time.
- Nothing runs without reason: with no location set the app makes no internet connection, and there are no ads, no account and no statistics.

Couchlight cannot switch off what the TV itself collects. For that you have to change the consents on the TV or block the relevant servers in your network.

## Tested with

Only **one** device so far: Samsung UE58RU7179 (2019, Tizen 5.0). Other models may work, but nobody has checked. Autostart, inputs and the Home key in particular depend on the model.

Use at your own risk. This project is not affiliated with or supported by Samsung.

## Try it in a browser

Open `app/index.html` in Chrome. Arrow keys, Enter and Escape replace the remote. For English, first set `language: 'en'` in `app/config.js`. You see sample apps that do not open anything.

## Install on the TV

You need [Tizen Studio](https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/installing-tv-sdk.html), and [developer mode](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) switched on in the TV.

1. Create your own certificate in Tizen Studio. Keep it safe: the TV only accepts updates signed with the same certificate. Never upload it anywhere.
2. In `app/config.js`, set `language: 'en'` for the English interface. If you want weather, enter your location there too.
3. Package and sign the app. `MY_PROFILE` is the name of your certificate profile:

   ```bash
   bash tools/packen.sh
   ```

   ```bash
   tizen package -t wgt -s MY_PROFILE -- dist/Couchlight.wgt
   ```

4. Connect to the TV and install the app. `TV_ADDRESS` is the address of the TV in your home network, `TV_NAME` is shown by `sdb devices`:

   ```bash
   sdb connect TV_ADDRESS
   ```

   ```bash
   tizen install -n Couchlight.wgt -t TV_NAME -- dist
   ```

For an update, raise the `version` in `app/config.xml` first. You can remove Couchlight like any other app.

If Samsung's own screen or the last app still appears after switching on, turn off "Autorun Smart Hub" and "Autorun Last App" in the TV settings.

## Controls

| Key | What it does |
|---|---|
| Left, right | select an app |
| OK | open the app |
| Hold OK | move the app, down arrow hides it |
| Down | buttons: settings, background, HDMI and more |
| Back | one level back, does nothing on the home screen itself |

## Settings

Everything is in [`app/config.js`](app/config.js), with comments in German.

| Entry | Meaning |
|---|---|
| `language` | language of the interface: `'de'` for German (default), `'en'` for English |
| `place` | location for the weather, for example `{name: 'Berlin', lat: 52.52, lon: 13.41}`. `null` turns the weather off |
| `first` | apps that come first in the beginning |
| `select` | app that is selected at the start |
| `background` | first background, `'winter'` is the living one |
| `tv` | app behind the TV tile, `''` is normal live TV |
| `music` | quiet music, `''` turns it off |
| `homeTone` | detect the Home key by its key sound, `''` turns it off |
| `hidden` | names of apps that should never appear |

## Privacy

- Couchlight collects nothing and has no analytics.
- Without a location, the app does not use the internet. With a location, it asks [Open-Meteo](https://open-meteo.com/) for the weather. This sends the coordinates and, as with any request, your IP address.
- Photos go straight from the phone to the TV and stay there. The receiver is only open while the QR code is shown, for 10 minutes at most. The transfer within your Wi-Fi is not encrypted.
- The background service keeps a short log for troubleshooting, for example when an app was opened. It stays on the TV.

## Known limits

- Samsung's own screen may appear briefly right after switching on. After a power cut it takes longer, because the TV has to boot first.
- This app cannot permanently reassign the Home key. Couchlight detects it by its key sound, which does not work in every app.
- The test TV once restarted itself when it was switched on again 5 seconds after being switched off. The cause is unknown.
- The interface is available in German and English only. Set `language` in `app/config.js`; German is the default.

## Structure

| File | Purpose |
|---|---|
| `home.js`, `home.css` | tiles, buttons, controls |
| `tv.js` | connection to the TV: apps, inputs, settings |
| `dienst.js` | background service: autostart, Home key, photos |
| `himmel.js`, `lebendig.js`, `scene.js` | sun, moon, weather, landscape |
| `schoner.js` | screensaver |
| `sprache.js` | all texts in German and English |
| `tools/musik.py` | computes the background music |

## License and credits

Couchlight is released under the [MIT license](LICENSE). It contains parts of or ideas from:

- [Free My TV](https://github.com/simbasjungles/free-my-tv), MIT
- [samsung-tizen-home-launcher](https://github.com/oghuzrustamli/samsung-tizen-home-launcher), MIT
- [Figtree](https://github.com/erikdkennedy/figtree) typeface, SIL Open Font License
- Weather data by [Open-Meteo](https://open-meteo.com/), CC BY 4.0

The license texts are in [`LICENSES`](LICENSES). Samsung and Tizen are trademarks of their owners.
