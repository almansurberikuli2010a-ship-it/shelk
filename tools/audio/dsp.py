"""Small DSP kit for procedural game audio. Mono float arrays at SR, range about -1..1."""
import numpy as np
import scipy.signal as ss

SR = 44100
rng = np.random.default_rng(1816)  # shared by sfx.py and music.py; reseed(name) before each asset


def reseed(name):
    """Seed the shared rng from the asset name, so an asset sounds the same whatever was built before it."""
    import zlib
    rng.bit_generator.state = np.random.default_rng(zlib.crc32(name.encode())).bit_generator.state


class Sig(np.ndarray):
    """1-D signal: + - * with a different-length signal pads the shorter one with silence."""

    def _bin(self, other, op):
        a = np.asarray(self)
        if isinstance(other, np.ndarray) and other.ndim == 1 and a.ndim == 1 and len(other) != len(a):
            n = max(len(a), len(other))
            a = np.pad(a, (0, n - len(a)))
            other = np.pad(np.asarray(other), (0, n - len(other)))
        return np.asarray(op(a, np.asarray(other) if isinstance(other, np.ndarray) else other)).view(Sig)

    __add__ = lambda s, o: s._bin(o, np.add)
    __radd__ = lambda s, o: s._bin(o, lambda a, b: np.add(b, a))
    __sub__ = lambda s, o: s._bin(o, np.subtract)
    __rsub__ = lambda s, o: s._bin(o, lambda a, b: np.subtract(b, a))
    __mul__ = lambda s, o: s._bin(o, np.multiply)
    __rmul__ = lambda s, o: s._bin(o, lambda a, b: np.multiply(b, a))


def S(x):
    return np.asarray(x, float).view(Sig)


def n_(d):
    return max(1, int(round(d * SR)))


def T(d):
    return np.arange(n_(d)) / SR


def sine(f, d, phase=0.0):
    f = np.broadcast_to(np.asarray(f, float), (n_(d),))
    return S(np.sin(2 * np.pi * np.cumsum(f) / SR + phase))


def saw(f, d, harmonics=12):
    """Band-limited saw by additive synthesis (no aliasing at our pitches)."""
    f = np.broadcast_to(np.asarray(f, float), (n_(d),))
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(n_(d))
    for k in range(1, harmonics + 1):
        out += np.sin(k * ph) / k * (k * f < SR / 2.2)
    return S(out * 0.6)


def noise(d):
    return S(rng.uniform(-1, 1, n_(d)))


def expenv(d, tau):
    return S(np.exp(-T(d) / tau))


def fade(x, a=0.003, r=0.01):
    x = x.copy()
    na, nr = min(len(x), n_(a)), min(len(x), n_(r))
    x[:na] *= np.linspace(0, 1, na)
    x[len(x) - nr:] *= np.linspace(1, 0, nr)
    return x


def ramp(a, b, d):
    return S(np.linspace(a, b, n_(d)))


def geo(a, b, d):
    return S(np.geomspace(a, b, n_(d)))


def _f(x, kind, f, order):
    sos = ss.butter(order, f, btype=kind, fs=SR, output="sos")
    return S(ss.sosfilt(sos, np.asarray(x)))


def lp(x, f, o=2):
    return _f(x, "low", min(f, SR / 2.1), o)


def hp(x, f, o=2):
    return _f(x, "high", f, o)


def bp(x, lo, hi, o=2):
    return _f(x, "band", [lo, min(hi, SR / 2.1)], o)


def silence(d):
    return S(np.zeros(n_(d)))


def place(buf, x, t, g=1.0):
    i = n_(t) if t > 0 else 0
    end = min(len(buf), i + len(x))
    if end > i:
        buf[i:end] += g * x[: end - i]
    return buf


def seq(d, *events):
    """events: (time, array, gain)"""
    buf = silence(d)
    for t, x, g in events:
        place(buf, x, t, g)
    return buf


def room(x, size=0.35, wet=0.2, tone=5000, seed=0):
    r = np.random.default_rng(seed)
    ir = r.uniform(-1, 1, n_(size)) * np.exp(-T(size) / (size / 5))
    ir = lp(ir, tone)
    ir /= np.sqrt((ir ** 2).sum()) + 1e-9
    y = ss.fftconvolve(x, ir)
    out = np.zeros(len(y))
    out[: len(x)] += x * (1 - wet)
    return S(out + y * wet)


