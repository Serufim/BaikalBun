# Design: Выбор автомобиля и Toyota Camry XV50 SE (North America, 2012–2014)

> Документ составлен максимально подробно — с точными путями файлов, сигнатурами функций, именами констант, диапазонами строк и 3D-координатами — чтобы реализацию могла безопасно выполнить даже менее сильная LLM (например, DeepSeek) без догадок и регрессий.

## Context

Сейчас в проекте **BAIKAL RUN** (`Vite 6.4.6 + Vanilla JS ES Modules + Canvas 2D + WebGL CRT + Web Audio API`) автомобиль игрока зашит напрямую в `src/assets/sprites.js` (`drawHondaCRV`, `atlas.getPlayerCRV`), `src/engine/renderer.js` (`_drawPlayerCar`), `src/ui/hud.js` (подзаголовок в `renderTitle`) и `src/main.js`.

В качестве второго автомобиля добавляется **Toyota Camry XV50 (7-е поколение, рынок Северной Америки / US-spec SE, 2012–2014)** по двум референс-фото пользователя:
- Вид строго сзади: `media_1798307946604_c81a67fd.jpg`
- Вид сзади в 3/4: `media_1798307965688_ab0ddf03.jpg`

- Цвет кузова — **Magnetic Gray Metallic (`1G3`)** (глубокий глянцевый графитово-серый металлик), номерной знак — **`LEVIK`** (`crv_re` сохраняет **`TULUPOFF`**).
- Габариты в реальности: **1825 мм (Ш) × 1470 мм (В) × 4805 мм (Д)** (`W/H ≈ 1.24`), тогда как Honda CR-V III RE — **1820 × 1680 × 4575 мм** (`W/H ≈ 1.08`). Поэтому Camry должна читаться как заметно более низкий, широкий, длинный и приземистый трёхобъёмный седан.
- Двигатели и коробки: **Honda CR-V III RE** (`2.4L K24Z4 i-VTEC`, `220 Н·м`, `166 л.с.`, `1580 кг`, `5-AT / 5-MT`, `shiftCutSec: 0.13`) и **Toyota Camry XV50 SE** (`2.5L 2AR-FE Dual VVT-i`, `230 Н·м`, `178 л.с.`, `1450 кг`, `6-AT / 6-MT`, `shiftCutSec: 0.10`). Переключения передач ощутимы даже в режиме `AT`.

**Важно:** Внешние PNG-файлы и `image-generator` (Nano Banana) для автомобилей игрока НЕ используются — оба автомобиля строятся процедурно через `makeCarProjector` в HD `336×224` (`S = 2`), чтобы плавно вращаться во всех `140` состояниях (`7 steer × 5 pitch × 2 brake × 2 wheelPhase`).

## Goals / Non-Goals

