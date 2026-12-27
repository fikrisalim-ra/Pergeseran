/**
 * Pergeseran (PE-Lab) — Tab 2: Mousepad View (Top-Down 2D)
 * Visualisasi deskmat 45x40 cm & 90x40 cm dengan penggaris cm, jalur geser,
 * animasi lift-off saat jarak melebihi lebar mousepad, dan penghitung swipe.
 */

import { calcCmForDegrees, calcSwipes, clamp, formatCm } from './math.js';
import { store } from './state.js';

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 6;
  const g = parseInt(clean.slice(2, 4), 16) || 182;
  const b = parseInt(clean.slice(4, 6), 16) || 212;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class MousepadViewController {
  constructor() {
    this.el = {
      canvasWrapper: document.getElementById('mousepad-canvas-wrapper'),
      canvas: document.getElementById('mousepad-canvas'),
      size45Btn: document.getElementById('pad-size-45'),
      size90Btn: document.getElementById('pad-size-90'),
      scen90Btn: document.getElementById('pad-scen-90'),
      scen180Btn: document.getElementById('pad-scen-180'),
      scen360Btn: document.getElementById('pad-scen-360'),
      replayBtn: document.getElementById('pad-replay-btn'),
      speedNormalBtn: document.getElementById('pad-speed-1x'),
      speedSlowBtn: document.getElementById('pad-speed-05x'),
      statsGrid: document.getElementById('mousepad-stats-grid'),
      sizeLabel: document.getElementById('pad-size-label'),
    };

    this.padWidthCm = 45; // 45 | 90
    this.padHeightCm = 40;
    this.scenarioDeg = 360; // 90 | 180 | 360
    this.speedMultiplier = 1; // 1 | 0.5

    this.isActiveTab = false;
    this.hasAutoPlayedOnce = false;
    this.rafId = null;

    // Animation state
    this.isPlaying = false;
    this.animElapsed = 0; // dalam detik (skala normal)
    this.lastFrameTime = 0;
    this.maxDuration = 1;
    this.tracks = [];

    this._bindEvents();
    this._setupResize();
    this.rebuildTracks(false);
  }

  _bindEvents() {
    this.el.size45Btn?.addEventListener('click', () => {
      this.padWidthCm = 45;
      this._updateControlStyles();
      this.rebuildTracks(true);
    });
    this.el.size90Btn?.addEventListener('click', () => {
      this.padWidthCm = 90;
      this._updateControlStyles();
      this.rebuildTracks(true);
    });

    this.el.scen90Btn?.addEventListener('click', () => {
      this.scenarioDeg = 90;
      this._updateControlStyles();
      this.rebuildTracks(true);
    });
    this.el.scen180Btn?.addEventListener('click', () => {
      this.scenarioDeg = 180;
      this._updateControlStyles();
      this.rebuildTracks(true);
    });
    this.el.scen360Btn?.addEventListener('click', () => {
      this.scenarioDeg = 360;
      this._updateControlStyles();
      this.rebuildTracks(true);
    });

    this.el.replayBtn?.addEventListener('click', () => {
      this.playFromStart();
    });

    this.el.speedNormalBtn?.addEventListener('click', () => {
      this.speedMultiplier = 1;
      this._updateControlStyles();
    });
    this.el.speedSlowBtn?.addEventListener('click', () => {
      this.speedMultiplier = 0.5;
      this._updateControlStyles();
    });

    this._updateControlStyles();
  }

  _setupResize() {
    if (typeof ResizeObserver !== 'undefined' && this.el.canvasWrapper) {
      this._resizeObserver = new ResizeObserver(() => {
        this._resizeCanvas();
        this.render();
      });
      this._resizeObserver.observe(this.el.canvasWrapper);
    } else {
      window.addEventListener('resize', () => {
        this._resizeCanvas();
        this.render();
      });
    }
  }

  _resizeCanvas() {
    if (!this.el.canvas || !this.el.canvasWrapper) return;
    const rect = this.el.canvasWrapper.getBoundingClientRect();
    const cssWidth = Math.max(300, Math.floor(rect.width));
    const profilesCount = store.state.profiles.length;
    // Tinggi lega per lane (108px) agar label nama, mouse, dan badge lift-off tidak pernah nabrak
    const cssHeight = Math.max(360, 118 + profilesCount * 108);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.el.canvas.style.width = `${cssWidth}px`;
    this.el.canvas.style.height = `${cssHeight}px`;
    this.el.canvas.width = Math.floor(cssWidth * dpr);
    this.el.canvas.height = Math.floor(cssHeight * dpr);

    this.cssWidth = cssWidth;
    this.cssHeight = cssHeight;
    this.dpr = dpr;
  }

  _updateControlStyles() {
    const setToggle = (btn, active, activeClass = 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40') => {
      if (!btn) return;
      const classes = activeClass.split(' ');
      if (active) {
        btn.classList.add(...classes);
        btn.classList.remove('text-slate-400', 'border-slate-800', 'bg-slate-900/60');
      } else {
        btn.classList.remove(...classes);
        btn.classList.add('text-slate-400', 'border-slate-800', 'bg-slate-900/60');
      }
    };

    setToggle(this.el.size45Btn, this.padWidthCm === 45);
    setToggle(this.el.size90Btn, this.padWidthCm === 90);

    setToggle(this.el.scen90Btn, this.scenarioDeg === 90, 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold');
    setToggle(this.el.scen180Btn, this.scenarioDeg === 180, 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold');
    setToggle(this.el.scen360Btn, this.scenarioDeg === 360, 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold');

    setToggle(this.el.speedNormalBtn, this.speedMultiplier === 1);
    setToggle(this.el.speedSlowBtn, this.speedMultiplier === 0.5);

    if (this.el.sizeLabel) {
      this.el.sizeLabel.textContent = `${this.padWidthCm} × ${this.padHeightCm} cm`;
    }
  }

  /**
   * Bangun jadwal animasi slide & lift-off untuk tiap profil aktif.
   */
  rebuildTracks(autoPlay = false) {
    const profiles = store.getComputedProfiles();
    const slideSpeedCmPerSec = 42; // Kecepatan geser tangan realistis (cm/detik)
    const liftDurationSec = 0.5; // Waktu angkat mouse balik ke kiri

    let longest = 0.5;

    this.tracks = profiles.map((profile) => {
      const requiredCm = calcCmForDegrees(this.scenarioDeg, profile.cm360);
      const swipeInfo = calcSwipes(requiredCm, this.padWidthCm);
      // Batasi animasi visual ekstrem agar tidak ribuan swipe (tetap tampilkan angka asli!)
      const animatedSwipes = Math.min(swipeInfo.swipes, 8);
      const segments = [];
      let cursorTime = 0;

      for (let s = 0; s < animatedSwipes; s++) {
        const isLastAnimated = s === animatedSwipes - 1;
        const swipeDist =
          s < swipeInfo.swipes - 1
            ? this.padWidthCm
            : swipeInfo.remainderCm;

        const slideDur = clamp(swipeDist / slideSpeedCmPerSec, 0.2, 2.4);
        segments.push({
          type: 'slide',
          swipeIndex: s + 1,
          startTime: cursorTime,
          endTime: cursorTime + slideDur,
          fromCm: 0,
          toCm: swipeDist,
        });
        cursorTime += slideDur;

        if (!isLastAnimated) {
          segments.push({
            type: 'liftoff',
            liftIndex: s + 1,
            startTime: cursorTime,
            endTime: cursorTime + liftDurationSec,
            fromCm: swipeDist,
            toCm: 0,
          });
          cursorTime += liftDurationSec;
        }
      }

      if (cursorTime > longest) longest = cursorTime;

      return {
        profile,
        requiredCm,
        swipeInfo,
        segments,
        totalDuration: cursorTime,
      };
    });

    this.maxDuration = longest;
    this._resizeCanvas();
    this._renderStatsCards();

    if (autoPlay && this.isActiveTab) {
      this.playFromStart();
    } else {
      // Tampilkan posisi akhir bila sedang tidak memutar
      this.animElapsed = this.maxDuration;
      this.isPlaying = false;
      this.render();
      this._updateLiveCardStatus();
    }
  }

  playFromStart() {
    this.animElapsed = 0;
    this.isPlaying = true;
    this.lastFrameTime = performance.now();
    this._startLoop();
  }

  setActive(active) {
    this.isActiveTab = active;
    if (active) {
      this._resizeCanvas();
      if (!this.hasAutoPlayedOnce) {
        this.hasAutoPlayedOnce = true;
        this.playFromStart();
      } else {
        this.render();
      }
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  syncWithStore() {
    this.rebuildTracks(false);
  }

  _startLoop() {
    if (this.rafId !== null) return;
    const tick = (now) => {
      if (!this.isActiveTab) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.isPlaying) {
        this.animElapsed += dt * this.speedMultiplier;
        if (this.animElapsed >= this.maxDuration) {
          this.animElapsed = this.maxDuration;
          this.isPlaying = false;
        }
      }

      this.render();
      this._updateLiveCardStatus();

      if (this.isPlaying) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _evaluateTrack(track, tSec) {
    const completedSwipes = [];
    let currentXCm = 0;
    let state = 'done'; // 'slide' | 'liftoff' | 'done'
    let liftHeight = 0;
    let activeSwipeIndex = track.swipeInfo.swipes;
    let activeLiftIndex = 0;
    let liftProgress = 0;
    let currentSlideEndCm = 0;

    if (tSec >= track.totalDuration) {
      for (const seg of track.segments) {
        if (seg.type === 'slide') {
          completedSwipes.push({ swipeIndex: seg.swipeIndex, fromCm: seg.fromCm, toCm: seg.toCm });
          currentXCm = seg.toCm;
        }
      }
      return {
        currentXCm,
        state: 'done',
        liftHeight: 0,
        liftProgress: 0,
        activeSwipeIndex: track.swipeInfo.swipes,
        activeLiftIndex: track.swipeInfo.liftOffs,
        completedSwipes,
        currentSlideEndCm: currentXCm,
      };
    }

    for (const seg of track.segments) {
      if (tSec >= seg.endTime) {
        if (seg.type === 'slide') {
          completedSwipes.push({ swipeIndex: seg.swipeIndex, fromCm: seg.fromCm, toCm: seg.toCm });
        }
      } else if (tSec >= seg.startTime) {
        const localT = clamp((tSec - seg.startTime) / Math.max(0.001, seg.endTime - seg.startTime), 0, 1);
        const eased = easeInOutQuad(localT);
        if (seg.type === 'slide') {
          state = 'slide';
          activeSwipeIndex = seg.swipeIndex;
          currentXCm = seg.fromCm + (seg.toCm - seg.fromCm) * eased;
          currentSlideEndCm = currentXCm;
        } else {
          state = 'liftoff';
          activeLiftIndex = seg.liftIndex;
          activeSwipeIndex = seg.liftIndex;
          liftProgress = localT;
          liftHeight = Math.sin(localT * Math.PI);
          currentXCm = seg.fromCm + (seg.toCm - seg.fromCm) * eased;
        }
        break;
      }
    }

    return {
      currentXCm,
      state,
      liftHeight,
      liftProgress,
      activeSwipeIndex,
      activeLiftIndex,
      completedSwipes,
      currentSlideEndCm,
    };
  }

  render() {
    if (!this.el.canvas || !this.cssWidth || !this.cssHeight) return;
    const ctx = this.el.canvas.getContext('2d');
    if (!ctx) return;

    const W = this.cssWidth;
    const H = this.cssHeight;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background luar deskmat (meja gelap)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, W, H);

    // Area deskmat dengan margin lega agar angka penggaris (0 cm & 45/90 cm) tidak kepotong
    const padMarginX = 44;
    const padTop = 52;
    const padBottom = 30;
    const padW = W - padMarginX * 2;
    const padH = H - padTop - padBottom;

    const cmToX = (cm) => padMarginX + (clamp(cm, 0, this.padWidthCm) / this.padWidthCm) * padW;

    // 1. Gambar Deskmat dengan stitched border
    this._roundRect(ctx, padMarginX - 10, padTop - 6, padW + 20, padH + 12, 14);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    // Jahitan pinggir (stitched edge) halus
    ctx.save();
    ctx.setLineDash([4, 4]);
    this._roundRect(ctx, padMarginX - 5, padTop - 1, padW + 10, padH + 2, 11);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 2. Grid 5 cm di permukaan deskmat
    const majorStep = this.padWidthCm >= 90 ? 10 : 5;
    for (let cm = 0; cm <= this.padWidthCm; cm += 5) {
      const x = cmToX(cm);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + padH);
      ctx.strokeStyle = cm % majorStep === 0 ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.05)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Watermark PE-Lab tipis di pojok kanan bawah deskmat
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`PE-LAB DESKMAT • ${this.padWidthCm}×${this.padHeightCm} CM`, padMarginX + padW - 6, padTop + padH - 8);

    // 3. Penggaris Centimeter di bagian atas
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padMarginX, padTop - 10);
    ctx.lineTo(padMarginX + padW, padTop - 10);
    ctx.stroke();

    const tickStep = this.padWidthCm >= 90 ? 2 : 1;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let cm = 0; cm <= this.padWidthCm; cm += tickStep) {
      const x = cmToX(cm);
      const isMajor = cm % majorStep === 0 || cm === this.padWidthCm;
      const isMedium = !isMajor && cm % 5 === 0;
      const tickH = isMajor ? 10 : isMedium ? 7 : 4;

      ctx.beginPath();
      ctx.moveTo(x, padTop - 10);
      ctx.lineTo(x, padTop - 10 - tickH);
      ctx.strokeStyle = isMajor ? 'rgba(56, 189, 248, 0.7)' : 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = cm === 0 || cm === this.padWidthCm ? '#e2e8f0' : '#94a3b8';
        ctx.fillText(cm === this.padWidthCm ? `${cm} cm` : `${cm}`, x, padTop - 24);
      }
    }

    // 4. Jalur (Lane) tiap pemain — dipisah jelas antara header teks & track gerak mouse
    const laneAreaTop = padTop + 10;
    const laneAreaH = padH - 28;
    const count = Math.max(1, this.tracks.length);
    const laneH = laneAreaH / count;

    this.tracks.forEach((track, idx) => {
      const laneTop = laneAreaTop + laneH * idx;
      const headerY = laneTop + 17;
      const centerY = laneTop + Math.max(58, laneH * 0.64);
      const evalState = this._evaluateTrack(track, this.animElapsed);
      const color = track.profile.color;

      // Pembatas lane tipis
      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(padMarginX, laneTop);
        ctx.lineTo(padMarginX + padW, laneTop);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Garis rel panduan lane
      ctx.beginPath();
      ctx.moveTo(cmToX(0), centerY);
      ctx.lineTo(cmToX(this.padWidthCm), centerY);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label nama profil kecil di atas kiri lane (dipotong halus jika layar sempit)
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = color;
      const maxLabelW = Math.max(80, padW * 0.42);
      let labelName = track.profile.name;
      while (ctx.measureText(labelName).width > maxLabelW && labelName.length > 4) {
        labelName = `${labelName.slice(0, -2)}…`;
      }
      ctx.fillText(labelName, padMarginX + 4, headerY);

      // Info jarak & swipe di kanan atas lane
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94a3b8';
      const swipeTxt =
        track.swipeInfo.liftOffs > 0
          ? `${formatCm(track.requiredCm)} cm • ${track.swipeInfo.swipes} swipe (${track.swipeInfo.liftOffs}× lift-off)`
          : `${formatCm(track.requiredCm)} cm • 1 swipe`;
      ctx.fillText(swipeTxt, padMarginX + padW - 4, headerY);

      // Gambar jejak (trail) swipe yang sudah selesai
      evalState.completedSwipes.forEach((sw, swIdx) => {
        const offsetY = (swIdx % 3) * 4 - 4;
        ctx.beginPath();
        ctx.moveTo(cmToX(sw.fromCm), centerY + offsetY);
        ctx.lineTo(cmToX(sw.toCm), centerY + offsetY);
        ctx.strokeStyle = hexToRgba(color, 0.35);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
      });

      // Gambar jejak aktif saat ini (kalau sedang slide)
      if (evalState.state === 'slide') {
        const swIdx = evalState.completedSwipes.length;
        const offsetY = (swIdx % 3) * 4 - 4;
        const grad = ctx.createLinearGradient(cmToX(0), 0, cmToX(evalState.currentXCm), 0);
        grad.addColorStop(0, hexToRgba(color, 0.18));
        grad.addColorStop(1, color);

        ctx.beginPath();
        ctx.moveTo(cmToX(0), centerY + offsetY);
        ctx.lineTo(cmToX(evalState.currentXCm), centerY + offsetY);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Gambar busur lompatan putus-putus saat LIFT-OFF!
      if (evalState.state === 'liftoff') {
        const startX = cmToX(this.padWidthCm);
        const endX = cmToX(0);
        const controlY = centerY - 34;

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, centerY);
        ctx.quadraticCurveTo((startX + endX) / 2, controlY, endX, centerY);
        ctx.strokeStyle = hexToRgba('#fbbf24', 0.7);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Gambar ikon mouse gaming top-down
      const mouseX = cmToX(evalState.currentXCm);
      const liftArcY = evalState.liftHeight * 12;
      const mouseY = centerY - liftArcY;
      const scale = 1 + evalState.liftHeight * 0.24;

      this._drawMouseIcon(ctx, mouseX, mouseY, scale, evalState.liftHeight, color);

      // Badge "LIFT-OFF!" melayang aman di bawah header lane (tidak pernah nabrak teks nama)
      if (evalState.state === 'liftoff') {
        const badgeW = 88;
        const badgeH = 20;
        const bx = clamp(mouseX - badgeW / 2, padMarginX, padMarginX + padW - badgeW);
        const by = Math.max(laneTop + 23, mouseY - 36);

        this._roundRect(ctx, bx, by, badgeW, badgeH, 6);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.96)';
        ctx.fill();

        ctx.fillStyle = '#0b0f19';
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`LIFT-OFF #${evalState.activeLiftIndex}`, bx + badgeW / 2, by + badgeH / 2 + 0.5);
        ctx.textBaseline = 'alphabetic';
      }
    });

    ctx.restore();
  }

  /**
   * Gambar ikon mouse gaming ergonomis dilihat dari atas (top-down) lengkap dengan bayangan lift-off.
   */
  _drawMouseIcon(ctx, x, y, scale, liftHeight, accentHex) {
    ctx.save();

    // Bayangan jatuh ke permukaan mousepad (melebar & menjauh saat diangkat!)
    const shadowOffsetX = 2 + liftHeight * 10;
    const shadowOffsetY = 3 + liftHeight * 18;
    ctx.save();
    ctx.translate(x + shadowOffsetX, y + shadowOffsetY);
    ctx.scale(1 + liftHeight * 0.12, 1 + liftHeight * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.42 - liftHeight * 0.15})`;
    ctx.fill();
    ctx.restore();

    // Bodi mouse utama
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Aura sensor di bawah mouse saat menempel pad
    if (liftHeight < 0.15) {
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accentHex, 0.16);
      ctx.fill();
    }

    // Shell mouse (bentuk kapsul modern)
    this._roundRect(ctx, -12.5, -19, 25, 38, 11);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = liftHeight > 0.1 ? '#fbbf24' : accentHex;
    ctx.stroke();

    // Garis pemisah tombol kiri-kanan
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -4);
    ctx.moveTo(-11.5, -4);
    ctx.lineTo(11.5, -4);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Scroll wheel menyala sesuai warna profil
    this._roundRect(ctx, -2.5, -14.5, 5, 8, 2.5);
    ctx.fillStyle = accentHex;
    ctx.fill();

    // Titik LED kecil di bagian belakang mouse
    ctx.beginPath();
    ctx.arc(0, 11, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  _renderStatsCards() {
    if (!this.el.statsGrid) return;
    const scenarioName =
      this.scenarioDeg === 90 ? 'Flick 90°' : this.scenarioDeg === 180 ? 'Balik 180°' : 'Muter 360°';

    this.el.statsGrid.innerHTML = this.tracks
      .map((track) => {
        const p = track.profile;
        const needsLift = track.swipeInfo.liftOffs > 0;
        const badgeClass = needsLift
          ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
        const badgeText = needsLift
          ? `${track.swipeInfo.swipes}× Swipe (${track.swipeInfo.liftOffs}× Lift-off)`
          : '1× Swipe (Aman muat!)';

        return `
          <div class="rounded-xl bg-[#111827] border border-slate-800/90 p-3.5 flex flex-col gap-2" data-pad-card="${p.id}">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.color}"></span>
                <span class="text-sm font-semibold text-white truncate">${this._escapeHtml(p.name)}</span>
              </div>
              <span class="text-[11px] font-mono px-2 py-0.5 rounded-md border ${badgeClass} shrink-0">${badgeText}</span>
            </div>
            <div class="flex items-end justify-between text-xs text-slate-400">
              <div>
                <div class="text-[11px] text-slate-500">Jarak ${scenarioName}</div>
                <div class="font-mono text-base font-bold text-slate-100 tabular-nums">${formatCm(track.requiredCm)} cm</div>
              </div>
              <div class="text-right">
                <span class="inline-block text-[11px] font-mono text-slate-400" data-pad-live="${p.id}">Siap</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  _updateLiveCardStatus() {
    if (!this.el.statsGrid) return;
    for (const track of this.tracks) {
      const statusEl = this.el.statsGrid.querySelector(`[data-pad-live="${track.profile.id}"]`);
      if (!statusEl) continue;
      const ev = this._evaluateTrack(track, this.animElapsed);
      if (ev.state === 'done') {
        statusEl.textContent = '✓ Selesai';
        statusEl.className = 'inline-block text-[11px] font-mono text-emerald-400';
      } else if (ev.state === 'liftoff') {
        statusEl.textContent = `↑ Angkat mouse (#${ev.activeLiftIndex})`;
        statusEl.className = 'inline-block text-[11px] font-mono text-amber-300 font-semibold';
      } else {
        statusEl.textContent = `→ Geser #${ev.activeSwipeIndex} (${ev.currentXCm.toFixed(1)} cm)`;
        statusEl.className = 'inline-block text-[11px] font-mono text-cyan-300';
      }
    }
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
