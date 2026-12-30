## ADDED Requirements

### Requirement: Динамический наклон камеры на уклонах (camPitch)
Рендерер SHALL плавно отслеживать текущий уклон дороги под автомобилем (`camPitch = lerp(camPitch, clamp(baseSlope, -0.38, 0.38) * 0.52, 0.08)`), вычитать `camPitch * camera.z` в `projectPoint` (включая near-plane clip) и синхронно сдвигать `horizonY` на `camPitch * CAMERA_DEPTH * HALF_H`.

#### Scenario: Спуск в глубокую долину в духе OutRunners
- **WHEN** дорога уходит вниз с гребня (`baseSlope < 0`)
- **THEN** горизонт плавно поднимается в верхнюю треть кадра без щелей между небом и дорогой, открывая долину и встречный подъём впереди.
