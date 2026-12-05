# Звук и музыка: источники

Все звуки и музыка синтезированы кодом в `tools/audio/` (numpy + scipy, кодирование ffmpeg). Сэмплов и чужих записей нет.

| Что | Автор | Лицензия |
|---|---|---|
| Все звуки (`*.ogg`, `*.mp3`, кроме `music_*` и `voice_*`) | команда shelk, синтез `tools/audio/sfx.py` | CC0 |
| `music_menu`, `music_cabinet`, `music_battle`, `music_night`, `music_boss`, `music_dollkingdom` | команда shelk, свои мелодии, синтез `tools/audio/music.py` | CC0 |
| `music_intro_piano`, `music_christmas` | мелодия: Франц Грубер, «Stille Nacht» (1818), общественное достояние; аранжировка и синтез: команда shelk | CC0 |
| `music_tale`, `music_rhythm` | мелодия: Кристиан Петцольд, «Менуэт соль мажор» (1725), общественное достояние; синтез: команда shelk | CC0 |
| `voice_prologue_1` … `voice_prologue_4` | **временно:** синтез речи Windows, голос Microsoft Pavel (ru-RU) | **не подтверждена**, см. ниже |

**Голос до сдачи заменить.** Права на распространение речи, синтезированной голосами Windows, в игре не подтверждены, а ТЗ хакатона требует свои ассеты или CC0 / CC-BY. Нужно записать 4 фразы Дроссельмейера живым голосом (тексты в `docs/scenario.md`, пролог) и положить файлы с теми же именами.

Пересобрать всё: `python tools/audio/gen_audio.py`. Голос: `powershell -File tools/audio/voice_ru.ps1 -OutDir <папка>`, затем `python tools/audio/gen_audio.py --voice <папка>`.
