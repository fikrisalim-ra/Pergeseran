/**
 * Pergeseran (PE-Lab) — Tab 5: Konverter Sens & Kalkulator eDPI + DPI Swapper
 * Menggunakan registry GAMES terpusat & perhitungan floating-point penuh dari math.js.
 */

import {
  calcCmPer360,
  calcCountsPer360,
  calcDegPerCount,
  calcEdpi,
  calcInPer360,
  convertSensitivity,
  evaluateProComparison,
  formatCm,
  formatEdpi,
  formatGameSens,
  formatInt,
  GAME_LIST,
  GAMES,
  getAimStyleCategory,
  parsePositiveDecimal,
  swapDpiSensitivity,
} from './math.js';
import { GamePicker } from './gamePicker.js';
import { store } from './state.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function copyPlainText(text, onToast, successMsg) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    onToast(successMsg);
  } catch {
    onToast('Gagal menyalin otomatis — silakan salin manual dari kotak hasil.');
  }
}

export class ConverterController {
  constructor(onToast) {
    this.onToast = onToast || (() => {});

    this.el = {
      // Bagian A: Sensitivity Converter
      srcGameSlot: document.getElementById('conv-src-game-picker'),
      dstGameSlot: document.getElementById('conv-dst-game-picker'),
      srcSensInput: document.getElementById('conv-src-sens'),
      srcSensUnit: document.getElementById('conv-src-sens-unit'),
      srcDpiInput: document.getElementById('conv-src-dpi'),
      dstDpiInput: document.getElementById('conv-dst-dpi'),
      dpiLinkBadge: document.getElementById('conv-dpi-link-badge'),
      dpiRelinkBtn: document.getElementById('conv-dpi-relink-btn'),
      swapBtn: document.getElementById('conv-swap-btn'),
      srcDpiPresets: document.querySelectorAll('[data-conv-src-dpi]'),

      // Kotak Hasil Utama Converter
      resultMain: document.getElementById('conv-result-main'),
      resultGameLabel: document.getElementById('conv-result-game-label'),
      resultInvalidHint: document.getElementById('conv-invalid-hint'),
      copyMainBtn: document.getElementById('conv-copy-btn'),
      exactSensOut: document.getElementById('conv-exact-sens'),
      cm360Out: document.getElementById('conv-cm360'),
      in360Out: document.getElementById('conv-in360'),
      counts360Out: document.getElementById('conv-counts360'),
      degPerCountOut: document.getElementById('conv-degpercount'),
      srcEdpiOut: document.getElementById('conv-src-edpi'),
      dstEdpiOut: document.getElementById('conv-dst-edpi'),

      // Integrasi Pergeseran (Kirim ke Simulator 3D)
      sendSlotABtn: document.getElementById('conv-send-a'),
      sendSlotBBtn: document.getElementById('conv-send-b'),
      sendBoth3dBtn: document.getElementById('conv-send-both-3d'),
      slotALabel: document.getElementById('conv-slot-a-name'),
      slotBLabel: document.getElementById('conv-slot-b-name'),

      // Multi-Game Cheat Sheet
      cheatSearch: document.getElementById('conv-cheat-search'),
      cheatBody: document.getElementById('conv-cheat-body'),
      cheatDpiLabel: document.getElementById('conv-cheat-dpi-label'),

      // Bagian B1: eDPI Calculator
      edpiGameSlot: document.getElementById('edpi-game-picker'),
      edpiDpiInput: document.getElementById('edpi-dpi-input'),
      edpiSensInput: document.getElementById('edpi-sens-input'),
      edpiSensUnit: document.getElementById('edpi-sens-unit'),
      edpiDpiPresets: document.querySelectorAll('[data-edpi-dpi]'),
      edpiValOut: document.getElementById('edpi-val-out'),
      edpiCmOut: document.getElementById('edpi-cm-out'),
      edpiInOut: document.getElementById('edpi-in-out'),
      edpiCountsOut: document.getElementById('edpi-counts-out'),
      edpiStyleBadge: document.getElementById('edpi-style-badge'),
      edpiStyleDesc: document.getElementById('edpi-style-desc'),
      edpiProVerdict: document.getElementById('edpi-pro-verdict'),
      edpiProNote: document.getElementById('edpi-pro-note'),
      edpiProBarZone: document.getElementById('edpi-pro-zone'),
      edpiProBarAvg: document.getElementById('edpi-pro-avg'),
      edpiProBarUser: document.getElementById('edpi-pro-user'),
      edpiProLabels: document.getElementById('edpi-pro-labels'),
      edpiInvalidHint: document.getElementById('edpi-invalid-hint'),
      edpiSendABtn: document.getElementById('edpi-send-a'),
      edpiSendBBtn: document.getElementById('edpi-send-b'),

      // Bagian B2: DPI Swapper
      swapperGameSlot: document.getElementById('swapper-game-picker'),
      swapperOldDpi: document.getElementById('swapper-old-dpi'),
      swapperOldSens: document.getElementById('swapper-old-sens'),
      swapperOldSensUnit: document.getElementById('swapper-old-sens-unit'),
      swapperNewDpi: document.getElementById('swapper-new-dpi'),
      swapperDpiPresets: document.querySelectorAll('[data-swapper-new-dpi]'),
      swapperResultMain: document.getElementById('swapper-result-main'),
      swapperResultExact: document.getElementById('swapper-result-exact'),
      swapperCopyBtn: document.getElementById('swapper-copy-btn'),
      swapperVerifyEdpi: document.getElementById('swapper-verify-edpi'),
      swapperVerifyCm: document.getElementById('swapper-verify-cm'),
      swapperInvalidHint: document.getElementById('swapper-invalid-hint'),
    };

    // State Bagian A (Converter)
    this.conv = {
      sourceGame: 'cs2',
      targetGame: 'valorant',
      sourceSensRaw: '1.6',
      sourceDpiRaw: '800',
      targetDpiRaw: '800',
      targetDpiLinked: true,
      cheatFilter: '',
      lastResult: null,
    };

    // State Bagian B1 (eDPI Calculator)
    this.edpiCalc = {
      game: 'valorant',
      dpiRaw: '800',
      sensRaw: '0.35',
      lastValid: null,
    };

    // State Bagian B2 (DPI Swapper)
    this.dpiSwapper = {
      game: 'cs2',
      oldDpiRaw: '800',
      oldSensRaw: '1.0',
      newDpiRaw: '1600',
      lastResult: null,
    };

    this._initPickers();
    this._bindEvents();
    this._renderAll();
    this.syncWithStore();
  }

