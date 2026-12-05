"""Music tracks from the music map in docs/scenario.md. Own compositions plus public-domain melodies
(Gruber «Stille Nacht» 1818, Petzold «Minuet in G» 1725), all synthesized here. No Tchaikovsky."""
from dsp import *

NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(name):
    """'C#5', 'Bb3' -> Hz."""
    n, rest = NOTE[name[0]], name[1:]
    while rest and rest[0] in "#b":
        n += 1 if rest[0] == "#" else -1
        rest = rest[1:]
    return 440.0 * 2 ** ((n + 12 * (int(rest) + 1) - 69) / 12)


def parse(s):
    """'E5:1 D5:.5 R:1' -> [(name|None, beats)]"""
    out = []
    for tok in s.split():
        n, b = tok.split(":")
        out.append((None if n == "R" else n, float(b)))
    return out


# ---------- instruments: (freq, dur) -> mono ----------
def musicbox(f, d):
    return partials(f, d + 1.2, [1, 2.76, 5.4, 8.9], [1, 0.35, 0.12, 0.05], [0.9, 0.3, 0.12, 0.05])


def celesta(f, d):
    return partials(f, d + 1.0, [1, 2, 4], [1, 0.2, 0.08], [0.8, 0.3, 0.1])


def piano(f, d):
    L = d + 1.6
    out = silence(L)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > SR / 2.2:
            break
        tau = 1.4 / k ** 0.5 * (440 / f) ** 0.3
        out += sine(fk, L, rng.uniform(0, 6)) * expenv(L, tau) / k ** 1.3
    rel = np.ones(n_(L))
    i = n_(d)
    rel[i:] = np.exp(-np.arange(len(rel) - i) / (0.25 * SR))
    hammer = lp(noise(0.02), 3000) * expenv(0.02, 0.004) * 0.15
    out[: len(hammer)] += hammer
    return out * rel * np.minimum(1, T(L) / 0.003)


def harpsichord(f, d):
    L = d + 0.4
    out = silence(L)
    for k in range(1, 15):
        if f * k > SR / 2.2:
            break
        out += sine(f * k, L, rng.uniform(0, 6)) * expenv(L, 0.7 / k ** 0.35) / k ** 0.75
    rel = np.ones(n_(L))
    i = n_(d)
    rel[i:] = np.exp(-np.arange(len(rel) - i) / (0.05 * SR))
    return out * rel * 0.5 * np.minimum(1, T(L) / 0.002)


def pizz(f, d):
    return partials(f, 0.6, [1, 2, 3, 4, 5], [1, 0.45, 0.25, 0.12, 0.06], [0.2, 0.14, 0.1, 0.07, 0.05])


def strings(f, d):
    L = d + 0.35
    vib = 1 + 0.003 * np.sin(2 * np.pi * 5.5 * T(L)) * np.minimum(1, T(L) / 0.4)
    x = saw(f * vib, L, 10) + saw(f * vib * 1.004, L, 10)
    env = np.minimum(1, T(L) / 0.18)
    i = n_(d)
    env[i:] *= np.exp(-np.arange(len(env) - i) / (0.12 * SR))
    return lp(x, min(4000, f * 6)) * env * 0.35


def flute(f, d):
    L = d + 0.12
    vib = 1 + 0.005 * np.sin(2 * np.pi * 5 * T(L)) * np.minimum(1, np.maximum(0, T(L) - 0.15) / 0.3)
    x = sine(f * vib, L) + 0.2 * sine(2 * f * vib, L) + 0.05 * sine(3 * f * vib, L)
    breath = bp(noise(L), f * 0.8, f * 3) * 0.06
    env = np.minimum(1, T(L) / 0.04)
    i = n_(d)
    env[i:] *= np.exp(-np.arange(len(env) - i) / (0.04 * SR))
    return (x + breath) * env * 0.5