**Goals:**
- Единый реестр автомобилей `src/vehicles.js` — единственный источник правды для метаданных, спрайт-префикса, текста номера, множителей физики, тона двигателя и UI-статов.
- Процедурный HD-спрайт `drawToyotaCamryXV50` (`336×224`) с достоверным силуэтом и деталями US-spec SE 2012–2014 (горизонтальные клиновидные фонари с тёмным верхом, лип-спойлер SE, гладкий окрашенный бампер, 6-спицевые диски 17", треугольная задняя форточка с хромированным нижним молдингом, единственная круглая правая выхлопная труба).
- Обобщённый 3D-изогнутый номерной знак `getLicensePlateCanvas(text)` + helper `drawCurvedLicensePlate(...)`.
- Выбор автомобиля прямо на главном экране (`CAR`, строка `0`), с мгновенной подменой машины в фоновом attract-mode и компактными мини-статами `SPD / ACC / GRP / ICE`.
- Сохранение `vehicleId` в `localStorage['baikal_run_settings_v1']`, URL-параметр `?car=camry` / `?car=crv` и debug-метод `window.__BAIKAL_RUN__.setVehicleDebug(id)`.
- 100% обратная совместимость с **Honda CR-V III RE** (`DEFAULT_VEHICLE_ID = 'crv_re'`, все множители `1.0`, сохранение `atlas.getPlayerCRV`).

**Non-Goals:**
- Изменение `public/assets/`, шейдера CRT, генератора дорог, зданий Иркутска, заборов, дорожных знаков и скал Байкала.
- Изменение существующих моделей трафика (`car_lada`, `car_bukhanka`, `car_mark2`, `car_marshrutka`).
- Добавление 3-го и последующих автомобилей (но архитектура `src/vehicles.js` должна позволять сделать это добавлением одного объекта).

## Decisions

### Архитектурный поток данных

```mermaid
flowchart LR
  V["src/vehicles.js\n(VEHICLES, getVehicle,\nnormalizeVehicleId, cycleVehicleId)"]
  M["src/main.js\n(menuState.vehicleId, localStorage,\n?car=, setVehicleDebug)"]
  H["src/ui/hud.js\n(renderTitle CAR row + stat bars,\nrenderEndScreen SETUP)"]
  P["src/engine/physics.js\n(createPlayerState, updatePlayer\nvPhys multipliers)"]
  R["src/engine/renderer.js\n(_drawPlayerCar -> getPlayerCar\n+ car.exhaustPos nitro flame)"]
  S["src/assets/sprites.js\n(drawHondaCRV, drawToyotaCamryXV50,\ndrawCurvedLicensePlate, getPlayerCar)"]
  A["src/audio/synth.js\n(engine baseFreqMult)"]

  V --> M
  V --> H
  V --> P
  V --> R
  V --> A
  V --> S
  M -->|"player.vehicleId"| P
  M -->|"menuState.vehicleId"| H
  P -->|"player"| R
  P -->|"player"| A
  R -->|"vehicleId, steer, brake, wp, pitch"| S
```

---

### Файл 1 (НОВЫЙ): `src/vehicles.js`

Создать модуль с нулевыми зависимостями (его можно импортировать из любого модуля без циклических импортов).

Точные экспорты и структура данных:

```js
export const DEFAULT_VEHICLE_ID = 'crv_re';

export const VEHICLE_IDS = ['crv_re', 'camry_xv50_us'];

export const VEHICLES = {
  crv_re: {
    id: 'crv_re',
    name: 'HONDA CR-V III',
    shortName: 'CR-V III',
    subtitle: 'HONDA CR-V III  •  DEEP VIOLET PEARL  •  38',
    colorName: 'Deep Violet Pearl',
    accentColor: '#b685e6',
    plateText: 'TULUPOFF',
    spriteKeyPrefix: 'crv',
    renderRefDenom: 232, // (INTERNAL_WIDTH * 0.205) / 232 для холста 336x224
    physics: {
      maxSpeedMult: 1.0,
      accelMult: 1.0,
      brakeMult: 1.0,
      gripMult: 1.0,
      offRoadLimitMult: 1.0,
      iceGripMult: 1.0,
      centrifugalMult: 1.0,
    },
    audio: {
      baseFreqMult: 1.0,
    },
    stats: {
      speed: 4, // 1..5
      accel: 4,
      grip: 4,
      ice: 5,
    },
  },
  camry_xv50_us: {
    id: 'camry_xv50_us',
    name: 'TOYOTA CAMRY SE',
    shortName: 'CAMRY XV50',
    subtitle: 'TOYOTA CAMRY XV50 SE  •  MAGNETIC GRAY  •  US-SPEC',
    colorName: 'Magnetic Gray Metallic (1G3)',
    accentColor: '#9aa4b5',
    plateText: 'LEVIK',
    spriteKeyPrefix: 'camry',
    renderRefDenom: 232, // одинаковый масштаб ширины: более низкая крыша Camry естественно даёт силуэт седана
    physics: {
      maxSpeedMult: 1.06,
      accelMult: 1.04,
      brakeMult: 1.06,
      gripMult: 1.08,
      offRoadLimitMult: 0.90,
      iceGripMult: 0.85,
      centrifugalMult: 0.92,
    },
    drivetrain: {
      displacementL: 2.5,
      peakTorqueNm: 230,
      peakPowerHp: 178,
      curbWeightKg: 1450,
      gearCount: 6,
      gearTopSpeedRatios: [0.21, 0.37, 0.53, 0.69, 0.85, 1.00],
      gearAccelMultipliers: [1.60, 1.36, 1.18, 1.04, 0.90, 0.78],
      shiftCutSec: 0.10,
      torqueCurve: [0.76, 0.88, 0.98, 1.04, 1.02, 0.95, 0.84],
    },
    audio: {
      baseFreqMult: 0.90,
    },
    stats: {
      speed: 5,
      accel: 5,
      grip: 5,
      ice: 3,
    },
  },
};

const VEHICLE_ALIASES = {
  crv: 'crv_re',
  crv_re: 'crv_re',
  honda: 'crv_re',
  camry: 'camry_xv50_us',
  camry_xv50: 'camry_xv50_us',
  camry_xv50_us: 'camry_xv50_us',
  xv50: 'camry_xv50_us',
};

export function normalizeVehicleId(raw) {
  if (typeof raw !== 'string') return DEFAULT_VEHICLE_ID;
  const key = raw.trim().toLowerCase();
  return VEHICLE_ALIASES[key] || DEFAULT_VEHICLE_ID;
}

export function getVehicle(id) {
  const norm = normalizeVehicleId(id);
  return VEHICLES[norm] || VEHICLES[DEFAULT_VEHICLE_ID];
}

export function sampleTorqueCurve(curve, rpmNorm) {
  if (!Array.isArray(curve) || curve.length === 0) return 1.0;
  if (curve.length === 1) return curve[0];
  const t = Math.max(0, Math.min(1, Number.isFinite(rpmNorm) ? rpmNorm : 0.5));
  const scaled = t * (curve.length - 1);
  const i0 = Math.floor(scaled);
  const i1 = Math.min(curve.length - 1, i0 + 1);
  const frac = scaled - i0;
  return curve[i0] + (curve[i1] - curve[i0]) * frac;
}

export function cycleVehicleId(currentId, dir = 1) {
  const norm = normalizeVehicleId(currentId);
  const idx = Math.max(0, VEHICLE_IDS.indexOf(norm));
  const step = dir < 0 ? -1 : 1;
  const next = (idx + step + VEHICLE_IDS.length) % VEHICLE_IDS.length;
  return VEHICLE_IDS[next];
}
```

---

### Файл 2 (ИЗМЕНИТЬ): `src/assets/sprites.js`

#### 2.1. Импорт
В начале `src/assets/sprites.js` добавить:
```js
import { getVehicle } from '../vehicles.js';
```

#### 2.2. Обобщённый номерной знак и helper 16-полосного проецирования
Заменить одиночную переменную `_plateMiniCanvas` и функцию `getTulupoffPlateCanvas()` (около строк 1370–1392) на кэш `Map` и общую функцию отрисовки.

```js
const _plateCanvasCache = new Map();

function getLicensePlateCanvas(text = 'TULUPOFF') {
  const safeText = String(text || 'TULUPOFF').toUpperCase().slice(0, 10);
  if (_plateCanvasCache.has(safeText)) return _plateCanvasCache.get(safeText);
  const { canvas, ctx, w, h } = makeCanvas(96, 22);
  rect(ctx, 0, 0, w, h, '#202432');
  rect(ctx, 1, 1, w - 2, h - 2, '#f2f5fb');
  rect(ctx, 1, 1, w - 2, 2, '#cdd6e6');
  rect(ctx, 1, h - 3, w - 2, 2, '#bcc6d8');
  const len = Math.max(1, safeText.length);
  const fontSize = len > 8 ? 11 : 13;
  ctx.font = `bold ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#12151f';
  const padX = 10;
  const usableW = w - padX * 2;
  const step = len === 1 ? 0 : usableW / (len - 1);
  for (let i = 0; i < len; i++) {
    const x = len === 1 ? w / 2 : padX + i * step;
    ctx.fillText(safeText[i], x, h / 2 + 0.5);
  }
  _plateCanvasCache.set(safeText, canvas);
  return canvas;
}

