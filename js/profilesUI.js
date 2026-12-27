/**
 * Pergeseran (PE-Lab) — Sidebar / Panel Profil Pemain & Multi-Game Normalizer
 * Mendukung 13 game dengan Searchable Game Picker & input koma desimal ramah Indonesia.
 */

import {
  DPI_MAX,
  DPI_MIN,
  formatCm,
  formatEdpi,
  parsePositiveDecimal,
  SENS_MAX,
  SENS_MIN,
} from './math.js';
import { GamePicker } from './gamePicker.js';
import { ACCENT_COLORS, MAX_PROFILES, MIN_PROFILES, PRO_PRESETS, store } from './state.js';

export class ProfilesUIController {
  constructor(onToast) {
    this.onToast = onToast || (() => {});
    this.el = {
      list: document.getElementById('profiles-list'),
      addBtn: document.getElementById('add-profile-btn'),
      resetBtn: document.getElementById('reset-profiles-btn'),
      countBadge: document.getElementById('profiles-count-badge'),
      headerCountBadge: document.getElementById('header-profiles-count'),
      ratioBanner: document.getElementById('profiles-ratio-banner'),
    };
    this.pickers = [];

    this._bindTopActions();
    this.renderFull();
  }

  _bindTopActions() {
    this.el.addBtn?.addEventListener('click', () => {
      const added = store.addProfile();
      if (added) {
        this.onToast(`Profil "${added.name}" ditambahkan!`);
      }
    });

    this.el.resetBtn?.addEventListener('click', () => {
      store.resetDefaults();
      this.onToast('Profil balik ke bawaan awal.');
    });
  }

  _destroyPickers() {
    for (const picker of this.pickers) {
      picker.destroy();
    }
    this.pickers = [];
  }

  syncWithStore(_state, computedProfiles, reason) {
    if (reason === 'profiles-value') {
      this._patchReadouts(computedProfiles);
      return;
    }
    if (reason === 'profiles-structure' || reason === 'init') {
      this.renderFull();
    }
  }

  renderFull() {
    if (!this.el.list) return;
    this._destroyPickers();

    const profiles = store.getComputedProfiles();
    const canAdd = profiles.length < MAX_PROFILES;
    const canDelete = profiles.length > MIN_PROFILES;

    if (this.el.countBadge) {
      this.el.countBadge.textContent = `${profiles.length}/${MAX_PROFILES}`;
    }
    if (this.el.headerCountBadge) {
      this.el.headerCountBadge.textContent = String(profiles.length);
    }

    if (this.el.addBtn) {
      this.el.addBtn.disabled = !canAdd;
      this.el.addBtn.classList.toggle('opacity-45', !canAdd);
      this.el.addBtn.classList.toggle('cursor-not-allowed', !canAdd);
    }

    this.el.list.innerHTML = profiles
      .map((p, idx) => this._renderCardHtml(p, idx, canDelete))
      .join('');

    this._mountPickers(profiles);
    this._bindCardEvents();
    this._updateRatioBanner(profiles);
  }

  _renderCardHtml(p, idx, canDelete) {
    const presetOptions = PRO_PRESETS.map(
      (pr, i) => `<option value="${i}">${this._escapeHtml(pr.label)}</option>`,
    ).join('');

    const swatches = ACCENT_COLORS.map((c) => {
      const active = c.hex.toLowerCase() === p.color.toLowerCase();
      return `
        <button
          type="button"
          class="w-5 h-5 rounded-full transition-transform hover:scale-110 focus:outline-none cursor-pointer ${active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111827] scale-105' : 'opacity-65 hover:opacity-100'}"
          style="background-color: ${c.hex};"
          title="Warna ${c.name}"
          aria-label="Pilih warna ${c.name}"
          data-color-btn="${p.id}"
          data-color-hex="${c.hex}"
        ></button>
      `;
    }).join('');

    // Format sens tanpa noise trailing zero berlebih
    const sensValStr = Number(p.sens.toFixed(6)).toString();

    return `
      <div
        class="rounded-2xl bg-[#111827] border border-slate-800/90 p-4 relative transition-colors hover:border-slate-700/90"
        data-profile-card="${p.id}"
      >
        <!-- Garis warna aksen di sisi kiri (tanpa overflow-hidden agar dropdown game tidak terpotong) -->
        <div class="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl" style="background-color: ${p.color};" data-card-accent="${p.id}"></div>

        <!-- Baris atas: Nama + Preset + Hapus -->
        <div class="flex items-center gap-2 pl-2.5 mb-3">
          <span class="text-[11px] font-mono font-bold text-slate-500 shrink-0">#${idx + 1}</span>
          <input
            type="text"
            value="${this._escapeAttr(p.name)}"
            maxlength="36"
            placeholder="Nama pemain..."
            aria-label="Nama pemain ${idx + 1}"
            data-input-name="${p.id}"
            class="flex-1 min-w-0 bg-transparent text-sm font-bold text-white placeholder-slate-500 border-b border-transparent hover:border-slate-700 focus:border-cyan-500 focus:outline-none py-0.5 transition-colors"
          />

          <select
            aria-label="Pilih preset pro untuk pemain ${idx + 1}"
            title="Isi cepat pakai preset pro"
            data-preset-select="${p.id}"
            class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 hover:text-cyan-300 hover:border-slate-700 cursor-pointer focus:outline-none text-center shrink-0"
          >
            <option value="" selected>⚡</option>
            ${presetOptions}
          </select>

          ${
            canDelete
              ? `
            <button
              type="button"
              data-delete-btn="${p.id}"
              title="Hapus profil ini"
              aria-label="Hapus profil ${this._escapeAttr(p.name)}"
              class="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          `
              : ''
          }
        </div>

