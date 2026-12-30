## ADDED Requirements

### Requirement: Мульти-автомобильный процедурный HD-пайплайн 336×224
Все автомобили игрока в `src/assets/sprites.js` SHALL генерироваться в едином HD-разрешении `336×224` (`S = 2`) через 3D-проектор `makeCarProjector` с выпуклой геометрией кормы `rearZ`, единой постобработкой `applyIllustratedPixelStyle` (`outline: true`, `outlineColor: [27, 18, 28]`, `grain: 4`, `warmRim: true`, `skipBrightRed: true`) и ленивым кэшированием через `atlas.getPlayerCar(vehicleId, steerIndex, braking, wheelPhase, pitchIndex)`.

#### Scenario: Ленивое кэширование без просадки загрузки
- **WHEN** вызывается `createSpriteAtlas()`
- **THEN** предварительно прогреваются только 7 базовых кадров `crv_re` (`steer = -3..3`, `braking = false`, `wheelPhase = 0`, `pitch = 0`) и 1 стартовый кадр `camry_xv50_us` (`steer = 0`, `braking = false`, `wheelPhase = 0`, `pitch = 0`); все остальные кадры генерируются по первому обращению и кэшируются.

### Requirement: Обобщённый 3D-изогнутый номерной знак с защитой от дизеринга
Генератор номерного знака `getLicensePlateCanvas(text)` SHALL кэшировать холст знака по тексту через `Map`, проецироваться на корму любого автомобиля `16` аффинными полосами по кривой `rearZ` с помощью общего помощника `drawCurvedLicensePlate(...)` и исключаться из проходов `applyIllustratedPixelStyle` через `excludeRects`.

#### Scenario: Читаемость номера на повороте у обоих автомобилей
- **WHEN** `steerIndex === ±3` на `crv_re` или `camry_xv50_us`
- **THEN** текст на номерном знаке остаётся чётким, не зашумляется дизерингом 4×4 Bayer, не обводится чёрной рамкой по буквам и плавно повторяет перспективный изгиб кормы.

### Requirement: 4-ракурсные спрайты Toyota Camry XV50 SE из Nano Banana
Для `camry_xv50_us` движок SHALL загружать `public/assets/camry_s0..s3_pixel.png` (`248×176`..`336×176`) из Nano Banana в цвете Magnetic Gray Metallic (`1G3`) с масштабом `renderRefDenom: 225`, зеркалированием для `-1..-3` и незеркальным номером **`LEVIK`**.

#### Scenario: Левый поворот без зеркального номера
- **WHEN** `vehicleId === 'camry_xv50_us'` и `steerIndex === -3`
- **THEN** отображается зеркальный `camry_s3_pixel.png` с корректным левым бортом, а номер **`LEVIK`** накладывается слева направо без отражения.