function getTulupoffPlateCanvas() {
  return getLicensePlateCanvas('TULUPOFF');
}

function drawCurvedLicensePlate(ctx, plateCanvas, pr, vibY, opts) {
  const {
    halfNx = 0.315,
    yTop = 0.562,
    yBot = 0.464,
    zTop = -0.972,
    zBot = -0.986,
    strips = 16,
  } = opts;
  const plW = plateCanvas.width;
  const plH = plateCanvas.height;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < strips; i++) {
    const t0 = i / strips;
    const t1 = (i + 1) / strips;
    const nx0 = (t0 * 2 - 1) * halfNx;
    const nx1 = (t1 * 2 - 1) * halfNx;
    const topL = pr(nx0, yTop + vibY, zTop);
    const topR = pr(nx1, yTop + vibY, zTop);
    const botL = pr(nx0, yBot + vibY, zBot);
    const botR = pr(nx1, yBot + vibY, zBot);

    minX = Math.min(minX, topL[0], topR[0], botL[0], botR[0]);
    maxX = Math.max(maxX, topL[0], topR[0], botL[0], botR[0]);
    minY = Math.min(minY, topL[1], topR[1], botL[1], botR[1]);
    maxY = Math.max(maxY, topL[1], topR[1], botL[1], botR[1]);

    const sx = t0 * plW;
    const sw = (t1 - t0) * plW;
    const baseW = Math.max(0.5, Math.hypot(topR[0] - topL[0], topR[1] - topL[1]));
    const dh = Math.max(0.5, Math.hypot(botL[0] - topL[0], botL[1] - topL[1]));
    const a = (topR[0] - topL[0]) / baseW;
    const b = (topR[1] - topL[1]) / baseW;
    const c = (botL[0] - topL[0]) / dh;
    const d = (botL[1] - topL[1]) / dh;

    ctx.save();
    ctx.transform(a, b, c, d, topL[0], topL[1]);
    ctx.drawImage(plateCanvas, sx, 0, Math.max(0.5, sw), plH, 0, 0, baseW + 0.45, dh);
    ctx.restore();
  }
  return { minX, maxX, minY, maxY };
}
```

В `drawHondaCRV` добавить необязательный 5-й параметр `plateText = 'TULUPOFF'` (или брать `getVehicle('crv_re').plateText`) и можно использовать `drawCurvedLicensePlate`, сохранив текущие параметры (`halfNx: 0.315, yTop: 0.562, yBot: 0.464, zTop: -0.972, zBot: -0.986`). Геометрию самой Honda CR-V III **НЕ менять**.

#### 2.3. Новая функция `drawToyotaCamryXV50(steerIndex, braking, wheelPhase = 0, pitchIndex = 0, plateText = 'TULUPOFF')`

Разместить сразу после `drawHondaCRV` (после строки 2085).

**Холст и 3D-проектор:**
- `const S = 2;`
- `const { canvas, ctx, w, h } = makeCanvas(168 * S, 112 * S);` (`336×224`)
- `const cx = 84 * S;` (`168`)
- `const baseY = 99 * S;` (`198`)
- `const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));`
- `const yaw = steerIndex * 0.148;`
- `const roll = -steerIndex * 0.009;` (седан кренится чуть меньше высокого кроссовера)
- `const pitchRad = [0.052, 0.026, 0.0, -0.026, -0.052][pt + 2];`
- `const camY = [1.14, 1.18, 1.22, 1.26, 1.30][pt + 2];`
- `const p = makeCarProjector(cx, baseY, 39 * S, 56 * S, 104 * S, yaw, roll, 5.8, camY, pitchRad);`
  - **Почему именно `39*S, 56*S, 104*S`:** у CR-V `(35*S, 68*S, 96*S)`. У Camry XV50 шире посадка (`+4*S`), заметно ниже крыша (`-12*S`, точное отношение высоты `1470/1680 ≈ 0.875`) и длиннее кузов (`+8*S`).
- **Кривизна кормы:**
  - `const rearZ = (nx, baseZ) => baseZ + 0.105 * nx * nx;`
  - `const pr = (nx, ny, baseZ) => p(nx, ny, rearZ(nx, baseZ));`
- **Флаги:**
  - `const vibY = wheelPhase ? 0.006 : 0;`
  - `const showFlank = steerIndex !== 0;`
  - `const flankSide = steerIndex > 0 ? 1 : -1;`

**Палитра Magnetic Gray Metallic (`1G3`):**
```js
const C_VOID   = '#111317'; // глубокие швы, обводка, резина
const C_DEEP   = '#20242b'; // нижние тени и теневые плоскости
const C_DARK   = '#30353e'; // вертикальная панель багажника / бампер в тени
const C_MID    = '#454c57'; // основной цвет кузова Magnetic Gray Metallic
const C_HI     = '#636c7a'; // освещённые верхние грани и капот
const C_REFL   = '#9aa4b5'; // мягкий глянцевый металлический блик
const C_SPEC   = '#d8e0ed'; // тонкий зеркальный хайлайт неба
const C_DIFF   = '#17191f'; // тёмная нижняя губа бампера / диффузор
const C_CHROME = '#d2dae8'; // молдинг нижней кромки окон, эмблема Toyota, шильдики
const C_VISOR  = '#14171f'; // тёмные дефлекторы (ветровики) по верху дверей
```

**Точный порядок отрисовки (10 слоёв painter's order):**

1. **Слой 0 — Контактная тень на асфальте (`y = 0.0`):**
   - `poly([p(-0.92, 0.0, -0.84), p(0.92, 0.0, -0.84), p(0.95, 0.0, 0.88), p(-0.95, 0.0, 0.88)], 'rgba(6,7,12,0.52)')`
2. **Слой 1 — Задние шины и днище (низкий дорожный просвет седана `0.115`):**
   - Левое/правое колесо `txSide = -1 | 1`, `xOut = txSide * 0.90`, `xIn = txSide * 0.64`, высота `ny = 0.0..0.24`, глубина `nz = -0.78..-0.80` (шины чуть шире и ниже, чем у CR-V!). Пропустить ближнее колесо при `Math.abs(steerIndex) >= 2 && flankSide === txSide`.
   - Поперечина днища: `line(p(-0.62, 0.125, -0.76), p(0.62, 0.125, -0.76), '#0e1015', 2 * S)`.
3. **Слой 2 — Длинный капот и покатое лобовое стекло:**
   - Лобовое стекло (`#111317` рамка + `#2a384e` стекло + `#5a7094` диагональный блик): `nz = 0.30..0.00`, `ny = 0.59..0.94`, `nx = ±0.86` снизу до `±0.68` сверху.
   - Капот (`C_MID` база + `C_HI` центральный объём + `C_REFL`/`C_SPEC` линии рефлексов): `nz = 0.30..1.02`, `ny = 0.59 -> 0.45`, плавное сужение носа `nx = ±0.94 -> ±0.66`.
   - Передний бампер/нос (если виден на повороте): `nz = 0.92..1.02`, `ny = 0.12..0.48`, `C_DARK`.
