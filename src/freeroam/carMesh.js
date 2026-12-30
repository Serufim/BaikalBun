// Low-poly PS1/Sega Saturn style 3D car meshes for BAIKAL RUN Free-Roam 3D
// Generates crisp pixel-art canvas textures (NearestFilter) for all 3 vehicles:
//   - Honda CR-V III RE (Deep Bronze Pearl, TULUPOFF, tall vertical taillights, roof rails)
//   - Toyota Camry XV50 SE (Magnetic Gray, LEVIK, sporty lip spoiler)
//   - Nissan Teana J32 3.5 V6 (Brilliant Silver, DEPUTAT, executive V6 sedan)

import * as THREE from 'three';
import { getVehicle, normalizeVehicleId } from '../vehicles.js';
import { CAR_PHYSICS_PROFILES } from './carPhysics.js';

const CAR_VISUAL_SPECS = {
  crv_re: {
    bodyHex: '#6c4938',
    bodyDark: '#472f24',
    bodyLight: '#8e624d',
    trimHex: '#252328',
    glassHex: '#1f2b38',
    width: 1.82,
    length: 4.52,
    lowerH: 0.72,
    groundClear: 0.25,
    cabinH: 0.68,
    cabinLen: 2.86,
    cabinZ: 0.42, // shifted back for SUV hatch
    hoodZ: -1.48,
    isSuv: true,
    spoiler: false,
    badgeLeft: 'CR-V',
    badgeRight: '',
    emblem: 'H',
    taillightStyle: 'tall',
  },
  camry_xv50_us: {
    bodyHex: '#4f5561',
    bodyDark: '#343842',
    bodyLight: '#737b8c',
    trimHex: '#202229',
    glassHex: '#1b2734',
    width: 1.82,
    length: 4.78,
    lowerH: 0.60,
    groundClear: 0.18,
    cabinH: 0.56,
    cabinLen: 2.18,
    cabinZ: 0.14,
    hoodZ: -1.48,
    isSuv: false,
    spoiler: true,
    badgeLeft: 'CAMRY',
    badgeRight: 'SE',
    emblem: 'T',
    taillightStyle: 'sedan',
  },
  nissan_teana_j32: {
    bodyHex: '#b9c2cf',
    bodyDark: '#7d8694',
    bodyLight: '#dfe6f0',
    trimHex: '#22242c',
    glassHex: '#1d2b3a',
    width: 1.80,
    length: 4.82,
    lowerH: 0.62,
    groundClear: 0.19,
    cabinH: 0.58,
    cabinLen: 2.26,
    cabinZ: 0.12,
    hoodZ: -1.50,
    isSuv: false,
    spoiler: false,
    badgeLeft: 'TEANA',
    badgeRight: 'V6',
    emblem: 'N',
    taillightStyle: 'teana',
  },
  skoda_yeti_5l: {
    bodyHex: '#1e4b85',
    bodyDark: '#13315c',
    bodyLight: '#3b78c4',
    trimHex: '#23262e',
    glassHex: '#1a2736',
    width: 1.80,
    length: 4.22,
    lowerH: 0.74,
    groundClear: 0.24,
    cabinH: 0.72,
    cabinLen: 2.94,
    cabinZ: 0.44,
    hoodZ: -1.36,
    isSuv: true,
    spoiler: false,
    badgeLeft: 'YETI',
    badgeRight: '4x4',
    emblem: 'S',
    taillightStyle: 'tall',
  },
};

function makePixelTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

