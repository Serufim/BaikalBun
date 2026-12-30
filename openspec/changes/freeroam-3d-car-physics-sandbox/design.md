# Design: Free-Roam 3D Car Physics Sandbox (PS1 / Sega Saturn Style)

## Architecture Overview
Изолированный подмодуль `src/freeroam/` подключается из `src/main.js` только при выборе режима `FREEROAM3D`.

```
src/main.js
  ├─ Classic OutRunners (ARCADE / FREE) -> road + physics + renderer -> offCtx -> CRTRenderer
  └─ FreeRoam3D (FREEROAM3D)
       ├─ worldMap.js   (heightfield, surfaces, buildings, monuments, dynamic cones)
       ├─ carPhysics.js (240 Hz 4-wheel Pacejka-like model, weight transfer, AWD/FWD/RWD)
       ├─ carMesh.js    (low-poly 3D CR-V / Camry / Teana + 4 wheels + pixel textures)
       ├─ scene3d.js    (Three.js 640×360 NearestFilter, skyline, skidmarks, particles, 3 cams)
       ├─ hud3d.js      (telemetry, G-circle, 4-wheel grip/load, minimap, tacho)
       └─ index.js      (lifecycle, audio adapter, debug API)
          └─ offCtx.drawImage(threeCanvas, 0, 0, 1280, 720) -> hud3d -> CRTRenderer
```

## Coordinate Convention
- Правая система координат: `+X` вправо, `+Y` вверх, `-Z` вперёд при `yaw = 0`.
- Поворот влево увеличивает `yaw` (CCW сверху):
  - `fwd = (-sin(yaw), -cos(yaw))`
  - `right = (cos(yaw), -sin(yaw))`
- В локальной системе автомобиля: `FL(-track/2, +lf)`, `FR(+track/2, +lf)`, `RL(-track/2, -lr)`, `RR(+track/2, -lr)`.
- Угол поворота передних колёс `delta > 0` при рулении влево (`input.steer < 0`).

## Physics Model (`240 Hz` = 4 substeps per 60 Hz frame, Arcade-Simcade)
- **Перераспределение веса**: статическая развесовка `lr/L` и `lf/L` + продольный перенос `m * ax * cgHeight / L` + поперечный перенос `m * ay * cgHeight / track` (баланс `54%` перед / `46%` зад). При прыжке `Fz = 0`.
- **Шинная модель и антибукс (TCS)**: плавная кривая Pacejka без срыва в неконтролируемый штопор (`C = 1.06`) + мягкий эллиптический круг трения Камма (сохраняет минимум `58%` боковой управляемости под газом) + электронный TCS в режимах `STOCK`/`AWD` (убирает постоянную пробуксовку `Teana 3.5 V6 FWD` на прямой; в `RWD DRIFT` лимит повышен до `1.24×`).
- **Контроль заноса и возврат**: корректный знак авто-подруливания (контрруль против `vRight`), плавное возвращение заднего сцепления после отпускания `Space` (`hbReleaseBlend`, `0.14 с`), демпфирование рысканья, ограничение `yawRate` (`±2.6 rad/s`), активная стабилизация при отпускании ручника/контррулении и мягкий ограничитель максимального угла заноса (`40°` street / `50°` `RWD DRIFT`).
- **Покрытия**: `ASPHALT (μ=1.20)`, `COBBLESTONE (μ=1.04)`, `GRAVEL (μ=0.78)`, `GRASS (μ=0.68)`, `ICE (μ=0.44)`.
- **Трансмиссия**: индивидуальные передаточные числа, главная пара, масса, база, колея, высота ЦТ и жёсткость пружин для `crv_re` (AWD), `camry_xv50_us` (FWD), `nissan_teana_j32` (FWD V6). Клавиша `G` циклически переключает `STOCK` → `RWD DRIFT` → `AWD`.
- **Подвеска и прыжки**: проекция гравитации на нормаль склона, отрыв от земли при перегибе трамплина, приземление с импульсом сжатия, пружинно-демпферные `pitch`, `roll`, `heave` и ход каждого колеса `compression[0..3]`.

## Retro 3D Visual Pipeline
- Three.js `WebGLRenderer` размером `640×360`, `antialias: false`, `pixelRatio: 1`, `NoToneMapping`, `SRGBColorSpace`.
- Все текстуры используют `NearestFilter` и `SRGBColorSpace`, без mip-размытия.
- `preserveDrawingBuffer: true` для надёжного блиттинга `offCtx.drawImage(threeCanvas, 0, 0, 1280, 720)` в том числе в headless Chromium.
- Существующий `CRTRenderer` накладывает сканлайны/маску/кривизну/нитро-хроматическую аберрацию поверх и 3D-мира, и телеметрии HUD.

## 5-Zone Sandbox Map (`360м × 360м`)
1. **Irkutsk Plaza** (`x ∈ [-32, 32], z ∈ [-55, 55]`): стартовый бульвар с 3D-зданиями, Бабр и проездная арка Московских ворот.
2. **Baikal Ring** (`center (0, -102)`, `R_in=15, R_out=33`): круговая развязка 360° с травяным курганом и 3D-стелой трудовой доблести.
3. **Baikalskaya Hills** (`x ∈ [52, 152], z ∈ [-115, 75]`): асфальтовая петля с двумя крупными волнами рельефа, трамплином и гребёнкой («стиральной доской»).
4. **Bokhan Gravel** (`x ∈ [-152, -52], z ∈ [-115, 75]`): гравийная петля с тайгой и слалом-площадкой с 14 сбиваемыми конусами.
5. **Baikal Ice Bay** (`x ∈ [-115, 115], z ∈ [92, 168]`): пологий спуск к ледяной арене (`y = -2.2м`, `μ = 0.30`) с дрифт-кольцами.