def loopify(x, xf=0.08):
    """Crossfade the tail into the head so the clip loops without a click."""
    n = n_(xf)
    y = x[:-n].copy()
    w = np.linspace(0, 1, n)
    y[:n] = x[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w)
    return y


def norm(x, peak_db=-3.0):
    p = np.max(np.abs(x)) + 1e-12
    return x / p * 10 ** (peak_db / 20)


def trim_silence(x, thr=1e-3):
    idx = np.nonzero(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    return x[idx[0]: idx[-1] + 1]


# ---- reusable sound atoms ----

def click(freq=3000, d=0.012, q=0.5):
    return bp(noise(d), freq * (1 - q), freq * (1 + q)) * expenv(d, d / 4)


def knock(f=250, d=0.12):
    return sine(f * ramp(1.15, 1, d), d) * expenv(d, d / 5) + 0.6 * click(1800, 0.02)


def thud(d=0.2, f=90):
    return sine(geo(f * 1.6, f * 0.7, d), d) * expenv(d, d / 4) + 0.5 * lp(noise(d), 400) * expenv(d, d / 6)


def whoosh(d=0.3, f0=600, f1=3000, f2=None):
    x = noise(d)
    env = np.sin(np.pi * np.linspace(0, 1, n_(d))) ** 2
    mid = (f0 * f1) ** 0.5
    sweep = np.concatenate([geo(f0, f1, d / 2), geo(f1, f2 or mid, d)])[: n_(d)]
    # moving band-pass: fixed bands weighted by distance to the sweep (smooth, no block clicks)
    centers = np.geomspace(250, 8000, 10)
    out = np.zeros_like(x)
    for c in centers:
        w = np.exp(-(np.log2(sweep / c) ** 2) / 0.35)
        out += bp(x, c / 1.35, c * 1.35) * w
    return out * env


def crunch(d=0.2, density=400, lo=900, hi=6000, tau=None):
    """Granular crunch for snow, gravel, teeth."""
    buf = silence(d)
    count = max(1, int(density * d))
    for t in rng.uniform(0, d * 0.9, count):
        g = rng.uniform(0.3, 1)
        place(buf, click(rng.uniform(lo, hi), rng.uniform(0.003, 0.012)), t, g)
    if tau:
        buf *= expenv(d, tau)
    return buf


def partials(f, d, ratios, amps, taus, detune=0.0):
    out = silence(d)
    for r, a, tau in zip(ratios, amps, taus):
        ff = f * r * (1 + rng.uniform(-detune, detune))
        if ff < SR / 2.2:
            out += a * sine(ff, d, rng.uniform(0, 6.28)) * expenv(d, tau)
    return out * np.minimum(1, T(d) / 0.003)  # 3 ms attack: random start phase would click


def bell(f, d=1.2, bright=1.0):
    return partials(f, d, [0.5, 1, 1.19, 1.5, 2, 2.74, 3.76],
                    [0.25, 1, 0.5, 0.35, 0.4 * bright, 0.25 * bright, 0.15 * bright],
                    [d * 0.9, d * 0.6, d * 0.4, d * 0.35, d * 0.25, d * 0.15, d * 0.1])


def chime(f, d=0.6):
    return partials(f, d, [1, 2.76, 5.4], [1, 0.35, 0.12], [d * 0.5, d * 0.18, d * 0.08])


def glass_tink(f, d=0.25):
    return partials(f, d, [1, 2.32, 4.25, 6.63], [1, 0.6, 0.4, 0.2], [d * 0.4, d * 0.25, d * 0.15, d * 0.1], 0.01)


def squeak(f0=3200, f1=4200, d=0.18, vib=28):
    f = geo(f0, f1, d) * (1 + 0.04 * np.sin(2 * np.pi * vib * T(d)))
    tone = sine(f, d) + 0.25 * sine(2 * f, d)
    env = np.sin(np.pi * np.linspace(0, 1, n_(d))) ** 0.7
    return tone * env
