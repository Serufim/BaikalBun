// Main entry point & fixed-timestep game loop for BAIKAL RUN

import './style.css';
import {
  INTERNAL_WIDTH,
  INTERNAL_HEIGHT,
  STEP,
  SEGMENT_LENGTH,
  PLAYER_Z,
  INITIAL_TIME,
  CRT_MODES,
  RADIO_MODES,
} from './config.js';
import { InputManager } from './input.js';
import { getBiome } from './world/biomes.js';
import { LINEAR_ROUTE, getForkChoices } from './world/route.js';
import { DEFAULT_VEHICLE_ID, normalizeVehicleId, cycleVehicleId } from './vehicles.js';
import { createSpriteAtlas } from './assets/sprites.js';
import { IMAGE_ASSETS } from './assets/manifest.js';
import { Road } from './engine/road.js';
import { createPlayerState, updatePlayer } from './engine/physics.js';
import { updateTraffic } from './engine/traffic.js';
import { Renderer } from './engine/renderer.js';
import { CRTRenderer } from './engine/crt.js';
import { AudioEngine, RENDERED_TRACK_FILES } from './audio/synth.js';
import { HUD } from './ui/hud.js';
import { FreeRoam3D } from './freeroam/index.js';

const SETTINGS_STORAGE_KEY = 'baikal_run_settings_v1';
const GAME_MODES = ['ARCADE', 'FREE', 'FREEROAM3D'];
const TITLE_ROW_COUNT = 7;
const SETTINGS_ROW_COUNT = 8;
const PAUSE_ROW_COUNT = 4;

const DEFAULT_SETTINGS = {
  crtMode: 'ARCADE',
  scanlines: true,
  curvature: true,
  radioMode: 'AUTO',
  muted: false,
  musicVolume: 1.0,
  sfxVolume: 0.5,
  gearbox: 'AT',
  mode: 'ARCADE',
  startBiomeId: 'irkutsk',
  vehicleId: DEFAULT_VEHICLE_ID,
};

function loadSavedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };

    return {
      crtMode: CRT_MODES.includes(parsed.crtMode) ? parsed.crtMode : DEFAULT_SETTINGS.crtMode,
      scanlines: typeof parsed.scanlines === 'boolean' ? parsed.scanlines : DEFAULT_SETTINGS.scanlines,
      curvature: typeof parsed.curvature === 'boolean' ? parsed.curvature : DEFAULT_SETTINGS.curvature,
      radioMode: RADIO_MODES.includes(parsed.radioMode) ? parsed.radioMode : (parsed.radioMode === 'RETRO' ? 'AUTO' : DEFAULT_SETTINGS.radioMode),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      musicVolume: typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume) ? Math.max(0, Math.min(1, parsed.musicVolume)) : DEFAULT_SETTINGS.musicVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume) ? Math.max(0, Math.min(1, parsed.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
      gearbox: parsed.gearbox === 'MT' ? 'MT' : 'AT',
      mode: GAME_MODES.includes(parsed.mode) ? parsed.mode : DEFAULT_SETTINGS.mode,
      startBiomeId: LINEAR_ROUTE.includes(parsed.startBiomeId) ? parsed.startBiomeId : DEFAULT_SETTINGS.startBiomeId,
      vehicleId: normalizeVehicleId(parsed.vehicleId),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettingsToStorage(obj) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

// Offscreen dynamic-resolution pixel-art buffer (640x360)
const offscreen = document.createElement('canvas');
offscreen.width = INTERNAL_WIDTH;
offscreen.height = INTERNAL_HEIGHT;
const offCtx = offscreen.getContext('2d', { alpha: false });
offCtx.imageSmoothingEnabled = false;

// Display canvas (WebGL CRT shader or 2D fallback) & shell wrapper
const displayCanvas = document.getElementById('crt-canvas');
const screenShell = document.getElementById('screen-shell');

// Instantiate subsystems
const atlas = createSpriteAtlas();
const road = new Road();
const renderer = new Renderer(offCtx, atlas);
const crt = new CRTRenderer(displayCanvas, offscreen);
const input = new InputManager();
const audio = new AudioEngine();
const hud = new HUD();
const freeRoam = new FreeRoam3D();
let activeMode = 'ARCADE'; // active gameplay mode ('ARCADE' | 'FREE' | 'FREEROAM3D')

// DOM buttons
const btnSettings = document.getElementById('btn-settings');
const btnCrt = document.getElementById('btn-crt');
const btnRadio = document.getElementById('btn-radio');
const btnMute = document.getElementById('btn-mute');
const inputMp3 = document.getElementById('input-mp3');
const btnPause = document.getElementById('btn-pause');
const loadingScreen = document.getElementById('loading-screen');
const loadingFill = document.getElementById('loading-fill');
const loadingStatus = document.getElementById('loading-status');
const loadingPercent = document.getElementById('loading-percent');
const preloadedImages = [];

// Restore persisted settings
const initialSettings = loadSavedSettings();
audio.setMusicVolume(initialSettings.musicVolume);
audio.setSfxVolume(initialSettings.sfxVolume);

// Game state
let gameState = 'TITLE'; // 'TITLE' | 'PLAYING' | 'PAUSED' | 'FINISHED' | 'GAMEOVER'
let settingsOpen = false;
let settingsSelectedRow = 0;
let settingsPausedGame = false;
let pauseSelectedRow = 0;

let radioIndex = Math.max(0, RADIO_MODES.indexOf(initialSettings.radioMode));
if (RADIO_MODES[radioIndex] === 'CUSTOM' && !audio.hasCustomTrack) {
  radioIndex = Math.max(0, RADIO_MODES.indexOf('AUTO'));
}

let menuState = {
  mode: initialSettings.mode,
  startBiomeId: initialSettings.startBiomeId,
  gearbox: initialSettings.gearbox,
  vehicleId: initialSettings.vehicleId,
  crtIndex: Math.max(0, CRT_MODES.indexOf(initialSettings.crtMode)),
  selectedRow: 6, // default highlight on START RACE
};

let displaySettings = {
  scanlines: initialSettings.scanlines,
  curvature: initialSettings.curvature,
};

let player = createPlayerState({
  mode: 'FREE',
  gearbox: menuState.gearbox,
  vehicleId: menuState.vehicleId,
});
road.reset('FREE');

let timeSec = 0;
let accumulator = 0;
let lastTimestamp = performance.now();
let attractForkSide = 1;

function getCurrentSettings() {
  return {
    crtMode: CRT_MODES[menuState.crtIndex] || 'ARCADE',
    scanlines: Boolean(displaySettings.scanlines),
    curvature: Boolean(displaySettings.curvature),
    radioMode: RADIO_MODES[radioIndex] || 'AUTO',
    muted: Boolean(audio.muted),
    musicVolume: typeof audio.musicVolume === 'number' ? audio.musicVolume : 1.0,
    sfxVolume: typeof audio.sfxVolume === 'number' ? audio.sfxVolume : 0.5,
    gearbox: menuState.gearbox,
    mode: menuState.mode,
    startBiomeId: LINEAR_ROUTE.includes(menuState.startBiomeId) ? menuState.startBiomeId : 'irkutsk',
    vehicleId: normalizeVehicleId(menuState.vehicleId),
  };
}

function persistSettings() {
  saveSettingsToStorage(getCurrentSettings());
}

function applyAudioMute(muted) {
  const target = Boolean(muted);
  if (typeof audio.setMuted === 'function') {
    audio.setMuted(target);
  } else if (Boolean(audio.muted) !== target) {
    audio.toggleMute();
  }
}

function applyCrtSettings() {
  const mode = CRT_MODES[menuState.crtIndex] || 'ARCADE';
  if (typeof crt.setSettings === 'function') {
    crt.setSettings({
      mode,
      scanlines: Boolean(displaySettings.scanlines),
      curvature: Boolean(displaySettings.curvature),
    });
  } else if (typeof crt.setMode === 'function') {
    crt.setMode(mode);
  }
  if (screenShell) {
    screenShell.classList.toggle('crt-off', mode === 'OFF');
  }
}

// Sync DOM button labels
function updateDomLabels() {
  if (btnSettings) {
    btnSettings.textContent = settingsOpen ? '✕ CLOSE' : '⚙ SETTINGS';
    btnSettings.classList.toggle('active', settingsOpen);
  }
  if (btnCrt) btnCrt.textContent = `CRT: ${CRT_MODES[menuState.crtIndex]}`;
  if (btnRadio) btnRadio.textContent = `RADIO: ${audio.getActiveTrackLabel ? audio.getActiveTrackLabel() : RADIO_MODES[radioIndex]}`;
  if (btnMute) btnMute.textContent = `SFX: ${audio.muted ? 'OFF' : 'ON'}`;
  if (btnPause) btnPause.textContent = gameState === 'PAUSED' ? 'RESUME' : 'PAUSE';
}

function setSettings(partial = {}) {
  if (!partial || typeof partial !== 'object') return getCurrentSettings();

  if (typeof partial.crtMode === 'string' && CRT_MODES.includes(partial.crtMode)) {
    menuState.crtIndex = CRT_MODES.indexOf(partial.crtMode);
  }
  if (typeof partial.scanlines === 'boolean') {
    displaySettings.scanlines = partial.scanlines;
  }
  if (typeof partial.curvature === 'boolean') {
    displaySettings.curvature = partial.curvature;
  }
  if (typeof partial.radioMode === 'string' && RADIO_MODES.includes(partial.radioMode)) {
    let nextMode = partial.radioMode;
    if (nextMode === 'CUSTOM' && !audio.hasCustomTrack) {
      nextMode = 'AUTO';
    }
    radioIndex = Math.max(0, RADIO_MODES.indexOf(nextMode));
    audio.setRadioMode(RADIO_MODES[radioIndex]);
  }
  if (typeof partial.muted === 'boolean') {
    applyAudioMute(partial.muted);
  }
  if (partial.gearbox === 'AT' || partial.gearbox === 'MT') {
    menuState.gearbox = partial.gearbox;
    if (gameState === 'PLAYING' || gameState === 'PAUSED') {
      player.gearbox = partial.gearbox;
      freeRoam.setGearbox(partial.gearbox);
    }
  }
  if (GAME_MODES.includes(partial.mode)) {
    menuState.mode = partial.mode;
  }
  if (typeof partial.vehicleId === 'string') {
    const nextId = normalizeVehicleId(partial.vehicleId);
    menuState.vehicleId = nextId;
    player.vehicleId = nextId;
    freeRoam.setVehicle(nextId);
  }

  applyCrtSettings();
  persistSettings();
  updateDomLabels();
  return getCurrentSettings();
}

function cycleVehicle(dir = 1) {
  menuState.vehicleId = cycleVehicleId(menuState.vehicleId, dir);
  if (gameState === 'TITLE') {
    player.vehicleId = menuState.vehicleId;
  }
  persistSettings();
  updateDomLabels();
}

function cycleMode(dir = 1) {
  const idx = Math.max(0, GAME_MODES.indexOf(menuState.mode));
  menuState.mode = GAME_MODES[(idx + dir + GAME_MODES.length) % GAME_MODES.length];
  persistSettings();
  updateDomLabels();
}

function cycleTrack(dir = 1) {
  const idx = Math.max(0, LINEAR_ROUTE.indexOf(menuState.startBiomeId));
  menuState.startBiomeId = LINEAR_ROUTE[(idx + dir + LINEAR_ROUTE.length) % LINEAR_ROUTE.length];
  persistSettings();
  updateDomLabels();
}

function cycleCrt(dir = 1) {
  menuState.crtIndex = (menuState.crtIndex + dir + CRT_MODES.length) % CRT_MODES.length;
  applyCrtSettings();
  persistSettings();
  updateDomLabels();
}

function toggleScanlines() {
  displaySettings.scanlines = !displaySettings.scanlines;
  applyCrtSettings();
  persistSettings();
  updateDomLabels();
}

function toggleCurvature() {
  displaySettings.curvature = !displaySettings.curvature;
  applyCrtSettings();
  persistSettings();
  updateDomLabels();
}

function cycleRadio(dir = 1) {
  let next = radioIndex;
  for (let i = 0; i < RADIO_MODES.length; i++) {
    next = (next + dir + RADIO_MODES.length) % RADIO_MODES.length;
    if (RADIO_MODES[next] !== 'CUSTOM' || audio.hasCustomTrack) {
      break;
    }
  }
  radioIndex = next;
  audio.setRadioMode(RADIO_MODES[radioIndex]);
  persistSettings();
  updateDomLabels();
}

function toggleMute() {
  audio.toggleMute();
  persistSettings();
  updateDomLabels();
}

function openSettings() {
  if (settingsOpen) return;
  settingsOpen = true;
  settingsSelectedRow = 0;
  if (gameState === 'PLAYING') {
    gameState = 'PAUSED';
    settingsPausedGame = true;
  } else {
    settingsPausedGame = false;
  }
  updateDomLabels();
}

function closeSettings() {
  if (!settingsOpen) return;
  settingsOpen = false;
  if (settingsPausedGame && gameState === 'PAUSED') {
    gameState = 'PLAYING';
  }
  settingsPausedGame = false;
  updateDomLabels();
}

function toggleSettings() {
  if (settingsOpen) closeSettings();
  else openSettings();
}

function togglePause() {
  if (settingsOpen) {
    closeSettings();
    return;
  }
  if (gameState === 'PLAYING') {
    gameState = 'PAUSED';
    pauseSelectedRow = 0;
    updateDomLabels();
  } else if (gameState === 'PAUSED') {
    gameState = 'PLAYING';
    updateDomLabels();
  }
}

function startRace(overrides = {}) {
  audio.unlock();
  settingsOpen = false;
  settingsPausedGame = false;
  if (GAME_MODES.includes(overrides.mode)) {
    menuState.mode = overrides.mode;
  }
  if (overrides.gearbox === 'AT' || overrides.gearbox === 'MT') {
    menuState.gearbox = overrides.gearbox;
  }
  if (typeof overrides.vehicleId === 'string') {
    menuState.vehicleId = normalizeVehicleId(overrides.vehicleId);
  }
  if (typeof overrides.startBiomeId === 'string' && LINEAR_ROUTE.includes(overrides.startBiomeId)) {
    menuState.startBiomeId = overrides.startBiomeId;
  }
  persistSettings();

  activeMode = menuState.mode;
  if (activeMode === 'FREEROAM3D') {
    freeRoam.start({
      vehicleId: menuState.vehicleId,
      gearbox: menuState.gearbox,
      zone: overrides.zone || 'plaza',
    });
  } else {
    const startBiome = LINEAR_ROUTE.includes(menuState.startBiomeId) ? menuState.startBiomeId : 'irkutsk';
    const startStage = LINEAR_ROUTE.indexOf(startBiome) + 1;
    road.reset(activeMode, startBiome);
    player = createPlayerState({
      mode: activeMode,
      gearbox: menuState.gearbox,
      vehicleId: menuState.vehicleId,
    });
    player.biomeId = startBiome;
    player.stage = startStage;
    player.visitedBiomes = [startBiome];
    if (typeof audio.setBiome === 'function') audio.setBiome(startBiome);
  }
  gameState = 'PLAYING';
  pauseSelectedRow = 0;
  updateDomLabels();
}

function returnToTitle() {
  settingsOpen = false;
  settingsPausedGame = false;
  road.reset('FREE', 'irkutsk');
  player = createPlayerState({
    mode: 'FREE',
    gearbox: menuState.gearbox,
    vehicleId: menuState.vehicleId,
  });
  gameState = 'TITLE';
  menuState.selectedRow = 6;
  if (typeof audio.setBiome === 'function') audio.setBiome('irkutsk');
  updateDomLabels();
}

function applySettingsRowAction(row, dir = 1) {
  if (row === 0) {
    cycleCrt(dir);
    audio.playShift();
  } else if (row === 1) {
    toggleScanlines();
    audio.playShift();
  } else if (row === 2) {
    toggleCurvature();
    audio.playShift();
  } else if (row === 3) {
    cycleRadio(dir);
    audio.playShift();
  } else if (row === 4) {
    const next = Math.round(((audio.musicVolume ?? 1.0) + dir * 0.1) * 10) / 10;
    audio.setMusicVolume(next > 1.0 ? 0.0 : next < 0.0 ? 1.0 : next);
    persistSettings();
    audio.playShift();
  } else if (row === 5) {
    const next = Math.round(((audio.sfxVolume ?? 0.5) + dir * 0.1) * 10) / 10;
    audio.setSfxVolume(next > 1.0 ? 0.0 : next < 0.0 ? 1.0 : next);
    persistSettings();
    audio.playShift();
  } else if (row === 6) {
    toggleMute();
    audio.playShift();
  } else if (row === 7) {
    closeSettings();
    audio.playShift();
  }
}

function applyPauseRowAction(row) {
  if (row === 0) {
    togglePause();
    audio.playShift();
  } else if (row === 1) {
    openSettings();
    audio.playShift();
  } else if (row === 2) {
    startRace();
    audio.playShift();
  } else if (row === 3) {
    returnToTitle();
    audio.playShift();
  }
}

// Unlock Web Audio on first user interaction
input.onFirstInteract = () => audio.unlock();

// Bind DOM controls
if (btnSettings) {
  btnSettings.addEventListener('click', () => {
    audio.unlock();
    toggleSettings();
    audio.playShift();
    btnSettings.blur();
  });
}

if (btnCrt) {
  btnCrt.addEventListener('click', () => {
    audio.unlock();
    cycleCrt(1);
    btnCrt.blur();
  });
}

if (btnRadio) {
  btnRadio.addEventListener('click', () => {
    audio.unlock();
    cycleRadio(1);
    btnRadio.blur();
  });
}

if (btnMute) {
  btnMute.addEventListener('click', () => {
    audio.unlock();
    toggleMute();
    btnMute.blur();
  });
}

if (inputMp3) {
  inputMp3.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    audio.unlock();
    audio.loadCustomAudio(file);
    radioIndex = RADIO_MODES.indexOf('CUSTOM');
    persistSettings();
    updateDomLabels();
  });
}

