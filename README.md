# Щелкунчик и Мышиный король: сценарий и препродакшн

Браузерная 2D-игра для хакатона по сказке Э. Т. А. Гофмана (1816). Тема №11, твист №7 «Всё решает снег».

**Игры пока нет.** В репозитории лежит пакет для разработчиков: сценарий, звук и референсы интерфейса. Движок (Phaser 3) и код появятся позже.

## Что есть, а чего нет

| Что | Где | Состояние |
|---|---|---|
| Сценарий: правила, уровни, тайминги, состояния, приёмка | `docs/scenario.md` | готов к сборке, числа баланса проверяются плейтестом |
| Музыка (10 треков) и звуки (76) | `assets/audio/*.ogg`, `*.mp3` | готовы, синтез кодом, CC0 |
| Озвучка `voice_*` (50 файлов) | `assets/audio/` | **временная**, см. «Блокер» ниже |
| Референсы HUD, окон, меню | `docs/ui/` | картинки и живые HTML-макеты (`docs/ui/book/`), не финальная графика |
| Локации уровня 6: 3D-сцены, фоны, спрайты объектов, JSON с координатами | `assets/models`, `assets/bg`, `docs/locations/level6.md` | готовы |
| Остальные сцены, спрайты, фоны, `src/` | | только план в `docs/scenario.md` |

## Блокер: озвучка

Все `voice_*` сделаны синтезом речи Fish Audio (бесплатный тариф). Условия тарифа команда не проверяла, по обзорам он только для некоммерческого использования, а ТЗ требует свои ассеты или CC0 / CC-BY. Пока нет живой записи на русском с теми же именами файлов, в сборку для жюри голоса не кладём: игра обязана идти с одними субтитрами. Список реплик: `docs/scenario.md`, «Озвучка персонажей».

**Временные файлы, которые нужно заменить живой записью (все 50, имена сохранить):**
- пролог, голос рассказчика (4): `voice_prologue_1` … `voice_prologue_4`;
- реплики персонажей, памяти и подсказки (46, тексты в `tools/audio/voices_fish.py`): `voice_prologue_marie_1`, `voice_prologue_fritz`, `voice_prologue_marie_2`, `voice_l1_nutcracker`, `voice_l1_klara`, `voice_l2_dross_intro`, `voice_l2_astrologer_1`, `voice_l2_astrologer_2`, `voice_l2_mouserinks`, `voice_l2_pirlipat`, `voice_l2_dross_return`, `voice_l3_king`, `voice_l4_mama`, `voice_l4_marie_nephew`, `voice_l4_king_whisper`, `voice_l4_marie_dolls`, `voice_l4_king_more`, `voice_l4_nutcracker_saber`, `voice_l4_marie_fritz`, `voice_l4_fritz_saber`, `voice_l5_king_relief`, `voice_l5_nutcracker`, `voice_l6_guard`, `voice_l6_confectioner`, `voice_l6_baker`, `voice_l6_sister`, `voice_final_mama`, `voice_final_marie_1`, `voice_final_nephew`, `voice_final_marie_2`, `voice_memory_1a`, `voice_memory_1b`, `voice_memory_2a`, `voice_memory_2b`, `voice_memory_3a`, `voice_memory_3b`, `voice_memory_l2_1`, `voice_memory_l2_2`, `voice_memory_l2_3`, `voice_hint_mouse`, `voice_hint_l3`, `voice_hint_l4`, `voice_hint_l6`, `voice_hint_rhythm`, `voice_hint_shoe`, `voice_hint_riddle`.

Разрешений на эти голоса у команды нет; ничего сверх сказанного выше не утверждаем.

## Установка инструментов

- Python 3.10+ с `numpy` и `scipy`: `pip install numpy scipy`
- `ffmpeg` в PATH (кодирует ogg и mp3)
- Для референсов интерфейса: Chrome, Chromium или Edge. Если скрипт браузер не нашёл, укажите путь в переменной `CHROME`.
- Только для временной озвучки: ключ Fish Audio в переменной `FISH_API_KEY` (ключ не коммитить)

## Команды

```
python tools/audio/gen_audio.py                # все звуки и музыка + assets/audio/preview.html
python tools/audio/gen_audio.py snow           # только файлы, в имени которых есть "snow"
python tools/audio/gen_audio.py --voice DIR    # закодировать voice_*.wav из папки DIR
python tools/audio/voices_fish.py DIR [id]     # временная озвучка в DIR (нужен FISH_API_KEY)
python tools/ui/hud_ref.py                     # docs/ui/hud/*.png
python tools/ui/book_ref.py                    # docs/ui/book/*.png из макетов menu.html и screens.html
python -m unittest discover tools/audio        # проверки инструментов
```

Каждый звук получает своё зерно случайности от имени файла, поэтому выборочная сборка даёт те же байты, что и полная. Прослушать всё: запустить `python -m http.server` в `assets/audio` и открыть `preview.html`.

## Разбор и известные баги

Что исправлено в этой редакции, что предложено команде, что решит только плейтест, и подтверждённые технические баги инструментов: `docs/review.md`.

## Источники и лицензии

Подробно в `assets/audio/CREDITS.md`. Коротко:

| Что | Автор | Лицензия |
|---|---|---|
| Звуки и музыка, кроме строк ниже | команда shelk, синтез `tools/audio/` | CC0 |
| Мелодия `music_intro_piano`, `music_christmas` | Франц Грубер, «Stille Nacht» (1818) | общественное достояние; аранжировка команды, CC0 |
| Мелодия `music_tale`, `music_rhythm` | Кристиан Петцольд, «Менуэт соль мажор» (1725) | общественное достояние; синтез команды, CC0 |
| `voice_*` | Fish Audio, s2.1-pro-free | временно, условия не проверены (см. «Блокер») |

Музыки Чайковского и записей балета в проекте нет и не будет.
