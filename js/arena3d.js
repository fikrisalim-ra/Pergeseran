/**
 * Pergeseran (PE-Lab) — Tab 1: 3D Arena (Split-Screen Three.js)
 * 1 Scene + 2 Camera dengan renderer.setScissor() untuk perbandingan 60-144 FPS.
 */

import * as THREE from 'three';
import {
  calcCmForDegrees,
  calcDegreesForCm,
  clamp,
  formatCm,
  formatDeg,
  formatTurns,
  normalizeAngle360,
} from './math.js';
import { store } from './state.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Buat tekstur lantai grid kotak-kotak kontras tinggi bergaya Aim Trainer (tanpa file gambar berat).
 */
function createFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Checkerboard slate gelap kontras
  const half = size / 2;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#162138';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);

  // Sub-grid halus
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 2;
  const step = size / 4;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Garis grid utama lebih tegas
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);

  // Titik crosshair kecil di persimpangan
  ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.fillRect(half - 4, half - 4, 8, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Buat tekstur dinding grid Aim Trainer dengan garis horizon setinggi mata.
 */
function createWallTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#101829';
  ctx.fillRect(0, 0, size, size);

  // Kotak-kotak dinding kontras
  const cell = size / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = '#18243c';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  // Garis grid dinding
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += cell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Garis aksen tebal bagian bawah
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Buat papan penanda sudut (0° DEPAN, 90° KANAN, 180° BELAKANG, 270° KIRI, dll).
 */
function createSignMesh(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');

  // Panel gelap
  ctx.fillStyle = 'rgba(11, 15, 25, 0.92)';
  ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);

  // Border warna aksen
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  // Teks derajat
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 72px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, subtitle ? 68 : 92);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 132);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const geo = new THREE.PlaneGeometry(subtitle ? 3.8 : 2.5, subtitle ? 1.35 : 0.95);
  return new THREE.Mesh(geo, mat);
}

export class Arena3DController {
  constructor() {
    this.el = {
      viewportWrapper: document.getElementById('arena-viewport-wrapper'),
      canvas: document.getElementById('arena-canvas'),
      webglFallback: document.getElementById('arena-webgl-fallback'),
      divider: document.getElementById('arena-divider'),
      paneA: document.getElementById('arena-pane-a'),
      paneB: document.getElementById('arena-pane-b'),

      // HUD A
      hudAccentA: document.getElementById('hud-accent-a'),
      hudNameA: document.getElementById('hud-name-a'),
      hudGameA: document.getElementById('hud-game-a'),
      hudCmA: document.getElementById('hud-cm-a'),
      hudDegA: document.getElementById('hud-deg-a'),
      hudExtraA: document.getElementById('hud-extra-a'),
      crosshairA: document.getElementById('crosshair-a'),

      // HUD B
      hudAccentB: document.getElementById('hud-accent-b'),
      hudNameB: document.getElementById('hud-name-b'),
      hudGameB: document.getElementById('hud-game-b'),
      hudCmB: document.getElementById('hud-cm-b'),
      hudDegB: document.getElementById('hud-deg-b'),
      hudExtraB: document.getElementById('hud-extra-b'),
      crosshairB: document.getElementById('crosshair-b'),

      // Selectors & Split
      selectA: document.getElementById('arena-select-a'),
      selectB: document.getElementById('arena-select-b'),
      splitVertBtn: document.getElementById('arena-split-vertical'),
      splitHorizBtn: document.getElementById('arena-split-horizontal'),

      // Sub-mode switcher
      modeSimBtn: document.getElementById('arena-mode-sim'),
      modeLiveBtn: document.getElementById('arena-mode-live'),
      simControls: document.getElementById('arena-sim-controls'),
      liveControls: document.getElementById('arena-live-controls'),

      // Simulation mode controls
      slider: document.getElementById('arena-cm-slider'),
      sliderReadout: document.getElementById('arena-cm-readout'),
      dirRightBtn: document.getElementById('arena-dir-right'),
      dirLeftBtn: document.getElementById('arena-dir-left'),
      refABtn: document.getElementById('arena-ref-a'),
      refBBtn: document.getElementById('arena-ref-b'),
      refHint: document.getElementById('arena-ref-hint'),
      btn10cm: document.getElementById('arena-preset-10cm'),
      btnFlick90: document.getElementById('arena-preset-90'),
      btnCheck180: document.getElementById('arena-preset-180'),
      btnReset: document.getElementById('arena-preset-reset'),

      // Live Pointer Lock controls & overlays
      liveOverlay: document.getElementById('arena-live-overlay'),
      liveActiveBanner: document.getElementById('arena-live-active-banner'),
      liveEnterBtn: document.getElementById('arena-live-enter-btn'),
      liveResetBtn: document.getElementById('arena-live-reset-btn'),
      liveDpiInput: document.getElementById('arena-physical-dpi'),
      liveDpiPresets: document.querySelectorAll('[data-physical-dpi]'),

      // Summary strip
      compareSummary: document.getElementById('arena-compare-summary'),
    };

    this.mode = 'sim'; // 'sim' | 'live'
    this.direction = 1; // 1 = kanan (+), -1 = kiri (-)
    this.refSlot = 'b'; // Patokan preset Flick 90° & 180° Check ('a' atau 'b')

    // Simulation state
    this.simCm = 0;
    this.anim = null; // { fromCm, toCm, startTime, duration }

    // Live Pointer Lock state
    this.isLocked = false;
    this.ignoreNextMouseMove = false;
    this.liveYawA = 0;
    this.livePitchA = 0;
    this.liveYawB = 0;
    this.livePitchB = 0;

    // Active state
    this.isActiveTab = true;
    this.rafId = null;
    this.clockStart = performance.now();

    // Three.js objects
    this.webglReady = false;
    this.renderer = null;
    this.scene = null;
    this.camA = null;
    this.camB = null;
    this.targets = []; // { mesh, baseY, phase, radius }
    this._tmpDir = new THREE.Vector3();
    this._tmpToTarget = new THREE.Vector3();

    this._initThree();
    this._bindEvents();
    this.syncWithStore(store.state, store.getComputedProfiles(), 'init');
    this.startLoop();
  }

