/**
 * Pergeseran (PE-Lab) — Tab 2: Mousepad View (Top-Down 2D — Clean Light Mode)
 * Penggaris terang presisi di atas permukaan meja terang (#F4F4F5) + deskmat dark charcoal (#1E1E22).
 */

import { calcCmForDegrees, calcSwipes, clamp, formatCm } from './math.js';
import { store } from './state.js';
import { themeManager } from './theme.js';

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 5;
  const g = parseInt(clean.slice(2, 4), 16) || 150;
  const b = parseInt(clean.slice(4, 6), 16) || 105;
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

    this.padWidthCm = 45;
    this.padHeightCm = 40;
    this.scenarioDeg = 360;
    this.speedMultiplier = 1;

    this.isActiveTab = false;
    this.hasAutoPlayedOnce = false;
    this.rafId = null;

    this.isPlaying = false;
    this.animElapsed = 0;
    this.lastFrameTime = 0;
    this.maxDuration = 1;
    this.tracks = [];

    this._bindEvents();
    this._setupResize();
    themeManager.subscribe(() => this.render());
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
    const setToggle = (
      btn,
      active,
      activeClasses = ['bg-zinc-900', 'text-white', 'border-zinc-900', 'font-semibold', 'dark:bg-[#f2f3f5]', 'dark:text-[#18181b]', 'dark:border-[#f2f3f5]'],
    ) => {
      if (!btn) return;
      const inactiveClasses = ['bg-white', 'text-zinc-600', 'border-zinc-200', 'hover:bg-zinc-50', 'dark:bg-[#1a1a1e]', 'dark:text-[#b5bac1]', 'dark:border-[#35373c]', 'dark:hover:bg-[#2b2d31]'];
      if (active) {
        btn.classList.add(...activeClasses);
        btn.classList.remove(...inactiveClasses);
      } else {
        btn.classList.remove(...activeClasses);
        btn.classList.add(...inactiveClasses);
      }
    };

    setToggle(this.el.size45Btn, this.padWidthCm === 45);
    setToggle(this.el.size90Btn, this.padWidthCm === 90);

    setToggle(this.el.scen90Btn, this.scenarioDeg === 90, ['bg-orange-600', 'text-white', 'border-orange-600', 'font-semibold', 'shadow-xs']);
    setToggle(this.el.scen180Btn, this.scenarioDeg === 180, ['bg-orange-600', 'text-white', 'border-orange-600', 'font-semibold', 'shadow-xs']);
    setToggle(this.el.scen360Btn, this.scenarioDeg === 360, ['bg-orange-600', 'text-white', 'border-orange-600', 'font-semibold', 'shadow-xs']);

    setToggle(this.el.speedNormalBtn, this.speedMultiplier === 1);
    setToggle(this.el.speedSlowBtn, this.speedMultiplier === 0.5);

    if (this.el.sizeLabel) {
      this.el.sizeLabel.textContent = `${this.padWidthCm} × ${this.padHeightCm} cm`;
    }
  }

  rebuildTracks(autoPlay = false) {
    const profiles = store.getComputedProfiles();
    const slideSpeedCmPerSec = 42;
    const liftDurationSec = 0.5;

    let longest = 0.5;

    this.tracks = profiles.map((profile) => {
      const requiredCm = calcCmForDegrees(this.scenarioDeg, profile.cm360);
      const swipeInfo = calcSwipes(requiredCm, this.padWidthCm);
      const animatedSwipes = Math.min(swipeInfo.swipes, 8);
      const segments = [];
      let cursorTime = 0;

      for (let s = 0; s < animatedSwipes; s++) {
        const isLastAnimated = s === animatedSwipes - 1;
        const swipeDist = s < swipeInfo.swipes - 1 ? this.padWidthCm : swipeInfo.remainderCm;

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
    let state = 'done';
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
    const isDark = themeManager.isDark();
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Permukaan meja (Light #F4F4F5 vs Discord Dark #1A1A1E)
    ctx.fillStyle = isDark ? '#1a1a1e' : '#f4f4f5';
    ctx.fillRect(0, 0, W, H);

    const padMarginX = 44;
    const padTop = 52;
    const padBottom = 30;
    const padW = W - padMarginX * 2;
    const padH = H - padTop - padBottom;

    const cmToX = (cm) => padMarginX + (clamp(cm, 0, this.padWidthCm) / this.padWidthCm) * padW;

    // 1. Deskmat matte charcoal (#1E1E22 di Light, #141518 di Discord Dark)
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.38)' : 'rgba(24, 24, 27, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    this._roundRect(ctx, padMarginX - 10, padTop - 6, padW + 20, padH + 12, 14);
    ctx.fillStyle = isDark ? '#141518' : '#1e1e22';
    ctx.fill();
    ctx.restore();

    this._roundRect(ctx, padMarginX - 10, padTop - 6, padW + 20, padH + 12, 14);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isDark ? '#32343a' : '#3f3f46';
    ctx.stroke();

    // Jahitan pinggir halus
    ctx.save();
    ctx.setLineDash([4, 4]);
    this._roundRect(ctx, padMarginX - 5, padTop - 1, padW + 10, padH + 2, 11);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 2. Grid 5 cm netral di atas deskmat
    const majorStep = this.padWidthCm >= 90 ? 10 : 5;
    for (let cm = 0; cm <= this.padWidthCm; cm += 5) {
      const x = cmToX(cm);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + padH);
      ctx.strokeStyle = cm % majorStep === 0 ? 'rgba(255, 255, 255, 0.085)' : 'rgba(255, 255, 255, 0.032)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`PE-LAB DESKMAT • ${this.padWidthCm}×${this.padHeightCm} CM`, padMarginX + padW - 6, padTop + padH - 8);

    // 3. Penggaris Centimeter (adaptif Light & Discord Dark)
    ctx.strokeStyle = isDark ? '#4e5058' : '#a1a1aa';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padMarginX, padTop - 12);
    ctx.lineTo(padMarginX + padW, padTop - 12);
    ctx.stroke();

    const tickStep = this.padWidthCm >= 90 ? 2 : 1;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let cm = 0; cm <= this.padWidthCm; cm += tickStep) {
      const x = cmToX(cm);
      const isMajor = cm % majorStep === 0 || cm === this.padWidthCm;
      const isMedium = !isMajor && cm % 5 === 0;
      const tickH = isMajor ? 10 : isMedium ? 7 : 4;

      ctx.beginPath();
      ctx.moveTo(x, padTop - 12);
      ctx.lineTo(x, padTop - 12 - tickH);
      ctx.strokeStyle = isMajor ? (isDark ? '#f2f3f5' : '#18181b') : isDark ? '#5c5f68' : '#a1a1aa';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle =
          cm === 0 || cm === this.padWidthCm
            ? isDark
              ? '#f2f3f5'
              : '#18181b'
            : isDark
              ? '#949ba4'
              : '#52525b';
        ctx.fillText(cm === this.padWidthCm ? `${cm} cm` : `${cm}`, x, padTop - 26);
      }
    }

    // 4. Jalur (Lane) tiap pemain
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

      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(padMarginX, laneTop);
        ctx.lineTo(padMarginX + padW, laneTop);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Rel panduan
      ctx.beginPath();
      ctx.moveTo(cmToX(0), centerY);
      ctx.lineTo(cmToX(this.padWidthCm), centerY);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label nama (dengan dot aksen + teks putih terang di atas deskmat charcoal)
      ctx.beginPath();
      ctx.arc(padMarginX + 8, headerY - 3.5, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f4f4f5';
      const maxLabelW = Math.max(80, padW * 0.42);
      let labelName = track.profile.name;
      while (ctx.measureText(labelName).width > maxLabelW && labelName.length > 4) {
        labelName = `${labelName.slice(0, -2)}…`;
      }
      ctx.fillText(labelName, padMarginX + 18, headerY);

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#a1a1aa';
      const swipeTxt =
        track.swipeInfo.liftOffs > 0
          ? `${formatCm(track.requiredCm)} cm • ${track.swipeInfo.swipes} swipe (${track.swipeInfo.liftOffs}× lift-off)`
          : `${formatCm(track.requiredCm)} cm • 1 swipe`;
      ctx.fillText(swipeTxt, padMarginX + padW - 4, headerY);

      // Jejak swipe selesai
      evalState.completedSwipes.forEach((sw, swIdx) => {
        const offsetY = (swIdx % 3) * 4 - 4;
        ctx.beginPath();
        ctx.moveTo(cmToX(sw.fromCm), centerY + offsetY);
        ctx.lineTo(cmToX(sw.toCm), centerY + offsetY);
        ctx.strokeStyle = hexToRgba(color, 0.45);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.stroke();
      });

      // Jejak aktif
      if (evalState.state === 'slide') {
        const swIdx = evalState.completedSwipes.length;
        const offsetY = (swIdx % 3) * 4 - 4;
        const grad = ctx.createLinearGradient(cmToX(0), 0, cmToX(evalState.currentXCm), 0);
        grad.addColorStop(0, hexToRgba(color, 0.25));
        grad.addColorStop(1, color);

        ctx.beginPath();
        ctx.moveTo(cmToX(0), centerY + offsetY);
        ctx.lineTo(cmToX(evalState.currentXCm), centerY + offsetY);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Busur lift-off
      if (evalState.state === 'liftoff') {
        const startX = cmToX(this.padWidthCm);
        const endX = cmToX(0);
        const controlY = centerY - 32;

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, centerY);
        ctx.quadraticCurveTo((startX + endX) / 2, controlY, endX, centerY);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Ikon mouse gaming putih/silver modern di atas deskmat charcoal
      const mouseX = cmToX(evalState.currentXCm);
      const liftArcY = evalState.liftHeight * 12;
      const mouseY = centerY - liftArcY;
      const scale = 1 + evalState.liftHeight * 0.24;

      this._drawMouseIcon(ctx, mouseX, mouseY, scale, evalState.liftHeight, color);

      if (evalState.state === 'liftoff') {
        const badgeW = 88;
        const badgeH = 20;
        const bx = clamp(mouseX - badgeW / 2, padMarginX, padMarginX + padW - badgeW);
        const by = Math.max(laneTop + 23, mouseY - 36);

        this._roundRect(ctx, bx, by, badgeW, badgeH, 6);
        ctx.fillStyle = '#ea580c';
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`LIFT-OFF #${evalState.activeLiftIndex}`, bx + badgeW / 2, by + badgeH / 2 + 0.5);
        ctx.textBaseline = 'alphabetic';
      }
    });

    ctx.restore();
  }

  _drawMouseIcon(ctx, x, y, scale, liftHeight, accentHex) {
    ctx.save();

    // Bayangan jatuh ke permukaan deskmat
    const shadowOffsetX = 2 + liftHeight * 10;
    const shadowOffsetY = 3 + liftHeight * 18;
    ctx.save();
    ctx.translate(x + shadowOffsetX, y + shadowOffsetY);
    ctx.scale(1 + liftHeight * 0.12, 1 + liftHeight * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 21, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.5 - liftHeight * 0.18})`;
    ctx.fill();
    ctx.restore();

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (liftHeight < 0.15) {
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(accentHex, 0.22);
      ctx.fill();
    }

    // Shell mouse putih superlight kontras di atas deskmat charcoal
    this._roundRect(ctx, -12.5, -19, 25, 38, 11);
    ctx.fillStyle = '#fafafa';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = liftHeight > 0.1 ? '#ea580c' : accentHex;
    ctx.stroke();

    // Garis tombol
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -4);
    ctx.moveTo(-11.5, -4);
    ctx.lineTo(11.5, -4);
    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Scroll wheel aksen
    this._roundRect(ctx, -2.5, -14.5, 5, 8, 2.5);
    ctx.fillStyle = accentHex;
    ctx.fill();

    // LED belakang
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
          ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
          : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
        const badgeText = needsLift
          ? `${track.swipeInfo.swipes}× Swipe (${track.swipeInfo.liftOffs}× Lift-off)`
          : '1× Swipe (Aman muat!)';

        return `
          <div class="rounded-2xl bg-white dark:bg-[#222327] border border-zinc-200 dark:border-[#32343a] shadow-xs p-4 flex flex-col gap-2.5" data-pad-card="${p.id}">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.color}"></span>
                <span class="text-sm font-bold text-zinc-900 dark:text-[#f2f3f5] truncate">${this._escapeHtml(p.name)}</span>
              </div>
              <span class="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg border ${badgeClass} shrink-0">${badgeText}</span>
            </div>
            <div class="flex items-end justify-between text-xs text-zinc-500 dark:text-[#949ba4]">
              <div>
                <div class="text-[11px] text-zinc-500 dark:text-[#949ba4]">Jarak ${scenarioName}</div>
                <div class="font-mono text-lg font-extrabold text-zinc-900 dark:text-[#f2f3f5] tabular-nums">${formatCm(track.requiredCm)} cm</div>
              </div>
              <div class="text-right">
                <span class="inline-block text-[11px] font-mono text-zinc-500 dark:text-[#949ba4]" data-pad-live="${p.id}">Siap</span>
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
        statusEl.className = 'inline-block text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400';
      } else if (ev.state === 'liftoff') {
        statusEl.textContent = `↑ Angkat mouse (#${ev.activeLiftIndex})`;
        statusEl.className = 'inline-block text-[11px] font-mono font-bold text-orange-600 dark:text-orange-400';
      } else {
        statusEl.textContent = `→ Geser #${ev.activeSwipeIndex} (${ev.currentXCm.toFixed(1)} cm)`;
        statusEl.className = 'inline-block text-[11px] font-mono font-semibold text-zinc-700 dark:text-[#b5bac1]';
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