  _initPickers() {
    if (this.el.srcGameSlot) {
      this.srcPicker = new GamePicker(this.el.srcGameSlot, {
        value: this.conv.sourceGame,
        ariaLabel: 'Pilih Game Asal',
        onChange: (gameId) => {
          this.conv.sourceGame = gameId;
          this._updateConverter();
        },
      });
    }

    if (this.el.dstGameSlot) {
      this.dstPicker = new GamePicker(this.el.dstGameSlot, {
        value: this.conv.targetGame,
        ariaLabel: 'Pilih Game Tujuan',
        onChange: (gameId) => {
          this.conv.targetGame = gameId;
          this._updateConverter();
        },
      });
    }

    if (this.el.edpiGameSlot) {
      this.edpiPicker = new GamePicker(this.el.edpiGameSlot, {
        value: this.edpiCalc.game,
        ariaLabel: 'Pilih Game untuk Kalkulator eDPI',
        onChange: (gameId) => {
          this.edpiCalc.game = gameId;
          this._updateEdpiCalculator();
        },
      });
    }

    if (this.el.swapperGameSlot) {
      this.swapperPicker = new GamePicker(this.el.swapperGameSlot, {
        value: this.dpiSwapper.game,
        ariaLabel: 'Pilih Game Referensi DPI Swapper',
        compact: true,
        onChange: (gameId) => {
          this.dpiSwapper.game = gameId;
          this._updateDpiSwapper();
        },
      });
    }
  }

