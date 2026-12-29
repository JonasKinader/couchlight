/*
 * Das lebendige Winterbild: dieselbe Landschaft, aber Licht, Sonne, Mond, Wolken, Regen, Schnee, Nebel und Polarlicht
 * richten sich nach Uhrzeit, Datum und Wetter am eingestellten Ort. Das Bild wird nur alle paar Minuten neu gezeichnet.
 * Was sich bewegt, sind fertige Bilder und kleine Teile, die der Grafikchip verschiebt.
 */
var Live = (function () {
  'use strict';
  // Farben nach Sonnenhöhe in Grad. Himmel oben/unten, vier Bergketten von hinten nach vorn, See oben/unten, Tannen
  var NIGHT = ['#0a1830', '#2c4a69', '#5f7a98', '#425c78', '#2d445d', '#1d3046', '#2a4560', '#0a1626', '#0a1522'];
  var BLUE = ['#1d2f57', '#6d6f99', '#8794b8', '#62739a', '#46597a', '#2f3f5d', '#566a90', '#141f38', '#101c2e'];
  var DAY = ['#5b7fa6', '#e6dfe6', '#dfe7f0', '#b9cadb', '#8fa7bf', '#64809c', '#93abc2', '#2b4560', '#22384d'];
  var LIGHT = {
    morning: [[-14, NIGHT], [-7, BLUE], [-1, ['#3f5b8c', '#f2b9a6', '#dbbdc8', '#ab97b1', '#7f7a9a', '#565b7c', '#b494a5', '#27344f', '#1a2840']],
      [6, ['#557aa6', '#f3d3b9', '#ecdcda', '#c2bcc9', '#94a0b8', '#667a98', '#a9a8b8', '#2a4059', '#20334a']], [13, DAY]],
    evening: [[-14, NIGHT], [-7, BLUE], [-1, ['#38437a', '#f29a6e', '#dfa8a8', '#aa8099', '#776589', '#4d4c72', '#b57f82', '#232a4a', '#181f38']],
      [6, ['#4f719f', '#f6c79c', '#eed5cb', '#c5b3bf', '#9599b1', '#657492', '#b0a2ad', '#293c56', '#1f3047']], [13, DAY]]
  };
  var HIGH = ['#3f7fbd', '#d3e6f0', '#edf4f9', '#c0d5e4', '#8fafc8', '#5e85a4', '#88b0cb', '#25506f', '#1f3c50'];

  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), out = 0;
    [16, 8, 0].forEach(function (s) { var p = x >> s & 255, q = y >> s & 255; out |= Math.round(p + (q - p) * t) << s; });
    return '#' + ('00000' + out.toString(16)).slice(-6);
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function colors(up, morning) {
    var steps = LIGHT[morning ? 'morning' : 'evening'].concat([[45, HIGH]]), i = 0;
    while (i < steps.length - 2 && up > steps[i + 1][0]) i++;
    var a = steps[i], b = steps[i + 1], t = clamp((up - a[0]) / (b[0] - a[0]), 0, 1);
    return a[1].map(function (c, n) { return mix(c, b[1][n], t); });
  }

  /** Bei Wolken wird alles grauer: jede Farbe ein Stück zu einem Grau derselben Helligkeit. */
  function dull(c, t) {
    var v = parseInt(c.slice(1), 16), l = Math.round(((v >> 16) * 0.3 + (v >> 8 & 255) * 0.59 + (v & 255) * 0.11) * 0.9);
    var g = '#' + [l * 0.94, l, l * 1.07 + 6].map(function (n) { return ('0' + Math.round(clamp(n, 0, 255)).toString(16)).slice(-2); }).join('');
    return mix(c, g, t);
  }

  /** Färbt c in Richtung tone, aber so hell wie c mal gain. So passt die Farbe zu jeder Tageszeit. */
  function tint(c, tone, t, gain) {
    function light(v) { return (v >> 16) * 0.3 + (v >> 8 & 255) * 0.59 + (v & 255) * 0.11; }
    var v = parseInt(tone.slice(1), 16), k = light(parseInt(c.slice(1), 16)) * gain / light(v);
    return mix(c, '#' + [v >> 16, v >> 8 & 255, v & 255].map(function (n) { return ('0' + Math.round(clamp(n * k, 0, 255)).toString(16)).slice(-2); }).join(''), t);
  }

  // Bergketten von hinten nach vorn und Tannen, wenn es mild und wenn es heiß ist
  var GREEN = ['#9dc0b4', '#79ab8c', '#4f8a62', '#33694a', '#1c4630'], GOLD = ['#dcc59a', '#c3ab6c', '#97934f', '#66733a', '#39502a'];

  /** Ändert die Farben (Himmel, Berge, See, Tannen) nach der Temperatur: Frost, kalt, mild, heiß, mit fließenden Übergängen. */
  function warmth(c, green, hot, ice) {
    return c.map(function (v, i) {
      if (i > 1 && i < 6 || i === 8) {
        var n = i === 8 ? 4 : i - 2;
        return tint(tint(v, GREEN[n], green * 0.9, i === 8 ? 1.15 : 0.84), GOLD[n], hot * 0.8, 1.02);
      }
      if (i === 0) return tint(v, '#3f86c4', Math.max(green * 0.4, hot * 0.6), 1);
      if (i === 1) return tint(tint(v, '#cfe6ee', green * 0.5, 1), '#ffd58e', hot * 0.75, 1);
      return tint(tint(tint(v, '#4f97a8', green * 0.45, 0.95), '#c9ad74', i === 6 ? hot * 0.5 : hot * 0.15, 1), '#cfe2ee', ice * 0.85, i === 6 ? 1.25 : 1.9);
    });
  }

  /** Platz am Himmel: Osten links, Süden in der Mitte. Die Bahn bleibt in der Mitte flacher, damit die Uhr frei bleibt. */
  function spot(o) {
    var x = 960 + clamp(o.side, -130, 130) * 6.6, high = Math.sqrt(Math.max(0, Math.sin(o.up * Math.PI / 180)) / 0.91);
    var t = clamp((Math.abs(x - 960) - 260) / 280, 0, 1), rise = 190 + 150 * t * t * (3 - 2 * t);
    return [Math.round(x), Math.round((o.up < 0 ? 600 - o.up * 12 : 600) - rise * high)];
  }

  /** Der Mond, wie er gerade am Himmel steht: nur der beleuchtete Teil leuchtet. */
  function moonShape(p, r, m) {
    var edge = (r * Math.abs(1 - 2 * m.full)).toFixed(1), right = m.growing ? 1 : 0, bulge = m.full > 0.5 ? right : 1 - right;
    return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r * 5 + '" fill="url(#halo)" opacity="' + (0.25 + 0.75 * m.full).toFixed(2) + '"/>' +
      '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="#8fa9c4" opacity=".16"/>' +
      '<path transform="rotate(' + (m.growing ? 18 : -18) + ' ' + p[0] + ' ' + p[1] + ')" fill="#f3f4ec" d="M' + p[0] + ' ' + (p[1] - r) + 'A' + r + ' ' + r + ' 0 0 ' + right + ' ' + p[0] + ' ' + (p[1] + r) +
      'A' + edge + ' ' + r + ' 0 0 ' + bulge + ' ' + p[0] + ' ' + (p[1] - r) + 'Z"/>';
  }

  /** Was das Wetter bedeutet: Wolken 0 bis 1, Regen und Schnee 0 bis 3 (0,5 = Niesel), Nebel, Gewitter. Codes nach WMO, wie bei Open-Meteo. */
  function weather(w) {
    if (!w) return {cloud: 0.15, rain: 0, snow: 0, fog: false, storm: false};
    var c = w.code, few = [0, 0.2, 0.5, 1][c];
    var cloud = w.cloud === undefined || w.cloud === null ? (few === undefined ? 1 : few) : w.cloud / 100;
    var rain = c >= 51 && c <= 57 ? 0.5 : c >= 61 && c <= 67 ? [1, 1, 2, 2, 3, 3, 2, 3][c - 60] : c >= 80 && c <= 82 ? c - 79 : c >= 95 ? 3 : 0;
    var snow = c >= 71 && c <= 77 ? [1, 1, 2, 2, 3, 3, 1][c - 71] : c === 85 ? 2 : c === 86 ? 3 : 0;
    return {cloud: rain || snow ? Math.max(0.75, cloud) : cloud, rain: rain, snow: snow, fog: c === 45 || c === 48, storm: c >= 95};
  }

  /** Alles, was scene.js zum Zeichnen braucht. key ändert sich nur, wenn sich auch das Bild sichtbar ändert. */
  function state(date, at, report) {
    at = at || {lat: 49, lon: 10};
    var s = Himmel.sun(date, at), m = Himmel.moon(date, at), w = weather(report), clear = 1 - clamp((w.cloud - 0.25) / 0.6, 0, 1);
    var temp = report ? report.temp : 3, green = clamp((temp - 6) / 8, 0, 1), hot = clamp((temp - 23) / 7, 0, 1), ice = clamp((-temp - 1) / 4, 0, 1);
    var gray = (w.fog ? 0.8 : 0.75) * clamp(w.cloud * 1.2 - 0.2, 0, 1), gloom = [0, 0, 0.14, 0.4][Math.floor(w.rain)];
    var c = warmth(colors(s.up, s.side < 0), green, hot, ice).map(function (v) { return mix(dull(v, gray), '#0d1724', gloom); });
    var sun = spot(s), moon = spot(m), dark = clamp((-s.up - 5) / 7, 0, 1);
    var north = s.up < -9 && clear > 0.6 && !w.fog && !w.rain && !w.snow;
    return {
      up: s.up, sky: [c[0], c[1]], hills: c.slice(2, 6), lake: [c[6], c[7]], tree: c[8],
      sun: s.up > -5 && !w.fog && !w.rain && w.cloud < 0.93 ? {at: sun, color: mix(mix('#ffcf8a', '#fffaf0', clamp(s.up / 12, 0, 1)), '#ffe08a', hot * 0.7), strength: clear * 0.75 + 0.25} : null,
      moon: m.up > 0 && s.up < -2 && !w.fog && w.cloud < 0.93 && m.full > 0.02 ? {at: moon, front: north && moon[1] < 350, shape: moonShape(moon, 46, m), strength: (clear * 0.8 + 0.2) * clamp((-s.up - 2) / 4, 0, 1)} : null,
      stars: dark * clear, aurora: north, cloud: w.cloud, cloudColor: mix(c[1], '#ffffff', w.rain > 2 ? 0.08 : s.up > 0 ? 0.45 : 0.12), ice: ice, heat: s.up > 3 && !w.rain && !w.fog ? hot : 0, fog: w.fog, rain: w.rain, snow: w.snow, storm: w.storm, fogColor: mix(c[1], '#ffffff', s.up > 0 ? 0.3 : 0.05),
      key: [sun, moon, c, w.cloud.toFixed(1), w.rain, w.snow, w.fog, w.storm, north, m.full.toFixed(2), ice.toFixed(1), hot.toFixed(1)].join()
    };
  }

  // --- Was sich bewegt

  function random(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  /** Zeichnet ein Bild und legt es zweimal hintereinander, damit es sich endlos verschieben lässt. */
  function layer(box, name, w, h, paint, twice) {
    var d = document.createElement('div');
    d.className = name;
    for (var i = 0; i < (twice === false ? 1 : 2); i++) {
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      if (i) c.getContext('2d').drawImage(d.firstChild, 0, 0); else paint(c.getContext('2d'));
      d.appendChild(c);
    }
    box.appendChild(d);
  }

  /**
   * Viele kleine Teile, jedes für sich bewegt. Das kostet den TV viel weniger als große durchsichtige Bilder übereinander.
   * style(r) liefert das Aussehen eines Teils, null lässt es weg.
   */
  function bits(box, name, count, seed, style) {
    var r = random(seed), all = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var css = style(r);
      if (css === null) continue;
      var d = document.createElement('div');
      d.className = name;
      d.style.cssText = css;
      all.appendChild(d);
    }
    box.appendChild(all);
  }

  /** Dauer und Startpunkt der Bewegung. Der Startpunkt liegt in der Vergangenheit, damit gleich alles verteilt ist. */
  function pace(seconds, r) { return ';animation-duration:' + seconds.toFixed(2) + 's;animation-delay:-' + (r() * 2 * seconds).toFixed(2) + 's'; }

  /**
   * Regen und Schnee: 24 schmale Streifen mit mehreren Tropfen oder Flocken, die als Ganzes fallen. Viele einzelne
   * Tropfen wären dem TV zu viel (gemessen: 24 statt 50 Bilder pro Sekunde). near geht von 0 (weit weg) bis 1.
   */
  function strips(box, name, width, spread, slow, fast, seed, paint) {
    var r = random(seed), all = document.createDocumentFragment();
    for (var i = 0; i < 24; i++) {
      var c = document.createElement('canvas'), near = ((i * 7) % 24) / 23, time = slow - near * (slow - fast), g = c.getContext('2d');
      c.className = name;
      c.width = width;
      c.height = 540;
      paint(g, r, near);
      c.style.cssText = 'left:' + Math.round((i + r() * 0.8) * spread / 24 - width / 2) + 'px;animation-duration:' + time.toFixed(2) + 's;animation-delay:-' + (((i * 11) % 24 + r()) / 24 * time).toFixed(2) + 's';
      all.appendChild(c);
    }
    box.appendChild(all);
  }

  // Stärke: [Tropfen je Streifen, Länge von, bis, Sekunden bis unten von, bis, Breite, Deckkraft]
  var RAIN = {0.5: [5, 10, 24, 4.4, 3.4, 1.5, 0.5], 1: [2, 34, 74, 2.9, 2.1, 2, 0.5], 2: [4, 50, 105, 1.9, 1.35, 2.5, 0.62], 3: [5, 80, 105, 1.05, 0.75, 3.2, 0.72]};

  function drops(level) {
    var p = RAIN[level];
    return function (g, r, near) {
      for (var i = 0; i < p[0]; i++) {
        var h = p[1] + near * (p[2] - p[1]), y = (i + r() * 0.9) * (540 - h) / p[0], f = g.createLinearGradient(0, y, 0, y + h);
        f.addColorStop(0, 'rgba(220,235,247,0)');
        f.addColorStop(1, '#dcebf7');
        g.globalAlpha = p[6] * (0.55 + near * 0.45);
        g.fillStyle = f;
        g.fillRect(2 + r() * 18, y, p[5] * (0.7 + near * 0.6), h);
      }
    };
  }

  function flakes(level) {
    return function (g, r, near) {
      g.fillStyle = '#fff';
      for (var i = 0; i < 1 + level * 2; i++) {
        var s = 2 + near * near * 5.5 * (0.7 + r() * 0.3);
        g.globalAlpha = 0.55 + r() * 0.4;
        g.beginPath();
        g.arc(8 + r() * 88, 8 + (i + r() * 0.9) * 524 / (1 + level * 2), s, 0, 7);
        g.fill();
      }
    };
  }

  /** Flimmernde Luft über dem Ufer, wenn es heiß ist. */
  function shimmer(r) {
    return 'left:' + Math.round(r() * 1500 - 100) + 'px;top:' + Math.round(640 + r() * 110) + 'px;width:' + Math.round(350 + r() * 350) + 'px' + pace(2.5 + r() * 2.5, r);
  }

  /** Flache Wolken aus Kreisen mit gerader Unterkante. */
  function clouds(amount, color) {
    return function (g) {
      var r = random(13), n = Math.round(2 + amount * 9);
      for (var i = 0; i < n; i++) {
        var w = 90 + r() * (110 + amount * 90), x = (i + 0.2 + r() * 0.5) * 960 / n, y = 60 + r() * 130;
        x = Math.min(Math.max(x, w * 0.62), 960 - w * 0.62);
        g.globalAlpha = 1;
        g.save();
        g.beginPath();
        g.rect(0, 0, 960, y);
        g.clip();
        g.beginPath();
        for (var k = 0; k < 6; k++) {
          var t = k / 5 - 0.5, s = w * (0.1 + 0.13 * Math.cos(t * 3) * (0.7 + r() * 0.6));
          g.moveTo(x + t * w, y);
          g.arc(x + t * w, y - s * 0.35, s, 0, 7);
        }
        g.fillStyle = color;
        g.fill();
        g.restore();
      }
    };
  }

  function haze(color) {
    return function (g) {
      var r = random(3);
      for (var i = 0; i < 12; i++) {
        var x = 190 + r() * 580, y = 40 + r() * 120, w = 150 + r() * 40, f = g.createRadialGradient(0, 0, 0, 0, 0, w);
        f.addColorStop(0, color);
        f.addColorStop(1, color + '00');
        g.save();
        g.translate(x, y);
        g.scale(1, 0.24);
        g.globalAlpha = 0.6;
        g.fillStyle = f;
        g.fillRect(-w, -w, 2 * w, 2 * w);
        g.restore();
      }
    };
  }

  /** Polarlicht: schmale Lichtstreifen entlang einer Welle. Zwei Bilder, die abwechselnd heller werden. */
  function veil(b) {
    return function (g) {
      for (var x = 0; x < 1060; x += 3) {
        var foot = 198 - b * 62 + 24 * Math.sin(x / 130 + b * 2) + 9 * Math.sin(x / 45 + b), h = 105 + 32 * Math.sin(x / 85 + b * 3) + 12 * Math.sin(x / 21);
        var f = g.createLinearGradient(0, foot, 0, foot - h);
        f.addColorStop(0, 'rgba(109,255,180,0)');
        f.addColorStop(0.2, 'rgba(109,255,180,.7)');
        f.addColorStop(0.5, 'rgba(63,214,192,.35)');
        f.addColorStop(1, 'rgba(138,107,255,0)');
        g.globalAlpha = 0.5 + 0.35 * Math.sin(x / 105 + b * 1.7);
        g.fillStyle = f;
        g.fillRect(x, foot - h, 3, h);
      }
    };
  }

  /** Ein paar hellere Sterne, die langsam funkeln, aber nicht im Mond. */
  function star(moon) {
    return function (r) {
      var x = Math.round(r() * 1910), y = Math.round(r() * 380), size = (3 + r() * 2).toFixed(1);
      if (moon && Math.abs(x - moon.at[0]) < 60 && Math.abs(y - moon.at[1]) < 60) return null;
      return 'left:' + x + 'px;top:' + y + 'px;width:' + size + 'px;height:' + size + 'px' + pace(3 + r() * 5, r);
    };
  }

  /** Lichtstreifen auf dem See, vorn länger und dicker als hinten. */
  function wave(color) {
    return function (r) {
      var y = Math.pow(r(), 1.4) * 365, w = Math.round(50 + r() * 90 + y * 0.5);
      return 'left:' + Math.round(r() * 1980 - w / 2) + 'px;top:' + Math.round(704 + y) + 'px;width:' + w + 'px;height:' + (2 + y / 120).toFixed(1) + 'px;background:linear-gradient(90deg,' + color + '00,' + color + ',' + color + '00)' + pace(9 + r() * 12, r);
    };
  }

  /** Legt die beweglichen Bilder an, null nimmt sie weg. Was hinter einer Landschaft liegen soll, kommt in back. */
  function move(s, back, front) {
    var key = s ? [s.cloud.toFixed(1), s.cloud > 0.2, s.cloud > 0.08 && s.cloudColor, s.fog && s.fogColor, s.rain, s.snow, s.storm, s.aurora, s.stars > 0.5, s.moon && s.moon.at, s.lake[0], s.ice < 0.5, s.heat > 0.3].join() : '', box = back || document.getElementById('fx');
    if (key === (box.shown || '')) return;
    box.shown = key;
    box.textContent = '';
    if (front) front.textContent = '';
    if (!s) return;
    // Polarlicht mit zwei Schleiern und dazu Wolken wäre dem TV zu viel: entweder das eine oder das andere
    var cloudy = s.cloud > (s.aurora ? 0.2 : 0.08);
    if (s.stars > 0.5) bits(box, 'star', 16, 21, star(s.moon));
    if (s.aurora) { layer(box, 'veil', 1060, 240, veil(0), false); if (!cloudy) layer(box, 'veil two', 1060, 240, veil(1), false); }
    if (s.moon && s.moon.front) {
      var m = document.createElement('div');
      m.style.cssText = 'left:' + (s.moon.at[0] - 230) + 'px;top:' + (s.moon.at[1] - 230) + 'px;opacity:' + s.moon.strength.toFixed(2);
      m.innerHTML = '<svg width="460" height="460" viewBox="' + (s.moon.at[0] - 230) + ' ' + (s.moon.at[1] - 230) + ' 460 460">' + s.moon.shape + '</svg>';
      box.appendChild(m);
    }
    if (cloudy) layer(box, 'clouds', 960, 200, clouds(s.cloud, s.cloudColor));
    if (front) box = front;
    if (s.ice < 0.5) bits(box, 'wave', 15, 17, wave(mix(s.lake[0], '#ffffff', 0.55)));
    if (s.fog) layer(box, 'haze', 960, 200, haze(s.fogColor));
    if (s.heat > 0.3) bits(box, 'heat', 12, 11, shimmer);
    if (s.rain) strips(box, s.rain > 2 ? 'rain hard' : 'rain', 24, s.rain > 2 ? 2440 : 2110, RAIN[s.rain][3], RAIN[s.rain][4], 5, drops(s.rain));
    if (s.snow) strips(box, 'snow', 104, 1940, 26, 14, 5, flakes(s.snow));
    if (s.storm) { var f = document.createElement('div'); f.className = 'flash'; box.appendChild(f); }
  }

  return {state: state, move: move, mix: mix};
})();
