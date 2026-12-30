# Задачи: outrunners-hills-facades-crv

- [x] 1.1 Инициализировать OpenSpec (`openspec init`) и зафиксировать 4 базовые спеки в `openspec/specs/`.
- [x] 1.2 Создать delta-спеки, `proposal.md`, `design.md` и `tasks.md` для change `outrunners-hills-facades-crv`.
- [x] 2.1 Поднять `DRAW_DISTANCE` до `280` в `src/config.js` и усилить `hillAmp` в `src/world/biomes.js`.
- [x] 2.2 Добавить волновую хореографию «американских горок» для `taiga`, `retrowave` и `vaporwave` в `src/engine/road.js`.
- [x] 2.3 Реализовать динамический наклон камеры `camPitch` и синхронный сдвиг `horizonY` в `src/engine/renderer.js`.
- [x] 2.4 Добавить `?biome=` и `?crt=off` URL-параметры для удобной проверки биомов в `src/main.js`.
- [x] 3.1 Создать 5 детализированных 16-битных Bayer-дизеринг текстур фасадов в `src/assets/sprites.js` и бесшумный async hot-swap для Nano Banana PNG.
- [x] 3.2 Подключить текстуры фасадов в `_drawBuilding3D` (`src/engine/renderer.js`) для боковых и затенённых торцевых стен с сохранением вывесок `СЛАТА` и `СИНЕЕ & ЗЕЛЁНОЕ`.
- [x] 3.3 Переработать `drawHondaCRV` (`168×112`, `halfW=35, height=68, halfLen=96`) под высокие пропорции внедорожника по референсу `media_1798286072204_2c410d71.jpg`.
- [x] 4.1 Последовательно сгенерировать через Nano Banana все **5/5 фасадов** (`facade_izba`, `facade_terem`, `facade_stalinka`, `facade_khrush_panel`, `facade_khrush_brick`), вырезать прозрачный фон через `ffmpeg` + Bayer 4×4 и подключить. *(Бонусные 3 дерева упёрлись в HTTP 503 — оставлены текущие иллюстрированные фолбэки без спам-ретраев.)*
- [x] 5.1 Прогнать `node --check`, `npm run build` (`dist/assets/index-CLHKD78V.js`, 214.07 kB, 342 мс) и `openspec validate --all` (`5 passed, 0 failed`).
- [x] 5.2 Выполнить визуальную проверку в браузере (Иркутск, Бабр +300 м, CR-V III прямо и в поворотах, СЛАТА / Синее & Зелёное, горки OutRunners в Тайге и Retrowave — 0 ошибок консоли, HTTP 200 по всем ассетам).
