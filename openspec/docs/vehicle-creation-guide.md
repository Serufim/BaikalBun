# Руководство по созданию новых автомобилей игрока (BAIKAL RUN)

Эта инструкция фиксирует рабочий повторяемый пайплайн добавления новых машин в игру — проверенный на **Toyota Camry XV50 SE** и **Honda CR-V III RE**. Следуйте шагам по порядку, чтобы все автомобили имели единый 16-битный стиль **Sega OutRunners**, правильную низкую камеру на поворотах (без «вида сверху»), **крышу на подъёмах/гребнях**, незеркальный номер и **выхлоп с правильной стороны** даже при повороте влево.

---

## 1. Сгенерировать 3D-гайды ракурсов (`pose_s1..s3.png`)

Главная причина кривых поворотов — высокая камера у генератора картинок. Чтобы **все** машины поворачивали одинаково ровно по линии горизонта (как `makeCarProjector` с `focal = 5.8, camY = 1.12, pitch = 0`), сначала сгенерируйте точные 3D-гайды для нужного типа кузова (`sedan` или `suv`):

```bash
python3 scripts/generate_car_pose_guides.py --body-type suv --out-dir ./scratch/mycar_poses
# или
python3 scripts/generate_car_pose_guides.py --body-type sedan --out-dir ./scratch/mycar_poses
```

Скрипт создаст:
- `pose_s1.png` — `8.5°` вправо (`steer = 1`)
- `pose_s2.png` — `17.0°` вправо (`steer = 2`)
- `pose_s3.png` — `25.4°` вправо (`steer = 3`)

---

## 2. Сгенерировать 4 спрайта через Nano Banana (`image-generator`)

Обязательные правила для всех 4 ракурсов:
1. **Сначала `s0` (прямой вид сзади `0°`)** — передайте фото нужного автомобиля и эталон стиля `public/assets/camry_s0_pixel.png`. В промпте явно укажите:
   - точный цвет кузова и комплектацию;
   - **готовый белый номер** с нужным текстом (например, `TULUPOFF` или `LEVIK`);
   - выхлопную трубу в правильном месте (например, справа);
   - фон — **100% сплошной чистый белый `#FFFFFF`** (отказ от `#FF00FF`, чтобы исключить фиолетовые ореолы!), без дороги, без тени, без неба;
   - стиль — *16-bit Sega OutRunners / CPS-2 arcade pixel-art sprite, dark warm-ink outline `#1b121c`, subtle 4x4 Bayer dithering, warm golden-hour rim light*.
2. **Затем `s1`, `s2`, `s3` (поворот вправо `8.5°`, `17°`, `25.4°`)** — в каждый промпт передайте **ОБА** референса:
   - готовый `public/assets/<id>_s0_pixel.png` (для фиксации цвета, фонарей, шильдиков и стиля);
   - соответствующий `pose_s1.png` / `pose_s2.png` / `pose_s3.png` (для фиксации **угла камеры**).
3. **КРИТИЧЕСКИЕ ограничения для `s1..s3`:**
   - **LOW, LEVEL HORIZONTAL CHASE CAMERA** (`~1.15m`, `0° downward tilt`, *ONLY a razor-thin sliver of the roof edge is visible — DO NOT look down at the roof*).
   - **BLANK white license plate** (чистый белый прямоугольник с тонкой чёрной рамкой, **без текста**) — движок сам наложит текст без зеркалирования в обе стороны.
   - **NO exhaust pipe drawn on the lower bumper** (симметричный чистый низ бампера) — если машина с одной трубой, движок сам дорисует её **строго справа** на `+1..+3` и `-1..-3`, чтобы выхлоп и нитро не улетали налево при повороте влево!

---

## 3. Конвертация в 16-битный PNG с прозрачностью

Используйте штатный скрипт `scripts/convert_pixel_asset.py` (`--max-colors 64`). **Высота всех 4 ракурсов внутри одной машины должна быть строго одинаковой**, а ширина плавно расти от `s0` к `s3`:

| Тип кузова | `s0` (0°) | `s1` (8.5°) | `s2` (17°) | `s3` (25.4°) |
|---|---:|---:|---:|---:|
| **Седан** (`camry`) | `248 × 176` | `264 × 176` | `284 × 176` | `308 × 176` |
| **Кроссовер / SUV** (`crv`) | `244 × 192` | `262 × 192` | `284 × 192` | `310 × 192` |

