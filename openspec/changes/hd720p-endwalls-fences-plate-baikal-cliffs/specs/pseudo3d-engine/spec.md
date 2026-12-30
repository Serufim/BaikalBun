## Purpose

Specifies the native 720p internal render resolution, virtual-360p CRT shader scaling, smooth 3D-projected Irkutsk pedestrian fences, and solid continuous roadside cliff walls.

## MODIFIED Requirements

### Requirement: Внутреннее разрешение и проекция сегментов
The system SHALL render frames to an internal `1280×720` Canvas 2D (`imageSmoothingEnabled = false`), store fractional `p.screen.yf` alongside rounded `p.screen.y`, and scale fixed-pixel renderer constants and sprite scale factors by `RES_SCALE = INTERNAL_WIDTH / 640` so physical on-screen sizes match the `640×360` layout while delivering crisp 720p edge detail.

#### Scenario: Чистая стыковка нижней кромки дороги
- **WHEN** ближайший к камере сегмент `baseSegment` пересекает плоскость `z <= CAMERA_DEPTH`
- **THEN** выполняется near-plane клиппинг в `zNear = CAMERA_DEPTH + 1` с интерполяцией `x1/w1/spread1` по `clipT`, исключая заломы дороги у нижней границы экрана.

#### Scenario: Дальность прорисовки долин и дальних подъёмов
- **WHEN** рендерится холмистая трасса (включая «американские горки» OutRunners)
- **THEN** используется `DRAW_DISTANCE = 280` сегментов со строгой окклюзией `maxY` от ближнего к дальнему сегменту.

#### Scenario: Crisp native 720p scaling
- **WHEN** the game renders with `INTERNAL_WIDTH = 1280` and `INTERNAL_HEIGHT = 720`
- **THEN** sprites, traffic cars, Moscow Gates, particles, stars, snow, and HUD preserve their intended screen proportions without appearing half-size or double-size.

### Requirement: WebGL CRT-шейдер и отключение фильтров
The system SHALL lock CRT scanlines, phosphor aperture grille triads, and bloom tap radius in `ARCADE` and `SOFT` modes to a virtual `vec2(640.0, 360.0)` resolution so 720p rendering preserves authentic retro CRT aesthetics without fine moire, while `CRT: OFF` SHALL output raw crisp `1280×720` pixels (`gl.NEAREST`).

#### Scenario: Режим CRT OFF
- **WHEN** пользователь выбирает `CRT: OFF`
- **THEN** отключаются сканлайны, кривизна и аберрация, а изображение выводится максимально чётко.

#### Scenario: CRT ARCADE mode at 720p
- **WHEN** `CRT: ARCADE` or `CRT: SOFT` is active on a `1280×720` internal canvas
- **THEN** scanlines and RGB aperture grille triads match virtual `640×360` line density without high-frequency moire.

#### Scenario: CRT OFF mode at 720p
- **WHEN** `CRT: OFF` is selected
- **THEN** raw native `1280×720` pixels render cleanly without scanlines, curvature, bloom, or chromatic aberration.

### Requirement: Городские оранжевые пешеходные ограждения в Иркутске
Irkutsk city pedestrian fence runs SHALL span exact multiples of 3 road segments (`(i % 33) < 27`, clear of tunnels and Moscow Gates approaches) and render via `_drawCityFence` as smooth 3D perspective-projected orange rails, capped joint/closing posts, and twin quarter-arches with `valid3DSide` allowing `y2 <= y1`.

#### Scenario: Angled city fences along streets and embankment
- **WHEN** the player views Irkutsk orange fences on curved streets or in the distance
- **THEN** continuous sloped rails and quarter-arches follow the curb perspective smoothly without missing chunks, floating posts, or vertical strip stair-stepping.

## ADDED Requirements

### Requirement: Continuous Screen-Anchored Cliff Walls on Baikal Coast and Serpentine
The road builder SHALL compute continuous segment-boundary cliff heights (`cliffLeftH1`/`cliffLeftH2`, `cliffRightH1`/`cliffRightH2`) satisfying `seg[i].cliffLeftH2 === seg[i+1].cliffLeftH1` with smooth entry/exit ramps outside tunnels. The renderer SHALL draw `_drawCliffWall` using `valid3DSide` (`y2 <= y1`), fractional `yf`, bottom overlap, and an upland rock mass anchored solidly to the outer screen edge.

#### Scenario: Right bends along Lake Baikal coast
- **WHEN** the player approaches right-hand curves in `baikal_coast` where left cliffs rise beside the road
- **THEN** the rock wall and forested crest render as a solid continuous embankment with no see-through venetian-blind gaps or detached floating green loops.
