"""Every SFX from the passport in docs/scenario.md (section «Звук»). name -> (render fn, is_loop)."""
from dsp import *

SFX = {}


def sfx(name, loop=False):
    def deco(fn):
        SFX[name] = (fn, loop)
        return fn
    return deco


# ---------- UI ----------
@sfx("ui_move")
def _():
    return knock(900, 0.06) * 0.5 + click(4200, 0.01)


@sfx("ui_click")
def _():
    return seq(0.15, (0, click(3500, 0.01), 1), (0.03, click(2600, 0.012), 0.8),
               (0.02, chime(2637, 0.13), 0.35))


@sfx("ui_back")
def _():
    return seq(0.15, (0, click(2400, 0.01), 1), (0.03, click(1800, 0.012), 0.8),
               (0.02, chime(1760, 0.13), 0.35))


@sfx("ui_pause")
def _():
    return sum(chime(f, 0.4) for f in (1046.5, 1318.5, 1568)) / 3


@sfx("ui_choice")
def _():
    return seq(0.8, (0, bell(196, 0.8), 0.5), (0.35, bell(196, 0.45), 0.4))


@sfx("card_whoosh")
def _():
    return whoosh(0.5, 700, 3500, 1500) + 0.3 * crunch(0.5, 60, 2000, 7000, 0.2)


@sfx("score_tick", loop=True)
def _():
    buf = silence(0.66)
    for i in range(11):
        place(buf, click(3800, 0.008) + 0.3 * chime(3000, 0.04), i * 0.06)
    return buf


@sfx("record_new")
def _():
    notes = [1046.5, 1318.5, 1568, 2093]
    buf = silence(1.2)
    for i, f in enumerate(notes):
        place(buf, bell(f, 1.0 - i * 0.12, 0.8), i * 0.09, 0.6)
    return room(buf, 0.6, 0.25)[: len(buf)]


# ---------- story ----------
@sfx("fire_crackle", loop=True)
def _():
    d = 4.08
    base = lp(noise(d), 300) * 0.5 + lp(noise(d), 1200) * 0.08
    pops = silence(d)
    for t in rng.uniform(0, d, 70):
        place(pops, click(rng.uniform(1500, 6000), rng.uniform(0.004, 0.02), 0.7), t, rng.uniform(0.2, 1))
    return loopify(base + pops)


def creak(d=0.6, f0=120, f1=190):
    f = geo(f0, f1, d) * (1 + 0.15 * np.sin(2 * np.pi * 7 * T(d)) * rng.uniform(0.5, 1))
    x = saw(f, d, 20)
    pulses = (np.sin(2 * np.pi * 34 * T(d)) > 0.6).astype(float)
    return bp(x * (0.4 + pulses), 400, 2500) * np.sin(np.pi * np.linspace(0, 1, n_(d)))


@sfx("book_open")
def _():
    return seq(1.0, (0, creak(0.6, 110, 170), 0.6), (0.62, thud(0.3, 110), 1), (0.62, lp(noise(0.08), 2500) * expenv(0.08, 0.02), 0.6))


@sfx("page_turn")
def _():
    return whoosh(0.5, 1200, 5000, 2500) + 0.4 * crunch(0.5, 90, 2500, 8000, 0.25)


@sfx("wind_window")
def _():
    wind = whoosh(1.5, 300, 900, 500) * 1.2 + 0.3 * whoosh(1.5, 1200, 2500, 1500)
    bang = thud(0.3, 140) + 0.6 * knock(500, 0.15) + 0.3 * glass_tink(2400, 0.3)
    return seq(1.5, (0, wind, 1), (0.42, bang, 1))


@sfx("clock_strike")
def _():
    x = bell(196, 1.5) + 0.3 * sine(98, 1.5) * expenv(1.5, 0.8)
    return room(x, 0.8, 0.3)[: n_(1.5)]


@sfx("jaw_click")
def _():
    return seq(0.2, (0, click(2600, 0.012), 1), (0, knock(320, 0.08), 0.8), (0.05, click(3800, 0.01), 0.7))


@sfx("magic_curse")
def _():
    d = 1.5
    drone = saw(geo(110, 55, d), d, 10) * expenv(d, 0.8)
    shimmer = sum(sine(geo(f, f / 2, d), d) for f in (1760, 2217, 2637)) * expenv(d, 0.4) * 0.15
    return lp(drone, 900) * 0.7 + creak(d, 90, 70) * 0.8 + shimmer