def brass(f, d):
    L = d + 0.1
    env = np.minimum(1, T(L) / 0.04)
    i = n_(d)
    env[i:] *= np.exp(-np.arange(len(env) - i) / (0.05 * SR))
    x = saw(f, L, 14)
    return (lp(x, 2200) * 0.7 + lp(x, 4000) * 0.3 * np.exp(-T(L) / 0.2)) * env * 0.45


def bass(f, d):
    L = d + 0.2
    x = sine(f, L) + 0.3 * sine(2 * f, L) + 0.1 * sine(3 * f, L)
    env = np.exp(-T(L) / max(0.3, d))
    i = n_(d)
    env[i:] *= np.exp(-np.arange(len(env) - i) / (0.05 * SR))
    return x * env * 0.6


def bells_inst(f, d):
    return bell(f, max(d, 1.0) + 0.8, 0.7) * 0.5


# ---------- drums ----------
def kick(d=0.3):
    return sine(geo(130, 45, d), d) * expenv(d, 0.09)


def snare(d=0.18):
    return bp(noise(d), 1500, 7000) * expenv(d, 0.05) + 0.4 * sine(190, d) * expenv(d, 0.03)


def tick(d=0.05):
    return click(3200, 0.012) + 0.4 * knock(900, 0.04)


def timpani(f, d=1.0):
    return sine(f * geo(1.03, 1, d), d) * expenv(d, 0.45) + 0.3 * lp(noise(d), 300) * expenv(d, 0.05)


def triangle(d=0.6):
    return partials(2800, d, [1, 2.4, 3.9], [1, 0.5, 0.3], [0.4, 0.3, 0.2]) * 0.4


def jingle(d=0.2):
    buf = silence(d)
    for t in rng.uniform(0, 0.03, 4):
        place(buf, glass_tink(rng.uniform(5000, 8000), 0.12), t, 0.3)
    return buf


# ---------- arranger ----------
class Track:
    def __init__(self, bpm, beats, tail=3.0):
        self.spb = 60.0 / bpm
        self.len = beats * self.spb
        n = n_(self.len + tail)
        self.L, self.R = np.zeros(n), np.zeros(n)
        self.wet = np.zeros(n)

    def add(self, x, beat, gain=1.0, pan=0.0, rev=0.25):
        gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        t = beat * self.spb
        place(self.L, x, t, gain * gl * 1.4142)
        place(self.R, x, t, gain * gr * 1.4142)
        place(self.wet, x, t, gain * rev)

    def line(self, inst, notes, start=0.0, gain=1.0, pan=0.0, rev=0.25, octave=0):
        b = start
        for n, beats in notes:
            if n:
                self.add(inst(hz(n) * 2 ** octave, beats * self.spb), b, gain, pan, rev)
            b += beats
        return b

    def render(self, loop=True, reverb=1.8, tone=5000):
        irL = noise(reverb) * expenv(reverb, reverb / 6)
        irR = noise(reverb) * expenv(reverb, reverb / 6)
        irL, irR = lp(irL, tone), lp(irR, tone)
        irL /= np.sqrt((irL ** 2).sum())
        irR /= np.sqrt((irR ** 2).sum())
        import scipy.signal as ss
        L = self.L + ss.fftconvolve(self.wet, irL)[: len(self.L)] * 0.5
        R = self.R + ss.fftconvolve(self.wet, irR)[: len(self.R)] * 0.5
        n = n_(self.len)
        if loop:  # fold the tail onto the head: seamless loop of exactly self.len
            tail = len(L) - n
            L[:tail] += L[n:]
            R[:tail] += R[n:]
            L, R = L[:n], R[:n]
        st = np.stack([L, R], 1)
        return st / (np.abs(st).max() + 1e-9) * 10 ** (-3 / 20)