  _initThree() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.el.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.setClearColor(0x0b0f19, 1);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b0f19);
      this.scene.fog = new THREE.Fog(0x0b0f19, 18, 42);

      // 2 Kamera (1 Scene, Split-Screen via setScissor)
      this.camA = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
      this.camB = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
      this.camA.position.set(0, 1.7, 0);
      this.camB.position.set(0, 1.7, 0);
      this.camA.rotation.order = 'YXZ';
      this.camB.rotation.order = 'YXZ';

      this._buildArenaEnvironment();
      this._handleResize();

      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(() => this._handleResize());
        this._resizeObserver.observe(this.el.viewportWrapper);
      } else {
        window.addEventListener('resize', () => this._handleResize());
      }

      this.webglReady = true;
    } catch (err) {
      console.error('Gagal menginisialisasi WebGL Three.js:', err);
      this.webglReady = false;
      if (this.el.webglFallback) {
        this.el.webglFallback.classList.remove('hidden');
      }
    }
  }

  _buildArenaEnvironment() {
    // Pencahayaan bersih & ringan
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.6);
    hemi.position.set(0, 12, 0);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(6, 14, 8);
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    fillLight.position.set(-8, 6, -10);
    this.scene.add(fillLight);

    const roomSize = 32;
    const wallHeight = 10;
    const half = roomSize / 2;

    const floorTex = createFloorTexture();
    const wallTex = createWallTexture();

    const maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    floorTex.anisotropy = maxAniso;
    wallTex.anisotropy = maxAniso;

    // Lantai
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Plafon gelap minimalis
    const ceilMat = new THREE.MeshStandardMaterial({
      color: 0x0a101e,
      roughness: 0.95,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = wallHeight;
    this.scene.add(ceiling);

    // 4 Dinding Grid
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.85,
      metalness: 0.05,
    });

    const wallGeo = new THREE.PlaneGeometry(roomSize, wallHeight);
    const walls = [
      { pos: [0, wallHeight / 2, -half], rotY: 0 }, // Depan (0°)
      { pos: [half, wallHeight / 2, 0], rotY: -Math.PI / 2 }, // Kanan (90°)
      { pos: [0, wallHeight / 2, half], rotY: Math.PI }, // Belakang (180°)
      { pos: [-half, wallHeight / 2, 0], rotY: Math.PI / 2 }, // Kiri (270°)
    ];

    for (const w of walls) {
      const mesh = new THREE.Mesh(wallGeo, wallMat);
      mesh.position.set(...w.pos);
      mesh.rotation.y = w.rotY;
      this.scene.add(mesh);
    }

    // Garis horizon tipis setinggi mata (y = 1.7m) melingkari dinding sebagai acuan visual
    const horizonGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(roomSize - 0.1, 0.02, roomSize - 0.1));
    const horizonMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });
    const horizonLine = new THREE.LineSegments(horizonGeo, horizonMat);
    horizonLine.position.y = 1.7;
    this.scene.add(horizonLine);

    // Cincin lantai radius target (11.5 m) & garis arah kompas di lantai
    const ringGeo = new THREE.RingGeometry(11.42, 11.58, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    // Garis arah lantai menuju 0°, 90°, 180°, 270°
    const spokeAngles = [
      { deg: 0, color: 0x06b6d4 },
      { deg: 90, color: 0xf59e0b },
      { deg: 180, color: 0xf43f5e },
      { deg: 270, color: 0x10b981 },
    ];
    for (const s of spokeAngles) {
      const rad = THREE.MathUtils.degToRad(s.deg);
      const pts = [
        new THREE.Vector3(Math.sin(rad) * 1.8, 0.025, -Math.cos(rad) * 1.8),
        new THREE.Vector3(Math.sin(rad) * 15.2, 0.025, -Math.cos(rad) * 15.2),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.5 });
      this.scene.add(new THREE.Line(lineGeo, lineMat));
    }

    // Papan penanda sudut di sekeliling ruangan
    const signConfigs = [
      { deg: 0, title: '0°', sub: 'DEPAN', color: '#06b6d4', dist: 15.65 },
      { deg: 45, title: '45°', sub: '', color: '#64748b', dist: 14.8 },
      { deg: 90, title: '90°', sub: 'KANAN (FLICK)', color: '#f59e0b', dist: 15.65 },
      { deg: 135, title: '135°', sub: '', color: '#64748b', dist: 14.8 },
      { deg: 180, title: '180°', sub: 'BELAKANG', color: '#f43f5e', dist: 15.65 },
      { deg: 225, title: '225°', sub: '', color: '#64748b', dist: 14.8 },
      { deg: 270, title: '270°', sub: 'KIRI (-90°)', color: '#10b981', dist: 15.65 },
      { deg: 315, title: '315°', sub: '', color: '#64748b', dist: 14.8 },
    ];

    for (const sc of signConfigs) {
      const rad = THREE.MathUtils.degToRad(sc.deg);
      const sign = createSignMesh(sc.title, sc.sub, sc.color);
      sign.position.set(Math.sin(rad) * sc.dist, 4.35, -Math.cos(rad) * sc.dist);
      sign.lookAt(0, 4.35, 0);
      this.scene.add(sign);
    }

    // Bola target merah & biru (depan 0°, samping 90°/-90°, belakang 180°, & diagonal)
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.15,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.15,
    });
    const stemMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.4,
    });

    const targetSpecs = [
      // Depan (0°) — bola bullseye tepat di 0° eye-level
      { deg: 0, y: 1.7, r: 0.46, color: 'red', bob: false },
      { deg: -11, y: 2.25, r: 0.36, color: 'blue', bob: true },
      { deg: 11, y: 1.35, r: 0.36, color: 'blue', bob: true },
      { deg: -23, y: 1.75, r: 0.34, color: 'red', bob: true },
      { deg: 23, y: 2.15, r: 0.34, color: 'red', bob: true },

      // Samping Kanan (90°) — bullseye tepat di 90° untuk "Flick 90°"
      { deg: 90, y: 1.7, r: 0.48, color: 'red', bob: false },
      { deg: 77, y: 2.2, r: 0.36, color: 'blue', bob: true },
      { deg: 103, y: 1.4, r: 0.36, color: 'blue', bob: true },

      // Samping Kiri (-90° / 270°) — bullseye tepat di 270°
      { deg: 270, y: 1.7, r: 0.48, color: 'blue', bob: false },
      { deg: 257, y: 2.2, r: 0.36, color: 'red', bob: true },
      { deg: 283, y: 1.4, r: 0.36, color: 'red', bob: true },

      // Belakang (180°) — bullseye tepat di 180° untuk "180° Check"
      { deg: 180, y: 1.7, r: 0.5, color: 'red', bob: false },
      { deg: 167, y: 2.15, r: 0.36, color: 'blue', bob: true },
      { deg: 193, y: 1.45, r: 0.36, color: 'blue', bob: true },

      // Diagonal (45°, 135°, 225°, 315°) agar terasa penuh saat muter 360°
      { deg: 45, y: 1.85, r: 0.38, color: 'blue', bob: true },
      { deg: 135, y: 1.75, r: 0.38, color: 'red', bob: true },
      { deg: 225, y: 1.85, r: 0.38, color: 'blue', bob: true },
      { deg: 315, y: 1.75, r: 0.38, color: 'red', bob: true },
    ];

    const targetRadius = 11.5;
    targetSpecs.forEach((spec, idx) => {
      const rad = THREE.MathUtils.degToRad(spec.deg);
      const x = Math.sin(rad) * targetRadius;
      const z = -Math.cos(rad) * targetRadius;

      const geo = new THREE.SphereGeometry(spec.r, 24, 24);
      const mesh = new THREE.Mesh(geo, spec.color === 'red' ? redMat : blueMat);
      mesh.position.set(x, spec.y, z);
      this.scene.add(mesh);

      // Tiang tipis ke lantai agar persepsi kedalaman kuat
      const stemGeo = new THREE.CylinderGeometry(0.025, 0.025, spec.y - spec.r, 8);
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(x, (spec.y - spec.r) / 2, z);
      this.scene.add(stem);

      // Cincin kecil di dasar tiang
      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.3, 20),
        new THREE.MeshBasicMaterial({
          color: spec.color === 'red' ? 0xef4444 : 0x3b82f6,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        }),
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.set(x, 0.03, z);
      this.scene.add(baseRing);

      this.targets.push({
        mesh,
        baseY: spec.y,
        phase: idx * 0.85,
        radius: spec.r,
        bob: spec.bob,
      });
    });
  }

  _bindEvents() {
    // Profile selectors
    this.el.selectA?.addEventListener('change', (e) => {
      store.setArenaSelection('left', e.target.value);
    });
    this.el.selectB?.addEventListener('change', (e) => {
      store.setArenaSelection('right', e.target.value);
    });

    // Split layout toggles
    this.el.splitVertBtn?.addEventListener('click', () => store.setArenaSplit('vertical'));
    this.el.splitHorizBtn?.addEventListener('click', () => store.setArenaSplit('horizontal'));

    // Sub-mode switcher
    this.el.modeSimBtn?.addEventListener('click', () => this.setSubMode('sim'));
    this.el.modeLiveBtn?.addEventListener('click', () => this.setSubMode('live'));

    // Simulation slider
    this.el.slider?.addEventListener('input', (e) => {
      this.anim = null;
      this.simCm = parseFloat(e.target.value) || 0;
      this._updateSimReadout();
    });

    // Direction toggles
    this.el.dirRightBtn?.addEventListener('click', () => {
      this.direction = 1;
      this._updateControlButtons();
    });
    this.el.dirLeftBtn?.addEventListener('click', () => {
      this.direction = -1;
      this._updateControlButtons();
    });

    // Reference player for 90° & 180° presets
    this.el.refABtn?.addEventListener('click', () => {
      this.refSlot = 'a';
      this._updateRefUI();
    });
    this.el.refBBtn?.addEventListener('click', () => {
      this.refSlot = 'b';
      this._updateRefUI();
    });

    // Instant preset buttons
    this.el.btn10cm?.addEventListener('click', () => {
      this._animateSimTo(10, 680);
    });
    this.el.btnFlick90?.addEventListener('click', () => {
      const refProfile = this._getRefProfile();
      const targetCm = calcCmForDegrees(90, refProfile.cm360);
      this._animateSimTo(targetCm, 750);
    });
    this.el.btnCheck180?.addEventListener('click', () => {
      const refProfile = this._getRefProfile();
      const targetCm = calcCmForDegrees(180, refProfile.cm360);
      this._animateSimTo(targetCm, 900);
    });
    this.el.btnReset?.addEventListener('click', () => {
      this._animateSimTo(0, 420);
    });

    // Live Pointer Lock triggers
    const requestLock = () => {
      if (this.mode !== 'live' || !this.webglReady) return;
      if (document.pointerLockElement === this.el.canvas) return;
      try {
        const res = this.el.canvas.requestPointerLock?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Browser menolak jika belum ada gesture valid — aman diabaikan
          });
        }
      } catch {
        // Fallback aman
      }
    };

    this.el.canvas?.addEventListener('click', () => {
      if (this.mode === 'live') {
        requestLock();
      }
    });
    this.el.liveEnterBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      requestLock();
    });
    this.el.liveResetBtn?.addEventListener('click', () => {
      this.resetLiveCameras();
    });

    // Physical mouse DPI for true-to-life Pointer Lock
    this.el.liveDpiInput?.addEventListener('change', (e) => {
      store.setPhysicalMouseDpi(e.target.value);
    });
    this.el.liveDpiPresets?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dpi = Number(btn.getAttribute('data-physical-dpi'));
        if (dpi > 0) store.setPhysicalMouseDpi(dpi);
      });
    });

    // Pointer Lock lifecycle
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.el.canvas;
      this.isLocked = locked;
      if (locked) {
        this.ignoreNextMouseMove = true;
      }
      this._updateLiveOverlay();
    });

    document.addEventListener('pointerlockerror', () => {
      this.isLocked = false;
      this._updateLiveOverlay();
    });

    // Mouse move during Pointer Lock
    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked || this.mode !== 'live' || !this.isActiveTab) return;
      if (this.ignoreNextMouseMove) {
        this.ignoreNextMouseMove = false;
        return;
      }

      const mx = e.movementX || 0;
      const my = e.movementY || 0;
      // Abaikan lonjakan spike pointer lock anomali browser
      if (Math.abs(mx) > 400 || Math.abs(my) > 400) return;

      const { profileA, profileB } = this._getSelectedProfiles();
      const physicalDpi = store.state.physicalMouseDpi || 800;

      const dxCm = (mx / physicalDpi) * 2.54;
      const dyCm = (my / physicalDpi) * 2.54;

      this.liveYawA += calcDegreesForCm(dxCm, profileA.cm360);
      this.livePitchA = clamp(this.livePitchA - calcDegreesForCm(dyCm, profileA.cm360), -82, 82);

      this.liveYawB += calcDegreesForCm(dxCm, profileB.cm360);
      this.livePitchB = clamp(this.livePitchB - calcDegreesForCm(dyCm, profileB.cm360), -82, 82);
    });

    // Tombol R untuk reset posisi kamera saat Live Pointer Lock
    document.addEventListener('keydown', (e) => {
      if (this.mode === 'live' && this.isActiveTab && (e.key === 'r' || e.key === 'R')) {
        if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
          return;
        }
        this.resetLiveCameras();
      }
    });
  }

  _getSelectedProfiles() {
    const profileA = store.getProfileById(store.state.arenaLeftId);
    const profileB = store.getProfileById(store.state.arenaRightId);
    return { profileA, profileB };
  }

  _getRefProfile() {
    const { profileA, profileB } = this._getSelectedProfiles();
    return this.refSlot === 'a' ? profileA : profileB;
  }

  _animateSimTo(targetCm, durationMs = 700) {
    const fromCm = this.simCm;
    // Jika target sama dengan posisi saat ini dan bukan 0, ulang dari 0 supaya gerakannya kelihatan jelas!
    const effectiveFrom = Math.abs(fromCm - targetCm) < 0.05 && targetCm > 0 ? 0 : fromCm;
    this.anim = {
      fromCm: effectiveFrom,
      toCm: targetCm,
      startTime: performance.now(),
      duration: durationMs,
    };
  }

  resetLiveCameras() {
    this.liveYawA = 0;
    this.livePitchA = 0;
    this.liveYawB = 0;
    this.livePitchB = 0;
  }

  setSubMode(mode) {
    if (mode !== 'sim' && mode !== 'live') return;
    if (this.mode === mode) return;
    this.mode = mode;

    if (mode === 'sim' && document.pointerLockElement === this.el.canvas) {
      document.exitPointerLock?.();
    }
    this._updateSubModeUI();
  }

  setActive(active) {
    this.isActiveTab = active;
    if (!active && document.pointerLockElement === this.el.canvas) {
      document.exitPointerLock?.();
    }
    if (active) {
      this._handleResize();
      this.startLoop();
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  syncWithStore(state, computedProfiles) {
    // Populate dropdown pilihan profil Viewport A & B
    const populateSelect = (selectEl, selectedId) => {
      if (!selectEl) return;
      selectEl.innerHTML = computedProfiles
        .map(
          (p) =>
            `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${this._escapeHtml(p.name)} (${formatCm(p.cm360)} cm/360°)</option>`,
        )
        .join('');
    };

    populateSelect(this.el.selectA, state.arenaLeftId);
    populateSelect(this.el.selectB, state.arenaRightId);

    // Update physical DPI input
    if (this.el.liveDpiInput && document.activeElement !== this.el.liveDpiInput) {
      this.el.liveDpiInput.value = String(state.physicalMouseDpi);
    }
    this.el.liveDpiPresets?.forEach((btn) => {
      const dpi = Number(btn.getAttribute('data-physical-dpi'));
      const active = dpi === state.physicalMouseDpi;
      btn.classList.toggle('bg-cyan-500/20', active);
      btn.classList.toggle('border-cyan-400/60', active);
      btn.classList.toggle('text-cyan-300', active);
      btn.classList.toggle('bg-slate-900', !active);
      btn.classList.toggle('border-slate-700', !active);
      btn.classList.toggle('text-slate-400', !active);
    });

    this._updateSplitLayoutUI(state.arenaSplit);
    this._updateSubModeUI();
    this._updateControlButtons();
    this._updateRefUI();
    this._updateHudStatic();
    this._updateCompareSummary();
    this._handleResize();
  }

  _updateSplitLayoutUI(splitMode) {
    const isVert = splitMode === 'vertical';

    if (this.el.splitVertBtn && this.el.splitHorizBtn) {
      this.el.splitVertBtn.classList.toggle('bg-cyan-500/20', isVert);
      this.el.splitVertBtn.classList.toggle('text-cyan-300', isVert);
      this.el.splitVertBtn.classList.toggle('border-cyan-500/40', isVert);
      this.el.splitVertBtn.classList.toggle('text-slate-400', !isVert);
      this.el.splitVertBtn.classList.toggle('border-transparent', !isVert);

      this.el.splitHorizBtn.classList.toggle('bg-cyan-500/20', !isVert);
      this.el.splitHorizBtn.classList.toggle('text-cyan-300', !isVert);
      this.el.splitHorizBtn.classList.toggle('border-cyan-500/40', !isVert);
      this.el.splitHorizBtn.classList.toggle('text-slate-400', isVert);
      this.el.splitHorizBtn.classList.toggle('border-transparent', isVert);
    }

    // Tinggi kanvas lebih lega terutama saat mode Atas / Bawah agar HUD tidak mendekati crosshair
    if (this.el.viewportWrapper) {
      this.el.viewportWrapper.classList.toggle('h-[560px]', !isVert);
      this.el.viewportWrapper.classList.toggle('sm:h-[620px]', !isVert);
      this.el.viewportWrapper.classList.toggle('h-[420px]', isVert);
      this.el.viewportWrapper.classList.toggle('sm:h-[500px]', isVert);
      this.el.viewportWrapper.classList.toggle('xl:h-[560px]', isVert);
    }

    // Posisi HUD Pane A & B mengikuti split vertical vs horizontal
    if (this.el.paneA && this.el.paneB && this.el.divider) {
      if (isVert) {
        this.el.paneA.className = 'absolute top-0 left-0 w-1/2 h-full pointer-events-none';
        this.el.paneB.className = 'absolute top-0 right-0 w-1/2 h-full pointer-events-none';
        this.el.divider.className =
          'absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-slate-700/90 pointer-events-none z-20 shadow-[0_0_12px_rgba(15,23,42,0.9)]';
      } else {
        this.el.paneA.className = 'absolute top-0 left-0 w-full h-1/2 pointer-events-none';
        this.el.paneB.className = 'absolute bottom-0 left-0 w-full h-1/2 pointer-events-none';
        this.el.divider.className =
          'absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-slate-700/90 pointer-events-none z-20 shadow-[0_0_12px_rgba(15,23,42,0.9)]';
      }
    }
  }

  _updateSubModeUI() {
    const isSim = this.mode === 'sim';

    if (this.el.modeSimBtn && this.el.modeLiveBtn) {
      this.el.modeSimBtn.classList.toggle('bg-cyan-500', isSim);
      this.el.modeSimBtn.classList.toggle('text-slate-950', isSim);
      this.el.modeSimBtn.classList.toggle('font-semibold', isSim);
      this.el.modeSimBtn.classList.toggle('text-slate-300', !isSim);

      this.el.modeLiveBtn.classList.toggle('bg-rose-500', !isSim);
      this.el.modeLiveBtn.classList.toggle('text-white', !isSim);
      this.el.modeLiveBtn.classList.toggle('font-semibold', !isSim);
      this.el.modeLiveBtn.classList.toggle('text-slate-300', isSim);
    }

    this.el.simControls?.classList.toggle('hidden', !isSim);
    this.el.liveControls?.classList.toggle('hidden', isSim);
    this._updateLiveOverlay();
  }

  _updateLiveOverlay() {
    const showPrompt = this.mode === 'live' && !this.isLocked;
    const showBanner = this.mode === 'live' && this.isLocked;
    this.el.liveOverlay?.classList.toggle('hidden', !showPrompt);
    this.el.liveActiveBanner?.classList.toggle('hidden', !showBanner);
    if (this.el.canvas) {
      this.el.canvas.style.cursor = this.mode === 'live' ? 'crosshair' : 'default';
    }
  }

  _updateControlButtons() {
    const isRight = this.direction === 1;
    if (this.el.dirRightBtn && this.el.dirLeftBtn) {
      this.el.dirRightBtn.classList.toggle('bg-slate-700', isRight);
      this.el.dirRightBtn.classList.toggle('text-white', isRight);
      this.el.dirRightBtn.classList.toggle('text-slate-400', !isRight);

      this.el.dirLeftBtn.classList.toggle('bg-slate-700', !isRight);
      this.el.dirLeftBtn.classList.toggle('text-white', !isRight);
      this.el.dirLeftBtn.classList.toggle('text-slate-400', isRight);
    }
  }

  _updateRefUI() {
    const { profileA, profileB } = this._getSelectedProfiles();
    const isA = this.refSlot === 'a';

    if (this.el.refABtn && this.el.refBBtn) {
      this.el.refABtn.textContent = profileA.name;
      this.el.refBBtn.textContent = profileB.name;

      this.el.refABtn.classList.toggle('bg-slate-700', isA);
      this.el.refABtn.classList.toggle('text-white', isA);
      this.el.refABtn.classList.toggle('text-slate-400', !isA);

      this.el.refBBtn.classList.toggle('bg-slate-700', !isA);
      this.el.refBBtn.classList.toggle('text-white', !isA);
      this.el.refBBtn.classList.toggle('text-slate-400', isA);
    }

    const ref = isA ? profileA : profileB;
    if (this.el.refHint) {
      this.el.refHint.textContent = `Flick 90° = ${formatCm(ref.cm90)} cm • 180° = ${formatCm(ref.cm180)} cm`;
    }
  }

  _updateHudStatic() {
    const { profileA, profileB } = this._getSelectedProfiles();

    if (this.el.hudAccentA) this.el.hudAccentA.style.backgroundColor = profileA.color;
    if (this.el.hudNameA) this.el.hudNameA.textContent = profileA.name;
    if (this.el.hudGameA) this.el.hudGameA.textContent = profileA.gameInfo.shortName;
    if (this.el.hudCmA) this.el.hudCmA.textContent = `${formatCm(profileA.cm360)} cm/360°`;
    if (this.el.hudDegA) this.el.hudDegA.style.color = profileA.color;
    if (this.el.crosshairA) this.el.crosshairA.style.setProperty('--ch-color', profileA.color);

    if (this.el.hudAccentB) this.el.hudAccentB.style.backgroundColor = profileB.color;
    if (this.el.hudNameB) this.el.hudNameB.textContent = profileB.name;
    if (this.el.hudGameB) this.el.hudGameB.textContent = profileB.gameInfo.shortName;
    if (this.el.hudCmB) this.el.hudCmB.textContent = `${formatCm(profileB.cm360)} cm/360°`;
    if (this.el.hudDegB) this.el.hudDegB.style.color = profileB.color;
    if (this.el.crosshairB) this.el.crosshairB.style.setProperty('--ch-color', profileB.color);
  }

  _updateCompareSummary() {
    if (!this.el.compareSummary) return;
    const { profileA, profileB } = this._getSelectedProfiles();
    if (Math.abs(profileA.cm360 - profileB.cm360) < 0.05) {
      this.el.compareSummary.innerHTML = `<span class="text-slate-300">Sensitivitas fisik <strong class="text-white">sama persis</strong> (${formatCm(profileA.cm360)} cm/360°)!</span>`;
      return;
    }
    const faster = profileA.cm360 < profileB.cm360 ? profileA : profileB;
    const slower = profileA.cm360 < profileB.cm360 ? profileB : profileA;
    const ratio = slower.cm360 / faster.cm360;
    this.el.compareSummary.innerHTML = `
      <span class="inline-block w-2 h-2 rounded-full mr-1.5" style="background:${faster.color}"></span>
      <strong class="text-white">${this._escapeHtml(faster.name)}</strong>
      <span class="text-slate-400">muter</span>
      <strong class="text-cyan-300 font-mono">${ratio.toFixed(2)}× lebih cepat</strong>
      <span class="text-slate-400">dari</span>
      <span class="inline-block w-2 h-2 rounded-full mx-1" style="background:${slower.color}"></span>
      <strong class="text-white">${this._escapeHtml(slower.name)}</strong>
    `;
  }

  _updateSimReadout() {
    if (this.el.sliderReadout) {
      const sign = this.simCm > 0 ? (this.direction > 0 ? '+' : '-') : '';
      this.el.sliderReadout.textContent = `${sign}${this.simCm.toFixed(1)} cm`;
    }
    if (this.el.slider) {
      this.el.slider.value = String(clamp(this.simCm, 0, 40));
    }
  }

  _handleResize() {
    if (!this.renderer || !this.el.viewportWrapper) return;
    const rect = this.el.viewportWrapper.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    this.renderer.setSize(width, height, false);
  }

  _isCameraAimingAtTarget(camera) {
    camera.getWorldDirection(this._tmpDir);
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      this._tmpToTarget.subVectors(t.mesh.position, camera.position);
      const dist = this._tmpToTarget.length();
      if (dist <= 0.01) continue;
      this._tmpToTarget.divideScalar(dist);
      const dot = this._tmpDir.dot(this._tmpToTarget);
      const cosThreshold = Math.cos(Math.atan2(t.radius * 1.05, dist));
      if (dot >= cosThreshold) return true;
    }
    return false;
  }

  startLoop() {
    if (this.rafId !== null || !this.webglReady) return;
    const tick = (now) => {
      if (!this.isActiveTab) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
      this._renderFrame(now);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _renderFrame(now) {
    // 1. Update animasi preset simulasi bila aktif
    if (this.mode === 'sim' && this.anim) {
      const elapsed = now - this.anim.startTime;
      const t = clamp(elapsed / this.anim.duration, 0, 1);
      const eased = easeOutCubic(t);
      this.simCm = this.anim.fromCm + (this.anim.toCm - this.anim.fromCm) * eased;
      this._updateSimReadout();
      if (t >= 1) {
        this.simCm = this.anim.toCm;
        this.anim = null;
        this._updateSimReadout();
      }
    }

    // 2. Gerakan melayang halus pada bola target sekunder
    const sec = (now - this.clockStart) * 0.001;
    for (let i = 0; i < this.targets.length; i++) {
      const target = this.targets[i];
      if (target.bob) {
        target.mesh.position.y = target.baseY + Math.sin(sec * 1.8 + target.phase) * 0.09;
      }
    }

    // 3. Hitung sudut rotasi kedua kamera
    const { profileA, profileB } = this._getSelectedProfiles();
    let yawDegA = 0;
    let pitchDegA = 0;
    let yawDegB = 0;
    let pitchDegB = 0;

    if (this.mode === 'sim') {
      const signedCm = this.simCm * this.direction;
      yawDegA = calcDegreesForCm(signedCm, profileA.cm360);
      yawDegB = calcDegreesForCm(signedCm, profileB.cm360);
    } else {
      yawDegA = this.liveYawA;
      pitchDegA = this.livePitchA;
      yawDegB = this.liveYawB;
      pitchDegB = this.livePitchB;
    }

    // Di Three.js, belok kanan (+deg FPS) = rotasi sumbu Y negatif
    this.camA.rotation.set(
      THREE.MathUtils.degToRad(pitchDegA),
      -THREE.MathUtils.degToRad(yawDegA),
      0,
      'YXZ',
    );
    this.camB.rotation.set(
      THREE.MathUtils.degToRad(pitchDegB),
      -THREE.MathUtils.degToRad(yawDegB),
      0,
      'YXZ',
    );

    // 4. Update HUD sudut rotasi & indikator target lock crosshair
    this._updateDynamicHud(yawDegA, yawDegB);
    this.el.crosshairA?.classList.toggle('is-locked-target', this._isCameraAimingAtTarget(this.camA));
    this.el.crosshairB?.classList.toggle('is-locked-target', this._isCameraAimingAtTarget(this.camB));

    // 5. Render Split-Screen dengan setScissor() & setViewport()
    const width = this.el.canvas.clientWidth;
    const height = this.el.canvas.clientHeight;
    if (width <= 0 || height <= 0) return;
    if (this._lastRenderW !== width || this._lastRenderH !== height) {
      this._lastRenderW = width;
      this._lastRenderH = height;
      this.renderer.setSize(width, height, false);
    }

    this.renderer.setScissorTest(true);
    const isVertical = store.state.arenaSplit === 'vertical';

    if (isVertical) {
      const halfW = Math.floor(width / 2);
      const rightW = width - halfW;

      // Viewport A (Kiri)
      this.camA.aspect = halfW / height;
      this.camA.updateProjectionMatrix();
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.scene, this.camA);

      // Viewport B (Kanan)
      this.camB.aspect = rightW / height;
      this.camB.updateProjectionMatrix();
      this.renderer.setViewport(halfW, 0, rightW, height);
      this.renderer.setScissor(halfW, 0, rightW, height);
      this.renderer.render(this.scene, this.camB);
    } else {
      const halfH = Math.floor(height / 2);
      const topH = height - halfH;

      // Viewport A (Atas — koordinat y WebGL dimulai dari bawah!)
      this.camA.aspect = width / topH;
      this.camA.updateProjectionMatrix();
      this.renderer.setViewport(0, halfH, width, topH);
      this.renderer.setScissor(0, halfH, width, topH);
      this.renderer.render(this.scene, this.camA);

      // Viewport B (Bawah)
      this.camB.aspect = width / halfH;
      this.camB.updateProjectionMatrix();
      this.renderer.setViewport(0, 0, width, halfH);
      this.renderer.setScissor(0, 0, width, halfH);
      this.renderer.render(this.scene, this.camB);
    }
  }

  _updateDynamicHud(yawA, yawB) {
    const formatLiveAngle = (deg) => {
      const sign = deg > 0.05 ? '+' : deg < -0.05 ? '-' : '';
      return `${sign}${formatDeg(Math.abs(deg), 1)}°`;
    };
    const formatExtra = (deg) => {
      const heading = Math.round(normalizeAngle360(deg));
      const turns = Math.abs(deg) / 360;
      if (turns >= 1) {
        return `${formatTurns(turns)}× putaran • arah ${heading}°`;
      }
      return `arah ${heading}°`;
    };

    if (this.el.hudDegA) this.el.hudDegA.textContent = formatLiveAngle(yawA);
    if (this.el.hudExtraA) this.el.hudExtraA.textContent = formatExtra(yawA);
    if (this.el.hudDegB) this.el.hudDegB.textContent = formatLiveAngle(yawB);
    if (this.el.hudExtraB) this.el.hudExtraB.textContent = formatExtra(yawB);
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
