/**
 * Pergeseran (PE-Lab) — Tab 1: 3D Arena (Split-Screen Three.js — Dual Theme: Light Studio & Discord Dark)
 * 1 Scene + 2 Camera dengan renderer.setScissor() yang mendukung perpindahan tema live tanpa reload.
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
import { getReadableAccent, themeManager } from './theme.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Tekstur lantai grid (Light Studio #F5F5F6/#ECECEF atau Discord Dark #222327/#292B30).
 */
function createFloorTexture(isDark) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const half = size / 2;
  ctx.fillStyle = isDark ? '#202125' : '#f5f5f6';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = isDark ? '#27292e' : '#ececef';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);

  ctx.strokeStyle = isDark ? '#35373d' : '#d4d4d8';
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

  ctx.strokeStyle = isDark ? '#43464e' : '#c4c4cc';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, size, size);

  ctx.fillStyle = isDark ? 'rgba(242, 243, 245, 0.22)' : 'rgba(24, 24, 27, 0.25)';
  ctx.fillRect(half - 4, half - 4, 8, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tekstur dinding grid (Light Studio atau Discord Dark).
 */
function createWallTexture(isDark) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isDark ? '#222327' : '#f4f4f5';
  ctx.fillRect(0, 0, size, size);

  const cell = size / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = isDark ? '#292b30' : '#ededf0';
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  ctx.strokeStyle = isDark ? '#36383f' : '#d4d4d8';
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

  ctx.strokeStyle = isDark ? '#44474f' : '#c8c8cf';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gambar tekstur papan penanda sudut (mendukung Light & Discord Dark).
 */
function createSignTexture(title, subtitle, accentHex, isDark) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isDark ? 'rgba(30, 31, 34, 0.96)' : 'rgba(255, 255, 255, 0.96)';
  ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.strokeStyle = isDark ? '#3e4149' : '#d4d4d8';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.fillStyle = accentHex;
  ctx.fillRect(6, 6, canvas.width - 12, 14);

  ctx.fillStyle = isDark ? '#f2f3f5' : '#18181b';
  ctx.font = '800 72px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, subtitle ? 76 : 98);

  if (subtitle) {
    ctx.fillStyle = getReadableAccent(accentHex, isDark);
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 138);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Arena3DController {
  constructor(onToast) {
    this.onToast = onToast || (() => {});
    this.el = {
      viewportWrapper: document.getElementById('arena-viewport-wrapper'),
      canvas: document.getElementById('arena-canvas'),
      webglFallback: document.getElementById('arena-webgl-fallback'),
      divider: document.getElementById('arena-divider'),
      paneA: document.getElementById('arena-pane-a'),
      paneB: document.getElementById('arena-pane-b'),

      hudAccentA: document.getElementById('hud-accent-a'),
      hudNameA: document.getElementById('hud-name-a'),
      hudGameA: document.getElementById('hud-game-a'),
      hudCmA: document.getElementById('hud-cm-a'),
      hudDegA: document.getElementById('hud-deg-a'),
      hudExtraA: document.getElementById('hud-extra-a'),
      crosshairA: document.getElementById('crosshair-a'),

      hudAccentB: document.getElementById('hud-accent-b'),
      hudNameB: document.getElementById('hud-name-b'),
      hudGameB: document.getElementById('hud-game-b'),
      hudCmB: document.getElementById('hud-cm-b'),
      hudDegB: document.getElementById('hud-deg-b'),
      hudExtraB: document.getElementById('hud-extra-b'),
      crosshairB: document.getElementById('crosshair-b'),

      selectA: document.getElementById('arena-select-a'),
      selectB: document.getElementById('arena-select-b'),
      splitVertBtn: document.getElementById('arena-split-vertical'),
      splitHorizBtn: document.getElementById('arena-split-horizontal'),

      modeSimBtn: document.getElementById('arena-mode-sim'),
      modeLiveBtn: document.getElementById('arena-mode-live'),
      simControls: document.getElementById('arena-sim-controls'),
      liveControls: document.getElementById('arena-live-controls'),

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

      liveOverlay: document.getElementById('arena-live-overlay'),
      liveActiveBanner: document.getElementById('arena-live-active-banner'),
      liveEnterBtn: document.getElementById('arena-live-enter-btn'),
      liveResetBtn: document.getElementById('arena-live-reset-btn'),
      speedScaleBtns: document.querySelectorAll('[data-pointer-speed]'),
      simDragHint: document.getElementById('arena-sim-drag-hint'),
      fullscreenBtn: document.getElementById('arena-fullscreen-btn'),
      fullscreenBtnLabel: document.getElementById('arena-fullscreen-label'),
      fsCornerBtn: document.getElementById('arena-fs-corner-btn'),
      fsCornerLabel: document.getElementById('arena-fs-corner-label'),

      compareSummary: document.getElementById('arena-compare-summary'),
    };

    this.isFullscreen = false;

    // Default langsung ke Live Pointer Lock karena paling terasa & intuitif!
    this.mode = 'live';
    this.direction = 1;
    this.refSlot = 'b';

    this.simCm = 0;
    this.anim = null;
    this.isScrubDragging = false;
    this.scrubStartX = 0;
    this.scrubStartSignedCm = 0;

    this.isLocked = false;
    this.ignoreNextMouseMove = false;
    this.liveYawA = 0;
    this.livePitchA = 0;
    this.liveYawB = 0;
    this.livePitchB = 0;

    this.isActiveTab = true;
    this.rafId = null;
    this.clockStart = performance.now();

    this.webglReady = false;
    this.renderer = null;
    this.scene = null;
    this.camA = null;
    this.camB = null;
    this.targets = [];
    this.signEntries = [];
    this._tmpDir = new THREE.Vector3();
    this._tmpToTarget = new THREE.Vector3();

    this._initThree();
    this._bindEvents();
    themeManager.subscribe((_theme, isDark) => this.applyTheme(isDark));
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

      this.scene = new THREE.Scene();

      this.camA = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
      this.camB = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
      this.camA.position.set(0, 1.7, 0);
      this.camB.position.set(0, 1.7, 0);
      this.camA.rotation.order = 'YXZ';
      this.camB.rotation.order = 'YXZ';

      this._buildArenaEnvironment();
      // Set webglReady SEBELUM applyTheme agar Dark Mode langsung aktif sejak frame pertama!
      this.webglReady = true;
      this.applyTheme(themeManager.isDark());
      this._handleResize();

      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObserver = new ResizeObserver(() => this._handleResize());
        this._resizeObserver.observe(this.el.viewportWrapper);
      } else {
        window.addEventListener('resize', () => this._handleResize());
      }
    } catch (err) {
      console.error('Gagal menginisialisasi WebGL Three.js:', err);
      this.webglReady = false;
      if (this.el.webglFallback) {
        this.el.webglFallback.classList.remove('hidden');
      }
    }
  }

  _buildArenaEnvironment() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xd4d4d8, 0.7);
    this.hemiLight.position.set(0, 14, 0);
    this.scene.add(this.hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.88);
    dirLight.position.set(8, 16, 10);
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xfef3c7, 0.22);
    fillLight.position.set(-10, 8, -8);
    this.scene.add(fillLight);

    const roomSize = 32;
    const wallHeight = 10;
    const half = roomSize / 2;

    const maxAniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    // Pre-cache tekstur Light & Discord Dark agar perpindahan tema 0ms lag!
    this.textures = {
      floorLight: createFloorTexture(false),
      floorDark: createFloorTexture(true),
      wallLight: createWallTexture(false),
      wallDark: createWallTexture(true),
    };
    Object.values(this.textures).forEach((t) => {
      t.anisotropy = maxAniso;
    });

    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floorLight,
      roughness: 0.9,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    this.ceilMat = new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.95,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomSize, roomSize), this.ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = wallHeight;
    this.scene.add(ceiling);

    this.wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.wallLight,
      roughness: 0.88,
      metalness: 0.04,
    });

    const wallGeo = new THREE.PlaneGeometry(roomSize, wallHeight);
    const walls = [
      { pos: [0, wallHeight / 2, -half], rotY: 0 },
      { pos: [half, wallHeight / 2, 0], rotY: -Math.PI / 2 },
      { pos: [0, wallHeight / 2, half], rotY: Math.PI },
      { pos: [-half, wallHeight / 2, 0], rotY: Math.PI / 2 },
    ];

    for (const w of walls) {
      const mesh = new THREE.Mesh(wallGeo, this.wallMat);
      mesh.position.set(...w.pos);
      mesh.rotation.y = w.rotY;
      this.scene.add(mesh);
    }

    const horizonGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(roomSize - 0.1, 0.02, roomSize - 0.1));
    this.horizonMat = new THREE.LineBasicMaterial({
      color: 0x71717a,
      transparent: true,
      opacity: 0.45,
    });
    const horizonLine = new THREE.LineSegments(horizonGeo, this.horizonMat);
    horizonLine.position.y = 1.7;
    this.scene.add(horizonLine);

    const ringGeo = new THREE.RingGeometry(11.42, 11.58, 72);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xa1a1aa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5,
    });
    const ring = new THREE.Mesh(ringGeo, this.ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    const spokeAngles = [
      { deg: 0, color: 0xea580c },
      { deg: 90, color: 0xd97706 },
      { deg: 180, color: 0xe11d48 },
      { deg: 270, color: 0x059669 },
    ];
    for (const s of spokeAngles) {
      const rad = THREE.MathUtils.degToRad(s.deg);
      const pts = [
        new THREE.Vector3(Math.sin(rad) * 1.8, 0.025, -Math.cos(rad) * 1.8),
        new THREE.Vector3(Math.sin(rad) * 15.2, 0.025, -Math.cos(rad) * 15.2),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.55 });
      this.scene.add(new THREE.Line(lineGeo, lineMat));
    }

    const signConfigs = [
      { deg: 0, title: '0°', sub: 'DEPAN', color: '#ea580c', dist: 15.65 },
      { deg: 45, title: '45°', sub: '', color: '#71717a', dist: 14.8 },
      { deg: 90, title: '90°', sub: 'KANAN (FLICK)', color: '#d97706', dist: 15.65 },
      { deg: 135, title: '135°', sub: '', color: '#71717a', dist: 14.8 },
      { deg: 180, title: '180°', sub: 'BELAKANG', color: '#e11d48', dist: 15.65 },
      { deg: 225, title: '225°', sub: '', color: '#71717a', dist: 14.8 },
      { deg: 270, title: '270°', sub: 'KIRI (-90°)', color: '#059669', dist: 15.65 },
      { deg: 315, title: '315°', sub: '', color: '#71717a', dist: 14.8 },
    ];

    for (const sc of signConfigs) {
      const rad = THREE.MathUtils.degToRad(sc.deg);
      const texLight = createSignTexture(sc.title, sc.sub, sc.color, false);
      const texDark = createSignTexture(sc.title, sc.sub, sc.color, true);
      const mat = new THREE.MeshBasicMaterial({ map: texLight, transparent: true });
      const geo = new THREE.PlaneGeometry(sc.sub ? 3.8 : 2.5, sc.sub ? 1.35 : 0.95);
      const sign = new THREE.Mesh(geo, mat);
      sign.position.set(Math.sin(rad) * sc.dist, 4.35, -Math.cos(rad) * sc.dist);
      sign.lookAt(0, 4.35, 0);
      this.scene.add(sign);
      this.signEntries.push({ mat, texLight, texDark });
    }

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.08,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.08,
    });
    this.stemMat = new THREE.MeshBasicMaterial({
      color: 0xa1a1aa,
      transparent: true,
      opacity: 0.6,
    });

    const targetSpecs = [
      { deg: 0, y: 1.7, r: 0.46, color: 'red', bob: false },
      { deg: -11, y: 2.25, r: 0.36, color: 'blue', bob: true },
      { deg: 11, y: 1.35, r: 0.36, color: 'blue', bob: true },
      { deg: -23, y: 1.75, r: 0.34, color: 'red', bob: true },
      { deg: 23, y: 2.15, r: 0.34, color: 'red', bob: true },

      { deg: 90, y: 1.7, r: 0.48, color: 'red', bob: false },
      { deg: 77, y: 2.2, r: 0.36, color: 'blue', bob: true },
      { deg: 103, y: 1.4, r: 0.36, color: 'blue', bob: true },

      { deg: 270, y: 1.7, r: 0.48, color: 'blue', bob: false },
      { deg: 257, y: 2.2, r: 0.36, color: 'red', bob: true },
      { deg: 283, y: 1.4, r: 0.36, color: 'red', bob: true },

      { deg: 180, y: 1.7, r: 0.5, color: 'red', bob: false },
      { deg: 167, y: 2.15, r: 0.36, color: 'blue', bob: true },
      { deg: 193, y: 1.45, r: 0.36, color: 'blue', bob: true },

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

      const stemGeo = new THREE.CylinderGeometry(0.025, 0.025, spec.y - spec.r, 8);
      const stem = new THREE.Mesh(stemGeo, this.stemMat);
      stem.position.set(x, (spec.y - spec.r) / 2, z);
      this.scene.add(stem);

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.32, 20),
        new THREE.MeshBasicMaterial({
          color: spec.color === 'red' ? 0xe11d48 : 0x2563eb,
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

  /**
   * Ubah seluruh nuansa scene 3D secara live antara Clean Light Studio & Discord Dark Studio.
   */
  applyTheme(isDark) {
    if (this.webglReady && this.scene && this.renderer) {
      const bgHex = isDark ? 0x1a1a1e : 0xf2f3f5;
      this.renderer.setClearColor(bgHex, 1);
      this.scene.background = new THREE.Color(bgHex);
      this.scene.fog = new THREE.Fog(bgHex, isDark ? 20 : 22, isDark ? 44 : 48);

      if (this.floorMat) {
        this.floorMat.map = isDark ? this.textures.floorDark : this.textures.floorLight;
        this.floorMat.needsUpdate = true;
      }
      if (this.wallMat) {
        this.wallMat.map = isDark ? this.textures.wallDark : this.textures.wallLight;
        this.wallMat.needsUpdate = true;
      }
      if (this.ceilMat) {
        this.ceilMat.color.setHex(isDark ? 0x18191c : 0xfafafa);
      }
      if (this.horizonMat) {
        this.horizonMat.color.setHex(isDark ? 0x6d7079 : 0x71717a);
        this.horizonMat.opacity = isDark ? 0.5 : 0.45;
      }
      if (this.ringMat) {
        this.ringMat.color.setHex(isDark ? 0x5c5f68 : 0xa1a1aa);
      }
      if (this.stemMat) {
        this.stemMat.color.setHex(isDark ? 0x5c5f68 : 0xa1a1aa);
      }
      if (this.ambientLight) {
        this.ambientLight.intensity = isDark ? 0.82 : 1.05;
      }
      if (this.hemiLight) {
        this.hemiLight.groundColor.setHex(isDark ? 0x1a1a1e : 0xd4d4d8);
        this.hemiLight.intensity = isDark ? 0.55 : 0.7;
      }

      for (const entry of this.signEntries) {
        entry.mat.map = isDark ? entry.texDark : entry.texLight;
        entry.mat.needsUpdate = true;
      }
    }

    this._updateHudStatic();
  }

  _bindEvents() {
    this.el.selectA?.addEventListener('change', (e) => {
      store.setArenaSelection('left', e.target.value);
    });
    this.el.selectB?.addEventListener('change', (e) => {
      store.setArenaSelection('right', e.target.value);
    });

    this.el.splitVertBtn?.addEventListener('click', () => store.setArenaSplit('vertical'));
    this.el.splitHorizBtn?.addEventListener('click', () => store.setArenaSplit('horizontal'));

    this.el.modeSimBtn?.addEventListener('click', () => this.setSubMode('sim'));
    this.el.modeLiveBtn?.addEventListener('click', () => this.setSubMode('live'));

    this.el.slider?.addEventListener('input', (e) => {
      this.anim = null;
      this.simCm = parseFloat(e.target.value) || 0;
      this._updateSimReadout();
    });

    this.el.dirRightBtn?.addEventListener('click', () => {
      this.direction = 1;
      this._updateControlButtons();
    });
    this.el.dirLeftBtn?.addEventListener('click', () => {
      this.direction = -1;
      this._updateControlButtons();
    });

    this.el.refABtn?.addEventListener('click', () => {
      this.refSlot = 'a';
      this._updateRefUI();
    });
    this.el.refBBtn?.addEventListener('click', () => {
      this.refSlot = 'b';
      this._updateRefUI();
    });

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

    const requestLock = () => {
      if (this.mode !== 'live' || !this.webglReady) return;
      if (document.pointerLockElement === this.el.canvas) return;
      try {
        const res = this.el.canvas.requestPointerLock?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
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
    this.el.liveOverlay?.addEventListener('click', () => {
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

    // Pengaturan kecepatan pointer ringkas (0.5x / 1x / 2x) tanpa bikin bingung istilah DPI
    this.el.speedScaleBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const scale = Number(btn.getAttribute('data-pointer-speed'));
        if (scale > 0) store.setPointerSpeedScale(scale);
      });
    });

    // Drag-to-scrub langsung di atas kanvas saat Mode Simulasi (super intuitif!)
    this.el.canvas?.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'sim' || e.button !== 0) return;
      this.anim = null;
      this.isScrubDragging = true;
      this.scrubStartX = e.clientX;
      this.scrubStartSignedCm = this.simCm * this.direction;
      this.el.canvas.setPointerCapture?.(e.pointerId);
      this.el.canvas.style.cursor = 'grabbing';
    });

    this.el.canvas?.addEventListener('pointermove', (e) => {
      if (!this.isScrubDragging || this.mode !== 'sim') return;
      const dxPx = e.clientX - this.scrubStartX;
      // ~14 px drag = 1 cm simulasi (nyaman untuk menggeser 0–40 cm di layar)
      const nextSigned = clamp(this.scrubStartSignedCm + dxPx / 14, -40, 40);
      if (nextSigned < 0) {
        this.direction = -1;
        this.simCm = Math.abs(nextSigned);
      } else {
        this.direction = 1;
        this.simCm = nextSigned;
      }
      this._updateControlButtons();
      this._updateSimReadout();
    });

    const endScrub = () => {
      if (!this.isScrubDragging) return;
      this.isScrubDragging = false;
      if (this.el.canvas) {
        this.el.canvas.style.cursor = this.mode === 'live' ? 'crosshair' : 'grab';
      }
    };
    this.el.canvas?.addEventListener('pointerup', endScrub);
    this.el.canvas?.addEventListener('pointercancel', endScrub);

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

    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked || this.mode !== 'live' || !this.isActiveTab) return;
      if (this.ignoreNextMouseMove) {
        this.ignoreNextMouseMove = false;
        return;
      }

      const mx = e.movementX || 0;
      const my = e.movementY || 0;
      if (Math.abs(mx) > 400 || Math.abs(my) > 400) return;

      const { profileA, profileB } = this._getSelectedProfiles();
      // Baseline standar 800 counts/inch * skala opsional (rasio A vs B selalu 100% exact!)
      const speedScale = store.state.pointerSpeedScale || 1;
      const dxCm = ((mx * speedScale) / 800) * 2.54;
      const dyCm = ((my * speedScale) / 800) * 2.54;

      this.liveYawA += calcDegreesForCm(dxCm, profileA.cm360);
      this.livePitchA = clamp(this.livePitchA - calcDegreesForCm(dyCm, profileA.cm360), -82, 82);

      this.liveYawB += calcDegreesForCm(dxCm, profileB.cm360);
      this.livePitchB = clamp(this.livePitchB - calcDegreesForCm(dyCm, profileB.cm360), -82, 82);
    });

    // Tombol Fullscreen (Command Dock + tombol sudut di dalam kanvas 3D)
    const toggleFullscreen = async (e) => {
      e?.stopPropagation();
      const target = this.el.viewportWrapper;
      if (!target) return;

      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      try {
        if (fsEl) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
          }
        } else if (target.requestFullscreen) {
          await target.requestFullscreen();
        } else if (target.webkitRequestFullscreen) {
          target.webkitRequestFullscreen();
        } else {
          this.onToast('Browser ini belum mendukung mode Fullscreen.');
        }
      } catch {
        this.onToast('Gagal masuk mode Fullscreen — coba cek izin browser.');
      }
    };

    this.el.fullscreenBtn?.addEventListener('click', toggleFullscreen);
    this.el.fsCornerBtn?.addEventListener('click', toggleFullscreen);

    const onFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      this.isFullscreen = fsEl === this.el.viewportWrapper;
      this._updateFullscreenUI();
      this._handleResize();
      requestAnimationFrame(() => this._handleResize());
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);

    document.addEventListener('keydown', (e) => {
      if (!this.isActiveTab) return;
      if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }
      if (this.mode === 'live' && (e.key === 'r' || e.key === 'R')) {
        this.resetLiveCameras();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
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
    if (!active) {
      if (document.pointerLockElement === this.el.canvas) {
        document.exitPointerLock?.();
      }
      if (document.fullscreenElement === this.el.viewportWrapper) {
        document.exitFullscreen?.().catch?.(() => {});
      }
    }
    if (active) {
      this._handleResize();
      this.startLoop();
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _updateFullscreenUI() {
    if (this.el.fullscreenBtnLabel) {
      this.el.fullscreenBtnLabel.textContent = this.isFullscreen ? 'Keluar' : 'Fullscreen';
    }
    if (this.el.fsCornerLabel) {
      this.el.fsCornerLabel.textContent = this.isFullscreen ? 'Keluar (F)' : '';
      this.el.fsCornerLabel.classList.toggle('hidden', !this.isFullscreen);
    }
    if (this.el.fsCornerBtn) {
      this.el.fsCornerBtn.setAttribute(
        'title',
        this.isFullscreen ? 'Keluar dari Fullscreen (F)' : 'Layar Penuh 3D Arena (F)',
      );
    }
  }

  syncWithStore(state, computedProfiles) {
    const populateSelect = (selectEl, selectedId) => {
      if (!selectEl) return;
      selectEl.innerHTML = computedProfiles
        .map(
          (p) =>
            `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${this._escapeHtml(p.name)} — ${formatCm(p.cm360)} cm</option>`,
        )
        .join('');
    };

    populateSelect(this.el.selectA, state.arenaLeftId);
    populateSelect(this.el.selectB, state.arenaRightId);

    this.el.speedScaleBtns?.forEach((btn) => {
      const val = Number(btn.getAttribute('data-pointer-speed'));
      const active = val === (state.pointerSpeedScale || 1);
      const activeCls = ['bg-zinc-900', 'border-zinc-900', 'text-white', 'dark:bg-[#f2f3f5]', 'dark:border-[#f2f3f5]', 'dark:text-[#18181b]'];
      const idleCls = ['bg-white', 'border-zinc-300', 'text-zinc-600', 'dark:bg-[#1a1a1e]', 'dark:border-[#35373c]', 'dark:text-[#b5bac1]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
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
    const setSeg = (btn, active) => {
      if (!btn) return;
      const activeCls = ['bg-white', 'text-zinc-900', 'shadow-xs', 'border-zinc-200', 'dark:bg-[#35373c]', 'dark:text-[#f2f3f5]', 'dark:border-[#464950]'];
      const idleCls = ['text-zinc-500', 'border-transparent', 'dark:text-[#949ba4]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    };

    setSeg(this.el.splitVertBtn, isVert);
    setSeg(this.el.splitHorizBtn, !isVert);

    if (this.el.viewportWrapper) {
      this.el.viewportWrapper.classList.toggle('h-[500px]', !isVert);
      this.el.viewportWrapper.classList.toggle('sm:h-[540px]', !isVert);
      this.el.viewportWrapper.classList.toggle('h-[360px]', isVert);
      this.el.viewportWrapper.classList.toggle('sm:h-[420px]', isVert);
      this.el.viewportWrapper.classList.toggle('xl:h-[460px]', isVert);
    }

    if (this.el.paneA && this.el.paneB && this.el.divider) {
      if (isVert) {
        this.el.paneA.className = 'absolute top-0 left-0 w-1/2 h-full pointer-events-none';
        this.el.paneB.className = 'absolute top-0 right-0 w-1/2 h-full pointer-events-none';
        this.el.divider.className =
          'absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-zinc-300 dark:bg-[#3a3c42] pointer-events-none z-20';
      } else {
        this.el.paneA.className = 'absolute top-0 left-0 w-full h-1/2 pointer-events-none';
        this.el.paneB.className = 'absolute bottom-0 left-0 w-full h-1/2 pointer-events-none';
        this.el.divider.className =
          'absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-zinc-300 dark:bg-[#3a3c42] pointer-events-none z-20';
      }
    }
  }

  _updateSubModeUI() {
    const isSim = this.mode === 'sim';

    if (this.el.modeSimBtn && this.el.modeLiveBtn) {
      const simActive = ['bg-zinc-900', 'text-white', 'font-semibold', 'dark:bg-[#f2f3f5]', 'dark:text-[#18181b]'];
      const simIdle = ['text-zinc-600', 'dark:text-[#b5bac1]'];
      this.el.modeSimBtn.classList.remove(...(isSim ? simIdle : simActive));
      this.el.modeSimBtn.classList.add(...(isSim ? simActive : simIdle));

      const liveActive = ['bg-orange-600', 'text-white', 'font-semibold'];
      const liveIdle = ['text-zinc-600', 'dark:text-[#b5bac1]'];
      this.el.modeLiveBtn.classList.remove(...(!isSim ? liveIdle : liveActive));
      this.el.modeLiveBtn.classList.add(...(!isSim ? liveActive : liveIdle));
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
    this.el.simDragHint?.classList.toggle('hidden', this.mode !== 'sim');
    if (this.el.canvas) {
      this.el.canvas.style.cursor = this.mode === 'live' ? 'crosshair' : 'grab';
    }
  }

  _updateControlButtons() {
    const isRight = this.direction === 1;
    const setPill = (btn, active) => {
      if (!btn) return;
      const activeCls = ['bg-zinc-900', 'text-white', 'dark:bg-[#35373c]', 'dark:text-[#f2f3f5]'];
      const idleCls = ['text-zinc-600', 'dark:text-[#949ba4]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    };
    setPill(this.el.dirRightBtn, isRight);
    setPill(this.el.dirLeftBtn, !isRight);
  }

  _updateRefUI() {
    const { profileA, profileB } = this._getSelectedProfiles();
    const isA = this.refSlot === 'a';

    const setPill = (btn, active) => {
      if (!btn) return;
      const activeCls = ['bg-zinc-900', 'text-white', 'dark:bg-[#35373c]', 'dark:text-[#f2f3f5]'];
      const idleCls = ['text-zinc-600', 'dark:text-[#949ba4]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    };

    if (this.el.refABtn && this.el.refBBtn) {
      this.el.refABtn.textContent = profileA.name;
      this.el.refBBtn.textContent = profileB.name;
      setPill(this.el.refABtn, isA);
      setPill(this.el.refBBtn, !isA);
    }

    const ref = isA ? profileA : profileB;
    if (this.el.refHint) {
      this.el.refHint.textContent = `Flick 90° = ${formatCm(ref.cm90)} cm • 180° = ${formatCm(ref.cm180)} cm`;
    }
  }

  _updateHudStatic() {
    const { profileA, profileB } = this._getSelectedProfiles();
    const isDark = themeManager.isDark();

    if (this.el.hudAccentA) this.el.hudAccentA.style.backgroundColor = profileA.color;
    if (this.el.hudNameA) this.el.hudNameA.textContent = profileA.name;
    if (this.el.hudGameA) this.el.hudGameA.textContent = profileA.gameInfo.shortName;
    if (this.el.hudCmA) this.el.hudCmA.textContent = `${formatCm(profileA.cm360)} cm/360°`;
    if (this.el.hudDegA) this.el.hudDegA.style.color = getReadableAccent(profileA.color, isDark);
    if (this.el.crosshairA) this.el.crosshairA.style.setProperty('--ch-color', getReadableAccent(profileA.color, isDark));

    if (this.el.hudAccentB) this.el.hudAccentB.style.backgroundColor = profileB.color;
    if (this.el.hudNameB) this.el.hudNameB.textContent = profileB.name;
    if (this.el.hudGameB) this.el.hudGameB.textContent = profileB.gameInfo.shortName;
    if (this.el.hudCmB) this.el.hudCmB.textContent = `${formatCm(profileB.cm360)} cm/360°`;
    if (this.el.hudDegB) this.el.hudDegB.style.color = getReadableAccent(profileB.color, isDark);
    if (this.el.crosshairB) this.el.crosshairB.style.setProperty('--ch-color', getReadableAccent(profileB.color, isDark));
  }

  _updateCompareSummary() {
    if (!this.el.compareSummary) return;
    const { profileA, profileB } = this._getSelectedProfiles();
    if (Math.abs(profileA.cm360 - profileB.cm360) < 0.05) {
      this.el.compareSummary.innerHTML = `<span class="text-zinc-600 dark:text-[#b5bac1]">Sensitivitas fisik <strong class="text-zinc-900 dark:text-[#f2f3f5]">sama persis</strong> (${formatCm(profileA.cm360)} cm/360°)!</span>`;
      return;
    }
    const faster = profileA.cm360 < profileB.cm360 ? profileA : profileB;
    const slower = profileA.cm360 < profileB.cm360 ? profileB : profileA;
    const ratio = slower.cm360 / faster.cm360;
    this.el.compareSummary.innerHTML = `
      <span class="inline-block w-2 h-2 rounded-full mr-1.5" style="background:${faster.color}"></span>
      <strong class="text-zinc-900 dark:text-[#f2f3f5]">${this._escapeHtml(faster.name)}</strong>
      <span class="text-zinc-500 dark:text-[#949ba4]">muter</span>
      <strong class="text-orange-600 dark:text-orange-400 font-mono">${ratio.toFixed(2)}× lebih cepat</strong>
      <span class="text-zinc-500 dark:text-[#949ba4]">dari</span>
      <span class="inline-block w-2 h-2 rounded-full mx-1" style="background:${slower.color}"></span>
      <strong class="text-zinc-900 dark:text-[#f2f3f5]">${this._escapeHtml(slower.name)}</strong>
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

    const sec = (now - this.clockStart) * 0.001;
    for (let i = 0; i < this.targets.length; i++) {
      const target = this.targets[i];
      if (target.bob) {
        target.mesh.position.y = target.baseY + Math.sin(sec * 1.8 + target.phase) * 0.09;
      }
    }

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

    this._updateDynamicHud(yawDegA, yawDegB);
    this.el.crosshairA?.classList.toggle('is-locked-target', this._isCameraAimingAtTarget(this.camA));
    this.el.crosshairB?.classList.toggle('is-locked-target', this._isCameraAimingAtTarget(this.camB));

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

      this.camA.aspect = halfW / height;
      this.camA.updateProjectionMatrix();
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.scene, this.camA);

      this.camB.aspect = rightW / height;
      this.camB.updateProjectionMatrix();
      this.renderer.setViewport(halfW, 0, rightW, height);
      this.renderer.setScissor(halfW, 0, rightW, height);
      this.renderer.render(this.scene, this.camB);
    } else {
      const halfH = Math.floor(height / 2);
      const topH = height - halfH;

      this.camA.aspect = width / topH;
      this.camA.updateProjectionMatrix();
      this.renderer.setViewport(0, halfH, width, topH);
      this.renderer.setScissor(0, halfH, width, topH);
      this.renderer.render(this.scene, this.camA);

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