  _bindEvents() {
    // ---- Bagian A: Converter ----
    this.el.srcSensInput?.addEventListener('input', (e) => {
      this.conv.sourceSensRaw = e.target.value;
      this._updateConverter();
    });

    this.el.srcDpiInput?.addEventListener('input', (e) => {
      this.conv.sourceDpiRaw = e.target.value;
      if (this.conv.targetDpiLinked) {
        this.conv.targetDpiRaw = e.target.value;
        if (this.el.dstDpiInput) this.el.dstDpiInput.value = e.target.value;
      }
      this._updateConverter();
    });

    this.el.dstDpiInput?.addEventListener('input', (e) => {
      this.conv.targetDpiRaw = e.target.value;
      this.conv.targetDpiLinked =
        e.target.value.trim() === this.conv.sourceDpiRaw.trim() && e.target.value.trim() !== '';
      this._updateConverter();
    });

    this.el.dpiRelinkBtn?.addEventListener('click', () => {
      this.conv.targetDpiLinked = true;
      this.conv.targetDpiRaw = this.conv.sourceDpiRaw;
      if (this.el.dstDpiInput) this.el.dstDpiInput.value = this.conv.sourceDpiRaw;
      this._updateConverter();
    });

    this.el.srcDpiPresets?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dpi = btn.getAttribute('data-conv-src-dpi');
        if (!dpi) return;
        this.conv.sourceDpiRaw = dpi;
        if (this.el.srcDpiInput) this.el.srcDpiInput.value = dpi;
        if (this.conv.targetDpiLinked) {
          this.conv.targetDpiRaw = dpi;
          if (this.el.dstDpiInput) this.el.dstDpiInput.value = dpi;
        }
        this._updateConverter();
      });
    });

    // Tombol Swap (⇄) + animasi putar 180° halus
    this.swapRotation = 0;
    this.el.swapBtn?.addEventListener('click', () => {
      const prevSrcGame = this.conv.sourceGame;
      const prevDstGame = this.conv.targetGame;
      const prevResult = this.conv.lastResult;

      this.conv.sourceGame = prevDstGame;
      this.conv.targetGame = prevSrcGame;

      if (!this.conv.targetDpiLinked) {
        const tmpDpi = this.conv.sourceDpiRaw;
        this.conv.sourceDpiRaw = this.conv.targetDpiRaw;
        this.conv.targetDpiRaw = tmpDpi;
        if (this.el.srcDpiInput) this.el.srcDpiInput.value = this.conv.sourceDpiRaw;
        if (this.el.dstDpiInput) this.el.dstDpiInput.value = this.conv.targetDpiRaw;
      }

      if (prevResult) {
        const newSrcSens = Number(prevResult.exactSens.toFixed(6)).toString();
        this.conv.sourceSensRaw = newSrcSens;
        if (this.el.srcSensInput) this.el.srcSensInput.value = newSrcSens;
      }

      this.srcPicker?.setValue(this.conv.sourceGame);
      this.dstPicker?.setValue(this.conv.targetGame);

      this.swapRotation += 180;
      const iconSpan = this.el.swapBtn.querySelector('span');
      if (iconSpan) {
        iconSpan.style.transform = `rotate(${this.swapRotation}deg)`;
      }

      this._updateConverter(true);
    });

    // Copy Converted Sens dengan feedback tombol langsung
    this.el.copyMainBtn?.addEventListener('click', () => {
      if (!this.conv.lastResult) return;
      copyPlainText(
        this.conv.lastResult.roundedSens,
        this.onToast,
        `Sens ${this.conv.lastResult.displaySens} (${this.conv.lastResult.targetGame.shortName}) disalin!`,
      );
      this._flashCopyBtn(this.el.copyMainBtn);
    });

    // Kirim hasil konversi ke Simulator 3D (Profil A / Profil B / Adu Keduanya)
    this.el.sendSlotABtn?.addEventListener('click', () => this._sendConvertedToSlot('a'));
    this.el.sendSlotBBtn?.addEventListener('click', () => this._sendConvertedToSlot('b'));
    this.el.sendBoth3dBtn?.addEventListener('click', () => this._compareSourceVsTargetIn3D());

    // Search filter pada Multi-Game Cheat Sheet
    this.el.cheatSearch?.addEventListener('input', (e) => {
      this.conv.cheatFilter = e.target.value;
      this._renderCheatSheet();
    });

    // ---- Bagian B1: eDPI Calculator ----
    this.el.edpiDpiInput?.addEventListener('input', (e) => {
      this.edpiCalc.dpiRaw = e.target.value;
      this._updateEdpiCalculator();
    });
    this.el.edpiSensInput?.addEventListener('input', (e) => {
      this.edpiCalc.sensRaw = e.target.value;
      this._updateEdpiCalculator();
    });
    this.el.edpiDpiPresets?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dpi = btn.getAttribute('data-edpi-dpi');
        if (!dpi) return;
        this.edpiCalc.dpiRaw = dpi;
        if (this.el.edpiDpiInput) this.el.edpiDpiInput.value = dpi;
        this._updateEdpiCalculator();
      });
    });

    this.el.edpiSendABtn?.addEventListener('click', () => this._sendEdpiToSlot('a'));
    this.el.edpiSendBBtn?.addEventListener('click', () => this._sendEdpiToSlot('b'));

    // ---- Bagian B2: DPI Swapper ----
    this.el.swapperOldDpi?.addEventListener('input', (e) => {
      this.dpiSwapper.oldDpiRaw = e.target.value;
      this._updateDpiSwapper();
    });
    this.el.swapperOldSens?.addEventListener('input', (e) => {
      this.dpiSwapper.oldSensRaw = e.target.value;
      this._updateDpiSwapper();
    });
    this.el.swapperNewDpi?.addEventListener('input', (e) => {
      this.dpiSwapper.newDpiRaw = e.target.value;
      this._updateDpiSwapper();
    });
    this.el.swapperDpiPresets?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dpi = btn.getAttribute('data-swapper-new-dpi');
        if (!dpi) return;
        this.dpiSwapper.newDpiRaw = dpi;
        if (this.el.swapperNewDpi) this.el.swapperNewDpi.value = dpi;
        this._updateDpiSwapper();
      });
    });
    this.el.swapperCopyBtn?.addEventListener('click', () => {
      if (!this.dpiSwapper.lastResult) return;
      copyPlainText(
        this.dpiSwapper.lastResult.roundedNewSens,
        this.onToast,
        `Sens baru ${this.dpiSwapper.lastResult.displayNewSens} (di ${this.dpiSwapper.newDpiRaw} DPI) disalin!`,
      );
      this._flashCopyBtn(this.el.swapperCopyBtn);
    });
  }

  _flashCopyBtn(btn) {
    if (!btn) return;
    const labelSpan = btn.querySelector('span') || btn;
    const prevText = labelSpan.textContent;
    labelSpan.textContent = '✓ Tersalin';
    clearTimeout(btn._flashTimer);
    btn._flashTimer = setTimeout(() => {
      labelSpan.textContent = prevText;
    }, 1300);
  }

  _sendConvertedToSlot(slot) {
    const res = this.conv.lastResult;
    const tDpi = parsePositiveDecimal(this.conv.targetDpiRaw);
    if (!res || tDpi === null) {
      this.onToast('Isi angka DPI & Sensitivity yang valid dulu ya!');
      return;
    }

    const updated = store.sendToArenaSlot(slot, {
      name: `${res.targetGame.shortName} (${res.displaySens})`,
      game: res.targetGame.id,
      dpi: tDpi,
      sens: res.exactSens,
    });

    if (updated) {
      this.onToast(`Berhasil dikirim ke Profil ${slot.toUpperCase()} (${formatCm(updated.cm360)} cm/360°)!`);
    }
  }

  _compareSourceVsTargetIn3D() {
    const res = this.conv.lastResult;
    const sDpi = parsePositiveDecimal(this.conv.sourceDpiRaw);
    const sSens = parsePositiveDecimal(this.conv.sourceSensRaw);
    const tDpi = parsePositiveDecimal(this.conv.targetDpiRaw);
    if (!res || sDpi === null || sSens === null || tDpi === null) {
      this.onToast('Isi angka DPI & Sensitivity yang valid dulu ya!');
      return;
    }

    store.sendToArenaSlot('a', {
      name: `${res.sourceGame.shortName} (${formatGameSens(sSens, res.sourceGame.id)})`,
      game: res.sourceGame.id,
      dpi: sDpi,
      sens: sSens,
    });
    store.sendToArenaSlot('b', {
      name: `${res.targetGame.shortName} (${res.displaySens})`,
      game: res.targetGame.id,
      dpi: tDpi,
      sens: res.exactSens,
    });

    store.setActiveTab('arena3d');
    this.onToast('Asal → Profil A, Hasil → Profil B! Coba geser di 3D Arena — putarannya 100% identik!');
  }

  _sendEdpiToSlot(slot) {
    const data = this.edpiCalc.lastValid;
    if (!data) {
      this.onToast('Isi angka DPI & Sensitivity yang valid dulu ya!');
      return;
    }
    const updated = store.sendToArenaSlot(slot, {
      name: `${data.game.shortName} (${formatEdpi(data.edpi)} eDPI)`,
      game: data.game.id,
      dpi: data.dpi,
      sens: data.sens,
    });
    if (updated) {
      this.onToast(`Profil ${slot.toUpperCase()} diperbarui (${formatCm(updated.cm360)} cm/360°)!`);
    }
  }

  syncWithStore() {
    const profileA = store.getProfileById(store.state.arenaLeftId);
    const profileB = store.getProfileById(store.state.arenaRightId);
    if (this.el.slotALabel) this.el.slotALabel.textContent = profileA.name;
    if (this.el.slotBLabel) this.el.slotBLabel.textContent = profileB.name;
  }

  _renderAll() {
    if (this.el.srcSensInput) this.el.srcSensInput.value = this.conv.sourceSensRaw;
    if (this.el.srcDpiInput) this.el.srcDpiInput.value = this.conv.sourceDpiRaw;
    if (this.el.dstDpiInput) this.el.dstDpiInput.value = this.conv.targetDpiRaw;

    if (this.el.edpiDpiInput) this.el.edpiDpiInput.value = this.edpiCalc.dpiRaw;
    if (this.el.edpiSensInput) this.el.edpiSensInput.value = this.edpiCalc.sensRaw;

    if (this.el.swapperOldDpi) this.el.swapperOldDpi.value = this.dpiSwapper.oldDpiRaw;
    if (this.el.swapperOldSens) this.el.swapperOldSens.value = this.dpiSwapper.oldSensRaw;
    if (this.el.swapperNewDpi) this.el.swapperNewDpi.value = this.dpiSwapper.newDpiRaw;

    this._updateConverter();
    this._updateEdpiCalculator();
    this._updateDpiSwapper();
  }

  _updateConverter(animatePop = false) {
    const srcGame = GAMES[this.conv.sourceGame] || GAMES.cs2;
    const dstGame = GAMES[this.conv.targetGame] || GAMES.valorant;

    if (this.el.srcSensUnit) {
      this.el.srcSensUnit.textContent = srcGame.unit || '';
      this.el.srcSensUnit.classList.toggle('hidden', !srcGame.unit);
    }

    if (this.el.dpiLinkBadge) {
      this.el.dpiLinkBadge.classList.toggle('hidden', !this.conv.targetDpiLinked);
    }
    if (this.el.dpiRelinkBtn) {
      this.el.dpiRelinkBtn.classList.toggle('hidden', this.conv.targetDpiLinked);
    }

    // Highlight tombol preset DPI Asal (Light + Discord Dark)
    const srcDpiNum = parsePositiveDecimal(this.conv.sourceDpiRaw);
    this.el.srcDpiPresets?.forEach((btn) => {
      const val = Number(btn.getAttribute('data-conv-src-dpi'));
      const active = srcDpiNum === val;
      const activeCls = ['bg-zinc-900', 'border-zinc-900', 'text-white', 'dark:bg-[#f2f3f5]', 'dark:border-[#f2f3f5]', 'dark:text-[#18181b]'];
      const idleCls = ['bg-white', 'border-zinc-300', 'text-zinc-600', 'dark:bg-[#1a1a1e]', 'dark:border-[#35373c]', 'dark:text-[#b5bac1]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    });

    const result = convertSensitivity(
      this.conv.sourceDpiRaw,
      this.conv.sourceSensRaw,
      srcGame.id,
      this.conv.targetDpiRaw,
      dstGame.id,
    );
    this.conv.lastResult = result;

    if (this.el.resultGameLabel) {
      this.el.resultGameLabel.textContent = `${dstGame.name} • ${this.conv.targetDpiRaw || '—'} DPI`;
    }

    if (!result) {
      if (this.el.resultMain) this.el.resultMain.textContent = '—';
      this.el.resultInvalidHint?.classList.remove('hidden');
      if (this.el.exactSensOut) this.el.exactSensOut.textContent = '—';
      if (this.el.cm360Out) this.el.cm360Out.textContent = '—';
      if (this.el.in360Out) this.el.in360Out.textContent = '—';
      if (this.el.counts360Out) this.el.counts360Out.textContent = '—';
      if (this.el.degPerCountOut) this.el.degPerCountOut.textContent = '—';
      if (this.el.srcEdpiOut) this.el.srcEdpiOut.textContent = '—';
      if (this.el.dstEdpiOut) this.el.dstEdpiOut.textContent = '—';
      this._renderCheatSheet();
      return;
    }

    this.el.resultInvalidHint?.classList.add('hidden');

    if (this.el.resultMain) {
      this.el.resultMain.textContent = result.displaySens;
      if (animatePop) {
        this.el.resultMain.classList.remove('value-pop');
        void this.el.resultMain.offsetWidth;
        this.el.resultMain.classList.add('value-pop');
      }
    }
    if (this.el.exactSensOut) {
      this.el.exactSensOut.textContent = `${result.exactSens.toFixed(6)}${dstGame.unit || ''}`;
    }
    if (this.el.cm360Out) this.el.cm360Out.textContent = `${formatCm(result.cm360)} cm`;
    if (this.el.in360Out) this.el.in360Out.textContent = `${result.in360.toFixed(2)} in`;
    if (this.el.counts360Out) this.el.counts360Out.textContent = formatInt(result.countsPer360);
    if (this.el.degPerCountOut) this.el.degPerCountOut.textContent = `${result.degPerCount.toFixed(4)}°`;
    if (this.el.srcEdpiOut) this.el.srcEdpiOut.textContent = formatEdpi(result.sourceEdpi);
    if (this.el.dstEdpiOut) this.el.dstEdpiOut.textContent = formatEdpi(result.targetEdpi);

    this._renderCheatSheet();
  }

  _renderCheatSheet() {
    if (!this.el.cheatBody) return;
    const tDpi = parsePositiveDecimal(this.conv.targetDpiRaw);
    if (this.el.cheatDpiLabel) {
      this.el.cheatDpiLabel.textContent = tDpi ? `${formatInt(tDpi)} DPI` : '— DPI';
    }

    const q = this.conv.cheatFilter.trim().toLowerCase();
    const games = q
      ? GAME_LIST.filter(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            g.shortName.toLowerCase().includes(q) ||
            g.aliases.some((a) => a.toLowerCase().includes(q)),
        )
      : GAME_LIST;

    if (games.length === 0) {
      this.el.cheatBody.innerHTML = `
        <tr>
          <td colspan="5" class="py-6 text-center text-xs text-zinc-500">Tidak ada game yang cocok dengan "${escapeHtml(this.conv.cheatFilter)}".</td>
        </tr>
      `;
      return;
    }

    this.el.cheatBody.innerHTML = games
      .map((game) => {
        const res = convertSensitivity(
          this.conv.sourceDpiRaw,
          this.conv.sourceSensRaw,
          this.conv.sourceGame,
          this.conv.targetDpiRaw,
          game.id,
        );
        const isTarget = game.id === this.conv.targetGame;
        const isSource = game.id === this.conv.sourceGame;

        const rowBg = isTarget
          ? 'bg-orange-50/80 hover:bg-orange-50 dark:bg-orange-500/12 dark:hover:bg-orange-500/18'
          : 'hover:bg-zinc-50 dark:hover:bg-[#2b2d31]';

        const badge = isTarget
          ? '<span class="ml-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-100 text-orange-700 border border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/35">TUJUAN</span>'
          : isSource
            ? '<span class="ml-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-200/80 text-zinc-700 border border-zinc-300 dark:bg-[#2b2d31] dark:text-[#dbdee1] dark:border-[#3f4249]">ASAL</span>'
            : '';

        return `
          <tr
            class="transition-colors cursor-pointer ${rowBg}"
            data-cheat-game="${game.id}"
            title="Klik untuk menjadikan ${escapeHtml(game.name)} sebagai Game Tujuan"
          >
            <td class="py-3 px-4">
              <div class="flex items-center flex-wrap gap-y-1">
                <span class="text-xs sm:text-sm font-semibold ${isTarget ? 'text-zinc-900 dark:text-white' : 'text-zinc-800 dark:text-[#dbdee1]'}">${escapeHtml(game.name)}</span>
                ${badge}
              </div>
            </td>
            <td class="py-3 px-4 text-right font-mono tabular-nums">
              <div class="text-sm font-extrabold ${isTarget ? 'text-orange-600 dark:text-orange-400' : 'text-zinc-900 dark:text-[#f2f3f5]'}">${res ? res.displaySens : '—'}</div>
              ${res ? `<div class="text-[10px] text-zinc-500 dark:text-[#80848e]">${res.exactSens.toFixed(6)}</div>` : ''}
            </td>
            <td class="py-3 px-4 text-right font-mono text-xs text-zinc-600 dark:text-[#b5bac1] tabular-nums hidden sm:table-cell">
              ${res ? formatEdpi(res.targetEdpi) : '—'}
            </td>
            <td class="py-3 px-4 text-right font-mono text-xs text-zinc-400 dark:text-[#80848e] tabular-nums hidden md:table-cell">
              ${game.yaw}
            </td>
            <td class="py-3 px-4 text-right">
              <button
                type="button"
                data-cheat-copy="${res ? res.roundedSens : ''}"
                data-cheat-copy-label="${escapeHtml(game.shortName)}"
                ${!res ? 'disabled' : ''}
                class="px-2.5 py-1 rounded-lg bg-white hover:bg-zinc-900 dark:bg-[#1a1a1e] dark:hover:bg-[#35373c] border border-zinc-300 hover:border-zinc-900 dark:border-[#383a40] dark:hover:border-[#4e5058] text-[11px] font-semibold text-zinc-700 hover:text-white dark:text-[#dbdee1] dark:hover:text-white transition-colors cursor-pointer disabled:opacity-40"
              >
                Copy
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    this.el.cheatBody.querySelectorAll('[data-cheat-game]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-cheat-game');
        if (!id || !GAMES[id]) return;
        this.conv.targetGame = id;
        this.dstPicker?.setValue(id);
        this._updateConverter(true);
        this.onToast(`Game Tujuan diganti ke ${GAMES[id].name}`);
      });
    });

    this.el.cheatBody.querySelectorAll('[data-cheat-copy]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = btn.getAttribute('data-cheat-copy');
        const label = btn.getAttribute('data-cheat-copy-label');
        if (!val) return;
        copyPlainText(val, this.onToast, `Sens ${val} (${label}) disalin!`);
        this._flashCopyBtn(btn);
      });
    });
  }

  _updateEdpiCalculator() {
    const game = GAMES[this.edpiCalc.game] || GAMES.valorant;
    if (this.el.edpiSensUnit) {
      this.el.edpiSensUnit.textContent = game.unit || '';
      this.el.edpiSensUnit.classList.toggle('hidden', !game.unit);
    }

    const dpi = parsePositiveDecimal(this.edpiCalc.dpiRaw);
    const sens = parsePositiveDecimal(this.edpiCalc.sensRaw);

    this.el.edpiDpiPresets?.forEach((btn) => {
      const val = Number(btn.getAttribute('data-edpi-dpi'));
      const active = dpi === val;
      const activeCls = ['bg-zinc-900', 'border-zinc-900', 'text-white', 'dark:bg-[#f2f3f5]', 'dark:border-[#f2f3f5]', 'dark:text-[#18181b]'];
      const idleCls = ['bg-white', 'border-zinc-300', 'text-zinc-600', 'dark:bg-[#1a1a1e]', 'dark:border-[#35373c]', 'dark:text-[#b5bac1]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    });

    if (dpi === null || sens === null) {
      this.edpiCalc.lastValid = null;
      this.el.edpiInvalidHint?.classList.remove('hidden');
      if (this.el.edpiValOut) this.el.edpiValOut.textContent = '—';
      if (this.el.edpiCmOut) this.el.edpiCmOut.textContent = '—';
      if (this.el.edpiInOut) this.el.edpiInOut.textContent = '—';
      if (this.el.edpiCountsOut) this.el.edpiCountsOut.textContent = '—';
      return;
    }

    this.el.edpiInvalidHint?.classList.add('hidden');
    const edpi = calcEdpi(dpi, sens);
    const cm360 = calcCmPer360(dpi, sens, game.id);
    const in360 = calcInPer360(dpi, sens, game.id);
    const counts360 = calcCountsPer360(sens, game.id);
    const style = getAimStyleCategory(cm360);
    const pro = evaluateProComparison(edpi, game.id);

    this.edpiCalc.lastValid = { game, dpi, sens, edpi, cm360, in360 };

    if (this.el.edpiValOut) this.el.edpiValOut.textContent = formatEdpi(edpi);
    if (this.el.edpiCmOut) this.el.edpiCmOut.textContent = `${formatCm(cm360)} cm`;
    if (this.el.edpiInOut) this.el.edpiInOut.textContent = `${in360.toFixed(2)} in`;
    if (this.el.edpiCountsOut) this.el.edpiCountsOut.textContent = formatInt(counts360);

    if (this.el.edpiStyleBadge) {
      this.el.edpiStyleBadge.textContent = style.label;
      this.el.edpiStyleBadge.className = `inline-flex items-center px-2.5 py-1 rounded-lg border text-xs font-bold ${style.badgeClass}`;
    }
    if (this.el.edpiStyleDesc) this.el.edpiStyleDesc.textContent = style.desc;

    if (this.el.edpiProVerdict) {
      this.el.edpiProVerdict.textContent = pro.verdict;
      this.el.edpiProVerdict.className = `text-xs font-semibold ${pro.verdictTone}`;
    }
    if (this.el.edpiProNote) this.el.edpiProNote.textContent = pro.note;

    if (this.el.edpiProBarZone) {
      this.el.edpiProBarZone.style.left = `${pro.proMinPct}%`;
      this.el.edpiProBarZone.style.width = `${Math.max(4, pro.proMaxPct - pro.proMinPct)}%`;
    }
    if (this.el.edpiProBarAvg) {
      this.el.edpiProBarAvg.style.left = `${pro.proAvgPct}%`;
    }
    if (this.el.edpiProBarUser) {
      this.el.edpiProBarUser.style.left = `${pro.userPct}%`;
    }
    if (this.el.edpiProLabels) {
      this.el.edpiProLabels.innerHTML = `
        <span>0</span>
        <span class="text-emerald-700 dark:text-emerald-400 font-semibold">Zona Pro: ${formatEdpi(pro.minEdpi)} – ${formatEdpi(pro.maxEdpi)} eDPI</span>
        <span>Rata-rata ~${formatEdpi(pro.avgEdpi)}</span>
      `;
    }
  }

  _updateDpiSwapper() {
    const game = GAMES[this.dpiSwapper.game] || GAMES.cs2;
    if (this.el.swapperOldSensUnit) {
      this.el.swapperOldSensUnit.textContent = game.unit || '';
      this.el.swapperOldSensUnit.classList.toggle('hidden', !game.unit);
    }

    const newDpiNum = parsePositiveDecimal(this.dpiSwapper.newDpiRaw);
    this.el.swapperDpiPresets?.forEach((btn) => {
      const val = Number(btn.getAttribute('data-swapper-new-dpi'));
      const active = newDpiNum === val;
      const activeCls = ['bg-zinc-900', 'border-zinc-900', 'text-white', 'dark:bg-[#f2f3f5]', 'dark:border-[#f2f3f5]', 'dark:text-[#18181b]'];
      const idleCls = ['bg-white', 'border-zinc-300', 'text-zinc-600', 'dark:bg-[#1a1a1e]', 'dark:border-[#35373c]', 'dark:text-[#b5bac1]'];
      btn.classList.remove(...(active ? idleCls : activeCls));
      btn.classList.add(...(active ? activeCls : idleCls));
    });

    const result = swapDpiSensitivity(
      this.dpiSwapper.oldDpiRaw,
      this.dpiSwapper.oldSensRaw,
      this.dpiSwapper.newDpiRaw,
      game.id,
    );
    this.dpiSwapper.lastResult = result;

    if (!result) {
      this.el.swapperInvalidHint?.classList.remove('hidden');
      if (this.el.swapperResultMain) this.el.swapperResultMain.textContent = '—';
      if (this.el.swapperResultExact) this.el.swapperResultExact.textContent = '—';
      if (this.el.swapperVerifyEdpi) this.el.swapperVerifyEdpi.textContent = '—';
      if (this.el.swapperVerifyCm) this.el.swapperVerifyCm.textContent = '—';
      return;
    }

    this.el.swapperInvalidHint?.classList.add('hidden');
    if (this.el.swapperResultMain) this.el.swapperResultMain.textContent = result.displayNewSens;
    if (this.el.swapperResultExact) {
      this.el.swapperResultExact.textContent = `Exact: ${result.exactNewSens.toFixed(6)}${game.unit || ''}`;
    }
    if (this.el.swapperVerifyEdpi) {
      this.el.swapperVerifyEdpi.textContent = `${formatEdpi(result.edpi)} eDPI (Tetap 100%)`;
    }
    if (this.el.swapperVerifyCm) {
      this.el.swapperVerifyCm.textContent = `${formatCm(result.cm360)} cm/360° (Identik)`;
    }
  }
}
