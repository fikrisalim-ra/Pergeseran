/**
 * Pergeseran (PE-Lab) — Fitur Bonus: Export Kartu Perbandingan (PNG 16:9 Dual Theme: Light & Discord Dark)
 * Menggunakan HTML5 Canvas murni (1280×720) + pilihan tema kartu langsung di modal preview.
 */

import { calcDegreesForCm, formatCm, formatEdpi, formatGameSens } from './math.js';
import { store } from './state.js';
import { getReadableAccent, themeManager } from './theme.js';

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 5;
  const g = parseInt(clean.slice(2, 4), 16) || 150;
  const b = parseInt(clean.slice(4, 6), 16) || 105;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadSafeImage(src) {
  return new Promise((resolve) => {
    if (window.location.protocol === 'file:') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawFallbackLogo(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);

  const lines = [
    { ly: size * 0.26, lw: size * 0.28 },
    { ly: size * 0.5, lw: size * 0.36 },
    { ly: size * 0.74, lw: size * 0.22 },
  ];
  for (const ln of lines) {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = size * 0.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, ln.ly);
    ctx.lineTo(ln.lw, ln.ly);
    ctx.stroke();
  }

  ctx.translate(size * 0.72, size * 0.52);
  ctx.rotate(0.18);
  drawRoundedRect(ctx, -size * 0.24, -size * 0.38, size * 0.48, size * 0.76, size * 0.24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  drawRoundedRect(ctx, -size * 0.06, -size * 0.24, size * 0.12, size * 0.22, size * 0.06);
  ctx.fillStyle = '#ea580c';
  ctx.fill();

  ctx.restore();
}

export class ExportCardController {
  constructor(onToast) {
    this.onToast = onToast || (() => {});
    this.el = {
      openBtn: document.getElementById('export-card-btn'),
      modal: document.getElementById('export-modal'),
      modalCard: document.getElementById('export-modal-card'),
      backdrop: document.getElementById('export-modal-backdrop'),
      closeBtn: document.getElementById('export-modal-close'),
      canvas: document.getElementById('export-preview-canvas'),
      downloadBtn: document.getElementById('export-download-btn'),
      copyBtn: document.getElementById('export-copy-btn'),
      cardThemeLightBtn: document.getElementById('export-theme-light'),
      cardThemeDarkBtn: document.getElementById('export-theme-dark'),
    };

    this.cardTheme = themeManager.getTheme();
    this.logoImgPromise = loadSafeImage('./Assets/pergeseran-transparan.png');
    this._bindEvents();
  }

  _bindEvents() {
    this.el.openBtn?.addEventListener('click', () => this.openModal());
    this.el.closeBtn?.addEventListener('click', () => this.closeModal());
    this.el.backdrop?.addEventListener('click', () => this.closeModal());

    this.el.cardThemeLightBtn?.addEventListener('click', () => {
      this.cardTheme = 'light';
      this._updateCardThemeButtons();
      this.renderCard();
    });
    this.el.cardThemeDarkBtn?.addEventListener('click', () => {
      this.cardTheme = 'dark';
      this._updateCardThemeButtons();
      this.renderCard();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.el.modal && !this.el.modal.classList.contains('hidden')) {
        this.closeModal();
      }
    });

    this.el.downloadBtn?.addEventListener('click', () => this.downloadPng());
    this.el.copyBtn?.addEventListener('click', () => this.copyToClipboard());
  }

  _updateCardThemeButtons() {
    const isDark = this.cardTheme === 'dark';
    const setBtn = (btn, active) => {
      if (!btn) return;
      const activeCls = ['bg-white', 'text-zinc-900', 'shadow-xs', 'dark:bg-[#35373c]', 'dark:text-[#f2f3f5]'];
      const idleCls = ['text-zinc-500', 'dark:text-[#949ba4]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    };
    setBtn(this.el.cardThemeLightBtn, !isDark);
    setBtn(this.el.cardThemeDarkBtn, isDark);
  }

  async openModal() {
    if (!this.el.modal) return;
    // Sinkronkan default tema kartu dengan tema aktif aplikasi
    this.cardTheme = themeManager.getTheme();
    this._updateCardThemeButtons();

    this.el.modal.classList.remove('hidden');
    this.el.modal.classList.add('flex');
    if (this.el.modalCard) {
      this.el.modalCard.classList.remove('modal-enter');
      void this.el.modalCard.offsetWidth;
      this.el.modalCard.classList.add('modal-enter');
    }
    await this.renderCard();
  }

  closeModal() {
    if (!this.el.modal) return;
    this.el.modal.classList.add('hidden');
    this.el.modal.classList.remove('flex');
  }

  async renderCard() {
    const canvas = this.el.canvas;
    if (!canvas) return;

    const W = 1280;
    const H = 720;
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = this.cardTheme === 'dark';
    const profiles = store.getComputedProfiles();
    const logoImg = await this.logoImgPromise;

    // Palet warna: Clean Light vs Discord Dark (#1A1A1E / #222327)
    const pal = isDark
      ? {
          bg: '#1a1a1e',
          grid: 'rgba(255, 255, 255, 0.035)',
          glow: 'rgba(249, 115, 22, 0.08)',
          frameBg: '#222327',
          frameBorder: '#32343a',
          iconBg: '#16171a',
          iconBorder: '#35373c',
          title: '#f2f3f5',
          sub: '#b5bac1',
          muted: '#80848e',
          badgeBg: '#2b2d31',
          badgeBorder: '#3f4249',
          badgeText: '#f2f3f5',
          divider: '#32343a',
          rowBg: '#1c1d21',
          rowBorder: '#2f3137',
          barTrack: '#2d2f36',
          barRightTxt: '#b5bac1',
          footerBg: '#141518',
          footerTxt: '#f2f3f5',
          footerMeta: '#949ba4',
        }
      : {
          bg: '#f6f7f8',
          grid: 'rgba(24, 24, 27, 0.045)',
          glow: 'rgba(234, 88, 12, 0.075)',
          frameBg: '#ffffff',
          frameBorder: '#e4e4e7',
          iconBg: '#18181b',
          iconBorder: '#18181b',
          title: '#18181b',
          sub: '#52525b',
          muted: '#71717a',
          badgeBg: '#18181b',
          badgeBorder: '#18181b',
          badgeText: '#ffffff',
          divider: '#e4e4e7',
          rowBg: '#fafafa',
          rowBorder: '#e4e4e7',
          barTrack: '#e4e4e7',
          barRightTxt: '#52525b',
          footerBg: '#18181b',
          footerTxt: '#ffffff',
          footerMeta: '#a1a1aa',
        };

    // 1. Background
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W - 140, 80, 20, W - 140, 80, 560);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Frame utama kartu
    ctx.save();
    ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(24, 24, 27, 0.07)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 24);
    ctx.fillStyle = pal.frameBg;
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 24);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.frameBorder;
    ctx.stroke();

    // 2. Header Kartu
    const headerX = 64;
    const headerY = 56;

    drawRoundedRect(ctx, headerX, headerY, 58, 58, 15);
    ctx.fillStyle = pal.iconBg;
    ctx.fill();
    ctx.strokeStyle = pal.iconBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (logoImg) {
      try {
        ctx.drawImage(logoImg, headerX + 7, headerY + 10, 44, 38);
      } catch {
        drawFallbackLogo(ctx, headerX + 7, headerY + 7, 44);
      }
    } else {
      drawFallbackLogo(ctx, headerX + 7, headerY + 7, 44);
    }

    ctx.fillStyle = pal.title;
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Pergeseran', headerX + 74, headerY + 32);

    ctx.fillStyle = pal.sub;
    ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Perbandingan Sensitivitas Mouse FPS • Normalisasi cm/360°', headerX + 74, headerY + 55);

    const badgeW = 194;
    const badgeH = 40;
    const badgeX = W - 64 - badgeW;
    const badgeY = headerY + 8;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
    ctx.fillStyle = pal.badgeBg;
    ctx.fill();
    ctx.strokeStyle = pal.badgeBorder;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = pal.badgeText;
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PE-LAB SERIES', badgeX + badgeW / 2, badgeY + 25);

    ctx.beginPath();
    ctx.moveTo(64, 136);
    ctx.lineTo(W - 64, 136);
    ctx.strokeStyle = pal.divider;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Daftar Profil + Bar Perbandingan Visual
    const listTop = 158;
    const listBottom = 610;
    const availH = listBottom - listTop;
    const count = profiles.length;
    const gap = count >= 4 ? 14 : 20;
    const rowH = Math.min(180, (availH - gap * (count - 1)) / count);
    const maxCm = Math.max(...profiles.map((p) => p.cm360), 50);

    profiles.forEach((p, idx) => {
      const rx = 64;
      const rw = W - 128;
      const ry = listTop + idx * (rowH + gap);

      drawRoundedRect(ctx, rx, ry, rw, rowH, 16);
      ctx.fillStyle = pal.rowBg;
      ctx.fill();
      ctx.strokeStyle = pal.rowBorder;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      drawRoundedRect(ctx, rx, ry, 8, rowH, 4);
      ctx.fillStyle = p.color;
      ctx.fill();

      const compact = count >= 4;
      const topTextY = ry + (compact ? 32 : 42);

      ctx.fillStyle = pal.title;
      ctx.font = `800 ${compact ? 22 : 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      const maxNameWidth = 440;
      let displayName = p.name;
      while (ctx.measureText(displayName).width > maxNameWidth && displayName.length > 4) {
        displayName = `${displayName.slice(0, -2)}…`;
      }
      ctx.fillText(displayName, rx + 28, topTextY);

      const nameW = ctx.measureText(displayName).width;
      const nickText = p.nickname.label.toUpperCase();
      ctx.font = '700 12px "JetBrains Mono", monospace';
      const nickW = ctx.measureText(nickText).width + 24;
      const nickX = rx + 28 + nameW + 14;
      const nickY = topTextY - 19;
      if (nickX + nickW < rx + rw - 260) {
        drawRoundedRect(ctx, nickX, nickY, nickW, 24, 999);
        ctx.fillStyle = hexToRgba(p.color, isDark ? 0.18 : 0.12);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(p.color, 0.45);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = getReadableAccent(p.color, isDark);
        ctx.textAlign = 'center';
        ctx.fillText(nickText, nickX + nickW / 2, nickY + 16);
      }

      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${compact ? 14 : 16}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      const sensDisplay = formatGameSens(p.sens, p.gameInfo.id, true);
      const metaLine = `${p.gameInfo.shortName}  •  ${p.dpi} DPI  •  Sens ${sensDisplay}  •  ${formatEdpi(p.edpi)} eDPI`;
      ctx.fillText(metaLine, rx + 28, topTextY + (compact ? 24 : 30));

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.title;
      ctx.font = `800 ${compact ? 30 : 38}px "JetBrains Mono", monospace`;
      ctx.fillText(`${formatCm(p.cm360)} cm`, rx + rw - 28, topTextY + 6);

      ctx.fillStyle = pal.muted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${p.in360.toFixed(2)} in/360°  •  ${p.equivalent}`, rx + rw - 28, topTextY + (compact ? 26 : 32));

      const barX = rx + 28;
      const barW = rw - 56;
      const barH = compact ? 16 : 22;
      const barY = ry + rowH - barH - (compact ? 16 : 22);

      drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
      ctx.fillStyle = pal.barTrack;
      ctx.fill();

      const fillRatio = Math.max(0.03, p.cm360 / maxCm);
      const fillW = Math.max(barH, barW * fillRatio);
      const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      barGrad.addColorStop(0, hexToRgba(p.color, 0.72));
      barGrad.addColorStop(1, p.color);

      drawRoundedRect(ctx, barX, barY, fillW, barH, barH / 2);
      ctx.fillStyle = barGrad;
      ctx.fill();

      const deg10 = Math.round(calcDegreesForCm(10, p.cm360));
      ctx.fillStyle = fillRatio > 0.85 ? '#ffffff' : pal.barRightTxt;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`10 cm = ${deg10}°`, barX + barW - 12, barY + barH - (compact ? 4 : 6));
    });

    // 4. Footer Ringkasan
    const footerY = 632;
    drawRoundedRect(ctx, 64, footerY, W - 128, 48, 12);
    ctx.fillStyle = pal.footerBg;
    ctx.fill();

    const sorted = [...profiles].sort((a, b) => a.cm360 - b.cm360);
    const fastest = sorted[0];
    const slowest = sorted[sorted.length - 1];
    const ratio = slowest.cm360 / fastest.cm360;

    let verdict = '';
    if (ratio < 1.03) {
      verdict = `Sensitivitas fisik seimbang (${formatCm(fastest.cm360)} cm/360° • ${fastest.nickname.label})`;
    } else {
      verdict = `${fastest.name} (${fastest.nickname.label}) ${ratio.toFixed(2)}× lebih cepat dari ${slowest.name} (${slowest.nickname.label})`;
    }

    ctx.fillStyle = pal.footerTxt;
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(verdict, 84, footerY + 29);

    ctx.fillStyle = pal.footerMeta;
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('PE-Lab • fikrisalim-ra.github.io/PE-LAB', W - 84, footerY + 29);
  }

  downloadPng() {
    const canvas = this.el.canvas;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `pergeseran-pe-lab-${this.cardTheme}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      this.onToast('Kartu PNG berhasil diunduh! Siap kirim ke Discord.');
    } catch (err) {
      console.error('Gagal mengunduh PNG:', err);
      this.onToast('Gagal mengekspor PNG. Coba buka lewat HTTP/GitHub Pages.');
    }
  }

  async copyToClipboard() {
    const canvas = this.el.canvas;
    if (!canvas) return;

    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      this.onToast('Browser belum mendukung Copy Image. Pakai tombol Download PNG ya!');
      return;
    }

    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Canvas toBlob gagal');
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      this.onToast('Gambar tersalin ke clipboard! Tinggal Ctrl+V di Discord.');
    } catch (err) {
      console.error('Copy clipboard gagal:', err);
      this.onToast('Izin clipboard ditolak browser. Pakai tombol Download PNG aja!');
    }
  }
}
