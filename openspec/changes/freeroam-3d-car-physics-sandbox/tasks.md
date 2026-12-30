# Tasks: Free-Roam 3D Car Physics Sandbox

- [x] Установить пакет `three` и оформить OpenSpec change `freeroam-3d-car-physics-sandbox`.
- [x] Реализовать `src/freeroam/worldMap.js` (5 зон, heightfield, покрытия, здания, монументы, конусы, коллизии).
- [x] Реализовать `src/freeroam/carPhysics.js` (240 Гц, 4 колеса, перенос веса, Pacejka, круг Камма, AT/MT, R, AWD/FWD/RWD, прыжки и подвеска).
- [x] Реализовать `src/freeroam/carMesh.js` (3 low-poly 3D-машины, пиксельные текстуры, номера, огни, нитро, 4 колеса).
- [x] Реализовать `src/freeroam/scene3d.js` (640×360 Three.js, закатный skybox без зелёного хромакея, террейн, здания из `public/assets`, следы, частицы, 3 камеры).
- [x] Реализовать `src/freeroam/hud3d.js` и `src/freeroam/index.js`, интегрировать в `src/input.js`, `src/ui/hud.js` и `src/main.js`.
- [x] Прогнать Node-тесты физики (7/7 PASS), `npm run build`, `openspec validate --all` (12/12 PASS) и проверку в живом браузере.