if (btnPause) {
  btnPause.addEventListener('click', () => {
    audio.unlock();
    togglePause();
    btnPause.blur();
  });
}

// Pointer interaction on canvas
function canvasEventToInternal(e) {
  const rect = displayCanvas.getBoundingClientRect();
  const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
  const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
  return {
    x: nx * INTERNAL_WIDTH,
    y: ny * INTERNAL_HEIGHT,
  };
}

displayCanvas.addEventListener('pointermove', (e) => {
  const pt = canvasEventToInternal(e);
  if (settingsOpen) {
    const hit = hud.hitTestSettings(pt.x, pt.y);
    if (hit >= 0) {
      settingsSelectedRow = hit;
      displayCanvas.style.cursor = 'pointer';
    } else {
      displayCanvas.style.cursor = 'default';
    }
    return;
  }

  if (gameState === 'TITLE') {
    const hit = hud.hitTestTitle(pt.x, pt.y);
    if (hit >= 0) {
      menuState.selectedRow = hit;
      displayCanvas.style.cursor = 'pointer';
    } else {
      displayCanvas.style.cursor = 'default';
    }
  } else if (gameState === 'PAUSED') {
    const hit = hud.hitTestPause(pt.x, pt.y);
    if (hit >= 0) {
      pauseSelectedRow = hit;
      displayCanvas.style.cursor = 'pointer';
    } else {
      displayCanvas.style.cursor = 'default';
    }
  } else {
    displayCanvas.style.cursor = 'default';
  }
});

displayCanvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  const pt = canvasEventToInternal(e);

  if (settingsOpen) {
    const hit = hud.hitTestSettings(pt.x, pt.y);
    if (hit >= 0) {
      settingsSelectedRow = hit;
      applySettingsRowAction(hit, 1);
    }
    return;
  }

  if (gameState === 'TITLE') {
    const hit = hud.hitTestTitle(pt.x, pt.y);
    if (hit === 0) {
      menuState.selectedRow = 0;
      cycleVehicle(1);
      audio.playShift();
    } else if (hit === 1) {
      menuState.selectedRow = 1;
      cycleMode(1);
      audio.playShift();
    } else if (hit === 2) {
      menuState.selectedRow = 2;
      if (menuState.mode !== 'FREEROAM3D') {
        cycleTrack(1);
        audio.playShift();
      }
    } else if (hit === 3) {
      menuState.selectedRow = 3;
      menuState.gearbox = menuState.gearbox === 'AT' ? 'MT' : 'AT';
      persistSettings();
      audio.playShift();
    } else if (hit === 4) {
      menuState.selectedRow = 4;
      cycleCrt(1);
      audio.playShift();
    } else if (hit === 5) {
      menuState.selectedRow = 5;
      openSettings();
      audio.playShift();
    } else if (hit === 6) {
      startRace();
    }
  } else if (gameState === 'PAUSED') {
    const hit = hud.hitTestPause(pt.x, pt.y);
    if (hit >= 0) {
      pauseSelectedRow = hit;
      applyPauseRowAction(hit);
    }
  } else if (gameState === 'FINISHED' || gameState === 'GAMEOVER') {
    startRace();
  }
});

// Gameplay callbacks
const physicsCallbacks = {
  onShift: () => {
    if (gameState === 'PLAYING') audio.playShift();
  },
  onPickup: () => {
    if (gameState === 'PLAYING') audio.playPickup();
  },
  onCheckpoint: () => {
    audio.playCheckpoint();
    attractForkSide = -attractForkSide;
  },
  onCrash: () => audio.playCrash(),
  onNearMiss: () => audio.playNearMiss(),
  onFinish: () => {
    if (gameState === 'PLAYING') {
      gameState = 'FINISHED';
      audio.playCheckpoint();
      updateDomLabels();
    }
  },
  onGameOver: () => {
    if (gameState === 'PLAYING') {
      gameState = 'GAMEOVER';
      updateDomLabels();
    }
  },
};

// Autopilot AI for live Title Screen attract mode
function getAttractInput() {
  const segIdx = Math.floor((player.z + PLAYER_Z) / SEGMENT_LENGTH);
  const seg = road.findSegment(player.z + PLAYER_Z);
  const lookSeg = road.segments[Math.min(road.segments.length - 1, segIdx + 12)] || seg;

  let targetX = Math.sin(timeSec * 0.35) * 0.25;
  for (let i = segIdx; i < Math.min(road.segments.length, segIdx + 65); i++) {
    const s = road.segments[i];
    if (s && s.fork && !s.fork.committed) {
      targetX = attractForkSide * 0.72;
      break;
    }
  }

  for (let i = 1; i <= 14; i++) {
    const s = road.segments[segIdx + i];
    if (!s || !s.cars) continue;
    for (const car of s.cars) {
      const dx = car.offset - player.x;
      if (Math.abs(dx) < 0.42) {
        targetX = car.offset > 0 ? -0.58 : 0.58;
        break;
      }
    }
  }

  const curveComp = (lookSeg ? lookSeg.curve : 0) * 0.085;
  const diff = targetX - player.x;
  const steer = Math.max(-1, Math.min(1, diff * 2.4 + curveComp));
  const useNitro = Math.abs(lookSeg ? lookSeg.curve : 0) < 1.2 && player.nitro > 45 && (Math.floor(timeSec) % 7 === 0);

  return {
    left: steer < -0.15,
    right: steer > 0.15,
    steer,
    up: true,
    down: false,
    nitro: useNitro,
    shiftUp: false,
    shiftDown: false,
  };
}

function handleSettingsInput(inState) {
  if (inState.pause) {
    closeSettings();
    audio.playShift();
    return;
  }
  if (inState.menuUp) {
    settingsSelectedRow = (settingsSelectedRow + SETTINGS_ROW_COUNT - 1) % SETTINGS_ROW_COUNT;
    audio.playShift();
  }
  if (inState.menuDown) {
    settingsSelectedRow = (settingsSelectedRow + 1) % SETTINGS_ROW_COUNT;
    audio.playShift();
  }

  const dir = inState.menuRight ? 1 : inState.menuLeft ? -1 : 0;
  if (dir !== 0 && settingsSelectedRow < 7) {
    applySettingsRowAction(settingsSelectedRow, dir);
  }
  if (inState.confirm) {
    applySettingsRowAction(settingsSelectedRow, 1);
  }
}

function handleTitleInput(inState) {
  if (inState.menuUp) {
    menuState.selectedRow = (menuState.selectedRow + TITLE_ROW_COUNT - 1) % TITLE_ROW_COUNT;
    audio.playShift();
  }
  if (inState.menuDown) {
    menuState.selectedRow = (menuState.selectedRow + 1) % TITLE_ROW_COUNT;
    audio.playShift();
  }

  const dir = inState.menuRight ? 1 : inState.menuLeft ? -1 : 0;
  if (dir !== 0) {
    if (menuState.selectedRow === 0) {
      cycleVehicle(dir);
      audio.playShift();
    } else if (menuState.selectedRow === 1) {
      cycleMode(dir);
      audio.playShift();
    } else if (menuState.selectedRow === 2) {
      if (menuState.mode !== 'FREEROAM3D') {
        cycleTrack(dir);
        audio.playShift();
      }
    } else if (menuState.selectedRow === 3) {
      menuState.gearbox = menuState.gearbox === 'AT' ? 'MT' : 'AT';
      persistSettings();
      audio.playShift();
    } else if (menuState.selectedRow === 4) {
      cycleCrt(dir);
      audio.playShift();
    }
  }

  if (inState.confirm) {
    if (menuState.selectedRow === 0) {
      cycleVehicle(1);
      audio.playShift();
    } else if (menuState.selectedRow === 1) {
      cycleMode(1);
      audio.playShift();
    } else if (menuState.selectedRow === 2) {
      if (menuState.mode !== 'FREEROAM3D') {
        cycleTrack(1);
        audio.playShift();
      }
    } else if (menuState.selectedRow === 3) {
      menuState.gearbox = menuState.gearbox === 'AT' ? 'MT' : 'AT';
      persistSettings();
      audio.playShift();
    } else if (menuState.selectedRow === 4) {
      cycleCrt(1);
      audio.playShift();
    } else if (menuState.selectedRow === 5) {
      openSettings();
      audio.playShift();
    } else {
      startRace();
    }
  }
}

function handlePauseInput(inState) {
  if (inState.pause) {
    togglePause();
    return;
  }
  if (inState.menuUp) {
    pauseSelectedRow = (pauseSelectedRow + PAUSE_ROW_COUNT - 1) % PAUSE_ROW_COUNT;
    audio.playShift();
  }
  if (inState.menuDown) {
    pauseSelectedRow = (pauseSelectedRow + 1) % PAUSE_ROW_COUNT;
    audio.playShift();
  }
  if (inState.confirm) {
    applyPauseRowAction(pauseSelectedRow);
  }
}