@sfx("magic_pop")
def _():
    d = 0.8
    pop = lp(noise(0.06), 1500) * expenv(0.06, 0.012) + sine(geo(220, 60, 0.15), 0.15) * expenv(0.15, 0.04)
    sparkle = silence(d)
    for i in range(14):
        f = 1500 * 2 ** (i / 6)
        place(sparkle, glass_tink(f, 0.3), 0.06 + i * 0.03, 0.25)
    return seq(d, (0, pop, 1), (0, sparkle, 1))


@sfx("level_complete")
def _():
    return room(seq(1.0, (0, bell(784, 0.9), 0.6), (0.18, bell(1046.5, 0.8), 0.6), (0.36, bell(1318.5, 0.64), 0.7)), 0.5, 0.2)[: n_(1.0)]


# ---------- hero ----------
@sfx("step_wood")
def _():
    return knock(240, 0.1)


@sfx("step_snow")
def _():
    return crunch(0.15, 260, 900, 5000, 0.06) + 0.3 * lp(noise(0.15), 600) * expenv(0.15, 0.04)


@sfx("jump")
def _():
    return seq(0.2, (0, creak(0.12, 380, 650), 0.5), (0, whoosh(0.2, 800, 2500), 0.6))


@sfx("land")
def _():
    return thud(0.15, 85) + 0.3 * click(1500, 0.02)


@sfx("saber_swing")
def _():
    return whoosh(0.25, 600, 4000, 1500) * 1.2


@sfx("saber_hit")
def _():
    slap = lp(noise(0.05), 2200) * expenv(0.05, 0.01)
    return seq(0.3, (0, slap, 1), (0.03, squeak(3400, 4300, 0.12), 0.5), (0, thud(0.12, 160), 0.5))


@sfx("clang")
def _():
    return partials(620, 0.3, [1, 2.71, 4.13, 5.4, 6.8], [1, 0.7, 0.5, 0.3, 0.2], [0.12, 0.08, 0.06, 0.04, 0.03]) + click(5000, 0.01)


@sfx("hurt")
def _():
    sigh = sine(geo(420, 240, 0.35), 0.35) * np.sin(np.pi * np.linspace(0, 1, n_(0.35))) * 0.4
    breath = bp(noise(0.35), 600, 2400) * np.sin(np.pi * np.linspace(0, 1, n_(0.35))) * 0.25
    crack = seq(0.1, (0, click(2200, 0.015), 1), (0.025, click(1600, 0.02), 0.8), (0.05, click(2800, 0.012), 0.6))
    return seq(0.4, (0, crack, 1), (0.05, sigh + breath, 1))


@sfx("defeat")
def _():
    slam = thud(0.3, 100) + lp(noise(0.1), 1800) * expenv(0.1, 0.02)
    tone = sum(partials(f, 0.9, [1, 2, 3], [1, 0.4, 0.15], [0.5, 0.3, 0.2]) for f in (293.7, 220)) * 0.3
    fall = partials(196, 0.7, [1, 2, 3], [1, 0.3, 0.1], [0.4, 0.25, 0.15]) * 0.35
    return seq(1.0, (0, slam, 1), (0.1, tone, 1), (0.35, fall, 1))


@sfx("toy_wake")
def _():
    ratchet = silence(0.4)
    t, step = 0.0, 0.07
    for _ in range(9):  # accelerating ratchet; a fixed count, the geometric steps never reach a time limit
        place(ratchet, click(2600, 0.01) + 0.5 * knock(700, 0.03), t)
        t += step
        step *= 0.8
    return seq(0.6, (0, ratchet, 0.8), (0.38, chime(1318.5, 0.22), 0.7))


@sfx("item_get")
def _():
    return seq(0.5, (0, bell(1760, 0.5), 0.6), (0.08, chime(3520, 0.4), 0.35))


@sfx("saber_snap")
def _():
    crack = hp(noise(0.03), 1500) * expenv(0.03, 0.006)
    splinters = crunch(0.4, 70, 800, 4000, 0.12)
    return seq(0.5, (0, crack, 1), (0, thud(0.15, 200), 0.6), (0.02, splinters, 0.8))


# ---------- snow (twist) ----------
@sfx("snow_scoop")
def _():
    return crunch(0.3, 300, 800, 4500, 0.12) + 0.4 * lp(noise(0.3), 900) * expenv(0.3, 0.08)