function drawRearTexture(spec, plateText) {
  const { canvas, ctx } = makeCanvas(96, 48);
  // Base painted rear bumper/tailgate
  ctx.fillStyle = spec.bodyHex;
  ctx.fillRect(0, 0, 96, 48);

  // Subtle horizontal shading & metallic crease
  ctx.fillStyle = spec.bodyLight;
  ctx.fillRect(0, 2, 96, 5);
  ctx.fillStyle = spec.bodyDark;
  ctx.fillRect(0, 28, 96, 4);

  // Lower black diffuser/bumper cladding
  ctx.fillStyle = spec.trimHex;
  ctx.fillRect(0, 36, 96, 12);
  ctx.fillStyle = '#3c3e48';
  ctx.fillRect(6, 38, 84, 3);

  // Reflectors
  ctx.fillStyle = '#b32424';
  ctx.fillRect(8, 39, 10, 3);
  ctx.fillRect(78, 39, 10, 3);

  // Right-side exhaust pipe tip
  ctx.fillStyle = '#141418';
  ctx.fillRect(71, 42, 8, 5);
  ctx.strokeStyle = '#c8d0dc';
  ctx.lineWidth = 1;
  ctx.strokeRect(71.5, 42.5, 7, 4);

  // Taillight clusters
  if (spec.taillightStyle === 'tall') {
    // CR-V vertical D-pillar lamps
    ctx.fillStyle = '#991818';
    ctx.fillRect(2, 2, 11, 24);
    ctx.fillRect(83, 2, 11, 24);
    ctx.fillStyle = '#ff3333';
    ctx.fillRect(4, 4, 7, 13);
    ctx.fillRect(85, 4, 7, 13);
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(4, 18, 7, 5);
    ctx.fillRect(85, 18, 7, 5);
  } else {
    // Wide sedan lamps
    ctx.fillStyle = '#94171d';
    ctx.fillRect(2, 9, 21, 10);
    ctx.fillRect(73, 9, 21, 10);
    ctx.fillStyle = '#ff3038';
    ctx.fillRect(4, 11, 12, 6);
    ctx.fillRect(80, 11, 12, 6);
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(16, 13, 6, 4);
    ctx.fillRect(74, 13, 6, 4);
  }

  // Chrome garnish bar above plate
  ctx.fillStyle = '#c9d2e0';
  ctx.fillRect(30, 10, 36, 3);

  // Emblem
  ctx.fillStyle = '#e5ebf5';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(spec.emblem, 48, 2);

  // License plate recess + crisp readable plate text
  ctx.fillStyle = spec.bodyDark;
  ctx.fillRect(28, 15, 40, 12);
  ctx.fillStyle = '#f5f6fa';
  ctx.fillRect(30, 16, 36, 9);
  ctx.strokeStyle = '#20222a';
  ctx.lineWidth = 1;
  ctx.strokeRect(30.5, 16.5, 35, 8);
  ctx.fillStyle = '#141722';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(plateText || '').slice(0, 8), 48, 21);

  // Left/right model badges
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e9eef5';
  ctx.fillText(spec.badgeLeft, 15, 29);
  if (spec.badgeRight) {
    ctx.textAlign = 'right';
    ctx.fillStyle = spec.badgeRight === 'V6' ? '#e83a3a' : '#e6ebf5';
    ctx.fillText(spec.badgeRight, 81, 29);
  }

  return makePixelTexture(canvas);
}

function drawFrontTexture(spec) {
  const { canvas, ctx } = makeCanvas(96, 44);
  ctx.fillStyle = spec.bodyHex;
  ctx.fillRect(0, 0, 96, 44);
  ctx.fillStyle = spec.bodyLight;
  ctx.fillRect(0, 2, 96, 4);
  ctx.fillStyle = spec.trimHex;
  ctx.fillRect(0, 34, 96, 10);

  // Center grille
  ctx.fillStyle = '#181a22';
  ctx.fillRect(28, 11, 40, 11);
  ctx.fillStyle = '#adb8c9';
  ctx.fillRect(29, 13, 38, 2);
  ctx.fillRect(29, 17, 38, 2);
  // Lower intake
  ctx.fillStyle = '#14151b';
  ctx.fillRect(22, 27, 52, 8);

  // Headlights
  ctx.fillStyle = '#eef7ff';
  ctx.fillRect(5, 11, 20, 9);
  ctx.fillRect(71, 11, 20, 9);
  ctx.fillStyle = '#ffbf59';
  ctx.fillRect(5, 13, 4, 6);
  ctx.fillRect(87, 13, 4, 6);

  // Fog lights
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(10, 29, 7, 4);
  ctx.fillRect(79, 29, 7, 4);

  return makePixelTexture(canvas);
}