4. **Слой 3 — Боковина седана (ТОЛЬКО если `showFlank === true`):**
   - `s = flankSide`, `wScale = Math.min(1, Math.abs(steerIndex) / 3)`.
   - `zCornerTop = rearZ(0.84, -0.90)`, `zCornerMid = rearZ(0.93, -0.94)`, `zCornerLow = rearZ(0.86, -0.97)`.
   - Основная окрашенная боковина (`C_DEEP` внизу, `C_MID` посередине, `C_HI` + линия блика `C_REFL` на плечевом ребре через дверные ручки): `ny = 0.115..0.645`, `nz = zCornerTop..0.94`.
   - **Аккуратная окрашенная юбка порога SE** (БЕЗ чёрного кроссоверного пластика!): `ny = 0.115..0.18`, `C_DARK`, нижняя тень `C_VOID`, верхняя грань `C_REFL`.
   - **Колёсные арки и 6-спицевые серебристые диски 17" SE:**
     - `fCenter = p(s * 0.95, 0.175, 0.62)`, `rCenter = p(s * 0.94, 0.175, -0.58)`.
     - `rRx = (2.0 + wScale * 8.6) * S`, `rRy = 10.6 * S`, `fRx = (1.6 + wScale * 6.8) * S`, `fRy = 9.0 * S`.
     - Вызывать **`drawAlloyWheelOval(ctx, ..., '#aeb8ca', '#0f1015', 6)`** — **именно `6` спиц** (отличие от 7-спицевых дисков Honda CR-V III!).
   - **Остекление седана с треугольной задней форточкой (ключевая черта Camry XV50 на фото №2!):**
     - Полигон стекла `sideGlass` от `nz = -0.66, ny = 0.66` (острый задний угол!) вверх по покатой стойке C к `nz = -0.44, ny = 0.92`, вперёд по крыше к `nz = -0.02, ny = 0.92`, вниз по стойке A к `nz = 0.30, ny = 0.60`.
     - Тёмная тонировка как на фото №2 (`#171e2b` база, `#222d40` переднее стекло, `#4d6280` косой блик).
     - Стойка B: вертикальная чёрная линия `#101218` при `nz = -0.06`.
     - Разделитель треугольной задней форточки (стойка двери): линия `#101218` от `(s*0.74, 0.90, -0.40)` к `(s*0.91, 0.65, -0.46)`.
     - **Тонкий хромированный молдинг** (`C_CHROME`, `1 * S`) строго вдоль нижней кромки боковых окон и острой треугольной форточки.
     - **Тёмные ветровики** (`C_VISOR`, `1.5 * S`) вдоль верхней дуги передней и задней двери.
   - **Дверные ручки В ЦВЕТ КУЗОВА** (`C_HI` с тенью `C_VOID`, НЕ хромированные!) при `nz = -0.20` и `nz = 0.22`, `ny = 0.51..0.52`.
   - **Боковое зеркало** при `s * 1.07, ny = 0.60, nz = 0.28` (`C_DARK` + блик `C_REFL`).
   - Лючок бензобака (если `s < 0`): при `s * 0.945, ny = 0.52, nz = -0.66` (`C_VOID`).
5. **Слой 4 — Короткая покатая крыша седана (`nz = -0.44..-0.02`, `ny = 0.93..0.985`):**
   - Рисовать если `pt >= 0 || rFL[1] < rBL[1]`.
   - `C_MID` база, `C_HI` центр, `C_REFL` / `C_SPEC` продольные/поперечные блики.