        <!-- Pilih warna aksen -->
        <div class="flex items-center justify-between pl-2.5 mb-3.5">
          <span class="text-[11px] font-medium text-slate-500">Warna Aksen</span>
          <div class="flex items-center gap-2">
            ${swatches}
          </div>
        </div>

        <!-- Input Game (Searchable Picker), DPI, Sens -->
        <div class="space-y-3 pl-2.5 mb-3.5">
          <div>
            <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Game (13 Pilihan)</label>
            <div data-game-picker="${p.id}"></div>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Mouse DPI</label>
              <input
                type="text"
                inputmode="numeric"
                value="${p.dpi}"
                data-input-dpi="${p.id}"
                class="w-full rounded-xl bg-[#0b0f19] border border-slate-800 text-xs font-mono font-semibold text-white px-3 py-2 focus:border-cyan-500 focus:outline-none transition-colors tabular-nums"
              />
            </div>

            <div>
              <label class="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">In-Game Sens</label>
              <div class="relative">
                <input
                  type="text"
                  inputmode="decimal"
                  value="${sensValStr}"
                  data-input-sens="${p.id}"
                  class="w-full rounded-xl bg-[#0b0f19] border border-slate-800 text-xs font-mono font-semibold text-white px-3 py-2 ${p.gameInfo.unit ? 'pr-7' : ''} focus:border-cyan-500 focus:outline-none transition-colors tabular-nums"
                />
                ${
                  p.gameInfo.unit
                    ? `<span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 pointer-events-none">${p.gameInfo.unit}</span>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Hasil Kalkulasi Real-Time: cm/360° & eDPI -->
        <div class="pl-2.5 space-y-2.5">
          <div class="rounded-xl bg-[#0b0f19] border border-slate-800/80 px-3 py-2.5 flex items-center justify-between gap-2">
            <div>
              <div class="text-[10px] uppercase tracking-wider text-slate-500">Jarak 360°</div>
              <div class="font-mono text-base font-bold text-white tabular-nums" data-out-cm="${p.id}">
                ${formatCm(p.cm360)} <span class="text-xs font-medium text-slate-400">cm</span>
              </div>
            </div>
            <div class="text-right">
              <div class="text-[10px] uppercase tracking-wider text-slate-500">eDPI (${p.gameInfo.shortName})</div>
              <div class="font-mono text-sm font-semibold text-slate-300 tabular-nums" data-out-edpi="${p.id}">
                ${formatEdpi(p.edpi)}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 text-slate-200 font-medium shrink-0"
              data-out-nick="${p.id}"
              title="${this._escapeAttr(p.nickname.desc)}"
            >
              ${p.nickname.emoji} ${p.nickname.label}
            </span>
            <span class="text-slate-500 truncate" data-out-equiv="${p.id}">${this._escapeHtml(p.equivalent)}</span>
          </div>
        </div>
      </div>
    `;
  }

  _mountPickers(profiles) {
    for (const p of profiles) {
      const slot = this.el.list?.querySelector(`[data-game-picker="${p.id}"]`);
      if (!slot) continue;
      const picker = new GamePicker(slot, {
        value: p.game,
        compact: true,
        ariaLabel: `Pilih game untuk ${p.name}`,
        onChange: (gameId) => {
          store.updateProfile(p.id, { game: gameId }, true);
        },
      });
      this.pickers.push(picker);
    }
  }