function drawSideTexture(spec) {
  const { canvas, ctx } = makeCanvas(128, 40);
  ctx.fillStyle = spec.bodyHex;
  ctx.fillRect(0, 0, 128, 40);
  // Shoulder highlight
  ctx.fillStyle = spec.bodyLight;
  ctx.fillRect(0, 6, 128, 4);
  // Lower cladding / sill
  ctx.fillStyle = spec.trimHex;
  ctx.fillRect(0, 31, 128, 9);
  // Door panel lines & handles
  ctx.fillStyle = spec.bodyDark;
  ctx.fillRect(42, 4, 2, 27);
  ctx.fillRect(78, 4, 2, 27);
  ctx.fillStyle = '#d4dde8';
  ctx.fillRect(52, 11, 7, 2);
  ctx.fillRect(88, 11, 7, 2);
  // Wheel arch cutouts (visual shadow)
  ctx.fillStyle = '#121216';
  ctx.fillRect(15, 21, 22, 19);
  ctx.fillRect(91, 21, 22, 19);
  return makePixelTexture(canvas);
}

function drawCabinSideTexture(spec) {
  const { canvas, ctx } = makeCanvas(96, 32);
  ctx.fillStyle = spec.bodyHex;
  ctx.fillRect(0, 0, 96, 32);
  // Roof rail strip
  ctx.fillStyle = spec.bodyLight;
  ctx.fillRect(0, 0, 96, 4);
  // Dark tinted windows separated by pillars
  ctx.fillStyle = spec.glassHex;
  ctx.fillRect(6, 5, 36, 22);
  ctx.fillRect(46, 5, 28, 22);
  if (spec.isSuv) {
    ctx.fillRect(78, 6, 14, 19);
  }
  // Diagonal glass reflection
  ctx.fillStyle = 'rgba(180, 215, 255, 0.25)';
  ctx.fillRect(16, 6, 8, 20);
  ctx.fillRect(54, 6, 6, 20);
  return makePixelTexture(canvas);
}

function drawRearGlassTexture(spec) {
  const { canvas, ctx } = makeCanvas(64, 32);
  ctx.fillStyle = spec.bodyHex;
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = spec.glassHex;
  ctx.fillRect(5, 4, 54, 24);
  // Faint interior headrest silhouettes
  ctx.fillStyle = '#111822';
  ctx.fillRect(14, 16, 12, 10);
  ctx.fillRect(38, 16, 12, 10);
  // Glass highlight
  ctx.fillStyle = 'rgba(185, 218, 255, 0.22)';
  ctx.fillRect(10, 5, 10, 18);
  // High brake light bar
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(22, 5, 20, 3);
  return makePixelTexture(canvas);
}

function drawWheelFaceTexture() {
  const { canvas, ctx } = makeCanvas(32, 32);
  ctx.fillStyle = '#14151b';
  ctx.fillRect(0, 0, 32, 32);
  // Tire sidewall
  ctx.fillStyle = '#1e2028';
  ctx.beginPath();
  ctx.arc(16, 16, 15, 0, Math.PI * 2);
  ctx.fill();
  // Alloy rim
  ctx.fillStyle = '#adb7c7';
  ctx.beginPath();
  ctx.arc(16, 16, 10, 0, Math.PI * 2);
  ctx.fill();
  // Dark brake interior
  ctx.fillStyle = '#252936';
  ctx.beginPath();
  ctx.arc(16, 16, 8, 0, Math.PI * 2);
  ctx.fill();
  // 5 bright alloy spokes
  ctx.strokeStyle = '#dce4f0';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(16 + Math.cos(a) * 9.5, 16 + Math.sin(a) * 9.5);
    ctx.stroke();
  }
  // Hub cap
  ctx.fillStyle = '#5a6270';
  ctx.beginPath();
  ctx.arc(16, 16, 3, 0, Math.PI * 2);
  ctx.fill();
  return makePixelTexture(canvas);
}

