/*
 * Läuft auf dem TV neben der Startseite (Node 4, deshalb nur ES5) und hat drei Aufgaben:
 * 1. Foto vom Handy: Der Server fürs WLAN ist nur offen, solange der QR-Code auf dem Bildschirm steht, höchstens zehn
 *    Minuten, und nur unter der Adresse mit dem Zufallscode. Abholen und Beenden geht nur auf dem TV selbst (Port 8135).
 * 2. Home-Taste: siehe unten.
 * 3. Einschalten: Geht der TV aus dem Standby an, die Startseite nach vorn holen.
 */
var http = require('http'), os = require('os'), fs = require('fs'), crypto = require('crypto');
var PORT = 8134, INSIDE = 8135, LIMIT = 6 * 1024 * 1024, OPEN = 10 * 60000;
var server = null, code = '', photo = null, timer = null;

function address() {
  var nets = os.networkInterfaces(), found = '';
  Object.keys(nets).forEach(function (n) {
    nets[n].forEach(function (a) { if (!a.internal && a.family === 'IPv4' && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address)) found = found || a.address; });
  });
  return found;
}

function close() {
  clearTimeout(timer);
  code = '';
  photo = null;
  if (server) try { server.close(); } catch (e) {}
  server = null;
}

function send(res, status, type, body) {
  res.writeHead(status, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Connection': 'close'});
  res.end(body);
}

function local(req, res) {
  var part = req.url.split('/');
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (part[1] === 'app') { opened(decodeURIComponent(part[3] || ''), part[2] === 'an'); send(res, 200, 'text/plain', 'ok'); }
  else if (req.url === '/da') { front = ''; here = true; seen = Date.now(); if (!until) clearTimeout(again); send(res, 200, 'text/plain', 'ok'); }
  else if (part[1] === 'hier') { seen = Date.now(); send(res, 200, 'text/plain', 'ok'); }
  else if (part[1] === 'weg') {
    here = false;
    act = part[2] === 'an';
    if (!front) since = Date.now();
    if (!front && !until && Date.now() - shaky < 40000) awake('doch erst jetzt');
    send(res, 200, 'text/plain', 'ok');
  }
  else if (req.url === '/log') send(res, 200, 'application/json', JSON.stringify({node: process.version, front: front, act: act, screens: screens(), log: log}));
  else if (req.url === '/neu' || req.url === '/neu/en') {
    english = req.url === '/neu/en';
    share();
    code = crypto.randomBytes(5).toString('hex');
    photo = null;
    clearTimeout(timer);
    timer = setTimeout(close, OPEN);
    var ip = address();
    send(res, 200, 'application/json', JSON.stringify({url: ip ? 'http://' + ip + ':' + PORT + '/' + code : ''}));
  } else if (req.url === '/foto') {
    if (photo) send(res, 200, 'image/jpeg', photo); else send(res, 204, 'text/plain');
  } else if (req.url === '/ende') {
    send(res, 200, 'text/plain', 'ok');
    close();
  } else send(res, 404, 'text/plain', '');
}

function receive(req, res) {
  var parts = [], size = 0, over = false;
  req.on('data', function (d) {
    size += d.length;
    if (over) return;
    if (size > LIMIT) { over = true; parts = []; send(res, 413, 'text/plain', ''); req.destroy(); return; }
    parts.push(d);
  });
  req.on('end', function () {
    if (over) return;
    var all = Buffer.concat(parts);
    // Nur JPEG, und nur solange der Code noch gilt
    if (!code || all.length < 100 || all[0] !== 255 || all[1] !== 216 || all[2] !== 255) { send(res, 400, 'text/plain', ''); return; }
    photo = all;
    send(res, 200, 'text/plain', 'ok');
  });
}

function answer(req, res) {
  if (!code || req.url !== '/' + code) send(res, 404, 'text/html; charset=utf-8', '<meta name="viewport" content="width=device-width"><p style="font:20px sans-serif;margin:40px 24px">' + words().expired);
  else if (req.method === 'POST') receive(req, res);
  else send(res, 200, 'text/html; charset=utf-8', page());
}

function share() {
  if (server) return;
  server = http.createServer(answer);
  server.on('error', function () { server = null; });
  server.listen(PORT, '0.0.0.0');
}

/*
 * Home-Taste: Drückt man in einer App Home, legt der TV nur seine Leiste darüber und sagt keiner App Bescheid. Er spielt
 * aber einen Tastenton und berührt dafür /tmp/keytone. Apps wie Netflix nehmen ihre Tasten lautlos an, ein Ton in so
 * einer App heißt also: Samsungs Leiste ist aufgegangen. Verfahren aus oghuzrustamli/samsung-tizen-home-launcher (MIT).
 * Die Datei nie lesen, sie ist eine Pipe, das Lesen würde den Dienst anhalten.
 */
var TONE = '/tmp/keytone', GPU = '/sys/kernel/debug/mali0/gpu_memory', KEYBOARD = 5400, EARLY = 1200;
// In Samsungs eigenen Ansichten klingt jede Taste, dort sagt der Ton nichts.
var NOISY = /^(com\.samsung\.(?!tv\.aria-video$)|org\.volt\.|org\.tizen\.(browser|menu|tv-viewer)$)/;
// Nummern, unter denen der TV die Apps selbst führt
var NUMBERS = {'org.tizen.netflix-app': '3201907018807', 'com.samsung.tv.aria-video': '3201807016597', '9Ur5IzDKqV.TizenYouTube': '111299001912',
  'MCmYXNxgcu.DisneyPlus': '3201901017640', 'rJeHak5zRg.Spotify': '3201606009684', 'IpIKeB3u2B.HDPlusConnect': '3201810017070',
  'evKhCgZelL.AmazonIgnitionLauncher2': '3201512006785'};
// Startet der TV den Dienst von sich aus neu, liegt vielleicht eine App davor. Die Startseite meldet sich, sobald sie da ist.
var front = '', act = true, here = false, again = null, since = 0, tone = 0, log = [], ticker = null, heart = null, inside = null;

function write(what) {
  log.push(new Date().toISOString().slice(5, 23) + ' ' + what);
  if (log.length > 200) log.shift();
}

function toneTime() { try { return fs.statSync(TONE).mtime.getTime(); } catch (e) { return 0; } }

/** Grafikspeicher in KB: die Bildschirmtastatur klingt auch, belegt aber sichtbar mehr als sonst. */
function screens() {
  try {
    var s = fs.readFileSync(GPU, 'utf8'), k = /^\s*ise-\S*\s+\d+\s+(\d+)/m.exec(s), b = /csfs\s+\d+\s+(\d+)/.exec(s);
    return {keyboard: k ? +k[1] : 0, bar: b ? +b[1] : 0};
  } catch (e) { return {keyboard: 0, bar: 0, error: e.code}; }
}

function opened(id, go) {
  front = id;
  here = false;
  act = go;
  since = Date.now();
  tone = toneTime();
  write('auf ' + id);
}

/** Ist die App noch die auf dem Bildschirm? Wer übers Menü woandershin wechselt, soll nicht zurückgeholt werden. */
function showing(id, done) {
  // Für Apps ohne Nummer (ZDF, RTL+, WOW) meldet der TV immer "nicht zu sehen", auch wenn sie vorn sind.
  if (!NUMBERS[id]) { done(true); return; }
  var q = http.get({host: '127.0.0.1', port: 8001, path: '/api/v2/applications/' + NUMBERS[id]}, function (r) {
    var b = '';
    r.on('data', function (d) { b += d; });
    r.on('end', function () { var v; try { v = JSON.parse(b).visible; } catch (e) {} done(v); });
  });
  q.on('error', function () { done(); });
  q.setTimeout(1500, function () { q.abort(); });
}

function goHome(second) {
  front = '';
  since = Date.now();
  write(second ? 'Startseite öffnen' : 'zurück zur Startseite');
  // Meldet sich die Startseite nicht, noch einmal.
  clearTimeout(again);
  if (!second) again = setTimeout(function () { if (!here && !front) goHome(true); }, 4000);
  try { tizen.application.launch('TvStartDe1.Start', function () {}, function (e) { write('Fehler ' + e.name); }); } catch (e) { write('Fehler ' + e.message); }
}

/*
 * Einschalten: Danach soll immer die Startseite vorn sein, egal was vorher offen war. Bemerkt wird es auf drei Wegen: Der
 * Dienst stand still (Standby), der TV meldet auf Port 8001 wieder "on", oder der TV hat den Dienst gerade beim
 * Hochfahren gestartet (on-boot in config.xml, nach gezogenem Stecker). Ein einzelner Startbefehl geht dabei oft
 * verloren, also so lange versuchen, bis die Seite meldet, dass sie zu sehen ist, und es auch bleibt.
 */
var STILL = 4000, beat = 0, power = 'on', off = 0, shaky = 0, seen = 0, tried = 0, until = 0, calm = 0;

function awake(why, span) {
  write('TV ist an, ' + why);
  front = '';
  here = false;
  calm = tried = 0;
  until = Date.now() + (span || 40000);
  clearTimeout(again);
  again = setTimeout(settle, 300);
}

/** Läuft nach dem Einschalten alle paar Sekunden, bis die Startseite zweimal hintereinander zu sehen war. */
function settle() {
  if (front) { until = 0; return; }
  if (tried && seen > tried + 500) {
    if (++calm > 1) { until = shaky = 0; write('Startseite steht'); return; }
    tried = Date.now() - 500;
    again = setTimeout(settle, 2600);
    return;
  }
  calm = 0;
  if (Date.now() > until) { until = 0; write('Startseite kommt nicht'); return; }
  goHome(true);
  tried = Date.now();
  again = setTimeout(settle, 3000);
}

/** Läuft bei jedem Takt mit, damit das Aufwachen sofort auffällt und Samsungs Bild nur kurz zu sehen ist. */
function gap() {
  var now = Date.now(), still = beat ? now - beat : 0;
  beat = now;
  if (still > STILL) awake('Pause ' + Math.round(still / 1000) + ' s');
}

function pulse() {
  var q = http.get({host: '127.0.0.1', port: 8001, path: '/api/v2/'}, function (r) {
    var b = '';
    r.on('data', function (d) { b += d; });
    r.on('end', function () {
      var p;
      try { p = JSON.parse(b).device.PowerState; } catch (e) {}
      if (!p || p === power) return;
      write('Zustand ' + p);
      power = p;
      if (p !== 'on') { off = Date.now(); return; }
      // Kurz nach dem Ausschalten meldet der TV manchmal fälschlich "on". Dann noch auf das echte Einschalten achten.
      if (Date.now() - off < 8000) shaky = Date.now();
      awake('Zustand');
    });
  });
  q.on('error', function () {});
  q.setTimeout(1500, function () { q.abort(); });
}

function listen() {
  gap();
  var t = toneTime(), id = front, s;
  if (t === tone) return;
  tone = t;
  if (here) return;
  s = screens();
  write('Ton in ' + (id || '?') + ', Tastatur ' + s.keyboard + ', Leiste ' + s.bar);
  // Kurz nach dem Öffnen klingt noch der Tastendruck auf der Startseite nach.
  if (!act || Date.now() - since < EARLY || NOISY.test(id) || s.keyboard >= KEYBOARD) return;
  if (id) {
    showing(id, function (yes) {
      if (front !== id) return;
      if (yes === false) { front = ''; write('App nicht mehr vorn'); } else goHome();
    });
    return;
  }
  // Die App kam nicht von der Startseite, sondern zum Beispiel über die Netflix-Taste. Ist eine bekannte zu sehen?
  var asked = since;
  Object.keys(NUMBERS).forEach(function (n) {
    showing(n, function (yes) { if (yes === true && since === asked && !front && !here) goHome(); });
  });
}

function open() {
  if (inside) return;
  inside = http.createServer(local);
  inside.on('error', function (e) { write('Fehler ' + e.message); inside = null; });
  inside.listen(INSIDE, '127.0.0.1');
  tone = toneTime();
  ticker = setInterval(listen, 100);
  heart = setInterval(pulse, 2000);
  // Hat der TV den Dienst beim Hochfahren selbst gestartet?
  if (os.uptime() < 180) awake('hochgefahren', 150000);
}

function exit() {
  close();
  clearInterval(ticker);
  clearInterval(heart);
  clearTimeout(again);
  if (inside) try { inside.close(); } catch (e) {}
  inside = null;
}

// Texte der Seite, die sich auf dem Handy öffnet. Die Sprache nennt die Startseite beim Anfordern des Codes.
var english = false, WORDS = {
  de: {expired: 'Dieser Code gilt nicht mehr. Bitte am TV noch einmal „Foto vom Handy“ öffnen.', intro: 'Such ein Foto aus. Es geht direkt an den TV und nicht ins Internet.', send: 'An den TV senden', choose: 'Foto aussuchen', other: 'Anderes Foto', crop: 'So sieht es am TV aus. Mit dem Finger kannst du den Ausschnitt verschieben.', fits: 'So sieht es am TV aus.', broken: 'Dieses Foto kann der Browser nicht öffnen. Nimm bitte ein anderes.', sending: 'Wird gesendet …', done: 'Fertig. Schau auf den TV.', failed: 'Das hat nicht geklappt. Steht der Code noch auf dem TV? Dann versuch es noch einmal.', title: 'Foto für den TV', lang: 'de'},
  en: {expired: 'This code has expired. Please open “Photo from phone” on the TV again.', intro: 'Choose a photo. It goes straight to the TV and not to the internet.', send: 'Send to the TV', choose: 'Choose a photo', other: 'Another photo', crop: 'This is how it looks on the TV. Drag with your finger to move the picture.', fits: 'This is how it looks on the TV.', broken: 'The browser cannot open this photo. Please choose another one.', sending: 'Sending …', done: 'Done. Look at the TV.', failed: 'That did not work. Is the code still on the TV? Then try again.', title: 'Photo for the TV', lang: 'en'}
};

function words() { return english ? WORDS.en : WORDS.de; }

function page() { return PAGE.replace(/\{([a-z]+)\}/g, function (all, key) { return words()[key] || all; }); }

var PAGE = [
  '<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title><style>',
  '*{box-sizing:border-box;margin:0}body{min-height:100vh;padding:32px 20px;background:#14253a;color:#fff;font:18px/1.45 system-ui,sans-serif;max-width:560px;margin:0 auto}',
  'h1{font-size:30px;line-height:1.15;margin-bottom:20px}p{margin:14px 0}canvas{display:none;width:100%;border-radius:12px;touch-action:none;cursor:grab}',
  'label,button{display:block;width:100%;padding:17px;margin-top:14px;border:0;border-radius:30px;font:700 19px system-ui,sans-serif;text-align:center;cursor:pointer;background:#fff;color:#14253a}',
  'label.zwei{background:#2d435e;color:#fff}input{position:absolute;opacity:0;width:1px;height:1px}input:focus-visible+label,button:focus-visible{outline:3px solid #ffc94d;outline-offset:3px}button{display:none}button:disabled{opacity:.6}</style></head><body>',
  '<h1>{title}</h1><canvas id="c" width="1920" height="1080"></canvas><p id="t" aria-live="polite">{intro}</p>',
  '<button id="s">{send}</button><input id="f" type="file" accept="image/*"><label id="l" for="f">{choose}</label>',
  '<script>(function(){var $=function(i){return document.getElementById(i)},c=$("c"),g=c.getContext("2d"),img=null,x=.5,y=.5,p=null;',
  'function draw(){var k=Math.max(1920/img.naturalWidth,1080/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;g.drawImage(img,(1920-w)*x,(1080-h)*y,w,h);return[w-1920,h-1080]}',
  '$("f").onchange=function(){var f=this.files[0];if(!f)return;var i=new Image,u=URL.createObjectURL(f);',
  'i.onload=function(){img=i;x=y=.5;var r=draw();c.style.display="block";$("s").style.display="block";$("s").disabled=false;$("l").textContent="{other}";$("l").className="zwei";',
  '$("t").textContent=r[0]>20||r[1]>20?"{crop}":"{fits}"};',
  'i.onerror=function(){$("t").textContent="{broken}"};i.src=u;this.value=""};',
  'c.onpointerdown=function(e){p=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=function(){p=null};',
  'c.onpointermove=function(e){if(!p||!img)return;var r=draw(),k=1920/c.clientWidth;if(r[0]>1)x=Math.max(0,Math.min(1,x-(e.clientX-p[0])*k/r[0]));if(r[1]>1)y=Math.max(0,Math.min(1,y-(e.clientY-p[1])*k/r[1]));p=[e.clientX,e.clientY];draw()};',
  '$("s").onclick=function(){var b=this;b.disabled=true;$("t").textContent="{sending}";c.toBlob(function(d){var q=new XMLHttpRequest;q.open("POST",location.pathname);q.timeout=30000;',
  'q.onload=function(){if(q.status===200){$("t").textContent="{done}";b.style.display="none";$("l").style.display="none"}else bad()};',
  'function bad(){b.disabled=false;$("t").textContent="{failed}"}q.onerror=q.ontimeout=bad;q.send(d)},"image/jpeg",.88)}})()</script></body></html>'
].join('');

module.exports.onStart = open;
module.exports.onRequest = open;
module.exports.onExit = exit;
