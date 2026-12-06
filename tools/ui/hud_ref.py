"""HUD reference art (style A2 + sleigh). Writes docs/ui/hud/*.svg and renders PNG with headless Chrome.
    python tools/ui/hud_ref.py
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "ui", "hud")


def find_chrome():
    """Headless Chrome/Chromium/Edge: CHROME env var, then PATH, then usual install folders."""
    found = [os.environ.get("CHROME")] + [shutil.which(n) for n in ("chrome", "google-chrome", "chromium", "chromium-browser", "msedge")]
    found += [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
              r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for c in found:
        if c and os.path.isfile(c):
            return c
    sys.exit("error: Chrome, Chromium or Edge not found; set CHROME to the browser executable")


CHROME = find_chrome()

RED, RED_D, GOLD, GOLD_D, GOLD_L = "#B3262B", "#6E1216", "#E8B04A", "#8A5A12", "#FFE3A3"
SNOW, SNOW_S, PINE, PINE_D, INK = "#F4F8FF", "#A9C3E6", "#2F6B2A", "#1C4419", "#2A2130"
SERIF = "Georgia, 'PT Serif', serif"

DEFS = f"""<defs>
<radialGradient id="ball" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#F06A5F"/><stop offset=".55" stop-color="{RED}"/><stop offset="1" stop-color="{RED_D}"/></radialGradient>
<radialGradient id="snowb" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="{SNOW}"/><stop offset="1" stop-color="{SNOW_S}"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{GOLD_L}"/><stop offset=".5" stop-color="{GOLD}"/><stop offset="1" stop-color="{GOLD_D}"/></linearGradient>
<radialGradient id="nut" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".6" stop-color="#D9982B"/><stop offset="1" stop-color="#7A4A0C"/></radialGradient>
<radialGradient id="glow" r="50%"><stop offset="0" stop-color="#FFD27A" stop-opacity=".9"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2340"/><stop offset="1" stop-color="#1A1526"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".45"/></filter>
</defs>"""


def ornament(x, y, string, state="full", s=1.0):
    """Heart = Christmas ball. state: full | crack | broken."""
    top = y + string
    out = [f'<line x1="{x}" y1="{y}" x2="{x}" y2="{top}" stroke="{GOLD}" stroke-width="{2*s}"/>',
           f'<g transform="translate({x},{top}) scale({s})" filter="url(#sh)">',
           f'<rect x="-11" y="0" width="22" height="13" rx="3" fill="url(#gold)" stroke="{GOLD_D}"/>',
           f'<path d="M-5 0 q5 -9 10 0" fill="none" stroke="{GOLD}" stroke-width="2.5"/>']
    if state == "broken":
        out += [f'<path d="M-30 40 L-22 30 L-14 38 L-6 28 L2 37 L10 27 L18 36 L26 29 L31 40 A31 31 0 0 1 -31 40 Z" fill="url(#ball)" opacity=".35"/>',
                f'<circle cx="0" cy="44" r="31" fill="none" stroke="#9C948A" stroke-width="2" stroke-dasharray="5 6"/>',
                f'<path d="M-40 95 l8 -6 l3 9 z M30 98 l9 -4 l-2 9 z M-6 104 l7 -2 l-1 7 z" fill="{RED}" opacity=".8"/>']
    else:
        out += [f'<circle cx="0" cy="44" r="31" fill="url(#ball)" stroke="{RED_D}" stroke-width="1.5"/>',
                f'<path d="M-29 38 Q0 50 29 38" fill="none" stroke="url(#gold)" stroke-width="6"/>',
                f'<path d="M-29 38 Q0 50 29 38" fill="none" stroke="{GOLD_D}" stroke-width="1" stroke-dasharray="1 5"/>',
                f'<ellipse cx="-11" cy="30" rx="7" ry="11" fill="#fff" opacity=".45" transform="rotate(-25 -11 30)"/>']
        if state == "crack":
            out.append(f'<path d="M6 16 L1 30 L9 38 L2 52 L8 64" fill="none" stroke="#2A0A0A" stroke-width="2.2"/>')
    out.append("</g>")
    return "".join(out)


def garland(w, y0=0):
    """Pine bough sagging across the top with warm lights."""
    pts = []
    for i in range(0, w + 1, 12):
        t = i / w
        pts.append((i, y0 + 26 + 34 * (1 - (2 * t - 1) ** 2) * 0.9 + 6 * ((i // 12) % 2)))
    path = "M" + " L".join(f"{x:.0f} {y:.0f}" for x, y in pts)
    needles = []
    for k, (x, y) in enumerate(pts):
        for a, l in ((-55, 26), (-20, 30), (20, 30), (55, 26), (180, 16)):
            import math
            ang = math.radians(a + 90 + (k * 37 % 20) - 10)
            needles.append(f'<line x1="{x}" y1="{y:.0f}" x2="{x + l*math.cos(ang):.0f}" y2="{y + l*math.sin(ang)*0.8 - 4:.0f}"/>')
    lights = "".join(
        f'<circle cx="{x}" cy="{y + 14:.0f}" r="22" fill="url(#glow)"/><circle cx="{x}" cy="{y + 14:.0f}" r="5" fill="#FFE6A8"/>'
        for x, y in pts[4::9])
    return (f'<g stroke="{PINE_D}" stroke-width="5" stroke-linecap="round">{"".join(needles)}</g>'
            f'<g stroke="{PINE}" stroke-width="3" stroke-linecap="round">{"".join(needles[::2])}</g>'
            f'<path d="{path}" fill="none" stroke="#3B2A1A" stroke-width="7"/>{lights}')


def sleigh(x, y, n, s=1.0):
    """Sleigh with a pyramid of 10 snowballs (4+3+2+1); first n are filled."""
    slots = [(i * 44 - 66, 0) for i in range(4)] + [(i * 44 - 44, -38) for i in range(3)] + \
            [(i * 44 - 22, -76) for i in range(2)] + [(0, -114)]
    balls = []
    for i, (bx, by) in enumerate(slots):
        if i < n:
            balls.append(f'<circle cx="{bx}" cy="{by}" r="21" fill="url(#snowb)" stroke="{SNOW_S}" stroke-width="1.5"/>'
                         f'<circle cx="{bx-7}" cy="{by-7}" r="4" fill="#fff" opacity=".8"/>')
        else:
            balls.append(f'<circle cx="{bx}" cy="{by}" r="20" fill="none" stroke="#9AA6B8" stroke-width="2" stroke-dasharray="4 6" opacity=".7"/>')
    body = (f'<path d="M-112 18 H112 L96 60 H-96 Z" fill="{RED}" stroke="{RED_D}" stroke-width="3"/>'
            f'<path d="M-112 18 H112" stroke="url(#gold)" stroke-width="8"/>'
            f'<path d="M-80 40 q20 -14 40 0 t40 0 t40 0 t40 0" fill="none" stroke="{GOLD}" stroke-width="3"/>'
            f'<path d="M-96 60 v14 M96 60 v14 M-60 60 v14 M60 60 v14" stroke="{GOLD_D}" stroke-width="5"/>'
            f'<path d="M-130 78 H120 q34 0 30 -30 q-3 -18 -20 -12" fill="none" stroke="url(#gold)" stroke-width="8" stroke-linecap="round"/>')
    return f'<g transform="translate({x},{y}) scale({s})" filter="url(#sh)">{"".join(balls)}{body}</g>'


def walnut(x, y, s=1.0):
    return (f'<g transform="translate({x},{y}) scale({s})" filter="url(#sh)">'
            f'<ellipse cx="0" cy="0" rx="22" ry="25" fill="url(#nut)" stroke="#6A3E08" stroke-width="1.5"/>'
            f'<path d="M0 -25 V25 M-14 -14 q8 6 0 14 q-8 8 2 16 M14 -14 q-8 6 0 14 q8 8 -2 16" fill="none" stroke="#7A4A0C" stroke-width="2"/>'
            f'<ellipse cx="-8" cy="-10" rx="5" ry="8" fill="#fff" opacity=".35"/></g>')


def score(x, y, n, s=1.0):
    return (walnut(x, y, s) + f'<text x="{x + 38*s}" y="{y + 12*s}" font-family="{SERIF}" font-style="italic" font-size="{40*s}" '
            f'fill="{GOLD_L}" stroke="#3A2408" stroke-width="{1.2*s}" paint-order="stroke">{n} орехов</text>')


def key(x, y, k, label, on=True):
    op = "1" if on else ".35"
    return (f'<g opacity="{op}" filter="url(#sh)"><circle cx="{x}" cy="{y}" r="24" fill="#3A2C26" stroke="url(#gold)" stroke-width="4"/>'
            f'<text x="{x}" y="{y + 10}" text-anchor="middle" font-family="{SERIF}" font-size="28" fill="{GOLD_L}">{k}</text>'
            f'<text x="{x + 36}" y="{y + 10}" font-family="{SERIF}" font-style="italic" font-size="28" fill="#F1E6CC" '
            f'stroke="#000" stroke-width="3" stroke-opacity=".4" paint-order="stroke">{label}</text></g>')


def room():
    """Sketch of the level 1 cabinet, only as a backdrop for the HUD."""
    shelves = "".join(f'<rect x="300" y="{y}" width="1320" height="22" fill="#5E463A"/><rect x="300" y="{y+22}" width="1320" height="8" fill="#2E211B"/>' for y in (360, 640, 920))
    return (f'<rect width="1920" height="1080" fill="url(#room)"/>'
            f'<rect x="280" y="80" width="1360" height="1000" fill="#3A2C26" stroke="#6B4F40" stroke-width="16"/>'
            f'<rect x="300" y="100" width="1320" height="980" fill="#31251F"/>{shelves}'
            f'<ellipse cx="1180" cy="640" rx="150" ry="16" fill="{SNOW}"/><ellipse cx="1180" cy="630" rx="110" ry="18" fill="{SNOW}"/>'
            f'<g transform="translate(620,520)"><rect x="-22" y="0" width="44" height="80" rx="4" fill="{RED}"/><rect x="-24" y="-50" width="48" height="52" rx="8" fill="#F2C9A8"/>'
            f'<rect x="-26" y="-74" width="52" height="28" fill="#1E1A2A"/><rect x="-26" y="-50" width="52" height="6" fill="{GOLD}"/><rect x="-14" y="80" width="12" height="40" fill="#1E1A2A"/><rect x="2" y="80" width="12" height="40" fill="#1E1A2A"/></g>'
            f'<g fill="#8C8580"><ellipse cx="1340" cy="615" rx="34" ry="20"/><circle cx="1312" cy="602" r="10"/><path d="M1372 618 q30 4 40 -10" stroke="#8C8580" stroke-width="4" fill="none"/></g>'
            f'<rect width="1920" height="1080" fill="url(#vig)"/>')


def scene():
    hud = (garland(1920)
           + ornament(110, 40, 30) + ornament(210, 46, 46) + ornament(310, 50, 24, "broken")
           + score(1580, 90, 125)
           + sleigh(190, 940, 6)
           + key(1500, 1010, "K", "строить") + key(1700, 1010, "L", "ком"))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">{DEFS}{room()}{hud}</svg>'


def label(x, y, t, size=26, anchor="middle"):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{SERIF}" font-size="{size}" fill="#F1E6CC">{t}</text>'


def sheet():
    g = [f'<rect width="1920" height="1080" fill="{INK}"/>', label(60, 70, "HUD: элементы и состояния (стиль «Ёлочный» + санки)", 40, "start")]
    g.append(label(60, 130, "Сердца = ёлочные шары", 28, "start"))
    for i, (st, t) in enumerate((("full", "целое"), ("crack", "удар: трещина 0.3 с"), ("broken", "потеряно: осколки"))):
        x = 160 + i * 280
        g += [f'<line x1="{x-60}" y1="160" x2="{x+60}" y2="160" stroke="{PINE}" stroke-width="8"/>', ornament(x, 160, 30, st, 1.3), label(x, 330, t, 22)]
    g.append(label(1000, 130, "Счёт = золотые орехи", 28, "start"))
    g += [score(1040, 230, 125, 1.3), label(1240, 330, "+N: орех подпрыгивает, число вспыхивает", 22)]
    g.append(label(60, 430, "Снег = санки, 10 снежков (горка 4+3+2+1)", 28, "start"))
    for i, n in enumerate((0, 3, 6, 10)):
        x = 220 + i * 420
        g += [sleigh(x, 690, n, 0.95), label(x, 800, f"снег {n} из 10", 22)]
    g.append(label(60, 880, "Подсказки клавиш: только когда действие доступно", 28, "start"))
    g += [key(120, 950, "K", "строить"), key(420, 950, "L", "ком"), key(720, 950, "E", "растопить", False), key(1060, 950, "↓", "подкат", False)]
    sw = [("#B3262B", "шар"), ("#E8B04A", "золото"), ("#F4F8FF", "снег"), ("#2F6B2A", "хвоя"), ("#2A2130", "фон")]
    for i, (c, t) in enumerate(sw):
        x = 1360 + i * 108
        g += [f'<rect x="{x}" y="900" width="80" height="60" rx="8" fill="{c}" stroke="#F1E6CC" stroke-width="2"/>', label(x + 40, 990, t, 20), label(x + 40, 1020, c, 16)]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">{DEFS}{"".join(g)}</svg>'


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, svg in (("hud_scene", scene()), ("hud_elements", sheet())):
        p = os.path.join(OUT, name + ".svg")
        open(p, "w", encoding="utf8").write(svg)
        png = os.path.join(OUT, name + ".png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1920,1080",
                        f"--screenshot={png}", "file:///" + p.replace("\\", "/")], check=True, capture_output=True)
        assert os.path.getsize(png) > 10000, png
        print(png)


if __name__ == "__main__":
    main()
