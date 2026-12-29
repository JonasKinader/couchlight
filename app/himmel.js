/* Wo Sonne und Mond gerade stehen und wie voll der Mond ist. Bekannte Näherungsformeln, auf etwa ein Grad genau, der Mond auf drei. */
var Himmel = (function () {
  'use strict';
  var RAD = Math.PI / 180, TILT = 23.4397 * RAD, sin = Math.sin, cos = Math.cos;

  function days(date) { return date.getTime() / 86400000 + 2440587.5 - 2451545; }

  /** Von der Himmelsbahn auf Höhe über dem Horizont und Richtung (0 = Süden, Westen positiv), beides in Grad. */
  function place(d, lng, lat, at) {
    var ra = Math.atan2(sin(lng) * cos(TILT) - Math.tan(lat) * sin(TILT), cos(lng)), dec = Math.asin(sin(lat) * cos(TILT) + cos(lat) * sin(TILT) * sin(lng));
    var hour = (280.16 + 360.9856235 * d) * RAD + at.lon * RAD - ra, phi = at.lat * RAD;
    return {
      up: Math.asin(sin(phi) * sin(dec) + cos(phi) * cos(dec) * cos(hour)) / RAD,
      side: Math.atan2(sin(hour), cos(hour) * sin(phi) - Math.tan(dec) * cos(phi)) / RAD,
      ra: ra, dec: dec
    };
  }

  function sun(date, at) {
    var d = days(date), m = (357.5291 + 0.98560028 * d) * RAD;
    return place(d, m + (1.9148 * sin(m) + 0.02 * sin(2 * m) + 0.0003 * sin(3 * m) + 102.9372 + 180) * RAD, 0, at);
  }

  /** Wie sun, dazu full (0 Neumond, 1 Vollmond) und growing (nimmt der Mond zu?). */
  function moon(date, at) {
    var d = days(date), m = (134.963 + 13.064993 * d) * RAD, f = (93.272 + 13.22935 * d) * RAD;
    var p = place(d, (218.316 + 13.176396 * d) * RAD + 6.289 * RAD * sin(m), 5.128 * RAD * sin(f), at), s = sun(date, at);
    var far = 385001 - 20905 * cos(m), away = 149598000;
    var gap = Math.acos(sin(s.dec) * sin(p.dec) + cos(s.dec) * cos(p.dec) * cos(s.ra - p.ra));
    p.full = (1 + cos(Math.atan2(away * sin(gap), far - away * cos(gap)))) / 2;
    p.growing = Math.atan2(cos(s.dec) * sin(s.ra - p.ra), sin(s.dec) * cos(p.dec) - cos(s.dec) * sin(p.dec) * cos(s.ra - p.ra)) < 0;
    return p;
  }

  return {sun: sun, moon: moon};
})();
