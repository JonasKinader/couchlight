/* Kleiner QR-Code für kurze Adressen (bis 53 Zeichen): Version 3, Fehlerstufe L, Maske 0. QR.svg(text) gibt ein SVG zurück. */
var QR = (function () {
  'use strict';
  var SIZE = 29, DATA = 55, CHECK = 15;

  function times(a, b) {
    for (var r = 0; b; b >>= 1) { if (b & 1) r ^= a; a = a << 1 ^ (a > 127 ? 285 : 0); }
    return r;
  }

  /** Reed-Solomon-Prüfbytes. */
  function check(data) {
    var gen = [1], root = 1, i, j, next, rest;
    for (i = 0; i < CHECK; i++) {
      next = gen.concat(0);
      for (j = 0; j < gen.length; j++) next[j + 1] ^= times(gen[j], root);
      gen = next;
      root = times(root, 2);
    }
    rest = data.slice();
    for (i = 0; i < CHECK; i++) rest.push(0);
    for (i = 0; i < data.length; i++) for (j = 1, next = rest[i]; j < gen.length; j++) rest[i + j] ^= times(gen[j], next);
    return rest.slice(data.length);
  }

  function bytes(text) {
    var bits = '0100' + ('0000000' + text.length.toString(2)).slice(-8), out = [], i;
    for (i = 0; i < text.length; i++) bits += ('0000000' + text.charCodeAt(i).toString(2)).slice(-8);
    bits += '0000';
    for (i = 0; i < bits.length; i += 8) out.push(parseInt((bits.slice(i, i + 8) + '0000000').slice(0, 8), 2));
    for (i = 0; out.length < DATA; i++) out.push(i % 2 ? 17 : 236);
    return out;
  }

  function matrix(text) {
    var m = [], x, y, i;
    for (y = 0; y < SIZE; y++) m.push([]);
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var far = Math.max(Math.abs(dx), Math.abs(dy));
        if (m[cy + dy] && cx + dx >= 0 && cx + dx < SIZE) m[cy + dy][cx + dx] = far !== 2 && far !== 4;
      }
    }
    finder(3, 3); finder(SIZE - 4, 3); finder(3, SIZE - 4);
    for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) m[22 + y][22 + x] = Math.max(Math.abs(x), Math.abs(y)) !== 1;
    for (i = 8; i < SIZE - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
    // Formatangabe für Stufe L mit Maske 0, zweimal abgelegt
    var format = 0x77C4;
    for (i = 0; i < 15; i++) {
      var on = (format >> i & 1) === 1;
      if (i < 8) m[i < 6 ? i : i + 1][8] = on; else m[8][i === 8 ? 7 : 14 - i] = on;
      if (i < 8) m[8][SIZE - 1 - i] = on; else m[SIZE - 15 + i][8] = on;
    }
    m[SIZE - 8][8] = true;
    var data = bytes(text), bits = '', at = 0, up = true;
    data.concat(check(data)).forEach(function (b) { bits += ('0000000' + b.toString(2)).slice(-8); });
    for (x = SIZE - 1; x > 0; x -= 2) {
      if (x === 6) x = 5;
      for (i = 0; i < SIZE; i++) for (var c = 0; c < 2; c++) {
        y = up ? SIZE - 1 - i : i;
        if (m[y][x - c] === undefined) m[y][x - c] = (bits[at++] === '1') !== ((y + x - c) % 2 === 0);
      }
      up = !up;
    }
    return m;
  }

  function svg(text) {
    var d = '';
    matrix(text).forEach(function (line, y) { line.forEach(function (on, x) { if (on) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }); });
    return '<svg viewBox="0 0 37 37" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h37v37H0z"/><path fill="#14253a" d="' + d + '"/></svg>';
  }

  return {svg: svg};
})();