def chords_line(tr, inst, chords, beats_per, start=0, gain=0.3, pan=0, rev=0.3, octave=0):
    for i, ch in enumerate(chords):
        for n in ch.split("-"):
            tr.add(inst(hz(n) * 2 ** octave, beats_per * tr.spb), start + i * beats_per, gain, pan, rev)


MUSIC = {}


def music(name, loop=True):
    def deco(fn):
        MUSIC[name] = (fn, loop)
        return fn
    return deco


# ---------- tracks ----------
MENU_MEL = parse("""F#5:1 A5:1 D6:1  B5:2 A5:1  G5:1 B5:1 D6:1  C#6:2 A5:1
F#5:1 A5:1 D6:1  F#6:2 E6:1  D6:1 B5:1 G5:1  A5:3
B5:1 D6:1 G6:1  F#6:2 D6:1  E6:1 G5:1 B5:1  A5:2 C#6:1
B5:1 G5:1 D6:1  A5:1 F#5:1 D6:1  E6:1.5 C#6:.5 A5:1  D6:3""")
MENU_CH = ["D3", "B2", "G2", "A2", "D3", "B2", "G2", "A2", "G2", "D3", "E3", "A2", "G2", "D3", "A2", "D3"]
MENU_TONES = {"D3": "F#4-A4", "B2": "D4-F#4", "G2": "B3-D4", "A2": "C#4-E4", "E3": "G4-B4"}


@music("music_menu")
def _():
    tr = Track(84, 48)
    tr.line(musicbox, MENU_MEL, gain=0.55, pan=0.1, rev=0.35)
    for i, r in enumerate(MENU_CH):
        tr.add(musicbox(hz(r) * 2, 1), i * 3, 0.35, -0.2, 0.3)
        for b in (1, 2):
            for n in MENU_TONES[r].split("-"):
                tr.add(musicbox(hz(n), 0.5), i * 3 + b, 0.13, -0.1, 0.3)
        tr.add(strings(hz(r), 3 * tr.spb), i * 3, 0.12, 0, 0.4)
    return tr.render(reverb=2.2)


# Stille Nacht (Gruber, 1818), in eighth-note units, 6/8.
SILENT = parse("""G4:1.5 A4:.5 G4:1 E4:3  G4:1.5 A4:.5 G4:1 E4:3  D5:2 D5:1 B4:3  C5:2 C5:1 G4:3
A4:2 A4:1 C5:1.5 B4:.5 A4:1  G4:1.5 A4:.5 G4:1 E4:3  A4:2 A4:1 C5:1.5 B4:.5 A4:1  G4:1.5 A4:.5 G4:1 E4:3
D5:2 D5:1 F5:1.5 D5:.5 B4:1  C5:3 E5:3  C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1  C4:6""")
SILENT_CH = ["C", "C", "G", "C", "F", "C", "F", "C", "G", "C", "CG", "C"]
ROOTS = {"C": ("C3", "E4-G4-C5"), "G": ("G2", "D4-F4-B4"), "F": ("F2", "F4-A4-C5")}


def waltz_accomp(tr, inst, gain=0.25, bassinst=None):
    for i, ch in enumerate(SILENT_CH):
        halves = [ch[0], ch[-1]]
        for h, c in enumerate(halves):
            root, tones = ROOTS[c]
            b = i * 6 + h * 3
            tr.add((bassinst or inst)(hz(root), 1.5 * tr.spb), b, gain * 1.3, -0.15)
            for k in (1, 2):
                for n in tones.split("-"):
                    tr.add(inst(hz(n), 0.8 * tr.spb), b + k, gain * 0.45, 0.15)


@music("music_intro_piano", loop=False)
def _():
    tr = Track(110, 48, tail=4)
    tr.line(piano, SILENT[:18], gain=0.6, pan=0.1)
    for i, ch in enumerate(SILENT_CH[:8]):
        root, tones = ROOTS[ch[0]]
        tr.add(piano(hz(root), 3 * tr.spb), i * 6, 0.35, -0.2)
        for n in tones.split("-"):
            tr.add(piano(hz(n) / 2, 2.5 * tr.spb), i * 6 + 3, 0.12, -0.1)
    x = tr.render(loop=False, reverb=2.5)
    fade_n = n_(3.0)
    x[-fade_n:] *= np.linspace(1, 0, fade_n)[:, None]
    return x