function drawShadowTexture() {
  const { canvas, ctx } = makeCanvas(32, 32);
  const g = ctx.createRadialGradient(16, 16, 4, 16, 16, 15);
  g.addColorStop(0, 'rgba(6, 4, 14, 0.72)');
  g.addColorStop(0.65, 'rgba(6, 4, 14, 0.42)');
  g.addColorStop(1, 'rgba(6, 4, 14, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return makePixelTexture(canvas);
}

export function createCarMesh(vehicleId = 'crv_re') {
  const normId = normalizeVehicleId(vehicleId);
  const vehicle = getVehicle(normId);
  const spec = CAR_VISUAL_SPECS[normId] || CAR_VISUAL_SPECS.crv_re;
  const prof = CAR_PHYSICS_PROFILES[normId] || CAR_PHYSICS_PROFILES.crv_re;

  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  // Sprung chassis group (pitches, rolls & heaves relative to ground frame)
  const bodyGroup = new THREE.Group();
  bodyGroup.rotation.order = 'YXZ';
  root.add(bodyGroup);

  const rearTex = drawRearTexture(spec, vehicle.plateText);
  const frontTex = drawFrontTexture(spec);
  const sideTex = drawSideTexture(spec);
  const cabinSideTex = drawCabinSideTexture(spec);
  const rearGlassTex = drawRearGlassTexture(spec);

  const paintMat = new THREE.MeshLambertMaterial({ color: spec.bodyHex });
  const darkPaintMat = new THREE.MeshLambertMaterial({ color: spec.bodyDark });
  const trimMat = new THREE.MeshLambertMaterial({ color: spec.trimHex });

  // Lower body box: [+X right, -X left, +Y top, -Y bottom, +Z rear, -Z front]
  const bodyMats = [
    new THREE.MeshLambertMaterial({ map: sideTex }),
    new THREE.MeshLambertMaterial({ map: sideTex }),
    paintMat,
    trimMat,
    new THREE.MeshLambertMaterial({ map: rearTex }),
    new THREE.MeshLambertMaterial({ map: frontTex }),
  ];
  const bodyCenterY = spec.groundClear + spec.lowerH * 0.5;
  const lowerBody = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width, spec.lowerH, spec.length),
    bodyMats
  );
  lowerBody.position.set(0, bodyCenterY, 0);
  bodyGroup.add(lowerBody);

  // Sloped hood deck highlight (subtle wedge look)
  const hoodDeck = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width - 0.14, 0.08, 1.32),
    paintMat
  );
  hoodDeck.position.set(0, spec.groundClear + spec.lowerH + 0.02, spec.hoodZ);
  hoodDeck.rotation.x = 0.04;
  bodyGroup.add(hoodDeck);

  // Cabin / Greenhouse
  const cabinW = spec.width - (spec.isSuv ? 0.18 : 0.24);
  const cabinMats = [
    new THREE.MeshLambertMaterial({ map: cabinSideTex }),
    new THREE.MeshLambertMaterial({ map: cabinSideTex }),
    new THREE.MeshLambertMaterial({ color: spec.bodyLight }),
    darkPaintMat,
    new THREE.MeshLambertMaterial({ map: rearGlassTex }),
    new THREE.MeshLambertMaterial({ map: rearGlassTex }),
  ];
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(cabinW, spec.cabinH, spec.cabinLen),
    cabinMats
  );
  cabin.position.set(0, spec.groundClear + spec.lowerH + spec.cabinH * 0.48, spec.cabinZ);
  bodyGroup.add(cabin);

  // CR-V roof rails & stub antenna
  if (spec.isSuv) {
    const railGeo = new THREE.BoxGeometry(0.06, 0.06, 2.2);
    const railL = new THREE.Mesh(railGeo, trimMat);
    railL.position.set(-cabinW * 0.42, spec.groundClear + spec.lowerH + spec.cabinH + 0.02, spec.cabinZ + 0.1);
    const railR = railL.clone();
    railR.position.x = cabinW * 0.42;
    bodyGroup.add(railL, railR);

    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.03), trimMat);
    ant.position.set(0, spec.groundClear + spec.lowerH + spec.cabinH + 0.12, spec.cabinZ - 0.55);
    ant.rotation.x = -0.25;
    bodyGroup.add(ant);
  }

  // Camry SE trunk lip spoiler
  if (spec.spoiler) {
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.28, 0.09, 0.24), darkPaintMat);
    spoiler.position.set(0, spec.groundClear + spec.lowerH + 0.07, spec.length * 0.5 - 0.18);
    bodyGroup.add(spoiler);
  }

  // Side mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.18, 0.12, 0.16);
  const mirrorL = new THREE.Mesh(mirrorGeo, paintMat);
  mirrorL.position.set(-spec.width * 0.5 - 0.07, spec.groundClear + spec.lowerH + 0.14, -0.58);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = spec.width * 0.5 + 0.07;
  bodyGroup.add(mirrorL, mirrorR);

  // Dynamic emissive brake lights (bright red when braking)
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const brakeGeo = new THREE.BoxGeometry(spec.isSuv ? 0.19 : 0.34, spec.isSuv ? 0.26 : 0.13, 0.05);
  const brakeL = new THREE.Mesh(brakeGeo, brakeMat);
  brakeL.position.set(-spec.width * 0.39, spec.groundClear + spec.lowerH * (spec.isSuv ? 0.66 : 0.62), spec.length * 0.5 + 0.015);
  const brakeR = brakeL.clone();
  brakeR.position.x = spec.width * 0.39;
  brakeL.visible = false;
  brakeR.visible = false;
  bodyGroup.add(brakeL, brakeR);

  // Dynamic reverse lights (white when gear === -1)
  const revMat = new THREE.MeshBasicMaterial({ color: 0xeef8ff });
  const revGeo = new THREE.BoxGeometry(0.16, 0.08, 0.05);
  const revL = new THREE.Mesh(revGeo, revMat);
  revL.position.set(-spec.width * 0.28, spec.groundClear + spec.lowerH * 0.52, spec.length * 0.5 + 0.015);
  const revR = revL.clone();
  revR.position.x = spec.width * 0.28;
  revL.visible = false;
  revR.visible = false;
  bodyGroup.add(revL, revR);

  // Animated blue-cyan nitro flame cone anchored at the right exhaust pipe
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x4ef5ff,
    transparent: true,
    opacity: 0.9,
  });
  const flameGeo = new THREE.ConeGeometry(0.14, 1.15, 6);
  flameGeo.rotateX(Math.PI * 0.5); // tip points backward (+Z)
  const nitroFlame = new THREE.Mesh(flameGeo, flameMat);
  nitroFlame.position.set(0.56, spec.groundClear + 0.08, spec.length * 0.5 + 0.52);
  nitroFlame.visible = false;
  bodyGroup.add(nitroFlame);

  // 4 Articulated Wheels (FL, FR, RL, RR)
  const wheelFaceTex = drawWheelFaceTexture();
  const tireMat = new THREE.MeshLambertMaterial({ color: '#1b1c22' });
  const rimMat = new THREE.MeshLambertMaterial({ map: wheelFaceTex });
  const wheelRadius = prof.wheelRadius;
  const wheelWidth = 0.24;
  const halfT = prof.track * 0.5 + 0.06;

  // Cylinder axis defaults to +Y, rotate Z by 90 deg so face points along +-X
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);

  const wheelDefs = [
    { x: -halfT, z: -prof.lf, front: true },  // FL (-X, -Z)
    { x:  halfT, z: -prof.lf, front: true },  // FR (+X, -Z)
    { x: -halfT, z:  prof.lr, front: false }, // RL (-X, +Z)
    { x:  halfT, z:  prof.lr, front: false }, // RR (+X, +Z)
  ];

  const wheels = wheelDefs.map((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelRadius, wd.z);
    const mesh = new THREE.Mesh(wheelGeo, [tireMat, rimMat, rimMat]);
    pivot.add(mesh);
    root.add(pivot);
    return { pivot, mesh, baseX: wd.x, baseZ: wd.z, front: wd.front };
  });

  // Soft ground shadow quad right underneath car
  const shadowMat = new THREE.MeshBasicMaterial({
    map: drawShadowTexture(),
    transparent: true,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.width * 1.25, spec.length * 1.15),
    shadowMat
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.05;
  root.add(shadow);

  return {
    root,
    bodyGroup,
    wheels,
    brakeL,
    brakeR,
    revL,
    revR,
    nitroFlame,
    shadow,
    wheelRadius,
    updateFromPhysics(state, timeSec) {
      root.position.set(state.x, state.y, state.z);
      root.rotation.y = state.yaw;

      // Tilt chassis slightly toward terrain normal when grounded
      const n = state.terrainNormal || { x: 0, y: 1, z: 0 };
      const sinY = Math.sin(state.yaw);
      const cosY = Math.cos(state.yaw);
      const fwdX = -sinY, fwdZ = -cosY;
      const rightX = cosY, rightZ = -sinY;
      const slopePitch = state.airborne ? 0 : Math.asin(Math.max(-0.5, Math.min(0.5, -(n.x * fwdX + n.z * fwdZ))));
      const slopeRoll = state.airborne ? 0 : Math.asin(Math.max(-0.4, Math.min(0.4, n.x * rightX + n.z * rightZ)));

      // Sprung body heave, pitch (dive/squat), and roll (cornering lean)
      bodyGroup.position.y = state.heave;
      bodyGroup.rotation.x = slopePitch + state.pitch;
      bodyGroup.rotation.z = slopeRoll + state.roll;

      // Update 4 articulated wheels
      for (let i = 0; i < 4; i++) {
        const w = wheels[i];
        const ws = state.wheels[i];
        w.pivot.position.y = wheelRadius + (ws ? ws.compression : 0);
        w.pivot.rotation.y = w.front ? state.steerAngle : 0;
        // Negative X rotation rolls top forward (-Z) when moving forward!
        w.mesh.rotation.x = -(ws ? ws.spin : 0);
      }

      // Brake & reverse lights
      brakeL.visible = Boolean(state.brakingLights);
      brakeR.visible = Boolean(state.brakingLights);
      const reversing = state.gear === -1;
      revL.visible = reversing;
      revR.visible = reversing;

      // Animated nitro flame pulse
      if (state.nitroActive) {
        nitroFlame.visible = true;
        const pulse = 0.8 + 0.45 * Math.sin(timeSec * 55);
        nitroFlame.scale.set(0.9, 0.9, pulse);
        nitroFlame.material.color.setHex(Math.floor(timeSec * 30) % 2 === 0 ? 0x4ef5ff : 0xffffff);
      } else {
        nitroFlame.visible = false;
      }

      // Keep shadow glued to terrain even during jump ramp flight
      const airH = Math.max(0, state.y - state.lastGroundHeight);
      shadow.position.y = -airH + 0.06;
      const shScale = Math.max(0.55, 1 - airH * 0.08);
      shadow.scale.set(shScale, shScale, 1);
      shadow.material.opacity = Math.max(0.25, 0.95 - airH * 0.14);
    },
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
    },
  };
}