function stepSimulation(dt) {
  const inState = input.getState();

  // Global shortcuts
  if (inState.toggleCrt) cycleCrt(1);
  if (inState.toggleMute) toggleMute();
  if (inState.toggleRadio) cycleRadio(1);

  if (settingsOpen) {
    handleSettingsInput(inState);
    if (gameState === 'TITLE') {
      const aiInput = getAttractInput();
      updatePlayer(player, aiInput, road, dt, {
        onCheckpoint: () => {
          attractForkSide = -attractForkSide;
        },
      });
      updateTraffic(road, player, dt, {});
      if (player.gameOver || player.finished) {
        road.reset('FREE');
        player = createPlayerState({
          mode: 'FREE',
          gearbox: menuState.gearbox,
          vehicleId: menuState.vehicleId,
        });
      }
    }
    audio.update(player, dt, false);
    input.endFrame();
    return;
  }

  if (gameState === 'TITLE') {
    handleTitleInput(inState);

    // Live attract-mode cruising
    const aiInput = getAttractInput();
    updatePlayer(player, aiInput, road, dt, {
      onCheckpoint: () => {
        attractForkSide = -attractForkSide;
      },
    });
    updateTraffic(road, player, dt, {});
    if (player.gameOver || player.finished) {
      road.reset('FREE');
      player = createPlayerState({
        mode: 'FREE',
        gearbox: menuState.gearbox,
        vehicleId: menuState.vehicleId,
      });
    }
    audio.update(player, dt, false);
  } else if (gameState === 'PLAYING') {
    if (inState.pause) {
      togglePause();
      input.endFrame();
      return;
    }

    if (activeMode === 'FREEROAM3D') {
      freeRoam.step(inState, dt, {
        onShift: () => audio.playShift(),
        onCrash: () => audio.playCrash(),
        onVehicleChanged: (nextId) => {
          menuState.vehicleId = nextId;
          persistSettings();
        },
      });
      audio.update(freeRoam.getAudioPlayerState(), dt, true);
    } else {
      updatePlayer(player, inState, road, dt, physicsCallbacks);
      updateTraffic(road, player, dt, physicsCallbacks);
      audio.update(player, dt, true);
    }
  } else if (gameState === 'PAUSED') {
    handlePauseInput(inState);
    audio.update(player, dt, false);
  } else if (gameState === 'FINISHED' || gameState === 'GAMEOVER') {
    if (inState.confirm) {
      startRace();
    } else if (inState.pause) {
      returnToTitle();
    }
    audio.update(player, dt, false);
  }

  input.endFrame();
}

function renderFrame(dt = STEP) {
  const radLabel = audio.getActiveTrackLabel ? audio.getActiveTrackLabel() : RADIO_MODES[radioIndex];
  const expectedBtnText = `RADIO: ${radLabel}`;
  if (btnRadio && btnRadio.textContent !== expectedBtnText) {
    btnRadio.textContent = expectedBtnText;
  }
  if (gameState !== 'TITLE' && activeMode === 'FREEROAM3D') {
    freeRoam.render(offCtx, dt, timeSec, radLabel);
    if (gameState === 'PAUSED' && !settingsOpen) {
      hud.renderPause(offCtx, pauseSelectedRow);
    }
  } else {
    renderer.render(road, player, timeSec);

    if (gameState === 'TITLE') {
      hud.renderTitle(offCtx, menuState, timeSec);
    } else if (gameState === 'PLAYING') {
      hud.renderInGame(offCtx, player, road, timeSec, radLabel);
    } else if (gameState === 'PAUSED') {
      hud.renderInGame(offCtx, player, road, timeSec, radLabel);
      if (!settingsOpen) {
        hud.renderPause(offCtx, pauseSelectedRow);
      }
    } else if (gameState === 'FINISHED' || gameState === 'GAMEOVER') {
      hud.renderInGame(offCtx, player, road, timeSec, radLabel);
      if (!settingsOpen) {
        hud.renderEndScreen(offCtx, player);
      }
    }
  }

  if (settingsOpen) {
    hud.renderSettings(
      offCtx,
      {
        selectedRow: settingsSelectedRow,
        crtMode: CRT_MODES[menuState.crtIndex] || 'ARCADE',
        scanlines: Boolean(displaySettings.scanlines),
        curvature: Boolean(displaySettings.curvature),
        radioMode: RADIO_MODES[radioIndex] || 'AUTO',
        muted: Boolean(audio.muted),
        musicVolume: typeof audio.musicVolume === 'number' ? audio.musicVolume : 1.0,
        sfxVolume: typeof audio.sfxVolume === 'number' ? audio.sfxVolume : 0.5,
      },
      timeSec
    );
  }

  const nitroIntensity = gameState === 'PLAYING' && !settingsOpen
    ? (activeMode === 'FREEROAM3D' ? (freeRoam.state.nitroActive ? 1.0 : 0.0) : (player.nitroActive ? 1.0 : 0.0))
    : 0.0;
  let fx = { blood: 0, glitch: 0, staticFill: 0 };
  if (gameState === 'PLAYING' && activeMode !== 'FREEROAM3D') {
    if (player.mode === 'ARCADE') {
      const hpRatio = Math.max(0, Math.min(1, (player.health ?? 100) / (player.maxHealth || 100)));
      const lowHpBlood = hpRatio < 0.35
        ? ((0.35 - hpRatio) / 0.35) * (0.42 + 0.18 * Math.sin(timeSec * 8))
        : 0;
      const blood = player.dying
        ? 0.95
        : Math.max(0, Math.min(1, Math.max(player.damageFlash || 0, lowHpBlood)));
      const glitch = player.dying
        ? 1.0
        : Math.max(0, Math.min(1, (player.glitchIntensity || 0) + (hpRatio < 0.25 ? 0.14 : 0)));
      const staticFill = player.dying
        ? Math.max(0, Math.min(1, (player.deathAnimTimer || 0) / 1.35))
        : 0;
      fx = { blood, glitch, staticFill };
    } else {
      fx = {
        blood: 0,
        glitch: Math.max(0, Math.min(0.30, player.glitchIntensity || 0)),
        staticFill: 0,
      };
    }
  } else if (gameState === 'GAMEOVER' && player.gameOverReason === 'hp') {
    fx = { blood: 0.28, glitch: 0.22, staticFill: 0.36 };
  }
  if (showFps) {
    offCtx.fillStyle = 'rgba(10, 6, 22, 0.78)';
    offCtx.fillRect(10, 128, 132, 26);
    offCtx.fillStyle = '#4ef5ff';
    offCtx.font = 'bold 14px monospace';
    offCtx.textAlign = 'left';
    offCtx.textBaseline = 'top';
    offCtx.fillText(`FPS:${fpsDisplay.toFixed(0)} ${frameMsDisplay.toFixed(1)}ms`, 18, 134);
  }
  crt.render(timeSec, nitroIntensity, fx);
}

let showFps = false;
let fpsAccum = 0;
let fpsFrames = 0;
let fpsDisplay = 60;
let frameMsDisplay = 16.7;
let hasRenderedFirstFrame = false;

