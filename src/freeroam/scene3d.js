// PS1 / Sega Saturn style low-res 3D renderer (640x360, NearestFilter) for Free-Roam 3D
// Reuses existing pixel-art PNG assets from public/assets/ (zero missing files / 404s).

import * as THREE from 'three';
import {
  WORLD_SIZE,
  ICE_LEVEL,
  RING_CENTER,
  RING_INNER_R,
  RING_OUTER_R,
  JUMP_RAMP,
  STATIC_BUILDINGS,
  STATIC_CIRCLES,
  TREE_CLUSTERS,
  STILT_TREES,
  SURFACES,
  getHeightAt,
  getSurfaceAndZone,
} from './worldMap.js';
import { createCarMesh } from './carMesh.js';

export const RENDER_W = 640;
export const RENDER_H = 360;
export const CAMERA_MODES = ['CHASE', 'FAR', 'HOOD'];

const BUILDING_ASSET_MAP = {
  izba: { front: './assets/facade_izba_pixel.png', side: './assets/endwall_izba_pixel.png', roof: 0x3b5c42 },
  terem: { front: './assets/facade_terem_pixel.png', side: './assets/endwall_terem_pixel.png', roof: 0x2f4f42 },
  stalinka: { front: './assets/facade_stalinka_pixel.png', side: './assets/endwall_stalinka_pixel.png', roof: 0x5c473e },
  khrush_brick: { front: './assets/facade_khrush_brick_pixel.png', side: './assets/endwall_khrush_brick_pixel.png', roof: 0x45454f },
  khrush_panel: { front: './assets/facade_khrush_panel_pixel.png', side: './assets/endwall_khrush_panel_pixel.png', roof: 0x484b54 },
};

