"""Pop-up reference art in the HUD style: level card, dialogue, hint, defeat, choice window.
Writes docs/ui/popups/*.svg + .png (headless Chrome).
    python tools/ui/popups_ref.py
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from hud_ref import (DEFS, CHROME, ROOT, RED, RED_D, GOLD, GOLD_D, GOLD_L, PINE, PINE_D, SERIF,  # noqa: E402
                     room, ornament, garland, sleigh, score, key)

OUT = os.path.join(ROOT, "docs", "ui", "popups")
PARCH, PARCH_D, INK_BROWN = "#F3E7CB", "#D9C49A", "#4A2E12"


def hud():
    return garland(1920) + ornament(110, 40, 30) + ornament(210, 46, 46) + ornament(310, 50, 24, "broken") + score(1580, 90, 125) + sleigh(190, 940, 6)


def sprig(x, y, flip=1, s=1.0):
    """Small pine sprig with two ornaments, used on panel corners."""
    needles = "".join(f'<line x1="{i*10}" y1="0" x2="{i*10 + 8}" y2="{-14 if i % 2 else 14}"/>' for i in range(9))
    return (f'<g transform="translate({x},{y}) scale({flip*s},{s})"><g stroke="{PINE_D}" stroke-width="5" stroke-linecap="round">{needles}</g>'
            f'<g stroke="{PINE}" stroke-width="3" stroke-linecap="round">{needles}</g><line x1="0" y1="0" x2="90" y2="0" stroke="#3B2A1A" stroke-width="4"/>'
            f'<circle cx="30" cy="16" r="9" fill="url(#ball)"/><circle cx="62" cy="14" r="7" fill="url(#gold)"/></g>')


def panel(x, y, w, h, r=18):
    return (f'<g filter="url(#sh)"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{PARCH}" stroke="url(#gold)" stroke-width="6"/>'
            f'<rect x="{x+12}" y="{y+12}" width="{w-24}" height="{h-24}" rx="{r-8}" fill="none" stroke="{PARCH_D}" stroke-width="2"/></g>')


def ribbon(x, y, text, color, w=None):
    w = w or 40 + 22 * len(text)
    return (f'<g filter="url(#sh)"><path d="M{x} {y} h{w} l-14 26 l14 26 h-{w} z" fill="{color}" stroke="{GOLD}" stroke-width="3"/>'
            f'<text x="{x+22}" y="{y+36}" font-family="{SERIF}" font-size="30" fill="{GOLD_L}">{text}</text></g>')


def dim(op=.55):
    return f'<rect width="1920" height="1080" fill="#0E0A14" opacity="{op}"/>'


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">{DEFS}{body}</svg>'


def caption(t):
    return f'<text x="1890" y="1060" text-anchor="end" font-family="{SERIF}" font-size="20" fill="#F1E6CC" opacity=".7">{t}</text>'


def card():
    """Level card, 1.5 s, Enter skips."""
    x, y, w, h = 560, 330, 800, 420
    return svg(room() + dim(.7) + panel(x, y, w, h, 28)
               + sprig(x + 20, y + 30) + sprig(x + w - 20, y + 30, -1)
               + f'<text x="960" y="{y+150}" text-anchor="middle" font-family="{SERIF}" font-size="40" letter-spacing="6" fill="{GOLD_D}">УРОВЕНЬ 1</text>'
               + f'<path d="M760 {y+180} h400" stroke="url(#gold)" stroke-width="3"/><circle cx="960" cy="{y+180}" r="8" fill="url(#ball)"/>'
               + f'<text x="960" y="{y+270}" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="58" fill="{INK_BROWN}">Пробуждение в шкафу</text>'
               + f'<text x="960" y="{y+350}" text-anchor="middle" font-family="{SERIF}" font-size="28" fill="#8A6A3A">Enter: пропустить</text>'
               + caption("Карточка уровня: 1.5 с, гравюрная рамка, Enter пропускает"))


def dialog(name, color, text, cap, hint=False):
    """Bottom parchment box; name on a ribbon; text types at 30 chars/s; ▸ shows when done."""
    x, y, w, h = 200, 760, 1520, 250
    return svg(room() + hud() + dim(.25) + panel(x, y, w, h)
               + ribbon(x + 30, y - 30, name, color)
               + (sprig(x + w - 30, y + 10, -1, .9) if hint else "")
               + f'<foreignObject x="{x+50}" y="{y+50}" width="{w-140}" height="{h-80}"><div xmlns="http://www.w3.org/1999/xhtml" '
               f'style="font:italic 40px/1.45 {SERIF};color:{INK_BROWN}">{text}</div></foreignObject>'
               + f'<path d="M{x+w-60} {y+h-50} l22 12 l-22 12 z" fill="{RED}"/>'
               + caption(cap))


def defeat():
    """'The tale was interrupted', 1 s, before restart."""
    return svg(room() + '<rect width="1920" height="1080" fill="#1A120C" opacity=".82"/>'
               + ornament(960, 330, 20, "broken", 1.8)
               + f'<text x="960" y="620" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="84" fill="{GOLD_L}">Сказка прервалась…</text>'
               + caption("Поражение: 1 с, сепия, разбитый шар, затем рестарт"))


def choice():
    """3rd defeat: game stops, never auto-closes; arrows switch, Enter confirms, click confirms, E and Esc do nothing."""
    x, y, w, h = 460, 250, 1000, 560
    def btn(bx, label, on):
        fill = RED if on else PARCH
        txt = GOLD_L if on else INK_BROWN
        stroke = "url(#gold)" if on else PARCH_D
        mark = f'<circle cx="{bx-26}" cy="{y+430}" r="12" fill="url(#ball)"/>' if on else ""
        return (mark + f'<rect x="{bx}" y="{y+390}" width="400" height="80" rx="14" fill="{fill}" stroke="{stroke}" stroke-width="4"/>'
                f'<text x="{bx+200}" y="{y+442}" text-anchor="middle" font-family="{SERIF}" font-size="34" fill="{txt}">{label}</text>')
    return svg(room() + hud() + dim(.65) + panel(x, y, w, h, 28)
               + sprig(x + 20, y + 30) + sprig(x + w - 20, y + 30, -1)
               + ribbon(x + 330, y - 30, "Щелкунчик", RED, 340)
               + f'<foreignObject x="{x+90}" y="{y+90}" width="{w-180}" height="260"><div xmlns="http://www.w3.org/1999/xhtml" '
               f'style="font:italic 46px/1.4 {SERIF};color:{INK_BROWN};text-align:center">«Сколько бы раз ни начиналось, я дойду до конца.»</div></foreignObject>'
               + btn(x + 70, "Ещё раз", True) + btn(x + 530, "Пропустить уровень", False)
               + f'<text x="960" y="{y+515}" text-anchor="middle" font-family="{SERIF}" font-size="28" fill="#8A6A3A">← →: выбор, Enter: подтвердить</text>'
               + caption("Окно выбора: с 3-го поражения, игра стоит, само не закрывается; E и Esc не работают, первые 0.5 с ввод заблокирован"))


def main():
    os.makedirs(OUT, exist_ok=True)
    pages = {
        "1_level_card": card(),
        "2_dialog": dialog("Щелкунчик", RED, "«Что?.. Опять здесь? Я ведь уже был тут!»",
                           "Окно диалога: снизу, имя на ленте, текст 30 симв./с, ▸ = Enter дальше, музыка −40%"),
        "3_hint": dialog("Дроссельмейер", PINE, "«Мышь бьют, пока она поворачивает. Жми J.»",
                         "Подсказка: то же окно, говорит Дроссельмейер (зелёная лента, веточка)", hint=True),
        "4_defeat": defeat(),
        "5_choice": choice(),
    }
    for name, s in pages.items():
        p = os.path.join(OUT, name + ".svg")
        open(p, "w", encoding="utf8").write(s)
        png = os.path.join(OUT, name + ".png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1920,1080",
                        f"--screenshot={png}", "file:///" + p.replace("\\", "/")], check=True, capture_output=True)
        assert os.path.getsize(png) > 10000, png
        print(png)


if __name__ == "__main__":
    main()