@music("music_christmas")
def _():
    tr = Track(168, 72 * 2)
    for rep in range(2):
        b0 = rep * 72
        tr.line(celesta, SILENT, start=b0, gain=0.45, pan=0.2, rev=0.35, octave=1 if rep else 0)
        tr.line(flute, SILENT, start=b0, gain=0.35 if rep == 0 else 0.25, pan=-0.2, rev=0.3)
        sub = Track(168, 72)
        waltz_accomp(sub, piano, 0.22)
        place(tr.L, sub.L, b0 * tr.spb)
        place(tr.R, sub.R, b0 * tr.spb)
        place(tr.wet, sub.wet, b0 * tr.spb)
        for i in range(24):
            tr.add(jingle(), b0 + i * 3, 0.35, 0.4, 0.1)
        for i, ch in enumerate(SILENT_CH):
            tr.add(strings(hz(ROOTS[ch[0]][0]) * 2, 6 * tr.spb), b0 + i * 6, 0.1, 0, 0.4)
    return tr.render(reverb=2.0)


CAB_CH = ["A2", "F2", "D2", "E2", "A2", "F2", "D2", "E2"]
CAB_ARP = {"A2": "A3 C4 E4 A4", "F2": "F3 A3 C4 F4", "D2": "D3 F3 A3 D4", "E2": "E3 G#3 B3 E4"}
CAB_MEL = parse("E5:2 C5:2 A5:4 F5:1 E5:1 D5:2 G#5:4 E5:2 A5:2 C6:4 B5:1 A5:1 F5:2 E5:2 G#5:2")


@music("music_cabinet")
def _():
    tr = Track(96, 32)
    for i, r in enumerate(CAB_CH):
        tr.add(pizz(hz(r), 1), i * 4, 0.55, -0.3)
        arp = CAB_ARP[r].split()
        for k in range(8):
            tr.add(pizz(hz(arp[k % 4]), 0.5), i * 4 + k * 0.5, 0.22 if k % 2 else 0.3, 0.2)
        for k in range(4):
            tr.add(tick(), i * 4 + k, 0.12, 0.5, 0.05)
    tr.line(celesta, CAB_MEL, gain=0.32, pan=-0.1, rev=0.45)
    return tr.render(reverb=2.4)


# Petzold, Minuet in G (1725), public domain.
MINUET = parse("""D5:1 G4:.5 A4:.5 B4:.5 C5:.5  D5:1 G4:1 G4:1  E5:1 C5:.5 D5:.5 E5:.5 F#5:.5  G5:1 G4:1 G4:1
C5:1 D5:.5 C5:.5 B4:.5 A4:.5  B4:1 C5:.5 B4:.5 A4:.5 G4:.5  F#4:1 G4:.5 A4:.5 B4:.5 G4:.5  A4:3
D5:1 G4:.5 A4:.5 B4:.5 C5:.5  D5:1 G4:1 G4:1  E5:1 C5:.5 D5:.5 E5:.5 F#5:.5  G5:1 G4:1 G4:1
C5:1 D5:.5 C5:.5 B4:.5 A4:.5  B4:1 C5:.5 B4:.5 A4:.5 G4:.5  A4:1 B4:.5 A4:.5 G4:.5 F#4:.5  G4:3""")
MINUET_BASS = ["G3", "B3", "C4", "B3", "A3", "G3", "D3", "D3", "G3", "B3", "C4", "B3", "A3", "G3", "D3", "G2"]