6. **Слой 5 — Широкое сильно наклонённое заднее стекло (`nz = -0.78..-0.44`, `ny = 0.66..0.955`):**
   - Рамка `#10131a`, стекло `#232d3d`, отражение облаков/неба `#4b5d75` (косые полосы как на фото №1!).
   - Подголовники в салоне: `pr(±0.34, 0.72 + vibY, -0.73)` (`#161b24`).
   - При `braking === true`: дополнительный стоп-сигнал по центру нижнего края заднего стекла `pr(0, 0.68 + vibY, -0.78)` (`rgba(255,34,68,0.34)` + полоска `#ffa1ad`).
7. **Слой 6 — Плоская крышка багажника сверху + ЛИП-СПОЙЛЕР SE:**
   - Верхняя горизонтальная полка багажника (`nz = -0.94..-0.78`, `ny = 0.64..0.665`, `nx = ±0.84`): `C_HI` с ярким бликом `C_SPEC` вдоль кромки неба.
   - **Окрашенный в цвет кузова лип-спойлер SE** (ключевая деталь комплектации SE!):
     - Верхняя плоскость: `pr(-0.82, 0.685 + vibY, -0.935)` .. `pr(0.82, 0.685 + vibY, -0.935)` → `pr(0.80, 0.665 + vibY, -0.86)` .. `pr(-0.80, 0.665 + vibY, -0.86)`, цвет `C_HI` + линия блика `C_REFL`.
     - Задний торец губы спойлера: высота `ny = 0.655..0.685`, `C_DARK`, нижняя тень отрыва `C_VOID`.
8. **Слой 7 — Вертикальная корма, трапециевидная ниша номера и гладкий бампер SE:**
   - Основной контур заднего вида (`ny = 0.115..0.655`, `nx = ±0.82` вверху → `±0.94` на углах бампера → `±0.86` внизу), цвет `C_DARK`/`C_MID`.
   - **Трапециевидная углублённая ниша номера** (строго как на фото №1!): верх `nx = ±0.43, ny = 0.565`, низ `nx = ±0.35, ny = 0.395`, цвет `C_DEEP`, верхняя тень под козырьком `C_VOID`.
   - Горизонтальная линия сопряжения крышки багажника и бампера: `pr(-0.86, 0.385 + vibY, -0.985)` .. `pr(0.86, 0.385 + vibY, -0.985)` (`C_VOID`).
   - **Гладкий округлый окрашенный задний бампер** (`ny = 0.155..0.385`, `C_MID`, горизонтальная полка-блик `C_REFL` / `C_SPEC` на `ny = 0.355` и широкая мягкая отражающая полоса `C_HI` на `ny = 0.28`, боковые скруглённые углы).
   - **Тонкая тёмная нижняя юбка / диффузор** (`ny = 0.115..0.155`, `nx = ±0.80 -> ±0.72`, `C_DIFF`) — БЕЗ высокого чёрного кроссоверного обвеса!
9. **Слой 8 — Горизонтальные клиновидные US-spec фонари (`drawCamryTaillight(dir)`):**
   - **Критически важно:** у Camry XV50 **НЕТ** вертикальных фонарей на стойках и **НЕТ** хромированной перекладины на багажнике (SE!).
   - Внешний контур клина (`dir = -1 | 1`, `ny = 0.425..0.615`, `nx = dir * 0.42 .. dir * 0.91`, скошенный внутренний нижний угол):
     - Корпус/рамка: `#1a1218`.
     - **Тонкая верхняя красная бровь** (`ny = 0.585..0.610`, от `dir * 0.44` до `dir * 0.90`): `braking ? '#ff2c47' : '#b81c2c'`.
     - **Затемнённая верхняя внутренняя секция** (узнаваемая черта US-spec SE на фото №1!): `ny = 0.515..0.585`, от `dir * 0.44` до `dir * 0.80`, тёмный дымчатый пластик `#272a32` с лёгким бликом `#505663` и маленькой вставкой заднего хода `#9ea7b8`.
     - **Ярко-рубиновая нижняя и внешняя L-секция**: `ny = 0.435..0.515` + внешнее крыло `nx = dir * 0.78..dir * 0.90, ny = 0.435..0.585`, цвет `braking ? '#ff2440' : '#c91c2e'`.
     - При `braking === true`: мягкий ореол `rgba(255,32,64,0.34)` + светлое ядро `#ffa8b3`.
10. **Слой 9 — Эмблема Toyota, шильдики, 3D-изогнутый номер и единственный правый выхлоп:**
    - **Овальная эмблема Toyota** строго по центру выше номера: `em = pr(0, 0.58 + vibY, -0.962)`, `ellipse(em[0], em[1], 5.5 * S, 3.6 * S, C_VOID)`, `ellipse(..., 4.6 * S, 2.8 * S, C_CHROME)`, внутренний тёмный овал + вертикальный и горизонтальный перекрёстные штрихи Toyota.
    - Мини-шильдик `CAMRY` слева (`pr(-0.58, 0.415 + vibY, -0.975)`, 8×1.5px `#cfd8e8`) и `SE` справа (`pr(0.58, 0.425 + vibY, -0.975)`, 4×1.5px `#e3ebf7`).
    - **Изогнутый 3D-номерной знак** через `drawCurvedLicensePlate(ctx, getLicensePlateCanvas(plateText), pr, vibY, { halfNx: 0.31, yTop: 0.522, yBot: 0.426, zTop: -0.972, zBot: -0.986, strips: 16 })`. Сохранить возвращённые `{ minX, maxX, minY, maxY }` для `excludeRects`.
    - **Единственная круглая правая выхлопная труба** (`2.5L 2AR-FE SE`):
      `const ex = pr(0.62, 0.125 + (wheelPhase ? 0.006 : 0), -1.005);`
      `ellipse(ex[0], ex[1], 4.0 * S, 3.0 * S, '#3a404c')` → `#b8c2d2` → `#0d0f14`.
