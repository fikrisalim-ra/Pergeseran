/**
 * Pergeseran (PE-Lab) — Fitur Bonus: Export Kartu Perbandingan (PNG 16:9 untuk Discord)
 * Menggunakan HTML5 Canvas murni (1280×720) + Download PNG & Copy Image to Clipboard.
 */

import { calcDegreesForCm, formatCm, formatEdpi, formatGameSens } from './math.js';
import { store } from './state.js';

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 6;
  const g = parseInt(clean.slice(2, 4), 16) || 182;
  const b = parseInt(clean.slice(4, 6), 16) || 212;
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
    // Hindari potensi canvas tainting jika file dibuka lewat file://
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

/**
 * Gambar logo mouse Pergeseran secara vektor (fallback murni Canvas anti-taint).
 */
function drawFallbackLogo(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);

  // Speed lines
  const lines = [
    { ly: size * 0.24, lw: size * 0.28 },
    { ly: size * 0.5, lw: size * 0.36 },
    { ly: size * 0.76, lw: size * 0.22 },
  ];
  for (const ln of lines) {
    const grad = ctx.createLinearGradient(0, ln.ly, ln.lw, ln.ly);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
    grad.addColorStop(1, '#22d3ee');
    ctx.strokeStyle = grad;
    ctx.lineWidth = size * 0.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, ln.ly);
    ctx.lineTo(ln.lw, ln.ly);
    ctx.stroke();
  }

  // Tilted mouse body
  ctx.translate(size * 0.72, size * 0.52);
  ctx.rotate(0.18);
  drawRoundedRect(ctx, -size * 0.24, -size * 0.38, size * 0.48, size * 0.76, size * 0.24);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();

  // Scroll wheel
  const wheelGrad = ctx.createLinearGradient(0, -size * 0.24, 0, -size * 0.04);
  wheelGrad.addColorStop(0, '#06b6d4');
  wheelGrad.addColorStop(1, '#8b5cf6');
  drawRoundedRect(ctx, -size * 0.06, -size * 0.24, size * 0.12, size * 0.22, size * 0.06);
  ctx.fillStyle = wheelGrad;
  ctx.fill();

  ctx.restore();
}

export class ExportCardController {
  constructor(onToast) {
    this.onToast = onToast || (() => {});
    this.el = {
      openBtn: document.getElementById('export-card-btn'),
      modal: document.getElementById('export-modal'),
      backdrop: document.getElementById('export-modal-backdrop'),
      closeBtn: document.getElementById('export-modal-close'),
      canvas: document.getElementById('export-preview-canvas'),
      downloadBtn: document.getElementById('export-download-btn'),
      copyBtn: document.getElementById('export-copy-btn'),
    };

    this.logoImgPromise = loadSafeImage('./Assets/pergeseran-transparan.png');
    this._bindEvents();
  }