def minuet(tr, inst_gain=0.5):
    tr.line(harpsichord, MINUET, gain=inst_gain, pan=0.15, rev=0.2)
    for i, r in enumerate(MINUET_BASS):
        tr.add(harpsichord(hz(r) / 2, 2.6 * tr.spb), i * 3, inst_gain * 0.6, -0.25, 0.2)


@music("music_tale")
def _():
    tr = Track(100, 48)
    minuet(tr)
    tr.L, tr.R = lp(tr.L, 2400), lp(tr.R, 2400)  # sepia: dull, old record
    hiss = hp(noise(len(tr.L) / SR), 4000) * 0.004
    tr.L += hiss
    tr.R += hiss
    return tr.render(reverb=1.6, tone=3000)


@music("music_rhythm")
def _():
    tr = Track(100, 48)
    minuet(tr, 0.45)
    for b in range(48):
        tr.add(kick(0.25) if b % 3 == 0 else tick(), b, 0.5 if b % 3 == 0 else 0.25, 0, 0.05)
    return tr.render(reverb=1.2)


MARCH = parse("""D5:.5 D5:.25 E5:.25 F#5:.5 D5:.5  A5:1 F#5:1  G5:.5 F#5:.5 E5:.5 D5:.5  E5:1 A4:1
D5:.5 D5:.25 E5:.25 F#5:.5 D5:.5  A5:.5 B5:.5 A5:.5 F#5:.5  G5:.5 E5:.5 C#5:.5 E5:.5  D5:1 R:1
F#5:.5 G5:.5 A5:1  B5:.5 A5:.5 G5:1  E5:.5 F#5:.5 G5:1  A5:.5 G5:.5 F#5:1
D5:.5 F#5:.5 A5:.5 D6:.5  C#6:.5 B5:.5 A5:1  G5:.5 E5:.5 C#5:.5 A4:.5  D5:1 R:1""")
MARCH_BASS = ["D", "D", "G", "A", "D", "D", "A", "D", "D", "G", "E", "D", "D", "A", "A", "D"]


@music("music_battle")
def _():
    tr = Track(120, 64)
    for rep in range(2):
        b0 = rep * 32
        tr.line(flute, MARCH, start=b0, gain=0.5, pan=0.15, rev=0.2, octave=0)
        if rep:
            tr.line(brass, MARCH, start=b0, gain=0.25, pan=-0.2, rev=0.2, octave=-1)
        for i, r in enumerate(MARCH_BASS):
            tr.add(bass(hz(r + "2"), 0.45 * tr.spb), b0 + i * 2, 0.6, 0)
            tr.add(bass(hz(r + "2") * 1.5, 0.45 * tr.spb), b0 + i * 2 + 1, 0.45, 0)
            tr.add(kick(), b0 + i * 2, 0.6, 0, 0.05)
            for k in range(4):
                tr.add(snare(), b0 + i * 2 + k * 0.5, 0.3 if k % 2 else 0.18, 0.1, 0.1)
            tr.add(snare(0.1), b0 + i * 2 + 1.75, 0.15, 0.1, 0.1)
    return tr.render(reverb=1.4)


NIGHT_CH = ["D2", "D2", "Bb1", "Bb1", "G1", "G1", "A1", "A1"]
NIGHT_PAD = {"D2": "D3-F3-A3", "Bb1": "D3-F3-Bb3", "G1": "D3-G3-Bb3", "A1": "C#3-E3-A3"}
NIGHT_MEL = parse("A4:4 F4:2 E4:2 D4:4 F4:4 G4:2 Bb4:2 A4:4 E4:2 C#5:2 A4:4")


