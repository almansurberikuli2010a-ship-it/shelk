"""Placeholder Russian voice lines from Fish Audio (s2.1-pro-free). Replace with live recordings before release.

    set FISH_API_KEY=...            (never commit the key)
    python tools/audio/voices_fish.py OUTDIR [id_filter]
    python tools/audio/gen_audio.py --voice OUTDIR

Writes OUTDIR/<id>.wav. Bracket cues set the mood; they are not spoken.
"""
import argparse
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

VOICE = {  # Fish library voices picked by the team
    "dross": "fae6fa8fee9343049eecc1a1ffcb2acb",       # «Дед мороз», narrator
    "marie": "af10c39629a0490087eda7b87302d2ba",       # «Детский голос»
    "fritz": "76d4aadd0fdf40fabdf0364a70efb99e",       # «Голос мальчика»
    "nut": "d6029238dd884c6c8ee9f1d6985ec918",         # «Молодой Юноша», also the nephew
    "king": "2616c8b06ff3427a9ec921896eb05ebd",        # «Голос Старого Монстра»
    "mouserinks": "037c358bac614a0aa11f0297f85546ab",  # «бабушка»
    "pirlipat": "7ac07cd587b2454090ae01f3ab9f0fd4",
    "klara": "0786b17418a146dfa037e87e5f112953",
    "mama": "e64409e787324864bdf9e5c1b6acd97a",
    "astro": "a8b41c9402d1411d832af0e080c8804f",       # «Мудрый Рассказчик»
    "guard": "bf36604cb53d41e19a8bec710d0af12e",
    "confectioner": "48ec28a45588422b977a86460c11977f",
    "baker": "f75c15416b684498bad5e8ace8821446",
    "sister": "0324978b24744588ae5a79b5b8a30466",
}

# id, voice, cue, text (text = scenario line; keys like «Жми J» stay on screen only)
LINES = [
    ("voice_prologue_marie_1", "marie", "delighted, hugging a new toy", "Какой славный! Он будет колоть мне орехи."),
    ("voice_prologue_fritz", "fritz", "guilty, surprised, defensive", "Ой… Он сам сломался!"),
    ("voice_prologue_marie_2", "marie", "tender, a little sad", "Бедненький. Отдохни здесь."),
    ("voice_l1_nutcracker", "nut", "brave, rallying, loud", "Вассалы мои! Мыши идут. Кто верен мне, за мной!"),
    ("voice_l1_klara", "klara", "dreamy, admiring sigh", "Ах, какой он бравый, хоть и с перевязанной челюстью."),
    ("voice_l2_dross_intro", "dross", "stops time, mysterious, confiding", "Погодите. Прежде чем мыши выйдут, вы должны узнать, отчего этот деревянный человечек так ненавистен их королю."),
    ("voice_l2_astrologer_1", "astro", "solemn, prophetic", "Принцессу исцелит ядро ореха Кракатук. Разгрызть его должен юноша, что ни разу не брился и не носил сапог."),
    ("voice_l2_astrologer_2", "astro", "warning, grave", "Отдав ядро, закрой глаза и сделай семь шагов назад, не споткнувшись."),
    ("voice_l2_mouserinks", "mouserinks", "dying, hissing, vengeful", "Мой сын, семиглавый король, отомстит за меня!"),
    ("voice_l2_pirlipat", "pirlipat", "haughty, disgusted", "Прочь, урод! Не нужен мне такой жених."),
    ("voice_l2_dross_return", "dross", "softly, turning the page back", "А теперь вернёмся в ту самую полночь."),
    ("voice_l3_king", "king", "squeaky, spiteful, retreating", "Пи! Пи! Ты ещё пожалеешь, деревяшка!"),
    ("voice_l4_mama", "mama", "gentle, soothing", "Тебе приснилось, Мари."),
    ("voice_l4_marie_nephew", "marie", "quiet realization, amazed", "Так вот кто ты, Щелкунчик… Племянник крёстного."),
    ("voice_l4_king_whisper", "king", "menacing whisper from under the floor", "Отдай сахарные куколки, иначе сгрызу Щелкунчика!"),
    ("voice_l4_marie_dolls", "marie", "crying, pleading", "Берите. Только не трогайте его."),
    ("voice_l4_king_more", "king", "greedy, demanding", "Мало! Хочу ещё!"),
    ("voice_l4_nutcracker_saber", "nut", "determined, calm", "Дайте мне только саблю, остальное я сделаю сам."),
    ("voice_l4_marie_fritz", "marie", "urgent, pleading", "Фриц, отдай ему саблю! Ему нечем защищаться."),
    ("voice_l4_fritz_saber", "fritz", "grudging, then generous", "Бери. Полковника я всё равно отправил в отставку."),
    ("voice_l5_king_relief", "king", "squeaky, mocking, condescending", "Пи! Пи! Жалкая деревяшка! Так и быть, буду драться вполсилы!"),
    ("voice_l5_nutcracker", "nut", "grateful, gallant, warm", "Прекрасная дама, вы спасли меня. Пойдёмте, я покажу вам удивительные края."),
    ("voice_l6_guard", "guard", "proud, gruff", "Я учил кондитера держать скалку."),
    ("voice_l6_confectioner", "confectioner", "fussy, precise", "А я учил булочника месить тесто."),
    ("voice_l6_baker", "baker", "cheerful, cheeky", "Меня все учили, а я пока никого."),
    ("voice_l6_sister", "sister", "joyful, welcoming", "Добро пожаловать, спасительница нашего брата!"),
    ("voice_final_mama", "mama", "surprised, puzzled", "Где ты их взяла?"),
    ("voice_final_marie_1", "marie", "heartfelt, tender, almost a whisper", "Милый Щелкунчик, если бы ты был живой, я бы не отвергла тебя, как Пирлипат. Я люблю тебя за то, что ты добрый, а не за красоту."),
    ("voice_final_nephew", "nut", "warm, grateful, bowing", "Вы одна сняли с меня проклятие. Будьте моей королевой в Кукольном царстве."),
    ("voice_final_marie_2", "marie", "happy, shy", "Да. Я пойду с вами."),
    ("voice_memory_1a", "nut", "confused", "Что?.. Опять здесь? Я ведь уже был тут!"),
    ("voice_memory_1b", "nut", "confused, slowly remembering", "Постойте… Я это помню. Всё начинается снова?"),
    ("voice_memory_2a", "nut", "angry, frustrated", "Нет, нет, нет! Не может быть, опять!"),
    ("voice_memory_2b", "nut", "angry, determined", "Проклятые мыши! Второй раз я им не поддамся!"),
    ("voice_memory_3a", "nut", "stubborn, steady", "Сколько бы раз ни начиналось, я дойду до конца."),
    ("voice_memory_3b", "nut", "stubborn, quiet resolve", "Ради Мари. Ещё раз."),
    ("voice_memory_l2_1", "nut", "puzzled", "Странно… Я уже шёл по этому залу?"),
    ("voice_memory_l2_2", "nut", "dreamy, uneasy", "Опять дворец… Будто сон повторяется."),
    ("voice_memory_l2_3", "nut", "stubborn, cheerful", "Хоть сто раз, а орех я найду."),
    ("voice_hint_mouse", "dross", "kind advice", "Мышь бьют, пока она поворачивает."),
    ("voice_hint_l3", "dross", "kind advice", "Гусар ставь туда, где мышей больше. Пряник бей по солдатам."),
    ("voice_hint_l4", "dross", "kind advice", "Все полки не спасти. Держи ту, где мышей больше."),
    ("voice_hint_l6", "dross", "kind advice", "Смотри на тень камня, уводи лодку заранее."),
    ("voice_hint_rhythm", "dross", "calm, encouraging", "Не спеши. Жми, когда метка входит в круг."),
    ("voice_hint_shoe", "dross", "calm, encouraging", "Бросай, когда прицел замрёт на короне."),
    ("voice_hint_riddle", "dross", "sly hint", "Прислушайся к колокольчикам: у старших голос ниже."),
]


