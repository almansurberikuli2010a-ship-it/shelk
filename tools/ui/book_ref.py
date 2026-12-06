"""Book-style menu and screens: renders docs/ui/book/*.html to PNG (1920x1080) with headless Chrome.
    python tools/ui/book_ref.py
The HTML files are the live mockups (open them in a browser to see the animations); the PNGs are still frames.
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from hud_ref import CHROME, ROOT  # noqa: E402

OUT = os.path.join(ROOT, "docs", "ui", "book")
SHOTS = [
    ("menu.html", "menu", "01_menu"),
    ("menu.html", "settings", "02_menu_settings"),
    ("menu.html", "play", "03_menu_play"),
    ("screens.html", "s1", "04_difficulty"),
    ("screens.html", "s2", "05_level_card"),
    ("screens.html", "s3", "06_hud"),
    ("screens.html", "s3b", "07_hud_l3_l4"),
    ("screens.html", "s4", "08_dialog"),
    ("screens.html", "s5", "09_defeat"),
    ("screens.html", "s6", "10_choice"),
    ("screens.html", "s7", "11_pause"),
    ("screens.html", "s8", "12_result"),
]


def main():
    for page, shot, name in SHOTS:
        url = "file:///" + os.path.join(OUT, page).replace("\\", "/") + "?shot=" + shot
        png = os.path.join(OUT, name + ".png")
        # reduced motion makes every animation land on its final frame inside the time budget
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=960,540",
                        "--force-device-scale-factor=2", "--force-prefers-reduced-motion", "--virtual-time-budget=4000",
                        f"--screenshot={png}", url], check=True, capture_output=True)
        print(png)


if __name__ == "__main__":
    main()