function frame(timestamp) {
  if (typeof document !== 'undefined' && document.hidden) {
    lastTimestamp = timestamp;
    function preloadImage(url) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 4500);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      preloadedImages.push(img);
      finish(true);
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
}

let bootPreloadFinished = false;
async function runBootPreload() {
  const audioTotal = Object.keys(RENDERED_TRACK_FILES).length;
  const total = IMAGE_ASSETS.length + audioTotal;
  let imagesDone = 0;
  let audioDone = 0;
  const update = (label) => {
    if (bootPreloadFinished) return;
    const done = Math.min(total, imagesDone + audioDone);
    const pct = total > 0 ? Math.round((done / total) * 100) : 100;
    if (loadingFill) loadingFill.style.width = `${pct}%`;
    if (loadingPercent) loadingPercent.textContent = `${pct}%`;
    if (loadingStatus) loadingStatus.textContent = label || `ГРУЗИМ БАЙКАЛ... ${done}/${total}`;
  };
  update();

  const queue = IMAGE_ASSETS.slice();
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      await preloadImage(url);
      imagesDone++;
      update();
    }
  });
  const audioJob = audio
    .preloadMusic((done) => {
      audioDone = done;
      update(done >= audioTotal ? 'НАСТРАИВАЕМ РАДИО...' : 'КАЧАЕМ МУЗЫКУ...');
    })
    .catch(() => {
      audioDone = audioTotal;
      update();
    });

  const hardTimeout = new Promise((resolve) => setTimeout(resolve, 12000));
  await Promise.race([Promise.all([...workers, audioJob]), hardTimeout]);
  bootPreloadFinished = true;
  update('ГОТОВО');
}

function hideLoadingScreen() {
  if (!loadingScreen || loadingScreen.classList.contains('done')) return;
  loadingScreen.classList.add('done');
  setTimeout(() => {
    if (loadingScreen && loadingScreen.parentNode) loadingScreen.remove();
  }, 450);
}

async function boot() {
  try {
    await runBootPreload();
  } catch (err) {
    console.error('Preload failed, starting anyway:', err);
  } finally {
    hideLoadingScreen();
    // Try to start radio automatically right after loading.
    // If the browser blocks autoplay, the audio context resumes on the first click/keypress.
    try {
      audio.unlock();
    } catch {}
    lastTimestamp = performance.now();
    requestAnimationFrame(frame);
  }
}

void boot();
    return;
  }

  const t0 = showFps ? performance.now() : 0;
  const rawDt = Math.min(0.1, Math.max(0, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  timeSec += rawDt;
  accumulator = Math.min(accumulator + rawDt, STEP * 3);

  let stepped = false;
  while (accumulator >= STEP) {
    stepSimulation(STEP);
    accumulator -= STEP;
    stepped = true;
  }

  // On 120Hz ProMotion displays, skip redundant identical renders between 60Hz sim ticks!
  if (stepped || !hasRenderedFirstFrame) {
    hasRenderedFirstFrame = true;
    renderFrame(rawDt || STEP);
    if (showFps) {
      fpsAccum += performance.now() - t0;
      fpsFrames++;
      if (fpsFrames >= 15) {
        frameMsDisplay = fpsAccum / fpsFrames;
        fpsDisplay = rawDt > 0 ? Math.min(144, 1 / Math.max(0.001, rawDt)) : 60;
        fpsAccum = 0;
        fpsFrames = 0;
      }
    }
  }
  function preloadImage(url) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 4500);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      preloadedImages.push(img);
      finish(true);
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
}

let bootPreloadFinished = false;
async function runBootPreload() {
  const audioTotal = Object.keys(RENDERED_TRACK_FILES).length;
  const total = IMAGE_ASSETS.length + audioTotal;
  let imagesDone = 0;
  let audioDone = 0;
  const update = (label) => {
    if (bootPreloadFinished) return;
    const done = Math.min(total, imagesDone + audioDone);
    const pct = total > 0 ? Math.round((done / total) * 100) : 100;
    if (loadingFill) loadingFill.style.width = `${pct}%`;
    if (loadingPercent) loadingPercent.textContent = `${pct}%`;
    if (loadingStatus) loadingStatus.textContent = label || `ГРУЗИМ БАЙКАЛ... ${done}/${total}`;
  };
  update();

  const queue = IMAGE_ASSETS.slice();
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      await preloadImage(url);
      imagesDone++;
      update();
    }
  });
  const audioJob = audio
    .preloadMusic((done) => {
      audioDone = done;
      update(done >= audioTotal ? 'НАСТРАИВАЕМ РАДИО...' : 'КАЧАЕМ МУЗЫКУ...');
    })
    .catch(() => {
      audioDone = audioTotal;
      update();
    });

  const hardTimeout = new Promise((resolve) => setTimeout(resolve, 12000));
  await Promise.race([Promise.all([...workers, audioJob]), hardTimeout]);
  bootPreloadFinished = true;
  update('ГОТОВО');
}

function hideLoadingScreen() {
  if (!loadingScreen || loadingScreen.classList.contains('done')) return;
  loadingScreen.classList.add('done');
  setTimeout(() => {
    if (loadingScreen && loadingScreen.parentNode) loadingScreen.remove();
  }, 450);
}

async function boot() {
  try {
    await runBootPreload();
  } catch (err) {
    console.error('Preload failed, starting anyway:', err);
  } finally {
    hideLoadingScreen();
    // Try to start radio automatically right after loading.
    // If the browser blocks autoplay, the audio context resumes on the first click/keypress.
    try {
      audio.unlock();
    } catch {}
    lastTimestamp = performance.now();
    requestAnimationFrame(frame);
  }
}

void boot();
}

// Debug & verification API
function setBiomeDebug(biomeId, stage = 1) {
  const targetBiome = getBiome(biomeId) ? biomeId : 'irkutsk';
  const mode = player.mode || 'FREE';
  road.segments = [];
  road.cars = [];
  road._lastCleanupIdx = 0;
  road.appendStage(targetBiome, stage, mode, targetBiome === 'irkutsk');
  player.z = 0;
  player.x = 0;
  player.vx = 0;
  player.stage = stage;
  player.biomeId = targetBiome;
  player.visitedBiomes = [targetBiome];
  player.finished = false;
  player.gameOver = false;
  player.time = Math.max(player.time, INITIAL_TIME);
  if (typeof audio.setBiome === 'function') audio.setBiome(targetBiome);
  updateDomLabels();
  void getForkChoices;
  return { biomeId: player.biomeId, stage: player.stage, segments: road.segments.length };
}