def tts(key, line, out):
    lid, v, cue, text = line
    body = {"text": f"[{cue}] {text}", "reference_id": VOICE[v], "format": "wav", "sample_rate": 44100,
            "latency": "normal", "temperature": 0.8, "top_p": 0.8, "normalize": True,
            "prosody": {"speed": 0.9 if v == "dross" else 1.0, "volume": 0}}
    req = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps(body).encode(),
                                 headers={"Authorization": "Bearer " + key, "Content-Type": "application/json",
                                          "model": "s2.1-pro-free"})
    data = urllib.request.urlopen(req, timeout=180).read()
    open(os.path.join(out, lid + ".wav"), "wb").write(data)
    return lid


def main():
    assert len({l[0] for l in LINES}) == len(LINES), "duplicate line id"
    ap = argparse.ArgumentParser(description="Render placeholder voice lines with Fish Audio into OUTDIR/<id>.wav.")
    ap.add_argument("outdir", help="folder for the WAV files (created if missing)")
    ap.add_argument("filter", nargs="?", default="", help="only line ids containing this text")
    a = ap.parse_args()
    key = os.environ.get("FISH_API_KEY")
    if not key:
        ap.error("environment variable FISH_API_KEY is not set")
    todo = [l for l in LINES if a.filter in l[0]]
    if not todo:
        ap.error(f"no line id contains {a.filter!r}")
    out = a.outdir
    os.makedirs(out, exist_ok=True)
    try:
        with ThreadPoolExecutor(4) as ex:
            for lid in ex.map(lambda l: tts(key, l, out), todo):
                print(lid)
    except urllib.error.HTTPError as e:
        sys.exit(f"error: Fish API answered HTTP {e.code}: {e.read()[:300].decode('utf-8', 'replace')}")
    except urllib.error.URLError as e:
        sys.exit(f"error: cannot reach Fish API: {e.reason}")


if __name__ == "__main__":
    main()