function makeBakedGroundTexture() {
  const res = 1024;
  const c = document.createElement('canvas');
  c.width = res;
  c.height = res;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const img = ctx.createImageData(res, res);
  const d = img.data;

  const colorRgb = {
    ASPHALT: [56, 58, 70],
    COBBLESTONE: [112, 106, 118],
    GRAVEL: [138, 107, 74],
    GRASS: [56, 90, 50],
    ICE: [122, 188, 224],
  };

  for (let py = 0; py < res; py++) {
    const wz = (py / (res - 1) - 0.5) * WORLD_SIZE;
    for (let px = 0; px < res; px++) {
      const wx = (px / (res - 1) - 0.5) * WORLD_SIZE;
      const { surface } = getSurfaceAndZone(wx, wz);
      let [r, g, b] = colorRgb[surface] || colorRgb.GRASS;

      // Deterministic pixel grain (dithered PS1 feel)
      const h = ((px * 73856093) ^ (py * 19349663)) & 255;
      const n = ((h / 255) - 0.5);

      if (surface === 'ASPHALT') {
        const grain = n * 14;
        r += grain; g += grain; b += grain;
        // Double yellow center line on north-south boulevard
        if (Math.abs(wx) < 0.55 && Math.abs(wx) > 0.14 && wz >= -84 && wz <= 62) {
          r = 228; g = 188; b = 62;
        }
        // White road shoulder lines on boulevard
        if (Math.abs(Math.abs(wx) - 10.8) < 0.32 && wz >= -84 && wz <= 62) {
          r = 220; g = 226; b = 236;
        }
        // Dashed lane line around Baikal Ring
        const dr = Math.hypot(wx - RING_CENTER.x, wz - RING_CENTER.z);
        if (Math.abs(dr - 24) < 0.28) {
          const ang = Math.atan2(wz - RING_CENTER.z, wx - RING_CENTER.x);
          if (Math.sin(ang * 16) > 0.15) {
            r = 232; g = 232; b = 236;
          }
        }
        if (Math.abs(dr - RING_INNER_R - 0.8) < 0.35 || Math.abs(dr - RING_OUTER_R + 0.8) < 0.35) {
          r = 226; g = 228; b = 236;
        }
        // Yellow/black striped jump ramp lip & run-up arrows
        if (wx >= JUMP_RAMP.minX && wx <= JUMP_RAMP.maxX && wz >= JUMP_RAMP.topZ && wz <= JUMP_RAMP.baseZ) {
          if (wz < JUMP_RAMP.topZ + 2.4) {
            const stripe = Math.floor(wx * 1.1) % 2 === 0;
            r = stripe ? 245 : 32;
            g = stripe ? 202 : 30;
            b = stripe ? 42 : 36;
          } else {
            r += 22; g += 18; b += 14;
            if (Math.abs(wx - 102) < 0.45) { r = 245; g = 205; b = 55; }
          }
        }
        // Washboard yellow caution stripes
        if (wx >= 76 && wx <= 94 && wz >= 45 && wz <= 63) {
          if (Math.sin((wx - 76) * (Math.PI * 2 / 3.6)) > 0.45) {
            r = 212; g = 166; b = 58;
          }
        }
      } else if (surface === 'COBBLESTONE') {
        const brick = (((Math.floor(px / 4) + Math.floor(py / 2)) % 2) * 2 - 1) * 9 + n * 10;
        r += brick; g += brick; b += brick;
      } else if (surface === 'GRAVEL') {
        const grain = n * 28;
        r += grain; g += grain * 0.82; b += grain * 0.65;
        // Subtle worn tire track ribbons on pad
        if (wx >= -126 && wx <= -78 && wz >= -34 && wz <= 34) {
          if (Math.abs(Math.abs(wx + 102) - 4.5) < 1.8) {
            r -= 16; g -= 12; b -= 8;
          }
        }
      } else if (surface === 'ICE') {
        // Painted Baikal drift rings + shimmering cracks
        const drIce = Math.hypot(wx, wz - 130);
        const crack = Math.abs(Math.sin(wx * 0.17 + Math.sin(wz * 0.13) * 1.6)) < 0.03;
        r += n * 12; g += n * 12; b += n * 14;
        if (crack) { r = 215; g = 242; b = 255; }
        if (Math.abs(drIce - 24) < 0.65 || Math.abs(drIce - 46) < 0.7 || Math.abs(drIce - 68) < 0.75) {
          r = 232; g = 248; b = 255;
        }
        // Subtle shoreline darker edge
        if (wz < 95 || Math.abs(wx) > 114 || wz > 164) {
          r = 195; g = 224; b = 240;
        }
      } else {
        const patch = Math.sin(wx * 0.09) * Math.cos(wz * 0.09) * 12;
        const grain = n * 20;
        r += patch * 0.6 + grain * 0.7;
        g += patch + grain;
        b += patch * 0.4 + grain * 0.5;
      }

      const idx = (py * res + px) * 4;
      d[idx] = Math.max(0, Math.min(255, r));
      d[idx + 1] = Math.max(0, Math.min(255, g));
      d[idx + 2] = Math.max(0, Math.min(255, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSunsetGradientTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, '#1c2046');
  g.addColorStop(0.32, '#2d3768');
  g.addColorStop(0.58, '#5f5580');
  g.addColorStop(0.76, '#b87e78');
  g.addColorStop(0.90, '#e8b384');
  g.addColorStop(1.0, '#96766e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCleanCanvasFromImage(img, fillHex = null) {
  const w = img.naturalWidth || img.width || 1;
  const h = img.naturalHeight || img.height || 1;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (fillHex) {
    ctx.fillStyle = fillHex;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0);
  } else {
    ctx.drawImage(img, 0, 0);
    // Strip legacy chroma RGB (0,255,0) from transparent pixels so GPU never bleeds green
    const im = ctx.getImageData(0, 0, w, h);
    const d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 40) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
      }
    }
    ctx.putImageData(im, 0, 0);
  }
  return c;
}

function makeChevronSignTexture(label) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#1d4f9c';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 24);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.65, 'rgba(235,235,245,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLaborValorStela() {
  const group = new THREE.Group();
  // Dark bronze hexagonal bas-relief pedestal drum
  const drumMat = new THREE.MeshLambertMaterial({ color: 0x3b3634 });
  const drumTopMat = new THREE.MeshLambertMaterial({ color: 0x524c48 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.4, 8), drumMat);
  stem.position.y = 0.7;
  group.add(stem);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.3, 3.2, 10), [drumMat, drumTopMat, drumMat]);
  drum.position.y = 2.9;
  group.add(drum);

  // Tapered triangular stainless steel obelisk
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xd0d8e2 });
  const darkStripeMat = new THREE.MeshLambertMaterial({ color: 0x1e222b });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.35, 16.5, 3), steelMat);
  spire.position.y = 12.6;
  spire.rotation.y = Math.PI / 6;
  group.add(spire);

  // Dark diagonal accent rib face
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.8, 11.2, 0.25), darkStripeMat);
  rib.position.set(0, 9.6, 0.78);
  rib.rotation.x = -0.05;
  group.add(rib);

  return group;
}