  _bindCardEvents() {
    if (!this.el.list) return;

    // Input Nama
    this.el.list.querySelectorAll('[data-input-name]').forEach((input) => {
      const id = input.getAttribute('data-input-name');
      input.addEventListener('input', (e) => {
        store.updateProfile(id, { name: e.target.value }, false);
      });
      input.addEventListener('blur', (e) => {
        if (!e.target.value.trim()) {
          const fallback = 'Pemain Tanpa Nama';
          e.target.value = fallback;
          store.updateProfile(id, { name: fallback }, false);
        }
      });
    });

    // Input DPI (mendukung angka bersih)
    this.el.list.querySelectorAll('[data-input-dpi]').forEach((input) => {
      const id = input.getAttribute('data-input-dpi');
      input.addEventListener('input', (e) => {
        const val = parsePositiveDecimal(e.target.value);
        if (val !== null && val >= DPI_MIN && val <= DPI_MAX) {
          store.updateProfile(id, { dpi: val }, false);
        }
      });
      input.addEventListener('blur', (e) => {
        const val = parsePositiveDecimal(e.target.value);
        const safe = val !== null ? Math.min(DPI_MAX, Math.max(DPI_MIN, Math.round(val))) : 800;
        e.target.value = String(safe);
        store.updateProfile(id, { dpi: safe }, false);
      });
    });

    // Input Sens (ramah koma desimal Indonesia ',' -> '.')
    this.el.list.querySelectorAll('[data-input-sens]').forEach((input) => {
      const id = input.getAttribute('data-input-sens');
      input.addEventListener('input', (e) => {
        const val = parsePositiveDecimal(e.target.value);
        if (val !== null && val >= SENS_MIN && val <= SENS_MAX) {
          store.updateProfile(id, { sens: val }, false);
        }
      });
      input.addEventListener('blur', (e) => {
        const val = parsePositiveDecimal(e.target.value);
        const safe = val !== null ? Math.min(SENS_MAX, Math.max(SENS_MIN, val)) : 1.0;
        e.target.value = Number(safe.toFixed(6)).toString();
        store.updateProfile(id, { sens: safe }, false);
      });
    });

    // Swatch Warna
    this.el.list.querySelectorAll('[data-color-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-color-btn');
        const hex = btn.getAttribute('data-color-hex');
        store.updateProfile(id, { color: hex }, true);
      });
    });

    // Preset Cepat
    this.el.list.querySelectorAll('[data-preset-select]').forEach((select) => {
      const id = select.getAttribute('data-preset-select');
      select.addEventListener('change', (e) => {
        const idx = parseInt(e.target.value, 10);
        if (!Number.isNaN(idx) && PRO_PRESETS[idx]) {
          store.applyPreset(id, PRO_PRESETS[idx]);
          this.onToast(`Preset "${PRO_PRESETS[idx].label}" dipasang!`);
        }
        e.target.value = '';
      });
    });

    // Hapus Profil
    this.el.list.querySelectorAll('[data-delete-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-btn');
        store.removeProfile(id);
      });
    });
  }

  _patchReadouts(computedProfiles) {
    for (const p of computedProfiles) {
      const cmEl = this.el.list?.querySelector(`[data-out-cm="${p.id}"]`);
      if (cmEl) {
        cmEl.innerHTML = `${formatCm(p.cm360)} <span class="text-xs font-medium text-slate-400">cm</span>`;
      }
      const edpiEl = this.el.list?.querySelector(`[data-out-edpi="${p.id}"]`);
      if (edpiEl) {
        edpiEl.textContent = formatEdpi(p.edpi);
      }
      const nickEl = this.el.list?.querySelector(`[data-out-nick="${p.id}"]`);
      if (nickEl) {
        nickEl.textContent = `${p.nickname.emoji} ${p.nickname.label}`;
        nickEl.title = p.nickname.desc;
      }
      const equivEl = this.el.list?.querySelector(`[data-out-equiv="${p.id}"]`);
      if (equivEl) {
        equivEl.textContent = p.equivalent;
      }
    }
    this._updateRatioBanner(computedProfiles);
  }

  _updateRatioBanner(profiles) {
    if (!this.el.ratioBanner || profiles.length < 2) return;
    const sorted = [...profiles].sort((a, b) => a.cm360 - b.cm360);
    const fastest = sorted[0];
    const slowest = sorted[sorted.length - 1];
    const ratio = slowest.cm360 / fastest.cm360;

    if (ratio < 1.03) {
      this.el.ratioBanner.innerHTML = `<span class="text-slate-300">Sensitivitas fisik <strong class="text-cyan-300">nyaris identik</strong> (${formatCm(fastest.cm360)} cm/360°)!</span>`;
      return;
    }

    this.el.ratioBanner.innerHTML = `
      <span class="text-slate-400">Selisih:</span>
      <strong class="text-white">${this._escapeHtml(fastest.name)}</strong>
      <span class="font-mono font-bold text-cyan-300">${ratio.toFixed(2)}×</span>
      <span class="text-slate-400">lebih cepat dari</span>
      <strong class="text-white">${this._escapeHtml(slowest.name)}</strong>
    `;
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  _escapeAttr(str) {
    return this._escapeHtml(str).replace(/'/g, '&#39;');
  }
}
