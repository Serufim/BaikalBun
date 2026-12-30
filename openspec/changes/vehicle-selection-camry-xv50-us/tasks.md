# Tasks

## 1. Реестр автомобилей и характеристики двигателей

- [x] 1.1 Создать `src/vehicles.js` с экспортами `DEFAULT_VEHICLE_ID`, `VEHICLE_IDS`, `VEHICLES` (`crv_re`: `2.4L 220 Н·м 5-AT`, номер `TULUPOFF`; `camry_xv50_us`: `2.5L 230 Н·м 6-AT`, номер `LEVIK`), `normalizeVehicleId`, `getVehicle`, `cycleVehicleId`, `sampleTorqueCurve` и убедиться, что файл не импортирует другие модули проекта.

## 2. Процедурный 3D-спрайт Toyota Camry XV50 SE

- [x] 2.1 В `src/assets/sprites.js` импортировать `getVehicle` из `../vehicles.js`, обобщить генератор номера `getLicensePlateCanvas(text)` с кэшем `Map` и сбалансированным отступом для короткого номера `LEVIK` (сохранив обёртку `getTulupoffPlateCanvas()`) и вынести 16-полосное аффинное проецирование в `drawCurvedLicensePlate(ctx, plateCanvas, pr, vibY, opts)`.
- [x] 2.2 В `src/assets/sprites.js` реализовать `drawToyotaCamryXV50(steerIndex, braking, wheelPhase = 0, pitchIndex = 0, plateText = 'LEVIK')` в HD `336×224` (`S = 2`, проектор `39*S, 56*S, 104*S`, палитра Magnetic Gray Metallic `1G3`, чёткий трёхобъёмный силуэт седана, лип-спойлер SE, горизонтальные клиновидные US-spec фонари с затемнённой верхней секцией, треугольная форточка с хромированным нижним молдингом, ветровики, окрашенные ручки, 6-спицевые диски `spokes = 6`, гладкий бампер с тонкой нижней губой, эмблема Toyota, шильдики `CAMRY`/`SE`, единственная правая выхлопная труба и `applyIllustratedPixelStyle` с `excludeRects` вокруг номера `LEVIK`).
- [x] 2.3 В `createSpriteAtlas()` (`src/assets/sprites.js`) прогреть 1 стартовый кадр `camry_0_0_0_0`, добавить ленивый метод `atlas.getPlayerCar(vehicleId, steerIndex, braking, wheelPhase, pitchIndex)` и оставить `atlas.getPlayerCRV(...)` как совместимую обёртку.

## 3. Рендерер, реальный момент, 5-AT/6-AT переключения и звук

- [x] 3.1 В `src/engine/renderer.js` импортировать `getVehicle`, обновить `_drawPlayerCar` для выбора спрайта через `this.atlas.getPlayerCar(vehicle.id, ...)` (с фолбэком на `getPlayerCRV`) и масштабирования через `vehicle.renderRefDenom || 232`, сохранив привязку пламени нитро к `car.exhaustPos`.
- [x] 3.2 В `src/engine/physics.js` импортировать `DEFAULT_VEHICLE_ID`, `getVehicle`, `normalizeVehicleId`, `sampleTorqueCurve`; добавить `vehicleId`, `gearIndex`, `gearCount`, `shiftTimer`, `shiftKick` в `createPlayerState`; реализовать реальную модель момента (`2.4L 5-AT` / `2.5L 6-AT`), автоматические и ручные переключения передач с `shiftTimer`, падением `RPM`, кивком подвески `shiftKick`, кикдауном и множителями `vPhys` (для `crv_re` базовые множители `1.0`).
- [x] 3.3 В `src/audio/synth.js` импортировать `getVehicle` и в `AudioEngine.update` привязать высоту и громкость двигателя к реальным `rpm`, `vehicle.audio.baseFreqMult` (`0.90` для Camry) и спаду при переключении `player.shiftTimer > 0`.

## 4. Интерфейс выбора машины, сохранение и URL-параметры

- [x] 4.1 В `src/ui/hud.js` обновить `HUD.renderTitle` (динамический подзаголовок `vehicle.subtitle`, 6 строк меню `0: CAR .. 5: START RACE`, компактная полоса характеристик `SPD / ACC / GRP / ICE`), `_renderDashCluster` (индикатор реальной передачи `A1..A5`/`A1..A6` или `M1..M6` со вспышкой при `player.shiftTimer > 0`) и `HUD.renderEndScreen` (`vehicle.shortName` в строке `SETUP`).
- [x] 4.2 В `src/main.js` обновить `TITLE_ROW_COUNT = 6`, `DEFAULT_SETTINGS.vehicleId`, `loadSavedSettings`, `menuState`, `getCurrentSettings`, `setSettings`, добавить `cycleVehicle(dir)` с мгновенной подменой `player.vehicleId` в attract-mode, обновить все индексы `0..5` в `pointerdown`, `handleTitleInput` и `returnToTitle`, передать `vehicleId` в `startRace` и в **оба** респавна attract-mode, подключить `onShift` к `audio.playShift()` без дублирования, добавить `window.__BAIKAL_RUN__.setVehicleDebug(id)` и парсинг `?car=` **до** вызова `startRace`.
- [x] 4.3 В `index.html` обновить `<title>` на `BAIKAL RUN — Retro Arcade Racer`.

## 5. Сборка и визуальная проверка

- [x] 5.1 Запустить `npm run build` и убедиться в успешной сборке без ошибок Vite/Rollup.
- [x] 5.2 Запустить `openspec validate --all` и убедиться, что все спецификации и изменения проходят валидацию (`0 failed`).
- [x] 5.3 Проверить в браузере (0 ошибок консоли и HTTP 4xx/5xx):
  - `http://localhost:5173/` — строка `CAR` переключает машину в живом attract-mode, меняет подзаголовок и статы, выбор сохраняется после перезагрузки.
  - `http://localhost:5173/?biome=irkutsk&crt=off&car=camry&seg=35` — вид Camry XV50 SE строго сзади (лип-спойлер, клиновидные US-spec фонари с тёмным верхом, гладкий бампер, эмблема Toyota, чёткий номер **`LEVIK`**, правый выхлоп).
  - `http://localhost:5173/?biome=irkutsk&crt=off&car=camry&seg=35&steer=3` и `steer=-3` — вид Camry XV50 SE в 3/4 (низкий седан, 6-спицевые диски, треугольная форточка, хромированный молдинг, изогнутый номер **`LEVIK`**).
  - `http://localhost:5173/?biome=irkutsk&crt=off&car=crv&seg=35` — регрессия Honda CR-V III RE (`TULUPOFF`).
  - Разгон на Camry в режиме `AT` в течение 4–5 секунд — подтвердить переключения передач `A1 → A2 → A3 → ...`, падение `RPM` и отсутствие ошибок.

## Workflow follow-up

- После реализации и подтверждения пользователем архивировать изменение через `openspec archive vehicle-selection-camry-xv50-us`.
