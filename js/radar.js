/**
 * Pergeseran (PE-Lab) — Tab 3: Radar / Helikopter (Top-Down 2D — Clean Light Mode)
 * Dial radar instrumen presisi terang dengan kerucut FOV 90° untuk semua profil aktif.
 */

import { calcDegreesForCm, calcTurns, clamp, formatCm, formatDeg, formatTurns, normalizeAngle360 } from './math.js';
import { store } from './state.js';
import { getReadableAccent, themeManager } from './theme.js';

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 5;
  const g = parseInt(clean.slice(2, 4), 16) || 150;
  const b = parseInt(clean.slice(4, 6), 16) || 105;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class RadarViewController {
  constructor() {
    this.el = {
      grid: document.getElementById('radar-grid'),
      slider: document.getElementById('radar-cm-slider'),
      readout: document.getElementById('radar-cm-readout'),
      playBtn: document.getElementById('radar-play-btn'),
      resetBtn: document.getElementById('radar-reset-btn'),
      quickBtns: document.querySelectorAll('[data-radar-cm]'),
    };

    this.distanceCm = 15;
    this.maxCm = 30;
    this.isActiveTab = false;
    this.isPlaying = false;
    this.rafId = null;
    this.animStart = 0;
    this.animDurationMs = 2400;

    this.cards = [];

    this._bindEvents();
    themeManager.subscribe(() => this.renderAll());
    this.rebuildCards();
  }

  _bindEvents() {
    this.el.slider?.addEventListener('input', (e) => {
      this.stopAnimation();
      this.distanceCm = clamp(parseFloat(e.target.value) || 0, 0, this.maxCm);
      this._updateReadout();
      this.renderAll();
    });

    this.el.playBtn?.addEventListener('click', () => {
      if (this.isPlaying) {
        this.stopAnimation();
      } else {
        this.startAnimation();
      }
    });

    this.el.resetBtn?.addEventListener('click', () => {
      this.stopAnimation();
      this.distanceCm = 0;
      this._updateReadout();
      this.renderAll();
    });

    this.el.quickBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.stopAnimation();
        const target = parseFloat(btn.getAttribute('data-radar-cm')) || 0;
        this.distanceCm = clamp(target, 0, this.maxCm);
        this._updateReadout();
        this.renderAll();
      });
    });

    this._updateReadout();
  }

  startAnimation() {
    this.isPlaying = true;
    this.animStart = performance.now();
    this._updatePlayBtn();

    const tick = (now) => {
      if (!this.isPlaying || !this.isActiveTab) {
        this.rafId = null;
        return;
      }
      const rawT = clamp((now - this.animStart) / this.animDurationMs, 0, 1);
      const eased = rawT < 0.1
        ? (rawT / 0.1) * (rawT / 0.1) * 0.05
        : rawT > 0.9
          ? 0.95 + (1 - Math.pow((1 - rawT) / 0.1, 2)) * 0.05
          : 0.05 + ((rawT - 0.1) / 0.8) * 0.9;

      this.distanceCm = eased * this.maxCm;
      this._updateReadout();
      this.renderAll();

      if (rawT >= 1) {
        this.distanceCm = this.maxCm;
        this._updateReadout();
        this.renderAll();
        this.stopAnimation();
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopAnimation() {
    this.isPlaying = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this._updatePlayBtn();
  }

  _updatePlayBtn() {
    if (!this.el.playBtn) return;
    if (this.isPlaying) {
      this.el.playBtn.innerHTML = `
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
        <span>Pause</span>
      `;
    } else {
      this.el.playBtn.innerHTML = `
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>
        <span>Play Animation (0 → 30 cm)</span>
      `;
    }
  }

  _updateReadout() {
    if (this.el.readout) {
      this.el.readout.textContent = `${this.distanceCm.toFixed(1)} cm`;
    }
    if (this.el.slider) {
      this.el.slider.value = String(this.distanceCm);
    }
  }

  setActive(active) {
    this.isActiveTab = active;
    if (!active) {
      this.stopAnimation();
    } else {
      this.renderAll();
    }
  }

  syncWithStore(_state, _computed, reason) {
    if (reason === 'profiles-value') {
      const profiles = store.getComputedProfiles();
      if (profiles.length === this.cards.length) {
        profiles.forEach((p, idx) => {
          this.cards[idx].profile = p;
          if (this.cards[idx].nameEl) this.cards[idx].nameEl.textContent = p.name;
          if (this.cards[idx].metaEl) {
            this.cards[idx].metaEl.textContent = `${p.gameInfo.shortName} • ${formatCm(p.cm360)} cm/360°`;
          }
          if (this.cards[idx].dotEl) this.cards[idx].dotEl.style.backgroundColor = p.color;
        });
        this.renderAll();
        return;
      }
    }
    this.rebuildCards();
  }

  rebuildCards() {
    if (!this.el.grid) return;
    const profiles = store.getComputedProfiles();

    const gridCols =
      profiles.length === 3
        ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        : 'grid-cols-1 md:grid-cols-2';

    this.el.grid.className = `grid ${gridCols} gap-5`;

    this.el.grid.innerHTML = profiles
      .map(
        (p) => `
        <div class="rounded-2xl bg-white dark:bg-[#222327] border border-zinc-200 dark:border-[#32343a] shadow-xs hover:shadow-md transition-shadow p-5 flex flex-col items-center gap-4 relative overflow-hidden">
          <div class="w-full flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-3 h-3 rounded-full shrink-0" style="background:${p.color}" data-radar-dot="${p.id}"></span>
              <div class="min-w-0">
                <div class="text-sm font-bold text-zinc-900 dark:text-[#f2f3f5] truncate" data-radar-name="${p.id}">${this._escapeHtml(p.name)}</div>
                <div class="text-xs font-mono text-zinc-500 dark:text-[#949ba4]" data-radar-meta="${p.id}">${p.gameInfo.shortName} • ${formatCm(p.cm360)} cm/360°</div>
              </div>
            </div>
          </div>

          <div class="relative w-full max-w-[264px] aspect-square flex items-center justify-center">
            <canvas class="w-full h-full block" data-radar-canvas="${p.id}"></canvas>
          </div>

          <div class="w-full rounded-xl bg-zinc-50 dark:bg-[#1a1a1e] border border-zinc-200/90 dark:border-[#303238] px-3.5 py-3 flex flex-col gap-1.5">
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-mono text-xl font-extrabold text-zinc-900 dark:text-[#f2f3f5] tabular-nums" data-radar-deg="${p.id}">0.0°</span>
              <span class="font-mono text-xs font-bold tabular-nums" data-radar-turns="${p.id}">0.00× putaran</span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-zinc-500 dark:text-[#949ba4] font-mono" data-radar-heading="${p.id}">Hadap: 0°</span>
              <span class="font-semibold text-zinc-700 dark:text-[#dbdee1]" data-radar-mood="${p.id}">—</span>
            </div>
          </div>
        </div>
      `,
      )
      .join('');

    this.cards = profiles.map((p) => ({
      profile: p,
      canvas: this.el.grid.querySelector(`[data-radar-canvas="${p.id}"]`),
      nameEl: this.el.grid.querySelector(`[data-radar-name="${p.id}"]`),
      metaEl: this.el.grid.querySelector(`[data-radar-meta="${p.id}"]`),
      dotEl: this.el.grid.querySelector(`[data-radar-dot="${p.id}"]`),
      degEl: this.el.grid.querySelector(`[data-radar-deg="${p.id}"]`),
      turnsEl: this.el.grid.querySelector(`[data-radar-turns="${p.id}"]`),
      headingEl: this.el.grid.querySelector(`[data-radar-heading="${p.id}"]`),
      moodEl: this.el.grid.querySelector(`[data-radar-mood="${p.id}"]`),
    }));

    this.renderAll();
  }

  renderAll() {
    for (const card of this.cards) {
      this._renderSingleRadar(card);
    }
  }

  _renderSingleRadar(card) {
    const { profile, canvas } = card;
    if (!canvas) return;

    const isDark = themeManager.isDark();
    const totalDeg = calcDegreesForCm(this.distanceCm, profile.cm360);
    const turns = calcTurns(totalDeg);
    const heading = normalizeAngle360(totalDeg);

    if (card.degEl) card.degEl.textContent = `${formatDeg(totalDeg, 1)}°`;
    if (card.turnsEl) {
      card.turnsEl.textContent = `${formatTurns(turns)}× putaran`;
      card.turnsEl.style.color = getReadableAccent(profile.color, isDark);
    }
    if (card.headingEl) card.headingEl.textContent = `Hadap: ${Math.round(heading)}°`;
    if (card.moodEl) {
      if (this.distanceCm <= 0.05) {
        card.moodEl.textContent = 'Siap geser';
      } else if (turns >= 2.0) {
        card.moodEl.textContent = '🚁 Mode Helikopter!';
      } else if (turns >= 1.0) {
        card.moodEl.textContent = '🌀 Udah muter 360°+';
      } else if (totalDeg >= 160) {
        card.moodEl.textContent = '👀 Cek belakang aman';
      } else if (totalDeg >= 75) {
        card.moodEl.textContent = '🎯 Masuk area flick';
      } else {
        card.moodEl.textContent = '🐢 Baru nengok dikit';
      }
    }

    const size = 264;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 28;
    const color = profile.color;

    // 1. Dial radar (Light Studio vs Discord Dark)
    const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, radius);
    bgGrad.addColorStop(0, isDark ? '#282a2f' : '#ffffff');
    bgGrad.addColorStop(1, isDark ? '#1a1b1e' : '#f4f4f5');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    [0.33, 0.66, 1].forEach((f, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
      ctx.strokeStyle = isDark
        ? idx === 2
          ? '#43464e'
          : '#313339'
        : idx === 2
          ? '#d4d4d8'
          : '#e4e4e7';
      ctx.lineWidth = idx === 2 ? 1.5 : 1;
      ctx.stroke();
    });

    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.strokeStyle = isDark ? '#313339' : '#e4e4e7';
    ctx.lineWidth = 1;
    ctx.stroke();

    const labels = [
      { txt: '0°', x: cx, y: cy - radius - 9, align: 'center' },
      { txt: '90°', x: cx + radius + 7, y: cy + 3, align: 'left' },
      { txt: '180°', x: cx, y: cy + radius + 16, align: 'center' },
      { txt: '270°', x: cx - radius - 7, y: cy + 3, align: 'right' },
    ];
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = isDark ? '#949ba4' : '#71717a';
    for (const lb of labels) {
      ctx.textAlign = lb.align;
      ctx.fillText(lb.txt, lb.x, lb.y);
    }
    ctx.textAlign = 'center';

    // 2. Busur jejak rotasi di tepi luar radar
    const startAngle = -Math.PI / 2;
    const currentRad = startAngle + (totalDeg * Math.PI) / 180;

    if (totalDeg > 0.5) {
      if (turns >= 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius - 3, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(color, 0.22);
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      const remRad = ((totalDeg % 360) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 3, startAngle, startAngle + (remRad === 0 && totalDeg > 0 ? Math.PI * 2 : remRad));
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 3. Motion trail baling-baling kalau rotasi >= 1 putaran
    if (turns >= 1) {
      const trailArc = Math.min(Math.PI * 1.4, (turns - 0.5) * 0.7);
      const steps = 12;
      for (let i = 0; i < steps; i++) {
        const a1 = currentRad - (trailArc * (i + 1)) / steps;
        const a2 = currentRad - (trailArc * i) / steps;
        const alpha = ((steps - i) / steps) * 0.14;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius * 0.88, a1, a2);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(color, alpha);
        ctx.fill();
      }
    }

    // 4. Kerucut pandang (FOV Cone 90° => ±45°)
    const halfFov = Math.PI / 4;
    const fovGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.92);
    fovGrad.addColorStop(0, hexToRgba(color, 0.36));
    fovGrad.addColorStop(0.65, hexToRgba(color, 0.14));
    fovGrad.addColorStop(1, hexToRgba(color, 0.03));

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius * 0.92, currentRad - halfFov, currentRad + halfFov);
    ctx.closePath();
    ctx.fillStyle = fovGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(currentRad - halfFov) * radius * 0.92, cy + Math.sin(currentRad - halfFov) * radius * 0.92);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(currentRad + halfFov) * radius * 0.92, cy + Math.sin(currentRad + halfFov) * radius * 0.92);
    ctx.strokeStyle = hexToRgba(color, 0.7);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Garis tengah aim kontras (charcoal di Light, off-white di Discord Dark)
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(currentRad) * radius * 0.94, cy + Math.sin(currentRad) * radius * 0.94);
    ctx.strokeStyle = isDark ? '#f2f3f5' : '#18181b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 5. Ikon Karakter CS2 di tengah
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(currentRad + Math.PI / 2);

    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-6, -9);
    ctx.lineTo(6, -9);
    ctx.closePath();
    ctx.fillStyle = isDark ? '#f2f3f5' : '#18181b';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isDark ? '#1a1b1e' : '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    // 6. Pill indikator putaran jika >= 1× putaran
    if (turns >= 1) {
      const badgeTxt = `×${turns.toFixed(1)}`;
      ctx.font = '800 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(badgeTxt).width + 14;
      const bx = cx - tw / 2;
      const by = cy + 26;

      ctx.fillStyle = isDark ? '#1e1f22' : '#ffffff';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 21, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDark ? '#f2f3f5' : '#18181b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, cx, by + 11);
    }

    ctx.restore();
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