11. **Слой 10 — Финальная стилизация и возврат:**
    ```js
    applyIllustratedPixelStyle(canvas, {
      outline: true,
      outlineColor: [27, 18, 28],
      grain: 4,
      maxY: baseY - S,
      excludeRects: [{
        x: Math.floor(plateBox.minX) - 4,
        y: Math.floor(plateBox.minY) - 4,
        w: Math.ceil(plateBox.maxX - plateBox.minX) + 8,
        h: Math.ceil(plateBox.maxY - plateBox.minY) + 8,
      }],
      warmRim: true,
      skipBrightRed: true,
      alphaThresh: 200,
    });
    return { canvas, w, h, exhaustPos: { x: ex[0], y: ex[1] } };
    ```

#### 2.4. Ленивый кэш `atlas.getPlayerCar(...)` (конец `src/assets/sprites.js`, строки 3375–3397)
- Сохранить прогрев `crv_${s}_0_0_0` для `s = -3..3` и алиасы `crv_${s}_0_0`, `crv_${s}_0`.
- Добавить прогрев 1 стартового кадра Camry:
  ```js
  const camryDef = getVehicle('camry_xv50_us');
  atlas.camry_0_0_0_0 = drawToyotaCamryXV50(0, false, 0, 0, camryDef.plateText);
  ```
- Добавить универсальный метод:
  ```js
  atlas.getPlayerCar = function getPlayerCar(vehicleId = 'crv_re', steerIndex = 0, braking = false, wheelPhase = 0, pitchIndex = 0) {
    const vehicle = getVehicle(vehicleId);
    const clamped = Math.max(-3, Math.min(3, Math.round(steerIndex)));
    const b = braking ? 1 : 0;
    const wp = wheelPhase ? 1 : 0;
    const pt = Math.max(-2, Math.min(2, Math.round(pitchIndex)));
    const prefix = vehicle.spriteKeyPrefix || 'crv';
    const key = `${prefix}_${clamped}_${b}_${wp}_${pt}`;
    if (!atlas[key]) {
      if (vehicle.id === 'camry_xv50_us') {
        atlas[key] = drawToyotaCamryXV50(clamped, b === 1, wp, pt, vehicle.plateText);
      } else {
        atlas[key] = drawHondaCRV(clamped, b === 1, wp, pt, vehicle.plateText);
      }
    }
    return atlas[key];
  };
  ```
- Сохранить `atlas.getPlayerCRV(...)` как обёртку, вызывающую `atlas.getPlayerCar('crv_re', steerIndex, braking, wheelPhase, pitchIndex)`.

---

### Файл 3 (ИЗМЕНИТЬ): `src/engine/renderer.js`

1. В начале файла (строка 14) добавить:
   ```js
   import { getVehicle } from '../vehicles.js';
   ```
2. В `_drawPlayerCar` (строки 4070–4090) заменить получение спрайта на:
   ```js
   const vehicle = getVehicle(player.vehicleId);
   const car = this.atlas && typeof this.atlas.getPlayerCar === 'function'
     ? this.atlas.getPlayerCar(vehicle.id, steerIndex, Boolean(player.braking), wheelPhase, pitchIndex)
     : (this.atlas && typeof this.atlas.getPlayerCRV === 'function'
         ? this.atlas.getPlayerCRV(steerIndex, Boolean(player.braking), wheelPhase, pitchIndex)
         : null);
   if (!car || !car.canvas) return;

   const refDenom = vehicle.renderRefDenom || 232;
   const scale = (INTERNAL_WIDTH * 0.205) / refDenom;
   ```
3. Логика пламени нитро (строки 4096–4134) **уже** привязана к `car.exhaustPos.x / car.exhaustPos.y` — менять не нужно.

---

### Файл 4 (ИЗМЕНИТЬ): `src/engine/physics.js`

1. Импорт в начале файла (после импорта `BiomesMod`, строка 25):
   ```js
   import { DEFAULT_VEHICLE_ID, getVehicle, normalizeVehicleId } from '../vehicles.js';
   ```
2. В `createPlayerState` (строка 89):
   ```js
   export function createPlayerState({ mode = 'ARCADE', gearbox = 'AT', vehicleId = DEFAULT_VEHICLE_ID } = {}) {
     const normVehicleId = normalizeVehicleId(vehicleId);
     return {
       // ...существующие поля без изменений...
       vehicleId: normVehicleId,
       mode,
       gearbox,
       // ...
     };
   }
   ```
3. В `updatePlayer` сразу после чтения `phys = biome.physics || ...` (около строки 205):
   ```js
   const vehicle = getVehicle(player.vehicleId);
   const vPhys = vehicle.physics || {};
   const vMaxSpeed = MAX_SPEED * (vPhys.maxSpeedMult ?? 1.0);
   ```
4. Применить множители аккуратно, чтобы при `crv_re` (`1.0`) формулы были идентичны прежним:
   - `const targetMax = vMaxSpeed * (player.nitroActive ? NITRO_SPEED_MULT : 1.0);` (строка 268)
   - `const effAccel = ACCEL * accelMult * (vPhys.accelMult ?? 1.0);` -> `player.speed += effAccel * dt;` (строка 293)
   - `player.speed += BREAKING * (phys.brakeMult ?? 1.0) * (vPhys.brakeMult ?? 1.0) * dt;` (строка 295)
   - `const offRoadCap = OFF_ROAD_LIMIT * (vPhys.offRoadLimitMult ?? 1.0);` (строки 319–322)
   - `player.speed = clamp(player.speed, 0, vMaxSpeed * NITRO_SPEED_MULT * 1.04);` (строка 324)
   - `const centForce = dx * speedPct * carSeg.curve * CENTRIFUGAL * (phys.centrifugalMult ?? 1.0) * (vPhys.centrifugalMult ?? 1.0);` (строка 329)
   - В ветке `if (phys.ice)` (строки 331–333):
     - `const effIceGrip = (phys.grip ?? 0.28) * (vPhys.iceGripMult ?? 1.0);`
     - `const steerAccel = rawSteer * (2.6 + 2.2 * speedPct) * (0.45 + 0.55 * effIceGrip);`
     - `const curveSlide = -carSeg.curve * speedPct * speedPct * CENTRIFUGAL * (phys.centrifugalMult ?? 1.45) * (vPhys.centrifugalMult ?? 1.0) * 3.1;`
   - В ветке `else` (строка 341):
     - `const grip = (phys.grip ?? 1.0) * (vPhys.gripMult ?? 1.0);`

