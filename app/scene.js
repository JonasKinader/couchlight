/* Der Hintergrund: gezeichnete Landschaften oder eigene Fotos (config.js). Gezeichnet wird nur beim Wechsel. */
var Scene = (function () {
  'use strict';
  // Himmel oben/unten, Sonne oder Mond (x, y, Radius, Farbe), vier Bergketten von hinten nach vorn, See oben/unten, Tannen
  var LOOKS = {
    morgen: {sky: ['#3f6f9c', '#f6c3a0'], sun: [1180, 530, 60, '#fff0cf'], hills: ['#c98f8d', '#94707f', '#5f5668', '#35404f'], lake: ['#c08f86', '#22384a'], tree: '#16242e'},
    tag: {sky: ['#1f6fb2', '#a9d8ea'], sun: [1560, 250, 66, '#fffbe6'], hills: ['#8fbccd', '#5f97ae', '#38708a', '#1f5068'], lake: ['#4d97b1', '#0f4259'], tree: '#0d3243'},
    abend: {sky: ['#2b2f5e', '#f08a5b'], sun: [1290, 550, 74, '#ffdf9e'], hills: ['#c0605f', '#8a4660', '#553655', '#2d2842'], lake: ['#b45a5b', '#1e2140'], tree: '#15172e'},
    nacht: {sky: ['#071426', '#1e4257'], sun: [1560, 250, 46, '#e9f1f2'], hills: ['#234a5e', '#1a394c', '#122a3a', '#0c1f2d'], lake: ['#1d4358', '#07131f'], tree: '#050f18'},
    polarlicht: {sky: ['#050d1f', '#14505a'], sun: [420, 210, 0, '#7ff0c0'], hills: ['#1c4a55', '#143742', '#0d2731', '#081a22'], lake: ['#1a5a5c', '#050f1a'], tree: '#040d14'},
    winter: null,  // lebendig, die Farben kommen aus lebendig.js
    meer: {sky: ['#3a3f7a', '#ffb27a'], sun: [960, 610, 120, '#ffe7ad'], hills: [], lake: ['#c9765f', '#1c2a55'], tree: ''}
  };
  var NAMES = {auto: 'Automatisch nach Uhrzeit', morgen: 'Bergsee am Morgen', tag: 'Bergsee am Tag', abend: 'Bergsee am Abend', nacht: 'Bergsee bei Nacht',
    polarlicht: 'Polarlicht', winter: 'Lebendig mit echtem Wetter', meer: 'Meer'};
  var SHORE = 700, now = '';

  function random(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  /** Ein Bergkamm als Punkte: Zacken, deren Höhe einer weichen Welle folgt. */
  function ridge(seed, base, height, step) {
    var r = random(seed), p = [], a = r() * 6, b = r() * 6;
    for (var x = -60; x <= 1980; x += step * (0.6 + r() * 0.8)) {
      var wave = 0.55 + 0.3 * Math.sin(x / 310 + a) + 0.15 * Math.sin(x / 120 + b);
      p.push([Math.round(x), Math.round(base - height * wave * (0.72 + 0.28 * r()))]);
    }
    p.push([1990, base - height * 0.4]);
    return p;
  }

  function area(points, floor) {
    return 'M-60 ' + floor + 'L' + points.map(function (q) { return q[0] + ' ' + Math.round(q[1]); }).join('L') + 'L1990 ' + floor + 'Z';
  }

  /** Tannen: drei nach unten breiter werdende Dreiecke je Baum. */
  function firs(from, to, seed, size) {
    var r = random(seed), d = '', y = SHORE + 6;
    for (var x = from; x < to; x += size * (0.2 + r() * 0.24)) {
      var h = Math.round(size * (0.55 + r() * 0.8)), c = Math.round(x);
      for (var i = 0; i < 3; i++) {
        var top = Math.round(y - h * (1 - i * 0.24)), foot = Math.round(y - h * (0.56 - i * 0.28)), w = Math.round(h * (0.1 + i * 0.055));
        d += 'M' + c + ' ' + top + 'L' + (c + w) + ' ' + foot + 'L' + (c - w) + ' ' + foot + 'Z';
      }
    }
    return d;
  }

  /** Bergketten mit Tannen davor. tops: Höhe der Ketten von hinten nach vorn. */
  function land(hills, tree, tops) {
    var rows = [[11, 300, 95], [23, 235, 80], [37, 160, 70], [58, 85, 60]];
    return hills.map(function (c, i) { return '<path fill="' + c + '" d="' + area(ridge(rows[i][0], SHORE, tops ? tops[i] : rows[i][1], rows[i][2]), SHORE) + '"/>'; }).join('') +
      (tree && '<path fill="' + tree + '" d="' + firs(-20, 330, 5, 120) + firs(1500, 1950, 9, 140) + '"/>');
  }

  function stars(count, height, seed) {
    var r = random(seed), out = '';
    for (var i = 0; i < count; i++) out += '<circle cx="' + Math.round(r() * 1920) + '" cy="' + Math.round(r() * height) + '" r="' + (0.8 + r() * 1.5).toFixed(1) + '" fill="#fff" opacity="' + (0.35 + r() * 0.6).toFixed(2) + '"/>';
    return out;
  }

  /** Eis auf dem See: Schneeflächen und feine Risse, ab strengem Frost deutlich. */
  function ice(amount) {
    if (!amount) return '';
    var r = random(61), out = '<g opacity="' + (amount * 0.8).toFixed(2) + '">', i, k;
    for (i = 0; i < 16; i++) {
      var y = SHORE + 8 + Math.pow(i / 16, 1.3) * 370, w = 90 + r() * 170 + (y - SHORE) * 0.5;
      out += '<ellipse cx="' + Math.round(r() * 1920) + '" cy="' + Math.round(y) + '" rx="' + Math.round(w) + '" ry="' + Math.round(w * 0.05) + '" fill="#fff" opacity="' + (0.08 + r() * 0.14).toFixed(2) + '"/>';
    }
    out += '<g fill="none" stroke="#fff" stroke-linejoin="round">';
    for (i = 0; i < 9; i++) {
      var x = r() * 1920, down = SHORE + 12 + r() * 60, way = r() < 0.5 ? -1 : 1, d = 'M' + Math.round(x) + ' ' + Math.round(down);
      for (k = 0; k < 6; k++) { x += way * (40 + r() * 110); down += 6 + r() * (10 + k * 14); d += 'L' + Math.round(x) + ' ' + Math.round(down); }
      out += '<path d="' + d + '" stroke-width="' + (1 + r() * 1.4).toFixed(1) + '" opacity="' + (0.3 + r() * 0.3).toFixed(2) + '"/>';
    }
    return out + '</g></g>';
  }

  function gradient(id, c) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>';
  }

  /** report: Wetter für das lebendige Winterbild, {code, cloud}. */
  function draw(name, report) {
    var live = name === 'winter' ? Live.state(window.NOW ? new Date(window.NOW) : new Date(), window.CONFIG.place, report) : null, key = name + (live ? live.key : '');
    if (key === now) return;
    now = key;
    Live.move(live);
    if (!live && !LOOKS[name]) { photo(name); return; }
    var L = live || LOOKS[name], dots = name === 'nacht' || name === 'polarlicht' ? stars(90, 330, 77) : '', shore = land(L.hills, L.tree);
    if (name === 'polarlicht') dots += aurora();
    if (live && live.stars > 0.05) dots = '<g opacity="' + live.stars.toFixed(2) + '">' + stars(130, 430, 77) + '</g>';
    var s = live ? live.sun ? live.sun.at.concat(54, live.sun.color) : [0, 0, 0, '#fff'] : L.sun, shine = live && live.sun ? ' opacity="' + live.sun.strength.toFixed(2) + '"' : '';
    if (live && live.moon && !live.moon.front) dots += '<g opacity="' + live.moon.strength.toFixed(2) + '">' + live.moon.shape + '</g>';
    var picture = '<rect width="1920" height="' + SHORE + '" fill="url(#sky)"/><rect width="1920" height="470" fill="url(#dim)"/>' + dots +
      '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] * 5 + '"' + shine + ' fill="url(#glow)"/>' +
      '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '"' + shine + ' fill="' + s[3] + '"/>' + shore +
      '<rect y="' + SHORE + '" width="1920" height="' + (1080 - SHORE) + '" fill="url(#lake)"/>' + (live ? ice(live.ice) : '') +
      '<g opacity=".28" transform="translate(0 ' + (SHORE * 1.75) + ') scale(1 -.75)">' + shore + '</g>' + (name === 'meer' ? glitter() : '');
    document.getElementById('scene').innerHTML =
      '<defs>' + gradient('sky', L.sky) + gradient('lake', L.lake) +
      // Hinter der Uhr etwas dunkler, damit sie auf hellem Himmel lesbar ist
      '<linearGradient id="dim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#102038" stop-opacity=".5"/><stop offset="1" stop-color="#102038" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="veil" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6dffb4" stop-opacity="0"/><stop offset=".2" stop-color="#6dffb4" stop-opacity=".7"/><stop offset=".5" stop-color="#3fd6c0" stop-opacity=".35"/><stop offset="1" stop-color="#8a6bff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="halo"><stop offset="0" stop-color="#dfe9f2" stop-opacity=".34"/><stop offset="1" stop-color="#dfe9f2" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="glow"><stop offset="0" stop-color="' + s[3] + '" stop-opacity="' + (name === 'nacht' ? 0.22 : 0.5) + '"/><stop offset="1" stop-color="' + s[3] + '" stop-opacity="0"/></radialGradient>' + '</defs>' + picture;
  }

  /** Polarlicht: viele schmale Lichtstreifen entlang einer Welle. */
  function aurora() {
    var out = '';
    for (var b = 0; b < 2; b++) for (var x = -20; x < 1940; x += 10) {
      var foot = 400 - b * 130 + 60 * Math.sin(x / 260 + b * 2) + 22 * Math.sin(x / 90 + b), h = 190 + 70 * Math.sin(x / 170 + b * 3) + 30 * Math.sin(x / 41);
      out += '<rect x="' + x + '" y="' + Math.round(foot - h) + '" width="10" shape-rendering="crispEdges" height="' + Math.round(h) + '" fill="url(#veil)" opacity="' + (0.4 + 0.3 * Math.sin(x / 210 + b * 1.7)).toFixed(2) + '"/>';
    }
    return out;
  }

  /** Sonnenlicht auf den Wellen, unter der Sonne am breitesten. */
  function glitter() {
    var r = random(31), out = '';
    for (var i = 0; i < 90; i++) {
      var y = SHORE + 6 + Math.pow(r(), 1.4) * 460, w = 30 + r() * 120 + (y - SHORE) * 0.15, x = 960 + (r() - 0.5) * (240 + (y - SHORE) * 0.9) - w / 2;
      out += '<rect x="' + Math.round(x) + '" y="' + Math.round(y) + '" width="' + Math.round(w) + '" height="' + (2 + (y - SHORE) / 110).toFixed(1) + '" rx="3" fill="#ffe2a8" opacity="' + (0.12 + r() * 0.35).toFixed(2) + '"/>';
    }
    return out;
  }

  function photos() { return window.CONFIG.photos || []; }

  /** Eigenes Foto, bildschirmfüllend und oben und unten etwas abgedunkelt, damit die Schrift lesbar bleibt. */
  function photo(id) {
    var p = photos().filter(function (f) { return 'foto:' + f.name === id; })[0], box = document.getElementById('scene');
    box.innerHTML = '<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".5"/><stop offset=".42" stop-opacity=".12"/><stop offset="1" stop-opacity=".6"/></linearGradient></defs>' +
      '<image width="1920" height="1080" preserveAspectRatio="xMidYMid slice"/><rect width="1920" height="1080" fill="url(#shade)"/>';
    box.querySelector('image').setAttribute('href', window.ASSETS && window.ASSETS[p.file] || p.file);
  }

  /** Alles, was man als Hintergrund wählen kann: [{id, name}]. */
  function list() {
    return Object.keys(NAMES).map(function (id) { return {id: id, name: NAMES[id]}; })
      .concat(photos().map(function (f) { return {id: 'foto:' + f.name, name: f.name, own: f.own}; }));
  }

  function part(hour) { return hour < 5 || hour >= 21 ? 'nacht' : hour < 10 ? 'morgen' : hour < 17 ? 'tag' : 'abend'; }

  return {land: land, ice: ice, stars: stars, draw: draw, part: part, list: list};
})();
