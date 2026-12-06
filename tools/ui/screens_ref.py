"""Full-screen menus in the HUD style: main menu, pause, result. Writes docs/ui/screens/*.svg + .png.
    python tools/ui/screens_ref.py
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from hud_ref import DEFS, CHROME, ROOT, RED, GOLD, GOLD_D, GOLD_L, SERIF, room, ornament, garland, sleigh, walnut  # noqa: E402
from popups_ref import panel, sprig, ribbon, dim, svg, caption, PARCH, PARCH_D, INK_BROWN  # noqa: E402

OUT = os.path.join(ROOT, "docs", "ui", "screens")


def menu_list(x, y, items, sel=0, w=520, step=86, size=38):
    """Vertical menu: selected item = red plate with gold rim and an ornament pointer."""
    out = []
    for i, t in enumerate(items):
        yy = y + i * step
        if i == sel:
            out.append(f'<circle cx="{x-34}" cy="{yy}" r="13" fill="url(#ball)"/>'
                       f'<rect x="{x}" y="{yy-34}" width="{w}" height="68" rx="14" fill="{RED}" stroke="url(#gold)" stroke-width="4"/>')
        out.append(f'<text x="{x + w/2}" y="{yy + 13}" text-anchor="middle" font-family="{SERIF}" font-size="{size}" '
                   f'fill="{GOLD_L if i == sel else INK_BROWN}">{t}</text>')
    return "".join(out)


def snowfall(n=70):
    import random
    r = random.Random(7)
    return "".join(f'<circle cx="{r.uniform(0,1920):.0f}" cy="{r.uniform(0,1080):.0f}" r="{r.uniform(1.5,4):.1f}" fill="#F4F8FF" opacity="{r.uniform(.3,.8):.2f}"/>' for _ in range(n))


def book():
    """Closed fairy-tale book with a candle: the menu backdrop."""
    return (f'<rect width="1920" height="1080" fill="url(#room)"/>'
            f'<ellipse cx="660" cy="900" rx="520" ry="60" fill="#000" opacity=".35"/>'
            f'<g transform="translate(260,560)"><rect x="0" y="0" width="760" height="320" rx="14" fill="#6E1216" stroke="url(#gold)" stroke-width="8"/>'
            f'<rect x="10" y="300" width="740" height="30" fill="#F3E7CB"/><rect x="40" y="40" width="680" height="240" rx="10" fill="none" stroke="{GOLD}" stroke-width="3"/>'
            f'<circle cx="380" cy="160" r="60" fill="none" stroke="{GOLD}" stroke-width="3"/><path d="M350 130 h60 v70 h-60z" fill="{GOLD}" opacity=".6"/></g>'
            f'<g transform="translate(160,640)"><rect x="-18" y="0" width="36" height="200" fill="#F3E7CB"/><ellipse cx="0" cy="-22" rx="11" ry="26" fill="#FFD27A"/>'
            f'<circle cx="0" cy="-20" r="90" fill="url(#glow)"/><rect x="-50" y="200" width="100" height="16" rx="6" fill="url(#gold)"/></g>'
            + snowfall() + '<rect width="1920" height="1080" fill="url(#vig)"/>')


def main_menu():
    title = (f'<text x="1340" y="270" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="92" fill="{GOLD_L}" '
             f'stroke="#3A2408" stroke-width="3" paint-order="stroke">Щелкунчик</text>'
             f'<text x="1340" y="335" text-anchor="middle" font-family="{SERIF}" font-size="42" fill="{GOLD}">и Мышиный король</text>')
    lang = (f'<g font-family="{SERIF}" font-size="26"><text x="1600" y="150" fill="#F1E6CC" opacity=".6">Қаз</text>'
            f'<rect x="1660" y="120" width="80" height="42" rx="10" fill="{RED}" stroke="url(#gold)" stroke-width="2"/><text x="1675" y="150" fill="{GOLD_L}">Рус</text>'
            f'<text x="1760" y="150" fill="#F1E6CC" opacity=".6">Eng</text></g>')
    return svg(book() + garland(1920) + title + lang + panel(1060, 380, 560, 520, 24) + sprig(1080, 410) + sprig(1600, 410, -1)
               + menu_list(1080, 480, ["Играть", "Рекорды", "Настройки", "Управление", "Выход"], 0, 520)
               + caption("Главное меню: книга, свеча, снег; первый клик по «Играть» включает звук"))


def pause():
    hud = garland(1920) + ornament(110, 40, 30) + ornament(210, 46, 46) + ornament(310, 50, 24, "broken") + sleigh(190, 940, 6)
    x, y, w, h = 660, 190, 600, 700
    # two side-by-side buttons for the confirm box
    confirm = (panel(1320, 560, 520, 230, 20)
               + f'<text x="1580" y="640" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="30" fill="{INK_BROWN}">Прогресс уровня пропадёт. Точно?</text>'
               + f'<rect x="1370" y="690" width="190" height="62" rx="12" fill="{PARCH}" stroke="{PARCH_D}" stroke-width="3"/><text x="1465" y="732" text-anchor="middle" font-family="{SERIF}" font-size="30" fill="{INK_BROWN}">Да</text>'
               + f'<rect x="1600" y="690" width="190" height="62" rx="12" fill="{RED}" stroke="url(#gold)" stroke-width="4"/><text x="1695" y="732" text-anchor="middle" font-family="{SERIF}" font-size="30" fill="{GOLD_L}">Нет</text>'
               + f'<text x="1580" y="820" text-anchor="middle" font-family="{SERIF}" font-size="20" fill="#F1E6CC" opacity=".8">подтверждение для «Начать заново» и «В меню»</text>')
    return svg(room() + hud + dim(.6) + panel(x, y, w, h, 28) + sprig(x + 20, y + 30) + sprig(x + w - 20, y + 30, -1)
               + ribbon(x + 200, y - 30, "Пауза", "#2F6B2A", 200)
               + menu_list(x + 70, y + 140, ["Продолжить", "Начать уровень заново", "Настройки", "Управление", "В главное меню"], 0, 460, 92, 34)
               + f'<text x="960" y="{y+640}" text-anchor="middle" font-family="{SERIF}" font-size="24" fill="#8A6A3A">Сложность: Нормальная · Esc: вернуться</text>'
               + confirm + caption("Пауза (Esc): игра стоит, музыка 30%; сложность видна, но не меняется"))


def result():
    rows = [("Сложность", "Нормальная"), ("Время игры", "4:51"), ("Поражений", "3"), ("Пропущено уровней", "0"),
            ("Короны саблей", "7 / 7"), ("Полки в ур.4", "78%")]
    x, y, w, h = 460, 120, 1000, 860
    body = []
    for i, (k, v) in enumerate(rows):
        yy = y + 220 + i * 58
        body.append(f'<text x="{x+120}" y="{yy}" font-family="{SERIF}" font-size="32" fill="{INK_BROWN}">{k}</text>'
                    f'<text x="{x+w-120}" y="{yy}" text-anchor="end" font-family="{SERIF}" font-style="italic" font-size="32" fill="{INK_BROWN}">{v}</text>'
                    f'<line x1="{x+120}" y1="{yy+16}" x2="{x+w-120}" y2="{yy+16}" stroke="{PARCH_D}" stroke-dasharray="2 6"/>')
    total = (walnut(x + 330, y + 600, 1.3) + f'<text x="{x+380}" y="{y+618}" font-family="{SERIF}" font-style="italic" font-size="56" fill="{GOLD_D}">1 840 орехов</text>'
             f'<text x="{x+w-120}" y="{y+618}" text-anchor="end" font-family="{SERIF}" font-size="24" fill="{RED}">новый рекорд!</text>')
    name = (f'<text x="{x+120}" y="{y+700}" font-family="{SERIF}" font-size="28" fill="{INK_BROWN}">Ваше имя</text>'
            f'<rect x="{x+300}" y="{y+662}" width="320" height="54" rx="10" fill="#FFFBF0" stroke="{GOLD}" stroke-width="3"/>'
            f'<text x="{x+320}" y="{y+700}" font-family="{SERIF}" font-style="italic" font-size="30" fill="{INK_BROWN}">Мари|</text>'
            f'<rect x="{x+650}" y="{y+662}" width="230" height="54" rx="10" fill="{PARCH}" stroke="{PARCH_D}" stroke-width="3"/>'
            f'<text x="{x+765}" y="{y+699}" text-anchor="middle" font-family="{SERIF}" font-size="28" fill="{INK_BROWN}">Сохранить</text>')
    btns = (f'<circle cx="{x+176}" cy="{y+790}" r="12" fill="url(#ball)"/>'
            f'<rect x="{x+200}" y="{y+758}" width="320" height="64" rx="14" fill="{RED}" stroke="url(#gold)" stroke-width="4"/>'
            f'<text x="{x+360}" y="{y+801}" text-anchor="middle" font-family="{SERIF}" font-size="32" fill="{GOLD_L}">Играть снова</text>'
            f'<rect x="{x+560}" y="{y+758}" width="240" height="64" rx="14" fill="{PARCH}" stroke="{PARCH_D}" stroke-width="3"/>'
            f'<text x="{x+680}" y="{y+801}" text-anchor="middle" font-family="{SERIF}" font-size="32" fill="{INK_BROWN}">В меню</text>')
    crowns = "".join(f'<path transform="translate({x+330+i*52},{y+140})" d="M0 24 L4 4 L12 14 L20 0 L28 14 L36 4 L40 24 Z" fill="url(#gold)" stroke="{GOLD_D}"/>' for i in range(7))
    return svg(book() + dim(.5) + garland(1920) + panel(x, y, w, h, 28) + sprig(x + 20, y + 30) + sprig(x + w - 20, y + 30, -1)
               + f'<text x="960" y="{y+105}" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="68" fill="{INK_BROWN}">Сказка окончена</text>'
               + crowns + "".join(body) + total + name + btns
               + caption("Экран результата после титров; поле имени только при попадании в топ-5"))


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, s in (("1_main_menu", main_menu()), ("2_pause", pause()), ("3_result", result())):
        p = os.path.join(OUT, name + ".svg")
        open(p, "w", encoding="utf8").write(s)
        png = os.path.join(OUT, name + ".png")
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1920,1080",
                        f"--screenshot={png}", "file:///" + p.replace("\\", "/")], check=True, capture_output=True)
        assert os.path.getsize(png) > 10000, png
        print(png)


if __name__ == "__main__":
    main()