---

### Файл 5 (ИЗМЕНИТЬ): `src/audio/synth.js`

1. Импорт в начале файла:
   ```js
   import { getVehicle } from '../vehicles.js';
   ```
2. В `AudioEngine.update` (строка 203):
   ```js
   const vehicle = getVehicle(player.vehicleId);
   const vehiclePitch = (vehicle.audio && vehicle.audio.baseFreqMult) || 1.0;
   const baseFreq = (48 + rpm * 128 + speedRatio * 42) * gearMult * nitroBoost * vehiclePitch;
   ```

---

### Файл 6 (ИЗМЕНИТЬ): `src/ui/hud.js`

1. Импорт в начале файла (рядом с `getBiome`):
   ```js
   import { getVehicle } from '../vehicles.js';
   ```
2. В `HUD.renderTitle` (строки 130–206):
   - Получить `const vehicle = getVehicle(menuState.vehicleId);`
   - Заменить жёсткую строку `'HONDA CR-V III  •  DEEP VIOLET PEARL  •  38'` (строка 132) на `vehicle.subtitle` с цветом `vehicle.accentColor || '#e9d8ff'`.
   - Сформировать **6 строк**:
     ```js
     const rows = [
       { label: 'CAR', value: `< ${vehicle.name} >`, valueColor: vehicle.accentColor || '#4ef5ff' },
       { label: 'MODE', value: `< ${modeLabel} >`, valueColor: null },
       { label: 'GEARBOX', value: `< ${menuState.gearbox} >`, valueColor: null },
       {
         label: 'CRT FILTER',
         value: `< ${crtLabel} >`,
         valueColor: crtLabel === 'OFF' ? '#5effb0' : null,
       },
       { label: 'SETTINGS', value: '► OPEN ◄', valueColor: '#4ef5ff', isSettings: true },
       { label: 'START RACE', value: null, isStart: true },
     ];
     ```
   - Подогнать геометрию панели так, чтобы все 6 строк + полоса характеристик спокойно помещались над нижней легендой (`H - sx(23)` = `247 * s` при `H = 270 * s`):
     - `const panelW = sx(268);`
     - `const rowH = sx(14);`
     - `const rowStep = sx(16.5);`
     - `const padY = sx(6);`
     - `const panelY = sx(98);`
     - Проверка высоты: `panelH ≈ 12 + 6*16.5 - 2.5 = 108.5`, нижний край панели ≈ `206.5`, под ней остаётся `~40px` до легенды (`247`).
   - Под панелью отрисовать **компактную полосу характеристик** (`statY = panelY + panelH + sx(5)`, `statH = sx(16)`):
     - Панель `drawPanel(ctx, panelX, statY, panelW, statH, 'rgba(12, 5, 26, 0.78)', '#6d3b9e')`.
     - 4 метрики в один ряд: `SPD`, `ACC`, `GRP`, `ICE` — для каждой подпись + 5 маленьких сегментов (`sx(4) × sx(6)`), заполненные красятся в `vehicle.accentColor || '#4ef5ff'`, пустые в `#2a1640`.
     - Проверка: `statY + statH ≈ 206.5 + 5 + 16 = 227.5 < 247` — идеальный зазор ~`19.5` до нижней легенды!
3. В `HUD.renderEndScreen` (около строки 847):
   - Добавить `const vehicle = getVehicle(player.vehicleId);`
   - В строке `SETUP` выводить: `` `${vehicle.shortName} / ${player.mode === 'FREE' ? 'FREE CRUISE' : 'ARCADE'} / ${player.gearbox}` ``.

---

### Файл 7 (ИЗМЕНИТЬ): `src/main.js`

**Внимание (частое место ошибок!):** перечень **ВСЕХ** мест, которые нужно обновить при изменении `TITLE_ROW_COUNT` с `5` на `6`:

1. Импорт в начале файла:
   ```js
   import { DEFAULT_VEHICLE_ID, normalizeVehicleId, cycleVehicleId } from './vehicles.js';
   ```
2. Константы (строки 27–38):
   - `const TITLE_ROW_COUNT = 6;`
   - В `DEFAULT_SETTINGS` добавить: `vehicleId: DEFAULT_VEHICLE_ID,`
3. `loadSavedSettings()` (строки 40–60):
   - В возвращаемый объект добавить: `vehicleId: normalizeVehicleId(parsed.vehicleId),`
4. `menuState` (строки 116–121):
   - Добавить `vehicleId: initialSettings.vehicleId,`
   - Изменить `selectedRow: 5` (дефолтный фокус по-прежнему на `START RACE`!).
5. Инициализация `player` (строка 128):
   - `let player = createPlayerState({ mode: 'FREE', gearbox: menuState.gearbox, vehicleId: menuState.vehicleId });`
6. `getCurrentSettings()` (строки 135–145):
   - Добавить `vehicleId: normalizeVehicleId(menuState.vehicleId),`
