# Tasks: 16-битный NPC-трафик и MIDI-саундтрек по биомам

## 1. Инструменты и нарезка листов `4×2`
- [x] Создать `scripts/slice_traffic_sheet.py` (авто-поиск белых зазоров, flood-fill `#FFFFFF`, очистка просветов между колёсами, конвертация Bayer 64c, defringe + trim-bottom).

## 2. Листы Nano Banana (строго последовательно)
- [x] Лист 1 (Иркутск): **Hyundai Aero City 540 (красный)**, **серый ПАЗ-3205 с НЛО**, **зелёный ВАЗ-2102 «Двойка»**, **белый Toyota Mark II X90** (8 PNG, `halo -> 0`).
- [x] Лист 2 (Бохан/Трасса): **синяя фура КАМАЗ с флагом РФ**, **КАМАЗ-лесовоз**, **ВАЗ-2121 Нива**, **Mitsubishi Pajero IV** (8 PNG, `halo -> 0`).
- [x] Лист 3 (Байкал/Ольхон/Лёд): **Toyota HiAce**, **Ford Transit**, **УАЗ «Буханка»**, **Хивус** (8 PNG, `halo -> 0`).
- [x] Лист 4 (Байкал/Лёд/Город): **Land Cruiser 100**, **УАЗ-469 «Козёл»**, **Daihatsu**, **Toyota Corolla E100** (8 PNG, `halo -> 0`).
- [ ] Лист 5 (Ретровейв — отложен, `HTTP 503 No capacity available`): **KITT**, **DeLorean DMC-12**, **Ferrari Testarossa**, **Ford Mustang 1967**.
- [ ] Лист 6 (Ретровейв/Вапорвейв/Иркутск — отложен после `HTTP 503`): **Chevrolet Impala 1967**, **Mercedes W140 vaporwave**, **розовый кабриолет vaporwave**, **чёрная маршрутка SsangYong Istana 45**.

## 3. Подключение трафика и FX
- [x] Обновить `BIOME_TRAFFIC_POOLS` для всех 7 биомов (`headlightY`, `kittScanner`, `hoverSkirt`) в `src/engine/traffic.js`.
- [x] Добавить процедурные фолбэки для всех новых ключей в `src/assets/extra_sprites.js`.
- [x] Поддержать `headlightY`, анимированный красный сканер KITT и снежное облако Хивуса в `src/engine/renderer.js`.
- [x] Подключить все 32 готовых `public/assets/traffic_*_{rear,front}.png` в `src/assets/sprites.js` (0 ошибок 404).

## 4. WebAudio MIDI-саундтрек по всем 7 биомам
- [x] Реализовать `src/audio/midiMusic.js` (11 инструментов, эхо-шина, VHS tape-flutter, 7 многосекционных партитур, `onended` авто-дисконнект).
- [x] Подключить `AUTO` режим по умолчанию в `src/config.js`, `src/audio/synth.js`, `src/main.js`.
- [x] Проверить `validateAllScores()` (`bad: 0`, 3073 события), `npm run build` и все 7 биомов в браузере (`1280×720`).