@music("music_night")
def _():
    tr = Track(72, 32)
    for i, r in enumerate(NIGHT_CH):
        tr.add(pizz(hz(r) * 2, 1), i * 4, 0.6, -0.2, 0.3)
        tr.add(pizz(hz(r) * 2, 1), i * 4 + 2, 0.4, -0.2, 0.3)
        for n in NIGHT_PAD[r].split("-"):
            tr.add(strings(hz(n), 4 * tr.spb), i * 4, 0.16, 0, 0.45)
        for k in range(4):
            tr.add(tick(), i * 4 + k, 0.12, 0.5, 0.05)
    tr.line(flute, NIGHT_MEL, gain=0.25, pan=0.2, rev=0.5, octave=-1)
    tr.line(celesta, [("A6", 1)], start=13, gain=0.1, pan=0.6, rev=0.6)
    tr.line(celesta, [("E6", 1)], start=29, gain=0.1, pan=-0.6, rev=0.6)
    return tr.render(reverb=2.6, tone=3500)


BOSS_CH = ["D", "D", "G", "A", "D", "Bb", "A", "D"]
BOSS_OST = {"D": "D3 D3 F3 D3 A3 D3 F3 D3", "G": "G2 G2 Bb2 G2 D3 G2 Bb2 G2", "A": "A2 A2 C#3 A2 E3 A2 C#3 A2", "Bb": "Bb2 Bb2 D3 Bb2 F3 Bb2 D3 Bb2"}
BOSS_MEL = parse("D4:2 F4:1 A4:1 D5:3 C5:1 Bb4:2 A4:1 G4:1 A4:4 D4:2 F4:1 A4:1 D5:2 E5:1 F5:1 E5:2 C#5:1 A4:1 D5:4")


@music("music_boss")
def _():
    tr = Track(140, 64)
    for rep in range(2):
        b0 = rep * 32
        for i, r in enumerate(BOSS_CH):
            for k, n in enumerate(BOSS_OST[r].split()):
                tr.add(strings(hz(n), 0.45 * tr.spb), b0 + i * 4 + k * 0.5, 0.35, -0.15, 0.2)
            root = hz(r + "2")
            tr.add(timpani(root, 1.2), b0 + i * 4, 0.7, 0, 0.2)
            tr.add(timpani(root * 1.5, 0.8), b0 + i * 4 + 2, 0.45, 0, 0.2)
            for k in range(4):
                tr.add(snare(), b0 + i * 4 + k, 0.25 if k % 2 else 0.12, 0.2, 0.1)
        tr.line(brass, BOSS_MEL, start=b0, gain=0.55, pan=0.15, rev=0.25, octave=0)
        if rep:
            tr.line(flute, BOSS_MEL, start=b0, gain=0.25, pan=-0.3, rev=0.25, octave=1)
    return tr.render(reverb=1.6)


DOLL_MEL = parse("C5:2 F5:1 A5:2 G5:1  F5:3 C5:3  D5:2 F5:1 Bb5:2 A5:1  G5:3 E5:3  A5:2 G5:1 F5:2 A5:1  Bb5:3 D6:3  C6:2 Bb5:1 G5:2 E5:1  F5:6")
DOLL_CH = [("F2", "C3"), ("F2", "C3"), ("Bb1", "F2"), ("C2", "G2"), ("F2", "C3"), ("Bb1", "F2"), ("C2", "G2"), ("F2", "C3")]


@music("music_dollkingdom")
def _():
    tr = Track(210, 96)
    for rep in range(2):
        b0 = rep * 48
        tr.line(celesta, DOLL_MEL, start=b0, gain=0.5, pan=0.15, rev=0.35, octave=rep)
        if rep:
            tr.line(flute, DOLL_MEL, start=b0, gain=0.25, pan=-0.2, rev=0.3)
        for i, (r, f5) in enumerate(DOLL_CH):
            tr.add(pizz(hz(r) * 2, 1), b0 + i * 6, 0.55, -0.2)
            tr.add(pizz(hz(f5) * 2, 1), b0 + i * 6 + 3, 0.4, -0.2)
            tr.add(triangle(), b0 + i * 6, 0.25, 0.5, 0.2)
    return tr.render(reverb=2.0)