Пример:
```bash
python3 scripts/convert_pixel_asset.py src_s0.jpg public/assets/<id>_s0_pixel.png 244 192 --max-colors 64
python3 scripts/convert_pixel_asset.py src_s1.jpg public/assets/<id>_s1_pixel.png 262 192 --max-colors 64
python3 scripts/convert_pixel_asset.py src_s2.jpg public/assets/<id>_s2_pixel.png 284 192 --max-colors 64
python3 scripts/convert_pixel_asset.py src_s3.jpg public/assets/<id>_s3_pixel.png 310 192 --max-colors 64
```

Обязательно проверьте все 4 PNG визуально (`read_file`): нет ли розовой каймы, не обрезаны ли колёса и зеркала, нет ли наклона «нос вниз».

---

## 4. Измерение координат номера, фонарей, крыши и выхлопа

Для `s0..s3` снимите пиксельные координаты:
- `plate`: `{ tl, tr, bl, br }` для `s1..s3` (`null` для `s0`, если номер уже впечён в PNG).
- `lights`: `[{ x, y, rx, ry }, ...]` + `centerBrake: { x, y }` для подсветки тормозов.
- `exhaustRight`: `{ x, y }` (правая выемка нижнего бампера для `steer >= 0`).
- `exhaustMirrorRight`: `{ x, y }` (**левая** выемка исходного PNG, которая после зеркалирования для `steer < 0` оказывается **строго справа**!).
- `roofSpan`: `{ x0, x1, yTop }` — верхняя кромка крыши, от которой на подъёмах/гребнях (`pitchIndex > 0`) вырастает изогнутая крыша!

---

## 5. Регистрация в коде

1. **`src/vehicles.js`** — добавьте объект в `VEHICLES` и id в `VEHICLE_IDS` / `VEHICLE_ALIASES`:
   - `name`, `shortName`, `subtitle`, `colorName`, `accentColor`, `plateText`, `spriteKeyPrefix`, `renderRefDenom` (`~222–225` для крупного аркадного масштаба на `1280×720`);
   - `physics` (`maxSpeedMult`, `accelMult`, `brakeMult`, `gripMult`, `offRoadLimitMult`, `iceGripMult`, `centrifugalMult`);
   - `drivetrain` (`displacementL`, `peakTorqueNm`, `peakPowerHp`, `curbWeightKg`, `gearCount`, `gearTopSpeedRatios`, `gearAccelMultipliers`, `shiftCutSec`, `torqueCurve` — 7 точек по оборотам);
   - `audio: { baseFreqMult }`, `stats: { speed, accel, grip, ice }` (`1..5`).
2. **`src/assets/sprites.js`** — добавьте запись в `VEHICLE_PHOTO_SPECS`:
   - `assetPrefix` (`./assets/<prefix>_s0..s3_pixel.png`);
   - `roofPalette` (`{ outline, base, hi, spec, rail, antenna }`) — для **обязательного показа крыши на подъёмах и гребнях** (`drawHillRoofReveal` при `pitchIndex > 0`);
   - `meta[0..3]` с измеренными координатами из шага 4.
   Движок автоматически вызовет `composeVehiclePhotoFrame(...)`:
   - тень → **крыша на подъёмах (`pitchIndex > 0`)** → спрайт (зеркало для `-1..-3`) → незеркальный номер → стоп-сигналы → **правая выхлопная труба** → `exhaustPos` для нитро.
3. **`src/engine/physics.js`** — при необходимости добавьте базовое смещение частиц выхлопа `baseExX` для нового `vehicleId`.

---

## 6. Обязательная проверка в браузере (`1280×720`, 0 ошибок)

Откройте и проверьте все ключевые состояния:
- Прямой вид: `http://localhost:5173/?biome=irkutsk&crt=off&car=<alias>&seg=35`
- Правый поворот: `&steer=1`, `&steer=2`, `&steer=3` (ровный горизонт, нет «вида сверху»)
- Левый поворот: `&steer=-2`, `&steer=-3` (незеркальный номер, труба **справа**)
- **Подъём / гребень (крыша видна!):** `&pitch=2` (и `&steer=-2&pitch=2` / `&steer=2&pitch=2`)
- В движении с **поворотом влево + нитро (`Space`)** — пламя строго из правой трубы.
