/* Alle sichtbaren Texte der Startseite auf Deutsch und Englisch. Welche Sprache gilt, steht in config.js (language). */
var Sprache = (function () {
  'use strict';
  var DE = {
    days: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
    months: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    date: '{0}, {1}. {2}',
    clear: 'klar', fewClouds: 'leicht bewölkt', overcast: 'bedeckt', fog: 'Nebel', drizzle: 'Nieselregen', lightRain: 'leichter Regen', rain: 'Regen', heavyRain: 'starker Regen',
    lightSnow: 'leichter Schneefall', snow: 'Schnee', heavySnow: 'starker Schneefall', showers: 'Schauer', snowShowers: 'Schneeschauer', storm: 'Gewitter',
    auto: 'Automatisch nach Uhrzeit', morgen: 'Bergsee am Morgen', tag: 'Bergsee am Tag', abend: 'Bergsee am Abend', nacht: 'Bergsee bei Nacht',
    polarlicht: 'Polarlicht', winter: 'Lebendig mit echtem Wetter', meer: 'Meer', photo: 'Foto {0}',
    settings: 'Einstellungen', samsungBar: 'Samsung-Leiste', getApps: 'Apps installieren', liveTv: 'Normales TV', chooseApps: 'Apps auswählen', background: 'Hintergrund', phonePhoto: 'Foto vom Handy',
    musicOff: 'Musik aus', musicOn: 'Musik an', saver: 'Bildschirmschoner', myApps: 'Nur meine Apps', allApps: 'Alle Apps zeigen',
    hidden: '{0} (ausgeblendet)',
    hintDelete: 'Noch einmal Pfeil runter löscht dieses Foto',
    hintPick: 'Mit den Pfeilen wechseln, OK übernimmt, Zurück bricht ab', hintPickOwn: 'Mit den Pfeilen wechseln, OK übernimmt, Zurück bricht ab, runter löscht das Foto',
    hintMove: 'Links und rechts verschiebt, runter blendet aus, OK fertig', hintMoveGone: 'Links und rechts verschiebt, runter blendet wieder ein, OK fertig',
    hintChoose: 'OK blendet die App ein oder aus, Zurück ist fertig', hintApps: 'OK halten zum Verschieben und Ausblenden, Pfeil runter für HDMI und mehr',
    photoSet: 'Dein Foto ist jetzt der Hintergrund.', photoNotSaved: 'Das Foto ist da, ließ sich aber nicht speichern.', onlyOnTv: 'Das geht nur auf dem TV.',
    codeSoon: 'Der Code kommt gleich.', codeReady: 'Der Code gilt zehn Minuten. Mit Zurück geht es zur Startseite.', noPhoto: 'Der TV kann gerade kein Foto annehmen.',
    cannotOpen: '{0} lässt sich gerade nicht öffnen.', oneApp: 'Eine App muss übrig bleiben.',
    step1: '1. Verbinde das Handy mit eurem WLAN.', step2: '2. Scanne den Code mit der Kamera.', step3: '3. Such ein Foto aus und sende es.'
  };
  var EN = {
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    date: '{0}, {1} {2}',
    clear: 'clear', fewClouds: 'partly cloudy', overcast: 'overcast', fog: 'fog', drizzle: 'drizzle', lightRain: 'light rain', rain: 'rain', heavyRain: 'heavy rain',
    lightSnow: 'light snow', snow: 'snow', heavySnow: 'heavy snow', showers: 'showers', snowShowers: 'snow showers', storm: 'thunderstorm',
    auto: 'Automatic by time of day', morgen: 'Mountain lake, morning', tag: 'Mountain lake, day', abend: 'Mountain lake, evening', nacht: 'Mountain lake, night',
    polarlicht: 'Northern lights', winter: 'Living, with real weather', meer: 'Sea', photo: 'Photo {0}',
    settings: 'Settings', samsungBar: 'Samsung bar', getApps: 'Install apps', liveTv: 'Live TV', chooseApps: 'Choose apps', background: 'Background', phonePhoto: 'Photo from phone',
    musicOff: 'Music off', musicOn: 'Music on', saver: 'Screensaver', myApps: 'Only my apps', allApps: 'Show all apps',
    hidden: '{0} (hidden)',
    hintDelete: 'Press down again to delete this photo',
    hintPick: 'Change with the arrows, OK applies, Back cancels', hintPickOwn: 'Change with the arrows, OK applies, Back cancels, down deletes the photo',
    hintMove: 'Left and right move the app, down hides it, OK when done', hintMoveGone: 'Left and right move the app, down shows it again, OK when done',
    hintChoose: 'OK shows or hides the app, Back when done', hintApps: 'Hold OK to move or hide an app, press down for HDMI and more',
    photoSet: 'Your photo is now the background.', photoNotSaved: 'The photo arrived but could not be saved.', onlyOnTv: 'This only works on the TV.',
    codeSoon: 'The code will appear in a moment.', codeReady: 'The code is valid for ten minutes. Press Back to return to the home screen.', noPhoto: 'The TV cannot receive a photo right now.',
    cannotOpen: '{0} cannot be opened right now.', oneApp: 'At least one app has to stay.',
    step1: '1. Connect your phone to your Wi-Fi.', step2: '2. Scan the code with the camera.', step3: '3. Choose a photo and send it.'
  };
  var english = window.CONFIG.language === 'en', words = english ? EN : DE;

  /** Der Text zu einem Schlüssel. {0}, {1} ... werden durch die weiteren Angaben ersetzt. */
  function text(key) {
    var more = arguments;
    return words[key].replace(/\{(\d)\}/g, function (all, n) { return more[+n + 1]; });
  }

  function date(d) { return text('date', words.days[d.getDay()], d.getDate(), words.months[d.getMonth()]); }

  // Feste Texte in index.html
  document.documentElement.lang = english ? 'en' : 'de';
  [].forEach.call(document.querySelectorAll('[data-text]'), function (e) { e.textContent = text(e.getAttribute('data-text')); });

  return {english: english, text: text, date: date};
})();