@sfx("snow_build")
def _():
    pack = lp(noise(0.12), 800) * expenv(0.12, 0.03)
    return seq(0.4, (0, pack, 1), (0, thud(0.18, 70), 0.7), (0.02, crunch(0.3, 220, 800, 4000, 0.1), 0.6))


@sfx("snow_roll", loop=True)
def _():
    d = 1.08
    rumble = lp(noise(d), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * T(d)))
    return loopify(rumble + 0.4 * crunch(d, 90, 700, 3500))


@sfx("snowball_hit")
def _():
    puff = lp(noise(0.2), 1500) * expenv(0.2, 0.04)
    return seq(0.4, (0, puff, 1), (0, sine(geo(160, 70, 0.15), 0.15) * expenv(0.15, 0.04), 0.7),
               (0.02, crunch(0.3, 120, 1000, 5000, 0.1), 0.6))


@sfx("snow_crumble")
def _():
    buf = crunch(0.6, 260, 600, 4000) * np.linspace(1, 0.1, n_(0.6))
    return buf + 0.5 * lp(noise(0.6), 700) * expenv(0.6, 0.2)


@sfx("melt_hiss")
def _():
    d = 1.0
    env = np.minimum(1, T(d) / 0.25) * np.exp(-np.maximum(0, T(d) - 0.5) / 0.2)
    bubbles = silence(d)
    for t in rng.uniform(0.1, 0.9, 14):
        f = rng.uniform(700, 1500)
        place(bubbles, sine(geo(f, f * 1.6, 0.04), 0.04) * expenv(0.04, 0.012), t, 0.25)
    return hp(noise(d), 3000) * env * 0.6 + bubbles


@sfx("ice_crack")
def _():
    buf = silence(0.6)
    for t in sorted(rng.uniform(0, 0.35, 7)):
        place(buf, bp(noise(0.03), 1800, 6000) * expenv(0.03, 0.005) + 0.6 * glass_tink(rng.uniform(2000, 3500), 0.12), t, rng.uniform(0.5, 1))
    return buf + 0.4 * creak(0.6, 80, 60)


@sfx("ice_slide", loop=True)
def _():
    d = 1.08
    x = bp(noise(d), 2000, 6500) * (0.8 + 0.2 * np.sin(2 * np.pi * 2 * T(d)))
    return loopify(x + 0.15 * sine(1800 + 60 * np.sin(2 * np.pi * 1.5 * T(d)), d))


@sfx("ice_step")
def _():
    return seq(0.2, (0, click(3000, 0.01), 0.8), (0.01, sine(geo(1500, 1850, 0.12), 0.12) * expenv(0.12, 0.05), 0.35))


@sfx("mouse_slip")
def _():
    slap = lp(noise(0.06), 2500) * expenv(0.06, 0.012)
    return seq(0.4, (0, squeak(3000, 5000, 0.16), 0.6), (0.17, slap, 1), (0.17, thud(0.12, 180), 0.4))


# ---------- mice and king ----------
for i, (f0, f1, d) in enumerate([(3100, 4300, 0.16), (3800, 3300, 0.22), (2900, 4600, 0.12)], 1):
    SFX[f"mouse_squeak_{i}"] = ((lambda f0=f0, f1=f1, d=d: seq(0.3, (0, squeak(f0, f1, d), 1), (d + 0.03, squeak(f1, f0, d * 0.6), 0.6))), False)


@sfx("mouse_die")
def _():
    poof = lp(noise(0.2), 2000) * expenv(0.2, 0.05)
    return seq(0.4, (0, squeak(4200, 1500, 0.25, 35), 1), (0.2, poof, 0.6))


@sfx("mouse_gnaw", loop=True)
def _():
    d = 1.08
    buf = silence(d)
    t = 0.0
    while t < d:
        place(buf, crunch(0.05, 300, 2000, 6000), t, rng.uniform(0.5, 1))
        t += rng.uniform(0.06, 0.1)
    return loopify(buf)


@sfx("soldier_march", loop=True)
def _():
    d = 1.08
    buf = silence(d)
    for i in range(8):
        place(buf, knock(rng.uniform(600, 800), 0.04), i * 0.125, 0.5)
    for i in range(2):
        place(buf, bp(noise(0.08), 1500, 6000) * expenv(0.08, 0.02) + 0.4 * sine(330, 0.08) * expenv(0.08, 0.02), i * 0.5, 0.6)
    return loopify(buf)