  _bindEvents() {
    this.el.openBtn?.addEventListener('click', () => this.openModal());
    this.el.closeBtn?.addEventListener('click', () => this.closeModal());
    this.el.backdrop?.addEventListener('click', () => this.closeModal());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.el.modal && !this.el.modal.classList.contains('hidden')) {
        this.closeModal();
      }
    });

    this.el.downloadBtn?.addEventListener('click', () => this.downloadPng());
    this.el.copyBtn?.addEventListener('click', () => this.copyToClipboard());
  }

  async openModal() {
    if (!this.el.modal) return;
    this.el.modal.classList.remove('hidden');
    this.el.modal.classList.add('flex');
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

    const profiles = store.getComputedProfiles();
    const logoImg = await this.logoImgPromise;

    // 1. Background slate/navy gelap khas PE-Lab
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, W, H);

    // Glow radial lembut di pojok atas
    const glow1 = ctx.createRadialGradient(220, 60, 20, 220, 60, 560);
    glow1.addColorStop(0, 'rgba(6, 182, 212, 0.16)');
    glow1.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W - 140, H - 80, 20, W - 140, H - 80, 520);
    glow2.addColorStop(0, 'rgba(244, 63, 94, 0.12)');
    glow2.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Grid halus di latar belakang
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Frame utama kartu
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 24);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.72)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.stroke();

    // 2. Header Kartu
    const headerX = 64;
    const headerY = 58;

    // Ikon Pergeseran
    drawRoundedRect(ctx, headerX, headerY, 58, 58, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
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

    // Judul & Subtitle
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Pergeseran', headerX + 74, headerY + 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Perbandingan Sensitivitas Mouse FPS • Normalisasi cm/360°', headerX + 74, headerY + 55);

    // Badge PE-Lab di kanan atas
    const badgeW = 190;
    const badgeH = 40;
    const badgeX = W - 64 - badgeW;
    const badgeY = headerY + 8;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 12);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PE-LAB SERIES', badgeX + badgeW / 2, badgeY + 25);

    // Garis pemisah header
    ctx.beginPath();
    ctx.moveTo(64, 138);
    ctx.lineTo(W - 64, 138);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3. Daftar Profil yang Dibandingkan + Bar Perbandingan Visual
    const listTop = 160;
    const listBottom = 612;
    const availH = listBottom - listTop;
    const count = profiles.length;
    const gap = count >= 4 ? 14 : 20;
    const rowH = Math.min(180, (availH - gap * (count - 1)) / count);
    const maxCm = Math.max(...profiles.map((p) => p.cm360), 50);

    profiles.forEach((p, idx) => {
      const rx = 64;
      const rw = W - 128;
      const ry = listTop + idx * (rowH + gap);

      // Card profil
      drawRoundedRect(ctx, rx, ry, rw, rowH, 16);
      ctx.fillStyle = '#0f1626';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Strip warna aksen di tepi kiri card
      drawRoundedRect(ctx, rx, ry, 8, rowH, 4);
      ctx.fillStyle = p.color;
      ctx.fill();

      const compact = count >= 4;
      const topTextY = ry + (compact ? 32 : 42);

      // Nama Pemain
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${compact ? 22 : 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      const maxNameWidth = 440;
      let displayName = p.name;
      while (ctx.measureText(displayName).width > maxNameWidth && displayName.length > 4) {
        displayName = `${displayName.slice(0, -2)}…`;
      }
      ctx.fillText(displayName, rx + 28, topTextY);

      // Badge Julukan Otomatis di samping nama
      const nameW = ctx.measureText(displayName).width;
      const nickText = `${p.nickname.label.toUpperCase()}`;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      const nickW = ctx.measureText(nickText).width + 24;
      const nickX = rx + 28 + nameW + 14;
      const nickY = topTextY - 19;
      if (nickX + nickW < rx + rw - 250) {
        drawRoundedRect(ctx, nickX, nickY, nickW, 24, 999);
        ctx.fillStyle = hexToRgba(p.color, 0.18);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(p.color, 0.5);
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.fillText(nickText, nickX + nickW / 2, nickY + 16);
      }

      // Meta detail: Game • DPI • Sens • eDPI
      ctx.fillStyle = '#94a3b8';
      ctx.font = `500 ${compact ? 14 : 16}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      const sensDisplay = formatGameSens(p.sens, p.gameInfo.id, true);
      const metaLine = `${p.gameInfo.shortName}  •  ${p.dpi} DPI  •  Sens ${sensDisplay}  •  ${formatEdpi(p.edpi)} eDPI`;
      ctx.fillText(metaLine, rx + 28, topTextY + (compact ? 24 : 30));

      // Angka cm/360° besar di kanan
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${compact ? 30 : 38}px "JetBrains Mono", monospace`;
      ctx.fillText(`${formatCm(p.cm360)} cm`, rx + rw - 28, topTextY + 6);

      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(`${p.in360.toFixed(2)} in/360°  •  ${p.equivalent}`, rx + rw - 28, topTextY + (compact ? 26 : 32));

      // Bar Perbandingan Visual di bagian bawah row
      const barX = rx + 28;
      const barW = rw - 56;
      const barH = compact ? 16 : 22;
      const barY = ry + rowH - barH - (compact ? 16 : 22);

      drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      const fillRatio = Math.max(0.03, p.cm360 / maxCm);
      const fillW = Math.max(barH, barW * fillRatio);
      const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      barGrad.addColorStop(0, hexToRgba(p.color, 0.55));
      barGrad.addColorStop(1, p.color);

      drawRoundedRect(ctx, barX, barY, fillW, barH, barH / 2);
      ctx.fillStyle = barGrad;
      ctx.fill();

      // Label putaran per 10 cm di ujung kanan track bar
      const deg10 = Math.round(calcDegreesForCm(10, p.cm360));
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`10 cm = ${deg10}°`, barX + barW - 10, barY + barH - (compact ? 4 : 6));
    });

    // 4. Footer Ringkasan & Julukan Cepat
    const footerY = 634;
    drawRoundedRect(ctx, 64, footerY, W - 128, 46, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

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

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(verdict, 84, footerY + 28);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('PE-Lab • fikrisalim-ra.github.io/PE-LAB', W - 84, footerY + 28);
  }

  downloadPng() {
    const canvas = this.el.canvas;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'pergeseran-pe-lab.png';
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