function teleportToTunnel(biomeId = 'serpentine') {
  const targetBiome = getBiome(biomeId) ? biomeId : 'serpentine';
  const stage = Math.max(1, LINEAR_ROUTE.indexOf(targetBiome) + 1);
  setBiomeDebug(targetBiome, stage);

  const tIdx = typeof road.findNextTunnelSegmentIndex === 'function'
    ? road.findNextTunnelSegmentIndex(0)
    : road.segments.findIndex((s) => s && s.tunnel);
  const spawnIdx = tIdx >= 0 ? Math.max(0, tIdx - 18) : 0;
  player.z = spawnIdx * SEGMENT_LENGTH;
  player.x = 0;
  player.vx = 0;
  player.speed = Math.max(player.speed || 0, 8200);
  player.finished = false;
  player.gameOver = false;
  if (gameState === 'TITLE') {
    gameState = 'PLAYING';
    settingsOpen = false;
    settingsPausedGame = false;
    updateDomLabels();
  }

  return {
    biomeId: player.biomeId,
    tunnelIndex: tIdx,
    spawnIndex: spawnIdx,
    playerZ: player.z,
    tunnel: tIdx >= 0 ? road.segments[tIdx].tunnel : null,
  };
}

function setVehicleDebug(vehicleId) {
  const nextId = normalizeVehicleId(vehicleId);
  menuState.vehicleId = nextId;
  player.vehicleId = nextId;
  persistSettings();
  return { vehicleId: player.vehicleId };
}

window.__BAIKAL_RUN__ = {
  getState: () => {
    const curSeg = road.findSegment(player.z + PLAYER_Z);
    return {
      gameState,
      activeMode,
      settingsOpen,
      settings: getCurrentSettings(),
      menuState: { ...menuState },
      pauseSelectedRow,
      player: { ...player },
      freeRoam: freeRoam.getDebugState(),
      radioMode: RADIO_MODES[radioIndex],
      crtMode: CRT_MODES[menuState.crtIndex],
      segmentCount: road.segments.length,
      currentTunnel: curSeg && curSeg.tunnel ? curSeg.tunnel : null,
    };
  },
  setBiomeDebug,
  setVehicleDebug,
  setSettings,
  teleportToTunnel,
  startRace,
  startFreeRoam: (opts = {}) => startRace({ ...opts, mode: 'FREEROAM3D' }),
  setFreeRoamZone: (zone) => freeRoam.setZone(zone),
  openSettings,
  closeSettings,
};

// Apply persisted audio & CRT settings on boot
audio.setRadioMode(RADIO_MODES[radioIndex]);
applyAudioMute(initialSettings.muted);
applyCrtSettings();
updateDomLabels();

// Optional URL query params for quick biome/style inspection (e.g. ?biome=irkutsk&crt=off&car=camry)
if (typeof window !== 'undefined' && window.location && window.location.search) {
  const qs = new URLSearchParams(window.location.search);
  if (qs.get('fps') === '1') showFps = true;
  const qCrt = (qs.get('crt') || '').toUpperCase();
  if (CRT_MODES.includes(qCrt)) {
    menuState.crtIndex = CRT_MODES.indexOf(qCrt);
    applyCrtSettings();
    updateDomLabels();
  }
  const qCar = qs.get('car');
  if (qCar) {
    const nextId = normalizeVehicleId(qCar);
    menuState.vehicleId = nextId;
    player.vehicleId = nextId;
  }
  const qMode = (qs.get('mode') || '').toLowerCase();
  const qZone = (qs.get('zone') || 'plaza').toLowerCase();
  if (qMode === 'freeroam3d' || qMode === '3d') {
    startRace({ mode: 'FREEROAM3D', zone: qZone, vehicleId: menuState.vehicleId });
  } else {
    const rawBiome = (qs.get('biome') || '').toLowerCase();
    const qBiome = rawBiome === 'bokhan' ? 'taiga' : rawBiome;
    const raceMode = qMode === 'arcade' ? 'ARCADE' : 'FREE';
    if (qBiome || qMode === 'arcade') {
      startRace({ mode: raceMode });
      if (qBiome) setBiomeDebug(qBiome, qBiome === 'irkutsk' ? 1 : 2);
    }
  }
  const qTunnel = qs.get('tunnel');
  if (qTunnel !== null) {
    const tIdx = road.findNextTunnelSegmentIndex(0);
    const back = parseInt(qTunnel, 10) || 40;
    if (tIdx >= 0) {
      player.z = Math.max(0, tIdx - back) * SEGMENT_LENGTH;
      player.speed = 0;
    }
  }
  const qSeg = qs.get('seg');
  if (qSeg !== null) {
    const rawSeg = qSeg.toLowerCase();
    let idx = 0;
    if (rawSeg === 'exit') {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === 'sign_irkutsk_end'));
      idx = found >= 0 ? Math.max(0, found - 18) : 0;
    } else if (rawSeg === 'eternal_flame' || rawSeg === 'eternal_flame_fire') {
      const found = road.segments.findIndex((s) => s && (s.eternalFlameGround || (s.sprites && s.sprites.some((sp) => sp.key === 'eternal_flame_fire'))));
      idx = found >= 0 ? Math.max(0, found - 44) : 0;
    } else if (rawSeg === 'stela_baikal_ring' || rawSeg === 'roundabout') {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === 'stela_baikal_ring'));
      idx = found >= 0 ? Math.max(0, found - 110) : 0;
    } else if (rawSeg === 'ges_crane') {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === 'ges_crane'));
      idx = found >= 0 ? Math.max(0, found - 42) : 0;
    } else if (rawSeg === 'ges_exit') {
      const found = road.segments.findIndex((s) => s && s.isGesDam);
      idx = found >= 0 ? Math.max(0, found + 1080) : 0;
    } else if (rawSeg === 'datsan') {
      const found = road.segments.findIndex((s) => s && s.datsanGate === 'entry');
      const fallback = road.segments.findIndex((s) => s && s.datsanZone);
      idx = found >= 0 ? Math.max(0, found - 22) : (fallback >= 0 ? Math.max(0, fallback + 16) : 0);
    } else if (rawSeg === 'khurde') {
      const found = road.segments.findIndex((s) => s && (s.khurdeLeft || s.khurdeRight));
      idx = found >= 0 ? Math.max(0, found - 16) : 0;
    } else if (rawSeg === 'pasture' || rawSeg === 'cows') {
      const found = road.segments.findIndex((s) => s && s.isPasture);
      idx = found >= 0 ? Math.max(0, found + 18) : 0;
    } else if (rawSeg === 'yurt') {
      const found = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type === 'yurt_3d'));
      idx = found >= 0 ? Math.max(0, found - 18) : 0;
    } else if (rawSeg === 'khuzhir') {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === 'sign_khuzhir'));
      const fallback = road.segments.findIndex((s) => s && s.biomeId === 'olkhon' && s.buildings3D && s.buildings3D.some((b) => b.type === 'yurt_3d'));
      idx = found >= 0 ? Math.max(0, found - 16) : (fallback >= 0 ? Math.max(0, fallback - 18) : 0);
    } else if (rawSeg === 'tents' || rawSeg === 'ice_tents') {
      const found = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type === 'ice_tent_3d'));
      idx = found >= 0 ? Math.max(0, found - 18) : 0;
    } else if (rawSeg === 'icetown' || rawSeg === 'ice_town') {
      const found = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type === 'ice_izba_3d'));
      idx = found >= 0 ? Math.max(0, found - 18) : 0;
    } else if (rawSeg === 'kiosk') {
      const found = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type === 'kiosk_3d'));
      idx = found >= 0 ? Math.max(0, found - 18) : 0;
    } else if (rawSeg === 'synth' || rawSeg === 'city3d') {
      const found = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type && (b.type.startsWith('retro_') || b.type.startsWith('vapor_'))));
      idx = found >= 0 ? Math.max(0, found - 22) : 0;
    } else if (rawSeg === 'tunnel') {
      const found = road.segments.findIndex((s) => s && s.tunnel && s.tunnel.entrance);
      idx = found >= 0 ? Math.max(0, found - 32) : 0;
    } else if (rawSeg === 'village') {
      const found = road.segments.findIndex((s) => s && s.villageFenceLeft);
      const fallbackHouse = road.segments.findIndex((s) => s && s.buildings3D && s.buildings3D.some((b) => b.type === 'wooden_izba_3d' || b.type === 'irkutsk_terem_2f'));
      const fallback = road.segments.findIndex((s) => s && s.isClearing && s.buildings3D && s.buildings3D.length > 0);
      idx = found >= 0 ? Math.max(0, found - 12) : (fallbackHouse >= 0 ? Math.max(0, fallbackHouse - 14) : (fallback >= 0 ? Math.max(0, fallback - 22) : 0));
    } else if (rawSeg === 'baikalskaya') {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === 'sign_baikalskaya'));
      idx = found >= 0 ? Math.max(0, found - 22) : 0;
    } else if (rawSeg.startsWith('sign_') || ['datsan', 'yurt', 'nerpa_rock', 'sup_rider', 'banner_pozy', 'banner_chebureki'].includes(rawSeg)) {
      const found = road.segments.findIndex((s) => s && s.sprites && s.sprites.some((sp) => sp.key === rawSeg));
      idx = found >= 0 ? Math.max(0, found - 28) : 0;
    } else {
      idx = Math.max(0, Math.min(road.segments.length - 1, parseInt(rawSeg, 10) || 0));
    }
    player.z = idx * SEGMENT_LENGTH;
    player.speed = 0;
  }
  const qSteer = qs.get('steer');
  if (qSteer !== null) {
    const sv = parseFloat(qSteer);
    if (Number.isFinite(sv)) {
      player.lockedSteerVisual = Math.max(-3, Math.min(3, sv));
      player.steerVisual = player.lockedSteerVisual;
      player.steer = Math.max(-1, Math.min(1, sv / 3));
      player.speed = 0;
    }
  }
  const qPitch = qs.get('pitch');
  if (qPitch !== null) {
    const pv = parseFloat(qPitch);
    if (Number.isFinite(pv)) {
      player.lockedPitchIndex = Math.max(-2, Math.min(2, pv));
      player.speed = 0;
    }
  }
  const qHp = qs.get('hp');
  if (qHp !== null) {
    const hv = parseInt(qHp, 10);
    if (Number.isFinite(hv)) player.health = Math.max(0, Math.min(player.maxHealth || 100, hv));
  }
  const qTestFx = (qs.get('testfx') || '').toLowerCase();
  if (qTestFx === 'hit') {
    player.mode = 'ARCADE';
    player.health = 28;
    player.damageFlash = 0.92;
    player.glitchIntensity = 0.72;
    player.glitchTimer = 10.0;
  } else if (qTestFx === 'freehit') {
    player.mode = 'FREE';
    player.damageFlash = 0;
    player.glitchIntensity = 0.28;
    player.glitchTimer = 2.0;
  } else if (qTestFx === 'dying') {
    player.mode = 'ARCADE';
    player.health = 0;
    player.dying = true;
    player.deathAnimTimer = 0.05;
    player.gameOverReason = 'hp';
    player.damageFlash = 1.0;
    player.glitchIntensity = 1.0;
  } else if (qTestFx === 'finish') {
    player.mode = 'ARCADE';
    player.finished = true;
    player.elapsedTime = 143.7;
    player.distance = (143.7 * 138) / (215 / 13800);
    player.topSpeedKmh = 214;
    player.nearMissCount = 19;
    player.score = 48250;
    player.visitedBiomes = ['irkutsk', 'taiga', 'baikal_coast', 'olkhon', 'baikal_ice', 'retrowave', 'vaporwave'];
    gameState = 'FINISHED';
  }
}

