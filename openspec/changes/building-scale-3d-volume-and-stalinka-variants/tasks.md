# Задачи: building-scale-3d-volume-and-stalinka-variants

- [x] 1.1 Создать OpenSpec change `building-scale-3d-volume-and-stalinka-variants` (`proposal.md`, delta `specs/`, `design.md`, `tasks.md`).
- [x] 2.1 Подготовить ещё 2 варианта сталинского ампира (`facade_stalinka_terracotta`, `facade_stalinka_cream`) на базе детализированной Nano Banana сталинки с сохранением коринфских пилястр, руста, балюстрад и фронтона (из-за HTTP 503 на сервере Nano Banana выполнен точный палитровый ремаппинг без спам-ретраев).
- [x] 3.1 Увеличить высоту/ширину/пролёт домов Иркутска в `src/engine/road.js` и добавить `variant: 0..2` для сталинок.
- [x] 4.1 Добавить `computeOpaqueWallTopFrac` и 2 новых варианта сталинок в `src/assets/sprites.js`.
- [x] 4.2 Исправить `_drawPerspectiveQuadTexture` (перспективная коррекция `1/z`, `+1px` перекрытие) и `_drawBuilding3D` (непрозрачные подложки, 3D-скаты крыш, фронтоны, чистый торец без тёмного блока выше крыши) в `src/engine/renderer.js`.
- [x] 5.1 Прогнать `node --check`, `npm run build` (`dist/assets/index-DDM4jLAG.js`, 218.44 kB, 318 мс) и `openspec validate --all` (`6 passed, 0 failed`).
- [x] 5.2 Проверить Иркутск в браузере (`CRT: OFF`) со скриншотами — все проверки пройдены, 0 ошибок консоли, HTTP 200 по всем ассетам.
