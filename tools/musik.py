#!/usr/bin/env python3
"""Rechnet die ruhige Hintergrundmusik der Startseite aus: python3 tools/musik.py ZIEL.wav (dauert etwa eine Minute).

Selbst komponiert, also ohne fremde Rechte: weiche Akkorde, darüber einzelne glockige Töne mit Nachhall. Das Stück blendet
am Anfang ein und am Ende aus, deshalb fällt die Naht beim Wiederholen nicht auf.
"""
import array, math, random, sys, wave

RATE, LEN = 32000, 104
N = RATE * LEN
left, right = array.array('d', bytes(8 * N)), array.array('d', bytes(8 * N))


def note(midi, start, length, attack, loud, pan, parts, decay):
    """Ein Ton aus wenigen Sinusschwingungen, per Rekursion gerechnet (schnell auch ohne numpy)."""
    f = 440 * 2 ** ((midi - 69) / 12)
    a, n = int(start * RATE), int(length * RATE)
    n = min(n, N - a)
    l, r = loud * math.cos(pan * math.pi / 2), loud * math.sin(pan * math.pi / 2)
    rise, fall = int(attack * RATE), int(length * RATE * .45)
    for ratio, share in parts:
        w = 2 * math.pi * f * ratio / RATE
        k, y1, y2 = 2 * math.cos(w), 0.0, -math.sin(w)
        g, d = share, math.exp(-ratio / (decay * RATE)) if decay else 1.0
        for i in range(n):
            y = k * y1 - y2
            y2, y1 = y1, y
            e = g
            if i < rise: e *= i / rise
            if n - i < fall: e *= (n - i) / fall
            g *= d
            left[a + i] += y * e * l
            right[a + i] += y * e * r


# Akkorde in D-Dur, je 12 Sekunden mit Überlappung
CHORDS = [(38, 57, 61, 64, 66), (43, 55, 59, 62, 66), (47, 57, 59, 62, 66), (45, 55, 59, 61, 64),
          (38, 57, 61, 64, 69), (43, 57, 59, 62, 66), (40, 55, 59, 62, 66), (38, 57, 61, 64, 66)]
rnd = random.Random(12)
for c, chord in enumerate(CHORDS):
    t = c * 12
    for v, m in enumerate(chord):
        for detune in (-.05, .05):
            note(m + detune, t, min(16, LEN - t), 4.5, .16 if v == 0 else .07, .5 if v == 0 else .2 + .6 * (v % 2) + detune, ((1, 1), (2, .22), (3, .06)), 0)
    scale = [m + 12 for m in chord[1:]] + [chord[2] + 24]
    t += 2.5
    while t < c * 12 + 12 and t < LEN - 8:
        note(rnd.choice(scale), t, 5, .012, .1 + .05 * rnd.random(), .25 + .5 * rnd.random(), ((1, 1), (2, .3), (4.02, .08)), 1.1)
        t += rnd.choice((1.5, 1.5, 3, 3, 4.5))

# Nachhall: vier Echos je Seite, die langsam verklingen
out = []
for dry, times in ((left, (.0893, .1127, .1371, .1613)), (right, (.0931, .1093, .1409, .1579))):
    wet = array.array('d', dry)
    for s in times:
        d, g = int(s * RATE), .78
        buf = array.array('d', dry)
        low = 0.0
        for i in range(d, N):
            low += .35 * (buf[i - d] - low)
            buf[i] += g * low
        for i in range(N):
            wet[i] += .22 * buf[i]
    out.append(wet)
top = max(max(max(c), -min(c)) for c in out)
fade_in, fade_out = 4 * RATE, 9 * RATE
pcm = array.array('h', bytes(4 * N))
for ch, c in enumerate(out):
    for i in range(N):
        e = min(1, i / fade_in, (N - i) / fade_out)
        pcm[2 * i + ch] = int(c[i] / top * e * 15000)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm.tobytes())