function makeRoadSign(label, x, z, rotY = 0) {
  const g = new THREE.Group();
  const h = getHeightAt(x, z);
  g.position.set(x, h, z);
  g.rotation.y = rotY;
  const postMat = new THREE.MeshLambertMaterial({ color: 0x6f7582 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), postMat);
  postL.position.set(-2.1, 2.1, 0);
  const postR = postL.clone();
  postR.position.x = 2.1;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.0, 0.22),
    new THREE.MeshBasicMaterial({ map: makeChevronSignTexture(label) })
  );
  board.position.set(0, 4.1, 0);
  g.add(postL, postR, board);
  return g;
}

export class Scene3D {
  constructor(vehicleId = 'crv_re') {
    this.canvas = document.createElement('canvas');
    this.canvas.width = RENDER_W;
    this.canvas.height = RENDER_H;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(RENDER_W, RENDER_H, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x28305b);
    this.scene.fog = new THREE.Fog(0x7c6684, 95, 305);

    this.camera = new THREE.PerspectiveCamera(62, RENDER_W / RENDER_H, 0.3, 420);
    this.cameraModeIndex = 0; // 0: CHASE, 1: FAR, 2: HOOD
    this.camPos = new THREE.Vector3(0, 4, 30);
    this.camLook = new THREE.Vector3(0, 1, 15);
    this.camHeading = 0;

    this.texLoader = new THREE.TextureLoader();
    this.texCache = new Map();

    this._setupLighting();
    this._buildSkybox();
    this._buildTerrain();
    this._buildBuildings();
    this._buildLandmarks();
    this._buildSigns();
    this._buildForest();
    this._buildCones();
    this._buildSkidmarks();
    this._buildParticles();

    this.vehicleId = vehicleId;
    this.carMesh = createCarMesh(vehicleId);
    this.scene.add(this.carMesh.root);
    this.prevWheelMarkPos = [null, null, null, null];
  }

  _loadPixelTex(url, repeatX = 1, repeatY = 1, fillHex = null) {
    const key = `${url}|${repeatX}|${repeatY}|${fillHex || 'alpha'}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const tex = new THREE.Texture();
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      tex.image = makeCleanCanvasFromImage(img, fillHex);
      tex.needsUpdate = true;
    };
    img.src = url;
    this.texCache.set(key, tex);
    return tex;
  }

  _setupLighting() {
    const hemi = new THREE.HemisphereLight(0xd9c2f2, 0x44523d, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe0b2, 1.25);
    sun.position.set(110, 130, -90);
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x7ca2e8, 0.38);
    fill.position.set(-90, 50, 120);
    this.scene.add(fill);
  }

  _buildSkybox() {
    // 1) Seamless sunset gradient backdrop cylinder behind the Irkutsk skyline
    const backGeo = new THREE.CylinderGeometry(285, 285, 168, 32, 1, true);
    const backMat = new THREE.MeshBasicMaterial({
      map: makeSunsetGradientTexture(),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyBackdrop = new THREE.Mesh(backGeo, backMat);
    this.skyBackdrop.position.y = 58;
    this.scene.add(this.skyBackdrop);

    // 2) 360-degree Irkutsk cathedral/tower skyline cutout silhouette (transparent sky!)
    const skyGeo = new THREE.CylinderGeometry(265, 265, 92, 40, 1, true);
    const skyTex = this._loadPixelTex('./assets/irkutsk_skyline_pixel.png', 3, 1, null);
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skybox = new THREE.Mesh(skyGeo, skyMat);
    this.skybox.position.y = 32;
    this.scene.add(this.skybox);

    // Upper twilight dome cap
    const capGeo = new THREE.CircleGeometry(288, 32);
    capGeo.rotateX(Math.PI * 0.5);
    const capMat = new THREE.MeshBasicMaterial({ color: 0x1c2046, fog: false, side: THREE.DoubleSide });
    this.skyCap = new THREE.Mesh(capGeo, capMat);
    this.skyCap.position.y = 140;
    this.scene.add(this.skyCap);
  }

  _buildTerrain() {
    const segs = 128;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
    geo.rotateX(-Math.PI * 0.5);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, getHeightAt(vx, vz));
    }
    geo.computeVertexNormals();

    const groundTex = makeBakedGroundTexture();
    const mat = new THREE.MeshLambertMaterial({ map: groundTex });
    this.terrain = new THREE.Mesh(geo, mat);
    this.scene.add(this.terrain);

    // Subtle shimmering Baikal water plane below the shoreline bank
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 140),
      new THREE.MeshBasicMaterial({ color: 0x5ca4d4, transparent: true, opacity: 0.25 })
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.set(0, ICE_LEVEL - 0.12, 162);
    this.scene.add(water);
  }

  _buildBuildings() {
    for (const b of STATIC_BUILDINGS) {
      const asset = BUILDING_ASSET_MAP[b.type] || BUILDING_ASSET_MAP.khrush_panel;
      const fillHex = `#${asset.roof.toString(16).padStart(6, '0')}`;
      const frontTex = this._loadPixelTex(asset.front, 1, 1, fillHex);
      const sideTex = this._loadPixelTex(asset.side, 1, 1, fillHex);

      const frontMat = new THREE.MeshLambertMaterial({ map: frontTex });
      const sideMat = new THREE.MeshLambertMaterial({ map: sideTex });
      const roofMat = new THREE.MeshLambertMaterial({ color: asset.roof });

      const mats = [sideMat, sideMat, roofMat, roofMat, frontMat, frontMat];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats);
      const baseY = getHeightAt(b.x, b.z);
      mesh.position.set(b.x, baseY + b.h * 0.5 - 0.1, b.z);
      mesh.rotation.y = b.rotY;
      this.scene.add(mesh);