7. `setSettings(partial = {})` (строки 186–224):
   - Добавить обработку:
     ```js
     if (typeof partial.vehicleId === 'string') {
       const nextId = normalizeVehicleId(partial.vehicleId);
       menuState.vehicleId = nextId;
       player.vehicleId = nextId;
     }
     ```
8. `cycleVehicle(dir = 1)` — новая helper-функция:
   ```js
   function cycleVehicle(dir = 1) {
     menuState.vehicleId = cycleVehicleId(menuState.vehicleId, dir);
     if (gameState === 'TITLE') {
       player.vehicleId = menuState.vehicleId; // мгновенная подмена машины в живом attract-mode!
     }
     persistSettings();
     updateDomLabels();
   }
   ```
9. `startRace(overrides = {})` (строки 308–328):
   - Добавить `if (typeof overrides.vehicleId === 'string') menuState.vehicleId = normalizeVehicleId(overrides.vehicleId);`
   - В `createPlayerState(...)` передать `vehicleId: menuState.vehicleId`.
10. `returnToTitle()` (строки 330–338):
    - В `createPlayerState(...)` передать `vehicleId: menuState.vehicleId`.
    - Поставить `menuState.selectedRow = 5;` (`START RACE`).
11. `pointerdown` на `TITLE` (строки 492–514) — **точная таблица индексов:**
    - `hit === 0`: `menuState.selectedRow = 0; cycleVehicle(1); audio.playShift();`
    - `hit === 1`: `menuState.selectedRow = 1; menuState.mode = menuState.mode === 'ARCADE' ? 'FREE' : 'ARCADE'; persistSettings(); audio.playShift();`
    - `hit === 2`: `menuState.selectedRow = 2; menuState.gearbox = menuState.gearbox === 'AT' ? 'MT' : 'AT'; persistSettings(); audio.playShift();`
    - `hit === 3`: `menuState.selectedRow = 3; cycleCrt(1); audio.playShift();`
    - `hit === 4`: `menuState.selectedRow = 4; openSettings(); audio.playShift();`
    - `hit === 5`: `startRace();`
12. `handleTitleInput(inState)` (строки 620–667) — **та же таблица индексов `0..5`:**
    - `dir !== 0`: `0 -> cycleVehicle(dir)`, `1 -> mode`, `2 -> gearbox`, `3 -> cycleCrt(dir)`.
    - `inState.confirm`: `0 -> cycleVehicle(1)`, `1 -> mode`, `2 -> gearbox`, `3 -> cycleCrt(1)`, `4 -> openSettings()`, `5 -> startRace()`.
13. **ОБА респавна attract-mode** (строки **702** и **725**!):
    - Обязательно передать `vehicleId: menuState.vehicleId` в оба вызова `createPlayerState({ mode: 'FREE', gearbox: menuState.gearbox, vehicleId: menuState.vehicleId })`!
14. `setVehicleDebug(id)` и экспорт в `window.__BAIKAL_RUN__`:
    ```js
    function setVehicleDebug(vehicleId) {
      const nextId = normalizeVehicleId(vehicleId);
      menuState.vehicleId = nextId;
      player.vehicleId = nextId;
      persistSettings();
      return { vehicleId: player.vehicleId };
    }
    ```
    Добавить `setVehicleDebug` в объект `window.__BAIKAL_RUN__`.
15. URL-параметр `?car=` в блоке query-параметров (после `?biome=`, около строки 895):
    - **Важно:** парсить `?car=` **ДО** `if (qBiome) startRace({ mode: 'FREE' })`, чтобы `startRace` сразу создал игрока с нужной машиной!
    - Если `qs.has('car')`:
      ```js
      const qCar = qs.get('car');
      if (qCar) {
        const nextId = normalizeVehicleId(qCar);
        menuState.vehicleId = nextId;
        player.vehicleId = nextId;
      }
      ```

---

### Файл 8 (ИЗМЕНИТЬ): `index.html`

- В строке 6 заменить `<title>BAIKAL RUN — Honda CR-V III Arcade Racer</title>` на:
  `<title>BAIKAL RUN — Retro Arcade Racer</title>`

## Risks / Trade-offs

- **Типичные ошибки слабой модели (DeepSeek) — чего избегать:**
  1. Забыть обновить `TITLE_ROW_COUNT` с `5` на `6` → невозможен переход на `START RACE` с клавиатуры.
  2. Сдвинуть `selectedRow` только в `hud.js`, но оставить старые индексы `0..4` в `pointerdown` / `handleTitleInput` / `returnToTitle` в `src/main.js`.
  3. Забыть `vehicleId: menuState.vehicleId` в двух респавнах attract-mode (строки 702 и 725 в `src/main.js`) → машина самопроизвольно сбросится на CR-V.
  4. Нарисовать Camry XV50 с вертикальными SUV-фонарями, хромированной планкой багажника или высоким чёрным пластиковым обвесом — сверяться с обоими референс-фото!
  5. Забыть `excludeRects` вокруг изогнутого номера в `applyIllustratedPixelStyle` → буквы номера поплывут от дизеринга и чёрной обводки.
  6. Удалить или сломать `atlas.getPlayerCRV(...)` → регрессия обратной совместимости.
  7. Парсить `?car=` после `startRace()` без обновления `player.vehicleId` → на скриншоте `?biome=irkutsk&car=camry` останется старая машина.
- **Компромисс по физике:** легкие различия (`+6%` скорости / `+8%` держака у Camry SE против `+15%` держака на льду и `+10%` лимита на обочине у CR-V) делают выбор осмысленным, не ломая проходимость трасс и честность таймеров в режиме `ARCADE`.
- **Производительность:** прогревается только 1 стартовый кадр Camry при инициализации; остальные `139` кадров генерируются лениво и мгновенно кэшируются.
