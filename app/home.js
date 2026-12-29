/* Die Startseite: Uhr, Wetter, App-Kacheln, Eingänge. Bedienung mit Pfeilen, OK und Zurück. */
(function () {
  'use strict';
  var KEY = {left: 37, up: 38, right: 39, down: 40, ok: 13};
  var BACK = {10009: 1, 27: 1, 8: 1};
  var HOLD = 650;
  // Dock: ausgewählte Kachel, ihre Nachbarn, alle anderen, Abstand, Rand links und rechts
  var BIG = 288, NEAR = 224, SMALL = 176, GAP = 18, EDGE = 96;
  // Eigenes Aussehen für einzelne Apps: [Farbe, Bild aus icons/, 'logo' = mit Rand, 'zoom' = etwas größer, sonst in voller Höhe].
  // Ohne Eintrag zeigt eine Kachel das Symbol, das der TV für die App mitliefert, sonst ihren Namen.
  var LOOK = {tv: ['#3b4a5a']};
  var C = window.CONFIG, $ = function (id) { return document.getElementById(id); };
  var apps = [], bar = [], lines = [], row = 0, at = 0, pill = 0, moving = false, hold = null, held = false, busy = false, noteTimer = null;
  var picking = false, pick = 0, hintTimer = null, song = null, songTimer = null;
  var sending = null, loaded = false, sure = false;
  // all: gerade sind auch die ausgeblendeten Apps zu sehen; choosing: OK blendet Apps ein und aus, statt sie zu öffnen
  var all = false, choosing = false, report = load('wetter');
  // Wann zuletzt eine Taste gedrückt wurde, und wann die Seite zuletzt lief (im Standby steht sie still)
  var used = Date.now(), alive = Date.now();

  function load(k) { try { return JSON.parse(localStorage.getItem('start.' + k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem('start.' + k, JSON.stringify(v)); } catch (e) {} }

  function items(k) { var v = load(k); return Array.isArray(v) ? v : []; }

  function note(text) {
    $('note').textContent = text;
    $('note').className = 'show';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { $('note').className = ''; }, 3000);
  }

  // --- Reihenfolge und Kacheln

  function gone(a) { return items('weg').indexOf(a.id) >= 0; }

  function sorted(list) {
    var order = items('folge');
    function rank(a) {
      var i = order.indexOf(a.id), f = C.first.indexOf(TV.key(a.name));
      return i >= 0 ? i : f >= 0 && !order.length ? f - 100 : 1000;
    }
    return list.filter(function (a) { return C.hidden.indexOf(a.name) < 0 && (all || choosing || !gone(a)); })
      .map(function (a, i) { return {a: a, r: rank(a), i: i}; })
      .sort(function (x, y) { return x.r - y.r || x.i - y.i; })
      .map(function (x) { return x.a; });
  }

  function tile(a) {
    var d = document.createElement('div'), look = LOOK[TV.key(a.name)], src = look ? look[1] && 'icons/' + look[1] : a.icon;
    d.className = 'tile';
    if (look && look[0]) d.style.background = look[0];
    if (look && look[2]) d.className += ' ' + look[2];
    var text = document.createElement('span');
    text.textContent = a.name;
    if (!src) { d.appendChild(text); return d; }
    var img = document.createElement('img');
    img.alt = a.name;
    img.onerror = function () { d.className = 'tile'; d.textContent = ''; d.appendChild(text); };
    img.src = window.ASSETS && window.ASSETS[src] || src;
    if (!look) {
      d.className += ' own';
      var soft = img.cloneNode();
      soft.className = 'soft';
      soft.alt = '';
      d.appendChild(soft);
    }
    d.appendChild(img);
    return d;
  }

  function build(list) {
    var chosen = apps[at] && apps[at].id, box = $('apps');
    apps = sorted(list);
    box.textContent = '';
    apps.forEach(function (a) { a.el = tile(a); box.appendChild(a.el); });
    var name = document.createElement('div');
    name.id = 'name';
    box.appendChild(name);
    // Beim Start ist Netflix ausgewählt, auch wenn TV davor steht.
    at = 0;
    apps.forEach(function (a, i) { if (chosen ? a.id === chosen : TV.key(a.name) === C.select) at = i; });
    focus();
  }

  /** Größe und Platz jeder Kachel. Passt nicht alles aufs Bild, wandert die Reihe mit der Auswahl. */
  function dock() {
    var x = 0, middle = 0, spots = apps.map(function (a, i) {
      var far = Math.abs(i - at), size = row === 1 ? SMALL : far === 0 ? BIG : far === 1 ? NEAR : SMALL, spot = {x: x, size: size};
      if (far === 0) middle = x + size / 2;
      x += size + GAP;
      return spot;
    });
    var total = x - GAP, room = 1920 - EDGE * 2;
    var start = total <= room ? (1920 - total) / 2 : Math.min(EDGE, Math.max(1920 - EDGE - total, 960 - middle));
    apps.forEach(function (a, i) {
      a.el.style.transform = 'translateX(' + Math.round(start + spots[i].x) + 'px) scale(' + spots[i].size / BIG + ')';
    });
    return start + middle;
  }

  function focus() {
    slide();
    apps.forEach(function (a, i) {
      a.el.classList[row === 0 && i === at ? 'add' : 'remove']('on');
      a.el.classList[gone(a) ? 'add' : 'remove']('gone');
    });
    bar.forEach(function (b, i) { b.el.className = row === 1 && i === pill ? 'pill on' : 'pill'; });
    var name = $('name'), middle = dock();
    $('stage').className = picking ? 'picking' : moving ? 'moving' : choosing ? 'choosing' : row === 1 ? 'low' : '';
    $('pick').querySelector('b').textContent = Scene.list()[pick].name;
    if (name) {
      name.textContent = row === 0 && apps[at] ? apps[at].name + (gone(apps[at]) ? ' (ausgeblendet)' : '') : '';
      name.style.left = Math.round(middle) + 'px';
    }
    if (moving || picking || choosing) $('hint').className = '';
    $('hint').textContent = picking ? sure ? 'Noch einmal Pfeil runter löscht dieses Foto' : 'Mit den Pfeilen wechseln, OK übernimmt, Zurück bricht ab' + (Scene.list()[pick].own ? ', runter löscht das Foto' : '') : moving ? 'Links und rechts verschiebt, runter blendet ' + (gone(apps[at]) ? 'wieder ein' : 'aus') + ', OK fertig' : choosing ? 'OK blendet die App ein oder aus, Zurück ist fertig' : row === 0 ? 'OK halten zum Verschieben und Ausblenden, Pfeil runter für HDMI und mehr' : '';
  }

  /** Der Hinweis unten erscheint beim Hin- und Herbewegen und verschwindet gleich wieder. */
  function nudge() {
    $('hint').className = '';
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { if (!moving && !picking && !choosing) $('hint').className = 'off'; }, 2500);
  }

  /** Ist eine Zeile der unteren Leiste breiter als das Bild, wandert sie mit der Auswahl. */
  function slide() {
    lines.forEach(function (l, n) {
      var first = l.firstChild, last = l.lastChild, b = bar[pill].line === n ? bar[pill].el : first;
      var from = first.offsetLeft, to = last.offsetLeft + last.offsetWidth, x = 0;
      if (to - from > 1760) x = Math.max(1840 - to, Math.min(80 - from, 960 - b.offsetLeft - b.offsetWidth / 2));
      l.style.transform = 'translateX(' + Math.round(x) + 'px)';
    });
  }

  /** Wechselt in die andere Zeile, zum Knopf, der dort am nächsten liegt. */
  function toLine(n) {
    function middle(b) { return b.el.getBoundingClientRect().left + b.el.getBoundingClientRect().width / 2; }
    var x = middle(bar[pill]), near = Infinity;
    bar.forEach(function (b, i) {
      if (b.line !== n || Math.abs(middle(b) - x) >= near) return;
      near = Math.abs(middle(b) - x);
      pill = i;
    });
  }

  // --- Musik: läuft nur, solange die Startseite zu sehen ist

  function musicOn() { return !!C.music && load('musik') !== false; }

  function play() {
    clearTimeout(songTimer);
    if (!musicOn() || song || document.hidden) return;
    songTimer = setTimeout(function () {
      if (song || document.hidden || !musicOn()) return;
      song = new Audio(window.ASSETS && window.ASSETS[C.music] || C.music);
      song.loop = true;
      song.volume = 0.5;
      var p = song.play();
      if (p && p.catch) p.catch(function () { song = null; });
    }, 800);
  }

  /** Gibt den Ton ganz frei, damit die geöffnete App ihn bekommt. */
  function silence() {
    clearTimeout(songTimer);
    if (!song) return;
    song.pause();
    song.removeAttribute('src');
    song.load();
    song = null;
  }

  function toggleMusic(done) {
    save('musik', !musicOn());
    if (musicOn()) play(); else silence();
    shortcuts();
    done(true);
  }

  // --- Hintergrund

  function paint() {
    if (Saver.on()) { Saver.draw(clock(), report, $('time').textContent, $('day').textContent + (report ? ', ' + $('weather').textContent : '')); return; }
    var looks = Scene.list(), id = picking ? looks[pick].id : String(load('grund') || C.background);
    // Eigene Fotos kommen erst kurz nach dem Start aus dem Speicher.
    if (!loaded && !picking && id.indexOf('foto:') === 0) return;
    if (!looks.some(function (s) { return s.id === id; })) id = 'auto';
    Scene.draw(id === 'auto' ? window.LOOK_NOW || Scene.part(new Date().getHours()) : id, report);
  }

  function choose(done) {
    var id = (load('grund') || C.background);
    pick = 0;
    Scene.list().forEach(function (s, i) { if (s.id === id) pick = i; });
    picking = true;
    focus();
    done(true);
  }

  function chosen(keep) {
    if (keep) save('grund', Scene.list()[pick].id);
    picking = sure = false;
    paint();
    focus();
  }

  // --- Fotos vom Handy: liegen als Dateien in der Datenbank des Browsers (IndexedDB), nur auf diesem TV

  function photos(mode, work, done) {
    var end = done || function () {};
    try {
      var r = indexedDB.open('start', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('fotos', {keyPath: 'nr'}); };
      r.onerror = function () { end(null); };
      r.onsuccess = function () {
        var db = r.result, t = db.transaction('fotos', mode), q = work(t.objectStore('fotos'));
        t.oncomplete = function () { db.close(); end(q && q.result || true); };
        t.onerror = t.onabort = function () { db.close(); end(null); };
      };
    } catch (e) { end(null); }
  }

  function add(p) { C.photos.push({name: 'Foto ' + p.nr, file: URL.createObjectURL(p.bild), own: p.nr}); }

  function ownPhotos() {
    photos('readonly', function (s) { return s.getAll(); }, function (list) {
      if (list && list.length) list.forEach(add);
      loaded = true;
      paint();
    });
  }

  function arrived(blob) {
    var nr = 1 + C.photos.reduce(function (n, p) { return Math.max(n, p.own || 0); }, 0);
    photos('readwrite', function (s) { return s.put({nr: nr, bild: blob}); }, function (ok) {
      add({nr: nr, bild: blob});
      save('grund', 'foto:Foto ' + nr);
      paint();
      note(ok ? 'Dein Foto ist jetzt der Hintergrund.' : 'Das Foto ist da, ließ sich aber nicht speichern.');
    });
  }

  function remove() {
    var s = Scene.list()[pick];
    if (!s.own) return;
    if (!sure) { sure = true; focus(); return; }
    photos('readwrite', function (store) { return store.delete(s.own); });
    C.photos = C.photos.filter(function (p) { return p.own !== s.own; });
    if (load('grund') === s.id) save('grund', C.background);
    sure = false;
    pick = Math.min(pick, Scene.list().length - 1);
    paint();
    focus();
  }

  function closeSend() {
    if (!sending) return;
    sending();
    sending = null;
    $('send').className = '';
  }

  function fromPhone(done) {
    done(true);
    if (!TV.samsung) { note('Das geht nur auf dem TV.'); return; }
    $('code').textContent = '';
    $('wait').textContent = 'Der Code kommt gleich.';
    $('send').className = 'show';
    sending = TV.receive(function (url) {
      $('code').innerHTML = QR.svg(url);
      $('wait').textContent = 'Der Code gilt zehn Minuten. Mit Zurück geht es zur Startseite.';
    }, function (blob) { closeSend(); arrived(blob); }, function () { closeSend(); note('Der TV kann gerade kein Foto annehmen.'); });
  }

  // --- Bedienung

  function open() {
    if (picking) { chosen(true); return; }
    if (choosing) { toggle(); focus(); return; }
    if (busy) return;
    var target = row === 0 ? apps[at] : bar[pill];
    if (!target) return;
    if (!target.stays) silence();
    busy = true;
    // Meldet sich der TV nicht, bleibt die Startseite trotzdem bedienbar.
    var timer = setTimeout(function () { busy = false; }, 6000);
    function done(ok) {
      clearTimeout(timer);
      busy = false;
      if (!ok) { TV.tell(''); note(target.name + ' lässt sich gerade nicht öffnen.'); play(); }
    }
    if (row === 0) TV.launch(target, done); else target.open(done);
  }

  function step(by) {
    if (picking) { var n = Scene.list().length; pick = (pick + by + n) % n; sure = false; paint(); focus(); return; }
    if (row === 1) { pill = Math.max(0, Math.min(bar.length - 1, pill + by)); focus(); return; }
    var to = Math.max(0, Math.min(apps.length - 1, at + by));
    if (to === at) return;
    if (moving) apps.splice(to, 0, apps.splice(at, 1)[0]);
    at = to;
    nudge();
    focus();
  }

  function drop() {
    moving = false;
    // Ausgeblendete behalten ihren Platz am Ende der Reihe
    var ids = apps.map(function (a) { return a.id; });
    save('folge', ids.concat(items('folge').filter(function (id) { return ids.indexOf(id) < 0; })));
    nudge();
    focus();
  }

  /** Merkt sich, ob die gewählte App in deiner Auswahl ist. Mindestens eine bleibt übrig. */
  function toggle() {
    var a = apps[at], list = items('weg');
    if (gone(a)) save('weg', list.filter(function (id) { return id !== a.id; }));
    else if (apps.filter(function (b) { return !gone(b); }).length > 1) save('weg', list.concat(a.id));
    else note('Eine App muss übrig bleiben.');
  }

  /** Blendet die Kachel aus, die gerade verschoben wird, oder wieder ein, wenn gerade alle zu sehen sind. */
  function hide() {
    toggle();
    if (!gone(apps[at]) || all) { drop(); shortcuts(); return; }
    apps[at].el.parentNode.removeChild(apps[at].el);
    apps.splice(at, 1);
    at = Math.min(at, apps.length - 1);
    drop();
    shortcuts();
  }

  /** Baut die Kacheln neu auf und geht nach oben zu ihnen. */
  function view(showAll, choose) {
    all = showAll;
    choosing = choose;
    row = 0;
    build(items('apps'));
    shortcuts();
  }

  /** Bildschirmschoner an oder aus. */
  function rest(on) {
    used = Date.now();
    if (on === Saver.on()) return;
    if (on) Saver.show(); else Saver.hide();
    tick();
  }

  function down(code) {
    used = Date.now();
    // Die Taste, die den Bildschirmschoner beendet, macht sonst nichts
    if (Saver.on()) { rest(false); held = code === KEY.ok; return true; }
    if (!song) play();
    if (sending) { if (BACK[code]) closeSend(); return true; }
    if (code === KEY.left) step(-1);
    else if (code === KEY.right) step(1);
    else if (code === KEY.up && !moving && !picking) { if (row === 1 && bar[pill].line) toLine(0); else row = 0; focus(); }
    else if (code === KEY.down && moving) hide();
    else if (code === KEY.down && picking) remove();
    else if (code === KEY.down && !moving && !picking && !choosing && bar.length) { if (row === 1 && lines.length > 1) toLine(1); else if (row === 0 && bar[pill].line) toLine(0); row = 1; focus(); }
    else if (code === KEY.ok && !hold && !held) {
      hold = setTimeout(function () {
        hold = null;
        held = true;
        if (row === 0 && apps.length && !moving && !choosing) { moving = true; focus(); }
      }, HOLD);
    } else if (BACK[code]) {
      if (picking) chosen(false); else if (moving) drop(); else if (choosing) view(false, false); else if (row === 1) { row = 0; focus(); } else if (all) view(false, false);
      // Sonst nichts: Die Startseite soll stehen bleiben, dahinter läge nur Samsungs Oberfläche
    } else return code === KEY.ok || code === KEY.up || code === KEY.down;
    return true;
  }

  function up(code) {
    if (code !== KEY.ok) return;
    if (hold) {
      clearTimeout(hold);
      hold = null;
      if (moving) drop(); else open();
    }
    held = false;
  }

  document.addEventListener('keydown', function (e) { if (down(e.keyCode)) e.preventDefault(); });
  document.addEventListener('keyup', function (e) { up(e.keyCode); });

  // --- Uhr und Wetter

  var DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

  function clock() { return window.NOW ? new Date(window.NOW) : new Date(); }

  function tick() {
    if (document.hidden) return;
    var d = clock(), m = d.getMinutes();
    $('time').textContent = d.getHours() + ':' + (m < 10 ? '0' : '') + m;
    $('day').textContent = DAYS[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()];
    forecast();
    paint();
  }

  function sky(code) {
    return code === 0 ? 'klar' : code <= 2 ? 'leicht bewölkt' : code === 3 ? 'bedeckt' : code <= 48 ? 'Nebel'
      : code <= 57 ? 'Nieselregen' : code === 61 ? 'leichter Regen' : code === 65 ? 'starker Regen' : code <= 67 ? 'Regen'
      : code === 71 ? 'leichter Schneefall' : code === 75 ? 'starker Schneefall' : code <= 77 ? 'Schnee' : code <= 82 ? 'Schauer'
      : code <= 86 ? 'Schneeschauer' : 'Gewitter';
  }

  function weather(w) {
    $('weather').textContent = w ? Math.round(w.temp) + '°, ' + sky(w.code) : '';
  }

  var asked = 0;
  function forecast() {
    // Altes Wetter lieber gar nicht zeigen als falsches.
    if (report && Date.now() - report.time > 2 * 3600000) report = null;
    if (window.WEATHER) report = window.WEATHER;
    weather(report);
    if (window.WEATHER) return;
    var p = C.place, now = Date.now();
    if (!p || now - asked < 15 * 60000) return;
    asked = now;
    var x = new XMLHttpRequest();
    x.open('GET', 'https://api.open-meteo.com/v1/forecast?latitude=' + p.lat + '&longitude=' + p.lon + '&current=temperature_2m,weather_code,cloud_cover', true);
    x.timeout = 10000;
    x.onload = function () {
      try {
        var c = JSON.parse(x.responseText).current;
        report = {temp: c.temperature_2m, code: c.weather_code, cloud: c.cloud_cover, time: Date.now()};
        save('wetter', report);
        weather(report);
        paint();
      } catch (e) {}
    };
    x.send();
  }

  // --- Start: erst die Liste vom letzten Mal zeigen, dann beim TV nachfragen (das kann Sekunden dauern)

  function refresh() {
    TV.apps(function (list) {
      if (!list || !list.length || moving) return;
      var old = JSON.stringify(load('apps'));
      if (JSON.stringify(list) === old && apps.length) return;
      save('apps', list);
      build(list);
    });
  }

  function shortcuts() {
    TV.shortcuts(function (list) {
      $('bar').textContent = '';
      // Oben Einstellen und Verwalten, unten die Eingänge und Umschalter
      var top = list.filter(function (b) { return !b.input; }), low = list.filter(function (b) { return b.input; });
      top.splice(Math.max(0, top.length - 1), 0, {name: 'Apps auswählen', open: function (d) { view(false, true); d(true); }, stays: true});
      top.push({name: 'Hintergrund', open: choose, stays: true}, {name: 'Foto vom Handy', open: fromPhone, stays: true});
      if (C.music) low.push({name: musicOn() ? 'Musik aus' : 'Musik an', open: toggleMusic, stays: true});
      low.push({name: 'Bildschirmschoner', open: function (d) { rest(true); d(true); }, stays: true});
      if (all || items('weg').length) low.push({name: all ? 'Nur meine Apps' : 'Alle Apps zeigen', open: function (d) { view(!all, false); d(true); }, stays: true});
      bar = top.concat(low);
      lines = [];
      bar.forEach(function (b, i) {
        b.line = i < top.length ? 0 : 1;
        if (!lines[b.line]) {
          lines[b.line] = document.createElement('div');
          lines[b.line].className = 'line';
          $('bar').appendChild(lines[b.line]);
        }
        b.el = document.createElement('div');
        b.el.textContent = b.name;
        lines[b.line].appendChild(b.el);
      });
      pill = Math.min(pill, Math.max(0, bar.length - 1));
      focus();
    });
  }

  if (TV.samsung && C.homeTone) TV.service(function () { TV.tell(''); }, function () {});
  Saver.samsung(false);
  ownPhotos();
  tick();
  setInterval(tick, 5000);
  setInterval(function () {
    var now = Date.now(), slept = now - alive > 20000;
    alive = now;
    if (document.hidden) return;
    TV.visible();
    if (slept) rest(false); else if (!sending && now - used > (window.REST || Saver.after)) rest(true);
  }, 2000);
  TV.keep(load('protokoll'), function (l) { save('protokoll', l); });
  build(items('apps'));
  refresh();
  shortcuts();
  play();
  // Samsungs Leiste und Einstellungen liegen nur über der Seite: beim Schließen kommt der Fokus zurück, sonst nichts.
  window.addEventListener('focus', play);
  document.addEventListener('visibilitychange', function () {
    Saver.samsung(document.hidden);
    rest(false);
    if (document.hidden) { silence(); closeSend(); TV.tell(null); return; }
    play();
    TV.keep(load('protokoll'), function (l) { save('protokoll', l); });
    TV.tell('');
    clearTimeout(hold);
    hold = null;
    held = busy = false;
    tick();
    // Nach einer App wieder die eigene Auswahl zeigen
    if (all || choosing) view(false, false);
    refresh();
    shortcuts();
  });

  window.Home = {down: down, up: up, wallpaper: function (id) { save('grund', id); picking = false; paint(); focus(); }};
})();