function preloadImage(url) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), 4500);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      preloadedImages.push(img);
      finish(true);
    };
    img.onerror = () => finish(false);
    img.src = url;
  });
}

let bootPreloadFinished = false;
async function runBootPreload() {
  const audioTotal = Object.keys(RENDERED_TRACK_FILES).length;
  const total = IMAGE_ASSETS.length + audioTotal;
  let imagesDone = 0;
  let audioDone = 0;
  const update = (label) => {
    if (bootPreloadFinished) return;
    const done = Math.min(total, imagesDone + audioDone);
    const pct = total > 0 ? Math.round((done / total) * 100) : 100;
    if (loadingFill) loadingFill.style.width = `${pct}%`;
    if (loadingPercent) loadingPercent.textContent = `${pct}%`;
    if (loadingStatus) loadingStatus.textContent = label || `ГРУЗИМ БАЙКАЛ... ${done}/${total}`;
  };
  update();

  const queue = IMAGE_ASSETS.slice();
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      await preloadImage(url);
      imagesDone++;
      update();
    }
  });
  const audioJob = audio
    .preloadMusic((done) => {
      audioDone = done;
      update(done >= audioTotal ? 'НАСТРАИВАЕМ РАДИО...' : 'КАЧАЕМ МУЗЫКУ...');
    })
    .catch(() => {
      audioDone = audioTotal;
      update();
    });

  const hardTimeout = new Promise((resolve) => setTimeout(resolve, 12000));
  await Promise.race([Promise.all([...workers, audioJob]), hardTimeout]);
  bootPreloadFinished = true;
  update('ГОТОВО');
}

function hideLoadingScreen() {
  if (!loadingScreen || loadingScreen.classList.contains('done')) return;
  loadingScreen.classList.add('done');
  setTimeout(() => {
    if (loadingScreen && loadingScreen.parentNode) loadingScreen.remove();
  }, 450);
}

async function boot() {
  try {
    await runBootPreload();
  } catch (err) {
    console.error('Preload failed, starting anyway:', err);
  } finally {
    hideLoadingScreen();
    // Try to start radio automatically right after loading.
    // If the browser blocks autoplay, the audio context resumes on the first click/keypress.
    try {
      audio.unlock();
    } catch {}
    lastTimestamp = performance.now();
    requestAnimationFrame(frame);
  }
}

void boot();