@sfx("cabinet_hit")
def _():
    return lp(glass_tink(2500, 0.4), 4000) * 0.8 + thud(0.2, 120)


@sfx("shelf_alarm", loop=True)
def _():
    d = 1.08
    buf = silence(d)
    for t in rng.uniform(0, d - 0.1, 16):
        place(buf, glass_tink(rng.uniform(1800, 3600), 0.12), t, rng.uniform(0.3, 0.8))
    return loopify(buf)


@sfx("candle_throw")
def _():
    sizzle = hp(noise(0.8), 4000) * (0.4 + 0.3 * rng.uniform(0, 1, n_(0.8)))
    return whoosh(0.8, 500, 2000, 900) + 0.35 * sizzle


@sfx("candle_land")
def _():
    splat = lp(noise(0.1), 1200) * expenv(0.1, 0.025)
    hiss = hp(noise(0.4), 3500) * expenv(0.4, 0.15) * 0.4
    return seq(0.5, (0, splat, 1), (0, thud(0.12, 130), 0.5), (0.05, hiss, 1))


@sfx("boss_roar")
def _():
    d = 1.5
    env = np.minimum(1, T(d) / 0.15) * np.exp(-np.maximum(0, T(d) - 0.9) / 0.25)
    voices = silence(d)
    for f in (180, 230, 310, 410, 520):
        f_t = f * (1 + 0.06 * np.sin(2 * np.pi * rng.uniform(5, 9) * T(d))) * geo(1.1, 0.85, d)
        voices += saw(f_t, d, 14)
    growl = lp(noise(d), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * T(d)))
    return (bp(voices, 150, 3500) * 0.5 + growl * 0.6) * env


@sfx("boss_bite")
def _():
    return seq(0.3, (0, click(2200, 0.015), 1), (0, knock(400, 0.06), 0.7), (0.12, click(2600, 0.015), 1), (0.12, knock(450, 0.06), 0.7))


@sfx("boss_charge")
def _():
    d = 1.0
    steps = silence(d)
    t = 0.0
    while t < 0.85:
        place(steps, thud(0.08, 110), t, 0.6)
        t += 0.09
    return steps + whoosh(d, 300, 2500, 1200) * 0.8


@sfx("boss_tree")
def _():
    jingle = silence(0.8)
    for t in rng.uniform(0.02, 0.4, 10):
        place(jingle, glass_tink(rng.uniform(1800, 3800), 0.3), t, rng.uniform(0.3, 0.7))
    return seq(0.8, (0, thud(0.35, 70), 1), (0, lp(noise(0.12), 1500) * expenv(0.12, 0.03), 0.6), (0.03, jingle, 0.8))


@sfx("boss_stun", loop=True)
def _():
    d = 1.08
    buf = silence(d)
    notes = [2093, 2637, 3136, 2637]
    for i in range(8):
        place(buf, chime(notes[i % 4], 0.2), i * 0.135, 0.5)
    return loopify(buf)


@sfx("head_down")
def _():
    return seq(0.6, (0, squeak(3000, 800, 0.45, 20), 1), (0.4, thud(0.15, 120), 0.5))


@sfx("crown_drop")
def _():
    buf = silence(0.5)
    for i, (t, g) in enumerate([(0, 1), (0.16, 0.55), (0.27, 0.3), (0.34, 0.15)]):
        place(buf, partials(1800, 0.25, [1, 1.5, 2.6, 3.9], [1, 0.6, 0.4, 0.2], [0.15, 0.1, 0.07, 0.05]), t, g)
    return buf


@sfx("mouserinks_squeal")
def _():
    return squeak(4500, 5600, 0.6, 18) + 0.4 * squeak(4800, 5200, 0.6, 23)


# ---------- level actions ----------
@sfx("nut_crack")
def _():
    crack = hp(noise(0.04), 1000) * expenv(0.04, 0.008)
    shell = crunch(0.35, 150, 1200, 6000, 0.1)
    return seq(0.5, (0, crack, 1), (0, knock(300, 0.12), 0.9), (0.02, shell, 0.8))


@sfx("rhythm_hit")
def _():
    return seq(0.15, (0, click(2800, 0.01), 1), (0, sine(1200, 0.12) * expenv(0.12, 0.03), 0.5))


