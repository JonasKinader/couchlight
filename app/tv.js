/*
 * Verbindung zum Samsung-TV: installierte Apps, Eingänge, Einstellungen.
 * Startwege, Ausblendliste und Eingangswechsel stammen aus Free My TV (MIT, siehe LICENSES/LICENSE-free-my-tv.txt).
 * Im normalen Browser liefert die Datei Beispiel-Apps. Reines ES5 für ältere TVs.
 */
var TV = (function () {
  'use strict';
  var say = Sprache.text;
  var tizen = window.tizen, samsung = !!(tizen && tizen.application);
  // Baujahre 2017 und 2018: Netflix bleibt schwarz, wenn eine App es normal startet, und das Öffnen der
  // Einstellungen friert den TV ein.
  var old = samsung && /Tizen [34]\./.test(navigator.userAgent);
  var VIEWER = 'org.tizen.tv-viewer', HUB = 'com.samsung.tv.csfs';

  // Systemteile, die die App-Liste mit aufführt. Dazu gehören Werksmenü und Dienste: nie anzeigen, nie starten.
  var HIDDEN = new RegExp('^(TvStart|org\\.volt\\.|org\\.tizen\\.(?!browser$|netflix|primevideo$|apple\\.apple-music$)|org\\.tizen\\.netflixlowmem$|ise-|ug-|com\\.samsung\\.TagerWeb$|jLU2jKvbyN\\.|yL49PNFmjW\\.|sOCceB3uAn\\.|d75857a5-)' +
    '|[Ss]ervice$|[Dd]aemon|Preview$|syspopup|[Hh]elper$|AdPlayer|AdSuite|[Kk]eyboard|\\.OTApp$|^com\\.samsung\\.calendar-account-manager' +
    '|^com\\.samsung\\.tv\\.(?!SmartThingsApp$|aria-video$|gaminghub$)|^com\\.samsung\\.tizen\\.' +
    '|^com\\.samsung\\.(ep[-.]|rdm[-.]|SelfDiagnosis$|mtm-banner$|hitcomp$|video-test$)|^com\\.sausng\\.|^adplatform\\.' +
    '|^(unified-drm-|lib-|p2p-asm|mobilebff$|comss$|acm-watcher$|dmr_service_app$|aifw-|csapi-|capi-|ep-|test-|emergency-log-transmitter$|samsung-easy-support$)');

  // Innenleben des TVs, das er trotzdem als App meldet
  var INNER = ['preview', 'PrivacyChoices', 'TCF Boot CMP Service', 'TVDeviceManager'];
  // Das laufende Fernsehprogramm, als Kachel wie eine App.
  var LIVE = {id: 'live', name: 'TV', icon: ''};

  var SAMPLE = ['Netflix', 'Prime Video', 'Disney+', 'YouTube', 'Crunchyroll', 'ARD Mediathek', 'ZDF', 'Spotify', 'RTL+', 'WOW', 'Twitch'];

  function key(name) { return String(name).toLowerCase().replace(/[^a-z0-9+]/g, ''); }

  /** Manche Apps hängen Werbung an ihren Namen: "Spotify - Music and Podcasts" wird "Spotify". */
  function short(name) { return name.split(/\s+[-–—|:]\s+/)[0].trim() || name; }

  function apps(done) {
    if (!samsung) {
      done([LIVE].concat(SAMPLE.map(function (n) { return {id: key(n), name: n, icon: ''}; })));
      return;
    }
    try {
      var self = tizen.application.getCurrentApplication().appInfo.id;
      tizen.application.getAppsInfo(function (list) {
        var out = [LIVE];
        list.forEach(function (a) {
          if (!a.id || a.id === self || a.id === window.CONFIG.tv || a.show === false || HIDDEN.test(a.id) || INNER.indexOf(a.name) >= 0) return;
          var icon = a.iconPath || '';
          if (icon && icon.indexOf('://') < 0) icon = 'file://' + icon;
          out.push({id: a.id, name: a.name || a.id, icon: icon});
        });
        // Das eingebaute Netflix nur, wenn das aus dem Store fehlt.
        if (out.some(function (a) { return /\.Netflix$/.test(a.id); })) {
          out = out.filter(function (a) { return a.id.indexOf('org.tizen.netflix') !== 0; });
        }
        var names = out.map(function (a) { return short(a.name); });
        out.forEach(function (a, i) { if (names.indexOf(names[i]) === names.lastIndexOf(names[i])) a.name = names[i]; });
        done(out);
      }, function () { done(null); });
    } catch (e) { done(null); }
  }

  /** Startet eine App über den TV selbst (127.0.0.1), so wie es ein Handy beim Übertragen macht. */
  function local(port, path, wait, done) {
    var x = new XMLHttpRequest(), over = false;
    function end(ok) { if (!over) { over = true; done(ok); } }
    x.open('POST', 'http://127.0.0.1:' + port + path, true);
    x.timeout = wait;
    x.onload = function () { end(x.status === 200 || x.status === 201); };
    x.onerror = x.ontimeout = function () { end(false); };
    x.send('');
  }

  function start(id, done) {
    try {
      tizen.application.launch(id, function () { done(true); }, function () { done(false); });
    } catch (e) { done(false); }
  }

  function launch(app, done) {
    if (!samsung) { if (window.PREVIEW) window.PREVIEW(app.name); done(true); return; }
    if (app.id === LIVE.id) {
      if (!window.CONFIG.tv) { show('TV', 1, done); return; }
      tell(window.CONFIG.tv);
      start(window.CONFIG.tv, function (ok) {
        if (!ok) { show('TV', 1, done); return; }
        // Der TV meldet auch dann Erfolg, wenn die App gar nicht erscheint. Dann eben das normale Fernsehen.
        setTimeout(function () { if (document.hidden) done(true); else show('TV', 1, done); }, 3500);
      });
      return;
    }
    tell(app.id);
    if (old && key(app.name) === 'netflix') {
      local(8001, '/api/v2/applications/11101200001', 30000, function (ok) {
        if (ok) { done(true); return; }
        local(8080, '/ws/apps/Netflix', 8000, function (ok2) { if (ok2) done(true); else start(app.id, done); });
      });
      return;
    }
    start(app.id, done);
  }

  /** Sagt dem Dienst, welche App jetzt vorn ist (leer = die Startseite, null = irgendetwas anderes). Er achtet dann auf die Home-Taste. */
  function tell(id) {
    if (samsung && window.CONFIG.homeTone) ask(id ? 'app/' + window.CONFIG.homeTone + '/' + encodeURIComponent(id) : id === null ? 'weg/' + window.CONFIG.homeTone : 'da', 'text', function () {});
  }

  /** Meldet dem Dienst, dass die Startseite gerade zu sehen ist. Darauf wartet er nach dem Einschalten. */
  function visible() { if (samsung && window.CONFIG.homeTone) ask('hier', 'text', function () {}); }

  /** Hebt auf, was der Dienst über die Home-Taste notiert hat. Es bleibt auf dem TV und hilft nur bei der Fehlersuche. */
  function keep(old, done) {
    if (samsung) ask('log', 'text', function (r) {
      var lines = [];
      try { lines = JSON.parse(r).log; } catch (e) {}
      var all = old || [];
      lines.forEach(function (l) { if (all.indexOf(l) < 0) all.push(l); });
      done(all.slice(-150));
    });
  }

  /** Startet den Dienst (dienst.js), falls er noch nicht läuft. */
  function service(done, fail) {
    try {
      tizen.application.launchAppControl(new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null, []),
        tizen.application.getCurrentApplication().appInfo.id.split('.')[0] + '.Dienst', done, fail);
    } catch (e) { setTimeout(fail, 0); }
  }

  function sources(done) {
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
        done((v.connected || []).concat(v.disconnected || []));
      }, function () { done([]); });
    } catch (e) { done([]); }
  }

  /** Einstellungen und Samsungs Ansichten, dahinter die Eingänge (input): [{name, open(done), input}]. */
  function shortcuts(done) {
    if (!samsung) {
      done([say('settings'), say('samsungBar'), say('getApps'), say('liveTv'), 'HDMI 1', 'HDMI 2'].map(function (n, i) {
        return {name: n, input: i > 2, open: function (d) { launch({name: n}, d); }};
      }));
      return;
    }
    sources(function (list) {
      var out = [];
      if (!old) out.push({name: say('settings'), open: settings});
      out.push({name: say('samsungBar'), open: function (d) { start(HUB, d); }});
      out.push({name: say('getApps'), open: function (d) { start('com.samsung.tv.store', d); }});
      if (window.CONFIG.tv) out.push({name: say('liveTv'), input: true, open: function (d) { show('TV', 1, d); }});
      list.filter(function (s) { return s.type === 'HDMI'; })
        .sort(function (a, b) { return a.number - b.number; })
        .forEach(function (s) {
          out.push({name: s.editName || 'HDMI ' + s.number, input: true, open: function (d) { show('HDMI', s.number, d); }});
        });
      done(out);
    });
  }

  function show(type, number, done) {
    sources(function (list) {
      var s = list.filter(function (x) { return x.type === type && x.number === number; })[0];
      function viewer() { tell(VIEWER); start(VIEWER, done); }
      if (!s) { if (type === 'TV') viewer(); else done(false); return; }
      try {
        tizen.tvwindow.setSource(s, viewer, function () { if (type === 'TV') viewer(); else done(false); });
      } catch (e) { done(false); }
    });
  }

  function settings(done) {
    function menu() { start('org.tizen.menu', done); }
    try {
      tizen.application.launchAppControl(
        new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/setting', null, null, null, []),
        null, function () { done(true); }, menu);
    } catch (e) { menu(); }
  }

  /*
   * Foto vom Handy: startet den Dienst und fragt ihn, bis ein Foto da ist. ready(adresse) kommt, sobald
   * der QR-Code gezeigt werden kann, got(blob) mit dem Foto, fail() wenn der Dienst nicht läuft. Gibt eine Stopp-Funktion zurück.
   */
  var SERVICE = 'http://127.0.0.1:8135/';

  function ask(path, type, done) {
    var x = new XMLHttpRequest();
    x.open('GET', SERVICE + path, true);
    x.responseType = type;
    x.timeout = 8000;
    x.onload = function () { done(x.status === 200 ? x.response : null, true); };
    x.onerror = x.ontimeout = function () { done(null, false); };
    x.send();
  }

  function receive(ready, got, fail) {
    var over = false, tries = 0, lost = 0;
    function stop() { if (!over) { over = true; ask('ende', 'text', function () {}); } }
    function broken() { if (!over) { over = true; fail(); } }
    function hello() {
      if (over) return;
      ask(Sprache.english ? 'neu/en' : 'neu', 'text', function (r) {
        if (over) return;
        var url = '';
        try { url = JSON.parse(r).url; } catch (e) {}
        if (url) { ready(url); setTimeout(poll, 1000); } else if (++tries < 12) setTimeout(hello, 700); else broken();
      });
    }
    function poll() {
      if (over) return;
      ask('foto', 'blob', function (blob, alive) {
        if (over) return;
        if (blob && blob.size) { stop(); got(blob); return; }
        lost = alive ? 0 : lost + 1;
        if (lost > 4) broken(); else setTimeout(poll, 1000);
      });
    }
    service(hello, broken);
    return stop;
  }

  return {samsung: samsung, key: key, apps: apps, launch: launch, shortcuts: shortcuts, receive: receive, service: service, tell: tell, visible: visible, keep: keep};
})();
