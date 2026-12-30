# Design: Спрайт-листы NPC-трафика `4×2` и WebAudio MIDI-движок

## Трафик-пайплайн
- Скрипт `scripts/slice_traffic_sheet.py` нарезает один `16:9` лист `4×2` (`#FFFFFF` фон) через поиск белых долин около `25% / 50% / 75%` по ширине и `50%` по высоте.
- Каждая ячейка проходит: flood-fill `#FFFFFF` от краёв → очистка подшассийных белых просветов между колёсами → конвертация через `scripts/convert_pixel_asset.py --bg white --max-colors 64` → `scripts/defringe_and_trim.py --defringe --trim-bottom`.
- Результат: пары `public/assets/traffic_<id>_rear.png` и `public/assets/traffic_<id>_front.png`.
- В `src/engine/traffic.js` каждый архетип несёт `headlightY`, `kittScanner`, `hoverSkirt`.
- В `src/assets/sprites.js` подключаются **только фактически сохранённые PNG** (ноль HTTP 404).

## MIDI-секвенсор (`src/audio/midiMusic.js`)
- Chris Wilson lookahead scheduler (`lookahead = 0.12s`, тик `35ms`).
- Автоматический `onended -> disconnect()` на каждой одноразовой ноде (ноль утечек WebAudio) + мгновенная пауза при `document.hidden`.
- Общая шина задержки/эха (`DelayNode -> Lowpass -> Feedback -> musicGain`).
- 11 тембров: `brass`, `epiano`, `guitar`, `accordion`, `harmonica`, `bass`/`synthbass`/`slapbass`, `sawlead`, `steppeFlute`, `iceBell`, `vaporPad`/`vaporSax`, `drum`.
- Поддержка переключения в реальном времени через `audio.setBiome(player.biomeId)` в режиме `RADIO_MODES = ['AUTO', 'IRKUTSK', 'BOKHAN', 'BAIKAL', 'OLKHON', 'ICE', 'KNIGHT', 'VAPOR', 'CUSTOM', 'OFF']`.
