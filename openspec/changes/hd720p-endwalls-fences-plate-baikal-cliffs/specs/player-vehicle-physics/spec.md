## Purpose

Updates the Honda CR-V III sprite fidelity to native 720p HD resolution with rounded wrap-around rear curvature and a true 3D-projected curved `TULUPOFF` license plate.

## MODIFIED Requirements

### Requirement: Достоверные пропорции внедорожника Honda CR-V III RE
The player Honda CR-V III RE sprite builder SHALL render at `336×224` HD pixel resolution (scaled to match prior on-screen SUV dimensions at `1280×720`) with lazy caching (pre-warming straight-pitch turn frames on boot). The rear geometry SHALL apply convex plan-view curvature (`rearZ(nx, baseZ) = baseZ + 0.115 * nx * nx`) and gently tucked lower bumper/cladding corners so the rear wraps smoothly into the side fenders without boxy protruding edges.

#### Scenario: Вид строго сзади (ориентир — референс-фото)
- **WHEN** `steerIndex === 0`
- **THEN** соблюдается вертикальный баланс: высокий окрашенный металл кормы и скруглённых «бёдер» ниже фонарей, компактное заднее стекло (`~29–31%` высоты), нижние фонари начинаются выше линии бампера, чёткий номер **`TULUPOFF`**, центральная эмблема `H`, горизонтальный задний дворник справа, высокий дорожный просвет с видимыми шинами и единственная круглая выхлопная труба справа.

#### Scenario: Поворот в 3/4 (±3)
- **WHEN** `steerIndex !== 0`
- **THEN** читаются длинный капот, покатое лобовое стекло, высокая восходящая подоконная линия, единая плавная параболическая D-дуга хромированного остекления, объёмные 7-спицевые диски и мягкий глянец Deep Violet Pearl.

#### Scenario: Rounded rear quarter silhouette on straight and turned views
- **WHEN** `steerIndex` is `0` or `±3`
- **THEN** the rear haunches, bumper shelf, matte-black lower cladding, and boomerang taillights wrap smoothly forward into the side fenders matching the real Honda CR-V III RE facelift photo without sticking-out corners.

#### Scenario: Подъём в гору без «отрывающейся крыши»
- **WHEN** автомобиль игрока (Honda CR-V III или Toyota Camry XV50) движется в подъём или через перевал (`pitchIndex !== 0`)
- **THEN** вместо искусственной всплывающей крыши (`drawHillRoofReveal` удалён) применяется целостное перспективное сжатие/приседание всего кузова (`aspectY` + `pitchShiftY`) с прижатой к шинам тенью.

## ADDED Requirements

### Requirement: 3D-Projected Curved TULUPOFF License Plate
The `TULUPOFF` license plate on the Honda CR-V III tailgate SHALL be projected across multiple vertical strips through `makeCarProjector` along the convex tailgate surface (`rearZ(u * 0.31, ...)`), excluding the projected plate region from Bayer grain and outline distortion.

#### Scenario: Hard cornering view
- **WHEN** the player turns (`steerIndex = ±3` or `?steer=3`)
- **THEN** the `TULUPOFF` license plate rotates with yaw, tilts with body roll, foreshortens accurately in perspective, and curves smoothly along the rounded tailgate while staying sharp and legible.
