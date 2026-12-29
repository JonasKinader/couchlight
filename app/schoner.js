/*
 * Bildschirmschoner: Die Uhr steht riesig hinter den Bergen am See. Nachts mit Polarlicht, tagsüber in den Farben der
 * Tageszeit, dazu Wolken, Regen und Schnee wie draußen. Kommt nach REST Minuten ohne Tastendruck.
 */
var Saver = (function () {
  'use strict';
  var REST = 5, on = false, drawn = '', timer = null, mirror = '';
  // Himmel oben/Mitte/unten, vier Bergketten von hinten nach vorn, See oben/unten, Tannen
  var NIGHT = ['#050d1f', '#0b2c40', '#1b6a66', '#1f5560', '#154049', '#0d2c35', '#081c24', '#1c6263', '#050f1a', '#040d14'];

  function $(id) { return document.getElementById(id); }

  /** Nur der Streifen des Bildes von top bis top + height. */
  function svg(top, height, body) { return '<svg width="1920" height="' + height + '" viewBox="0 ' + top + ' 1920 ' + height + '">' + body + '</svg>'; }

  function sheet() {
    var c = document.createElement('canvas');
    c.width = 1060;
    c.height = 350;
    return c;
  }

  /** Zwei Lichtbänder, halb so groß gezeichnet. */
  function curtain(g) {
    for (var b = 0; b < 2; b++) for (var x = -20; x < 1080; x += 2.5) {
      var i = x * 2, foot = 470 - b * 170 + 70 * Math.sin(i / 260 + b * 2) + 26 * Math.sin(i / 90 + b);
      var h = (b ? 215 : 300) + (b ? 60 : 90) * Math.sin(i / 170 + b * 3) + 30 * Math.sin(i / 41) + 20 * Math.sin(i / 13);
      var f = g.createLinearGradient(0, foot / 2, 0, (foot - h) / 2);
      f.addColorStop(0, 'rgba(109,255,180,0)');
      f.addColorStop(0.12, 'rgba(109,255,180,.75)');
      f.addColorStop(0.45, 'rgba(63,214,192,.35)');
      f.addColorStop(1, 'rgba(138,107,255,0)');
      g.globalAlpha = Math.max(0.1, 0.55 + 0.3 * Math.sin(i / 210 + b * 1.7) + 0.12 * Math.sin(i / 23));
      g.fillStyle = f;
      g.fillRect(x, (foot - h) / 2, 2.75, h / 2);
    }
  }

  function draw(date, report, time, text) {
    if (!on) return;
    $('big').textContent = time;
    $('line').textContent = text;
    var s = Live.state(date, window.CONFIG.place, report);
    if (s.key === drawn) return;
    drawn = s.key;
    // Tagsüber ist der Himmel etwas tiefer als auf der Startseite, sonst wäre die helle Uhr davor kaum zu sehen
    var night = Math.max(0, Math.min(1, (-s.up - 5) / 6)), sky = [Live.mix(s.sky[0], '#1d4063', 0.35), 0, Live.mix(s.sky[1], '#3d6488', 0.55)];
    sky[1] = Live.mix(sky[0], sky[2], 0.55);
    var c = sky.concat(s.hills, s.lake, s.tree).map(function (v, i) { return Live.mix(v, NIGHT[i], night); });
    var land = Scene.land(c.slice(3, 7), c[9], [190, 170, 130, 75]);
    function fade(id, a) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + a.map(function (v, i) { return '<stop offset="' + i / (a.length - 1) + '" stop-color="' + v + '"/>'; }).join('') + '</linearGradient>'; }
    $('far').innerHTML = svg(0, 700, '<defs>' + fade('sky3', c.slice(0, 3)) + (s.sun ? '<radialGradient id="sun3"><stop offset="0" stop-color="' + s.sun.color + '" stop-opacity=".6"/><stop offset="1" stop-color="' + s.sun.color + '" stop-opacity="0"/></radialGradient>' : '') + '</defs>' +
      '<rect width="1920" height="700" fill="url(#sky3)"/>' + (night ? '<g opacity="' + night.toFixed(2) + '">' + Scene.stars(110, 420, 77) + '</g>' : '') +
      (s.sun ? '<g opacity="' + s.sun.strength.toFixed(2) + '"><circle cx="' + s.sun.at[0] + '" cy="' + s.sun.at[1] + '" r="300" fill="url(#sun3)"/><circle cx="' + s.sun.at[0] + '" cy="' + s.sun.at[1] + '" r="54" fill="' + s.sun.color + '"/></g>' : ''));
    $('near').innerHTML = svg(470, 230, land);
    $('water').innerHTML = svg(700, 380, '<defs>' + fade('lake3', c.slice(7, 9)) + '</defs><rect y="700" width="1920" height="380" fill="url(#lake3)"/>' + Scene.ice(s.ice) + '<g opacity=".3" transform="translate(0 1225) scale(1 -.75)">' + land + '</g>' +
      (night ? '<g opacity="' + (night * 0.24).toFixed(2) + '" transform="translate(-100 1080) scale(1 -1)"><image width="2120" height="380" preserveAspectRatio="none" href="' + mirror + '"/></g>' : ''));
    $('curtain').style.opacity = night;
    s.lake = c.slice(7, 9);
    s.aurora = s.moon = false;
    Live.move(s, $('behind'), $('front'));
  }

  function show() {
    if (on) return;
    on = true;
    if (!mirror) {
      // Weichzeichnen erst am fertigen Bild: Streifen für Streifen steht der TV dafür elf Sekunden still
      var raw = sheet(), c = sheet(), g = c.getContext('2d');
      curtain(raw.getContext('2d'));
      g.filter = 'blur(2.5px)';
      g.drawImage(raw, 0, 0);
      $('curtain').appendChild(c);
      mirror = c.toDataURL();
    }
    document.body.className = 'rest';
    // Erst wenn er ganz eingeblendet ist, verschwindet die Startseite dahinter
    timer = setTimeout(function () { document.body.className = 'rest full'; }, 2100);
  }

  function hide() {
    if (!on) return;
    on = false;
    drawn = '';
    clearTimeout(timer);
    document.body.className = '';
    Live.move(null, $('behind'), $('front'));
  }

  /** Samsungs eigener Bildschirmschoner bleibt weg, solange die Startseite vorn ist. */
  function samsung(allowed) {
    try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState[allowed ? 'SCREEN_SAVER_ON' : 'SCREEN_SAVER_OFF'], function () {}, function () {}); } catch (e) {}
  }

  return {show: show, hide: hide, draw: draw, samsung: samsung, on: function () { return on; }, after: REST * 60000};
})();
