"""Build every SFX and music track into assets/audio/ as .ogg + .mp3.

    python tools/audio/gen_audio.py            # all
    python tools/audio/gen_audio.py ui_click   # only names containing 'ui_click'

All sounds are synthesized here (own work, CC0). Needs numpy, scipy, ffmpeg on PATH.
"""
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(__file__))
from dsp import SR, norm, trim_silence, fade  # noqa: E402
from sfx import SFX  # noqa: E402
from music import MUSIC  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets", "audio")
SCENARIO = os.path.join(ROOT, "docs", "scenario.md")


def encode(wav, name, stereo):
    q = ["-q:a", "4"] if stereo else ["-q:a", "3"]
    b = "128k" if stereo else "96k"
    for ext, codec in (("ogg", ["-c:a", "libvorbis", *q]), ("mp3", ["-c:a", "libmp3lame", "-b:a", b])):
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", wav, *codec, os.path.join(OUT, f"{name}.{ext}")], check=True)


def render(name, fn, loop, tmp, is_music):
    """Synthesis runs in one thread: the shared rng keeps rebuilds identical."""
    x = np.asarray(fn(), float)
    if not is_music:
        if not loop:
            x = fade(trim_silence(x), 0.001, 0.01)
        x = norm(x, -3.0)
    assert np.isfinite(x).all() and np.abs(x).max() <= 1.0, name
    wav = os.path.join(tmp, name + ".wav")
    wavfile.write(wav, SR, (x * 32767).astype(np.int16))
    return name, wav, x.ndim == 2, len(x) / SR


def passport_names():
    """Sound IDs the scenario promises: SFX passport tables + music map."""
    text = open(SCENARIO, encoding="utf8").read()
    sec = text[text.index("## Звук"): text.index("### Форматы и бюджет")]
    names = set()
    for line in sec.splitlines():
        if line.startswith("| `"):
            names |= set(re.findall(r"`([a-z_0-9]+)`", line.split("|")[1]))
    return names


def voices(src):
    """Post-process narration WAVs made by voice_ru.ps1: trim, light room, normalize, encode."""
    from dsp import room
    from scipy.signal import resample_poly
    with tempfile.TemporaryDirectory() as tmp:
        for f in sorted(os.listdir(src)):
            if not (f.startswith("voice_") and f.endswith(".wav")):
                continue
            sr, x = wavfile.read(os.path.join(src, f))
            x = x.astype(float) / 32768
            if x.ndim == 2:
                x = x.mean(1)
            if sr != SR:
                x = resample_poly(x, SR, sr)
            x = fade(trim_silence(np.asarray(room(x, 0.5, 0.12, 4000)), 2e-3), 0.005, 0.15)
            x = norm(x, -3.0)
            wav = os.path.join(tmp, f)
            wavfile.write(wav, SR, (x * 32767).astype(np.int16))
            encode(wav, f[:-4], False)
            print(f"{f[:-4]:24s} {len(x) / SR:6.2f}s")


def preview():
    """assets/audio/preview.html: every file with a player, for listening checks."""
    names = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith(".ogg"))
    groups = {"Музыка": [n for n in names if n.startswith("music_")],
              "Голос (временный, TTS)": [n for n in names if n.startswith("voice_")],
              "Звуки": [n for n in names if not n.startswith(("music_", "voice_"))]}
    loops = {n for n, (_, l) in {**SFX, **MUSIC}.items() if l}
    rows = []
    for g, ns in groups.items():
        rows.append(f"<h2>{g} ({len(ns)})</h2><ul>")
        for n in ns:
            tag = " <small>(цикл)</small>" if n in loops else ""
            rows.append(f'<li><span id="{n}">{n}</span>{tag}<audio controls preload="none" aria-labelledby="{n}"{" loop" if n in loops else ""}>'
                        f'<source src="{n}.ogg" type="audio/ogg"><source src="{n}.mp3" type="audio/mpeg"></audio></li>')
        rows.append("</ul>")
    html = ("<!DOCTYPE html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\">"
            "<title>Щелкунчик: прослушка звуков</title><style>body{font:16px/1.5 Georgia,serif;max-width:760px;margin:2rem auto;padding:0 1rem;"
            "background:#fbf6ec;color:#2b2118}li{display:flex;gap:1rem;align-items:center;justify-content:space-between;padding:.3rem 0;"
            "border-bottom:1px solid #e6dccb}span{font-family:monospace}audio{height:32px}</style></head><body><main>"
            "<h1>Щелкунчик: звуки и музыка</h1><p>Собрано скриптом <code>tools/audio/gen_audio.py</code>. Циклы играют по кругу.</p>"
            + "".join(rows) + "</main></body></html>")
    open(os.path.join(OUT, "preview.html"), "w", encoding="utf8").write(html)


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--preview":
        return preview()
    if len(sys.argv) > 2 and sys.argv[1] == "--voice":
        return voices(sys.argv[2])
    flt = sys.argv[1] if len(sys.argv) > 1 else ""
    os.makedirs(OUT, exist_ok=True)
    jobs = [(n, f, l, False) for n, (f, l) in SFX.items()] + [(n, f, l, True) for n, (f, l) in MUSIC.items()]
    jobs = [j for j in jobs if flt in j[0]]
    with tempfile.TemporaryDirectory() as tmp:
        rendered = [render(n, f, l, tmp, m) for n, f, l, m in jobs]
        with ThreadPoolExecutor(os.cpu_count() or 4) as ex:
            list(ex.map(lambda r: encode(r[1], r[0], r[2]), rendered))
    done = [(r[0], r[3]) for r in rendered]
    for n, d in sorted(done):
        print(f"{n:24s} {d:6.2f}s")
    if not flt:
        made = {n for n, _ in done}
        missing = sorted(n for n in passport_names() if n not in made and not any(m.startswith(n + "_") for m in made))
        assert not missing, f"scenario lists sounds that were not built: {missing}"
        size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) / 1e6
        print(f"{len(done)} files x2 formats, {size:.1f} MB in {OUT}")
        preview()


if __name__ == "__main__":
    main()