      // Pitched roof ridge for classic wooden houses
      if (b.type === 'izba' || b.type === 'terem') {
        const roofGeo = new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.58, 3.0, 4);
        roofGeo.rotateY(Math.PI * 0.25);
        const roof = new THREE.Mesh(roofGeo, roofMat);
        roof.scale.set(b.w / Math.max(b.w, b.d) * 1.15, 1, b.d / Math.max(b.w, b.d) * 1.18);
        roof.position.set(b.x, baseY + b.h + 1.35, b.z);
        roof.rotation.y = b.rotY;
        this.scene.add(roof);
      }
    }
  }

  _buildLandmarks() {
    // 1) Babr Monument on West edge of Irkutsk Plaza
    const babrPos = STATIC_CIRCLES.find((c) => c.kind === 'babr');
    if (babrPos) {
      const y = getHeightAt(babrPos.x, babrPos.z);
      const ped = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 2.2, 3.2),
        new THREE.MeshLambertMaterial({ color: 0x5c5860 })
      );
      ped.position.set(babrPos.x, y + 1.1, babrPos.z);
      this.scene.add(ped);

      const babrTex = this._loadPixelTex('./assets/babr_pixel.png');
      const babrMat = new THREE.MeshBasicMaterial({
        map: babrTex,
        transparent: true,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
      });
      const statue = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.0), babrMat);
      statue.position.set(babrPos.x, y + 5.0, babrPos.z);
      statue.rotation.y = Math.PI * 0.32;
      this.scene.add(statue);
    }

    // 2) Drive-through Moscow Gates Arch spanning the North boulevard (z = -28)
    const gateTex = this._loadPixelTex('./assets/moscow_gates_pixel.png', 1, 1, null);
    const gateMat = new THREE.MeshBasicMaterial({
      map: gateTex,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    const gateY = getHeightAt(0, -28);
    const gatePlaneF = new THREE.Mesh(new THREE.PlaneGeometry(22, 16.5), gateMat);
    gatePlaneF.position.set(0, gateY + 8.1, -27.2);
    const gatePlaneB = gatePlaneF.clone();
    gatePlaneB.position.z = -28.8;
    // Slim warm-ochre inner depth jambs strictly behind the solid side pillars
    const jambMat = new THREE.MeshLambertMaterial({ color: 0xc49552 });
    const jL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.8, 1.55), jambMat);
    jL.position.set(-7.6, gateY + 4.4, -28);
    const jR = jL.clone();
    jR.position.x = 7.6;
    this.scene.add(jL, jR, gatePlaneF, gatePlaneB);

    // 3) Labor Valor Stela on the raised central mound of Baikal Ring
    const stela = createLaborValorStela();
    const stelaY = getHeightAt(RING_CENTER.x, RING_CENTER.z);
    stela.position.set(RING_CENTER.x, stelaY - 0.15, RING_CENTER.z);
    this.scene.add(stela);

    // 4) Jump Ramp visual marker bollards along both edges
    const bollardGeo = new THREE.BoxGeometry(0.45, 1.4, 0.45);
    const bollardMat = new THREE.MeshBasicMaterial({ color: 0xffc830 });
    for (let z = JUMP_RAMP.topZ; z <= JUMP_RAMP.baseZ; z += 4.5) {
      const h = getHeightAt(JUMP_RAMP.minX, z);
      const bL = new THREE.Mesh(bollardGeo, bollardMat);
      bL.position.set(JUMP_RAMP.minX - 0.3, h + 0.65, z);
      const bR = bL.clone();
      bR.position.x = JUMP_RAMP.maxX + 0.3;
      this.scene.add(bL, bR);
    }

    // Perimeter boulders around Baikal Ice Bay
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x626770 });
    for (const c of STATIC_CIRCLES) {
      if (c.kind !== 'rock') continue;
      const ry = getHeightAt(c.x, c.z);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(c.radius, 0), rockMat);
      rock.scale.set(1, 0.68, 1);
      rock.position.set(c.x, ry + c.radius * 0.35, c.z);
      this.scene.add(rock);
    }
  }

  _buildSigns() {
    this.scene.add(makeRoadSign('БАЙКАЛЬСКОЕ КОЛЬЦО', 14, -64, 0));
    this.scene.add(makeRoadSign('ТРАМПЛИН ▲', 102, 40, 0));
    this.scene.add(makeRoadSign('БОХАН / ГРАВИЙ', -44, -6, Math.PI * 0.5));
    this.scene.add(makeRoadSign('БАЙКАЛЬСКАЯ', 44, -6, -Math.PI * 0.5));
    this.scene.add(makeRoadSign('ОЗЕРО БАЙКАЛ', 16, 62, Math.PI));
  }

  _buildForest() {
    const forestTex = this._loadPixelTex('./assets/forest_wall_taiga_pixel.png');
    const forestMat = new THREE.MeshBasicMaterial({
      map: forestTex,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });
    for (const tc of TREE_CLUSTERS) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(tc.w, tc.h), forestMat);
      m.position.set(tc.x, getHeightAt(tc.x, tc.z) + tc.h * 0.45, tc.z);
      m.rotation.y = tc.rotY;
      this.scene.add(m);
    }

    const stiltTex = this._loadPixelTex('./assets/stilt_tree_pixel.png');
    const stiltMat = new THREE.MeshBasicMaterial({
      map: stiltTex,
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });
    for (const st of STILT_TREES) {
      const h = 11 * st.scale;
      const w = 9 * st.scale;
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stiltMat);
      p1.position.set(st.x, getHeightAt(st.x, st.z) + h * 0.45, st.z);
      const p2 = p1.clone();
      p2.rotation.y = Math.PI * 0.5;
      this.scene.add(p1, p2);
    }
  }

  _buildCones() {
    this.coneMeshes = [];
    this.coneGeo = new THREE.ConeGeometry(0.36, 0.92, 6);
    this.coneBaseGeo = new THREE.BoxGeometry(0.62, 0.08, 0.62);
    this.coneOrangeMat = new THREE.MeshLambertMaterial({ color: 0xff5a1f });
    this.coneStripeMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f8 });
    this.coneBaseMat = new THREE.MeshLambertMaterial({ color: 0x1d1d22 });
  }

  _syncCones(cones) {
    if (!Array.isArray(cones)) return;
    while (this.coneMeshes.length < cones.length) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(this.coneBaseGeo, this.coneBaseMat);
      base.position.y = 0.04;
      const body = new THREE.Mesh(this.coneGeo, this.coneOrangeMat);
      body.position.y = 0.50;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.16, 6), this.coneStripeMat);
      band.position.y = 0.52;
      g.add(base, body, band);
      this.scene.add(g);
      this.coneMeshes.push(g);
    }
    for (let i = 0; i < cones.length; i++) {
      const c = cones[i];
      const m = this.coneMeshes[i];
      m.position.set(c.x, c.y, c.z);
      m.rotation.set(0, 0, 0);
      if (c.tilt > 0.01) {
        // Tip along knock direction
        const axis = new THREE.Vector3(-c.tiltDirZ, 0, c.tiltDirX).normalize();
        m.setRotationFromAxisAngle(axis, c.tilt);
      }
    }
  }

  _buildSkidmarks() {
    this.maxSkids = 260;
    this.skidIdx = 0;
    this.skidMeshes = [];
    const geo = new THREE.PlaneGeometry(0.32, 0.9);
    geo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < this.maxSkids; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x141418,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.skidMeshes.push(mesh);
    }
  }

  clearSkidmarks() {
    for (const m of this.skidMeshes) m.visible = false;
    this.prevWheelMarkPos = [null, null, null, null];
  }

  _emitSkidmark(x, y, z, yaw, surfaceId) {
    const m = this.skidMeshes[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.maxSkids;
    m.position.set(x, y + 0.045, z);
    m.rotation.y = yaw;
    if (surfaceId === 'ICE') {
      m.material.color.setHex(0xe8f7ff);
      m.material.opacity = 0.52;
    } else if (surfaceId === 'GRAVEL') {
      m.material.color.setHex(0x4a3420);
      m.material.opacity = 0.48;
    } else {
      m.material.color.setHex(0x111116);
      m.material.opacity = 0.46;
    }
    m.visible = true;
  }

  _buildParticles() {
    this.maxParticles = 80;
    this.particleIdx = 0;
    const tex = makeParticleTexture();
    this.particles = [];
    for (let i = 0; i < this.maxParticles; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.visible = false;
      this.scene.add(spr);
      this.particles.push({ spr, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, size: 0.7 });
    }
  }

  _spawnParticle(x, y, z, surfaceId, intensity) {
    const p = this.particles[this.particleIdx];
    this.particleIdx = (this.particleIdx + 1) % this.maxParticles;
    p.spr.position.set(x, y + 0.2, z);
    p.vx = (Math.random() - 0.5) * 1.4;
    p.vy = 0.8 + Math.random() * 1.2;
    p.vz = (Math.random() - 0.5) * 1.4;
    p.life = 0;
    p.maxLife = 0.45 + Math.random() * 0.35;
    p.size = 0.75 + intensity * 0.65;
    p.spr.scale.set(p.size, p.size, 1);
    if (surfaceId === 'ICE') p.spr.material.color.setHex(0xd6f3ff);
    else if (surfaceId === 'GRAVEL') p.spr.material.color.setHex(0xc9a373);
    else if (surfaceId === 'GRASS') p.spr.material.color.setHex(0x8a9c6e);
    else p.spr.material.color.setHex(0xe8eaf2);
    p.spr.material.opacity = 0.55;
    p.spr.visible = true;
  }

  setVehicle(vehicleId) {
    if (vehicleId === this.vehicleId && this.carMesh) return;
    if (this.carMesh) {
      this.scene.remove(this.carMesh.root);
      this.carMesh.dispose();
    }
    this.vehicleId = vehicleId;
    this.carMesh = createCarMesh(vehicleId);
    this.scene.add(this.carMesh.root);
  }

  cycleCameraMode() {
    this.cameraModeIndex = (this.cameraModeIndex + 1) % CAMERA_MODES.length;
    return CAMERA_MODES[this.cameraModeIndex];
  }

  getCameraMode() {
    return CAMERA_MODES[this.cameraModeIndex];
  }

  snapCameraToCar(state) {
    this.camHeading = state.yaw;
    const dist = this.cameraModeIndex === 1 ? 9.6 : 6.4;
    const height = this.cameraModeIndex === 1 ? 4.2 : 2.5;
    this.camPos.set(
      state.x + Math.sin(state.yaw) * dist,
      state.y + height,
      state.z + Math.cos(state.yaw) * dist
    );
    this.camLook.set(state.x, state.y + 1.0, state.z);
  }

  _updateEffects(state, dt) {
    const absSpeed = state.speedMs;
    for (let i = 0; i < 4; i++) {
      const w = state.wheels[i];
      const slipping = !state.airborne && absSpeed > 3.8 && w.slipMag > 0.56;
      if (slipping) {
        const prev = this.prevWheelMarkPos[i];
        if (!prev || Math.hypot(w.worldX - prev.x, w.worldZ - prev.z) > 0.72) {
          const gy = getHeightAt(w.worldX, w.worldZ);
          this._emitSkidmark(w.worldX, gy, w.worldZ, state.yaw, w.surface);
          this.prevWheelMarkPos[i] = { x: w.worldX, z: w.worldZ };
          if (w.slipMag > 0.72 && Math.random() < 0.72) {
            this._spawnParticle(w.worldX, gy, w.worldZ, w.surface, Math.min(1, w.slipMag));
          }
        }
      } else {
        this.prevWheelMarkPos[i] = null;
      }
    }

    for (const p of this.particles) {
      if (!p.spr.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.spr.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.spr.position.x += p.vx * dt;
      p.spr.position.y += p.vy * dt;
      p.spr.position.z += p.vz * dt;
      const sc = p.size * (1 + t * 1.65);
      p.spr.scale.set(sc, sc, 1);
      p.spr.material.opacity = (1 - t) * 0.5;
    }
  }

  _updateCamera(state, dt) {
    const mode = CAMERA_MODES[this.cameraModeIndex];
    const safeDt = Math.max(0.001, Math.min(0.05, dt));

    if (mode === 'HOOD') {
      const sinY = Math.sin(state.yaw);
      const cosY = Math.cos(state.yaw);
      const fwdX = -sinY;
      const fwdZ = -cosY;
      const camY = state.y + 1.38 + state.heave;
      this.camera.position.set(state.x + fwdX * 0.65, camY, state.z + fwdZ * 0.65);
      this.camera.lookAt(
        state.x + fwdX * 24,
        camY - 0.55 + Math.sin(state.pitch) * 18,
        state.z + fwdZ * 24
      );
      this.camera.rotation.z = state.roll * 0.65;
      return;
    }

    // Blend camera heading toward velocity vector during drifts so player sees sideways slide!
    let targetHeading = state.yaw;
    if (state.speedMs > 5.0 && state.vFwd > 1.5) {
      const velYaw = Math.atan2(-state.vx, -state.vz);
      let dVel = velYaw - state.yaw;
      while (dVel > Math.PI) dVel -= Math.PI * 2;
      while (dVel < -Math.PI) dVel += Math.PI * 2;
      targetHeading = state.yaw + dVel * 0.36;
    }
    let dh = targetHeading - this.camHeading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    this.camHeading += dh * Math.min(1, safeDt * 6.5);

    const dist = mode === 'FAR' ? 9.6 : 6.4;
    const height = mode === 'FAR' ? 4.2 : 2.55;
    const targetX = state.x + Math.sin(this.camHeading) * dist;
    const targetZ = state.z + Math.cos(this.camHeading) * dist;
    const groundAtCam = getHeightAt(targetX, targetZ);
    const targetY = Math.max(groundAtCam + 1.35, state.y + height);

    const posLerp = 1 - Math.exp(-safeDt * 10.5);
    this.camPos.x += (targetX - this.camPos.x) * posLerp;
    this.camPos.y += (targetY - this.camPos.y) * posLerp;
    this.camPos.z += (targetZ - this.camPos.z) * posLerp;

    const fwdX = -Math.sin(state.yaw);
    const fwdZ = -Math.cos(state.yaw);
    const lookTargetX = state.x + fwdX * 3.0;
    const lookTargetY = state.y + 1.05;
    const lookTargetZ = state.z + fwdZ * 3.0;
    const lookLerp = 1 - Math.exp(-safeDt * 14.0);
    this.camLook.x += (lookTargetX - this.camLook.x) * lookLerp;
    this.camLook.y += (lookTargetY - this.camLook.y) * lookLerp;
    this.camLook.z += (lookTargetZ - this.camLook.z) * lookLerp;

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  render(state, cones, dt, timeSec) {
    this.carMesh.updateFromPhysics(state, timeSec);
    this._syncCones(cones);
    this._updateEffects(state, dt);
    this._updateCamera(state, dt);

    // Keep skybox & sunset backdrop centered on camera XZ
    this.skyBackdrop.position.x = this.camera.position.x;
    this.skyBackdrop.position.z = this.camera.position.z;
    this.skybox.position.x = this.camera.position.x;
    this.skybox.position.z = this.camera.position.z;
    this.skyCap.position.x = this.camera.position.x;
    this.skyCap.position.z = this.camera.position.z;

    this.renderer.render(this.scene, this.camera);
  }

  getSurfaceColor(surfaceId) {
    const s = SURFACES[surfaceId];
    return s ? s.color : '#393b47';
  }
}