@sfx("rhythm_miss")
def _():
    return thud(0.15, 75) * 0.9


@sfx("cannon_dragee")
def _():
    return seq(0.3, (0, lp(noise(0.05), 3000) * expenv(0.05, 0.01), 1), (0, sine(geo(320, 140, 0.12), 0.12) * expenv(0.12, 0.03), 0.6))


@sfx("cannon_gingerbread")
def _():
    boom = sine(geo(90, 38, 0.5), 0.5) * expenv(0.5, 0.12) + lp(noise(0.5), 600) * expenv(0.5, 0.08)
    return room(boom, 0.4, 0.2)[: n_(0.5)]


def trumpet(f, d):
    env = np.minimum(1, T(d) / 0.03) * np.exp(-np.maximum(0, T(d) - d + 0.06) / 0.03)
    return lp(saw(f, d, 14), 3500) * env


@sfx("hussar_place")
def _():
    steps = silence(0.8)
    for i in range(5):
        place(steps, knock(700, 0.04), i * 0.05, 0.4)
    fan = seq(0.8, (0.2, trumpet(784, 0.12), 0.5), (0.33, trumpet(1046.5, 0.12), 0.5), (0.46, trumpet(1318.5, 0.3), 0.55))
    return steps + fan


@sfx("token_get")
def _():
    return seq(0.2, (0, chime(2000, 0.15), 0.6), (0.04, chime(3000, 0.15), 0.5))


@sfx("shoe_throw")
def _():
    return whoosh(0.4, 500, 2500, 1000) * 1.1


@sfx("shoe_hit")
def _():
    slap = lp(noise(0.06), 2500) * expenv(0.06, 0.015)
    return seq(0.6, (0, slap, 1), (0, thud(0.15, 140), 0.6), (0.05, squeak(2600, 3800, 0.4, 14), 0.7))


@sfx("glass_break")
def _():
    d = 1.0
    burst = hp(noise(0.15), 2500) * expenv(0.15, 0.04)
    shards = silence(d)
    for t in np.sort(rng.exponential(0.12, 40)):
        if t < d - 0.2:
            place(shards, glass_tink(rng.uniform(2000, 7000), rng.uniform(0.1, 0.3)), t, rng.uniform(0.2, 0.7))
    return seq(d, (0, burst, 1), (0, shards, 1))


@sfx("clock_tick", loop=True)
def _():
    return seq(1.0, (0, click(3200, 0.012) + 0.4 * knock(900, 0.04), 0.9), (0.5, click(2500, 0.012) + 0.4 * knock(700, 0.04), 0.8))


@sfx("sugar_slide", loop=True)
def _():
    d = 1.08
    x = bp(noise(d), 2500, 8000) * 0.6
    sparkle = silence(d)
    for t in rng.uniform(0, d - 0.1, 10):
        place(sparkle, chime(rng.uniform(3000, 5000), 0.1), t, 0.25)
    return loopify(x + sparkle)


@sfx("fruit_pick")
def _():
    return seq(0.3, (0, crunch(0.1, 300, 1500, 6000, 0.03), 1), (0.05, chime(2349, 0.25), 0.5))


@sfx("water_splash")
def _():
    d = 0.6
    splash = bp(noise(d), 300, 3500) * expenv(d, 0.12)
    bub = silence(d)
    for t in rng.uniform(0.1, 0.5, 10):
        f = rng.uniform(500, 1200)
        place(bub, sine(geo(f, f * 1.8, 0.05), 0.05) * expenv(0.05, 0.015), t, 0.3)
    return splash + bub


for name, f in (("bell_low", 392.0), ("bell_mid", 523.25), ("bell_high", 783.99)):
    SFX[name] = ((lambda f=f: fade(bell(f * 2, 0.6, 1.2), 0.001, 0.08)), False)


@sfx("bells_wrong")
def _():
    return seq(1.0, (0, bell(523.25 * 2 * 1.03, 0.6), 0.5), (0.07, bell(783.99 * 2 * 0.96, 0.6), 0.5), (0.13, bell(392 * 2 * 1.05, 0.6), 0.5),
               (0.35, bell(600, 0.6), 0.4))


@sfx("gate_open")
def _():
    chord = sum(chime(f, 0.8) for f in (523.25, 659.25, 783.99)) / 2
    return seq(1.2, (0, creak(0.8, 90, 150), 0.7), (0.4, chord, 0.7))
