/**
 * Pergeseran (PE-Lab) — Sidebar / Panel Profil Pemain (Clean Light Mode)
 * Dilengkapi Searchable Game Picker (13 game) & Custom Preset Popover yang rapi (anti kepotong!).
 */

import {
  DPI_MAX,
  DPI_MIN,
  formatCm,
  formatEdpi,
  GAMES,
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
    this.openPresetProfileId = null;

    this._onDocClick = (e) => {
      if (this.openPresetProfileId && !e.target.closest('[data-preset-wrap]')) {
        this._closeAllPresetMenus();
      }
    };
    this._onDocKeydown = (e) => {
      if (e.key === 'Escape' && this.openPresetProfileId) {
        this._closeAllPresetMenus();
      }
    };
    document.addEventListener('click', this._onDocClick);
    document.addEventListener('keydown', this._onDocKeydown);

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

  _closeAllPresetMenus() {
    this.openPresetProfileId = null;
    this.el.list?.querySelectorAll('[data-preset-menu]').forEach((menu) => {
      menu.classList.add('hidden');
    });
    this.el.list?.querySelectorAll('[data-preset-trigger]').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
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
    this.openPresetProfileId = null;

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
    const presetItems = PRO_PRESETS.map((pr, i) => {
      const g = GAMES[pr.game] || GAMES.cs2;
      return `
        <button
          type="button"
          data-preset-pick="${p.id}"
          data-preset-idx="${i}"
          class="w-full px-2.5 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-[#2b2d31] flex items-center justify-between gap-2 transition-colors cursor-pointer"
        >
          <span class="text-xs font-semibold text-zinc-800 dark:text-[#f2f3f5] truncate">${this._escapeHtml(pr.label)}</span>
          <span class="text-[10px] font-mono text-zinc-500 dark:text-[#949ba4] shrink-0">${g.shortName} • ${pr.dpi}</span>
        </button>
      `;
    }).join('');

    const swatches = ACCENT_COLORS.map((c) => {
      const active = c.hex.toLowerCase() === p.color.toLowerCase();
      return `
        <button
          type="button"
          class="w-5 h-5 rounded-full transition-transform duration-150 hover:scale-115 focus:outline-none cursor-pointer ${active ? 'ring-2 ring-zinc-900 dark:ring-[#f2f3f5] ring-offset-2 ring-offset-white dark:ring-offset-[#222327] scale-110' : 'opacity-75 hover:opacity-100'}"
          style="background-color: ${c.hex};"
          title="Warna ${c.name}"
          aria-label="Pilih warna ${c.name}"
          data-color-btn="${p.id}"
          data-color-hex="${c.hex}"
        ></button>
      `;
    }).join('');

    const sensValStr = Number(p.sens.toFixed(6)).toString();

    return `
      <div
        class="rounded-2xl bg-white dark:bg-[#222327] border border-zinc-200 dark:border-[#32343a] p-4 relative shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-zinc-300 dark:hover:border-[#43464e] hover:shadow-sm transition-all"
        data-profile-card="${p.id}"
      >
        <div class="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-2xl" style="background-color: ${p.color};" data-card-accent="${p.id}"></div>

        <div class="flex items-center gap-2 pl-2.5 mb-3">
          <span class="text-[11px] font-mono font-bold text-zinc-400 dark:text-[#80848e] shrink-0">#${idx + 1}</span>
          <input
            type="text"
            value="${this._escapeAttr(p.name)}"
            maxlength="36"
            placeholder="Nama pemain..."
            aria-label="Nama pemain ${idx + 1}"
            data-input-name="${p.id}"
            class="flex-1 min-w-0 bg-transparent text-sm font-bold text-zinc-900 dark:text-[#f2f3f5] placeholder-zinc-400 dark:placeholder-[#80848e] border-b border-transparent hover:border-zinc-300 dark:hover:border-[#43464e] focus:border-zinc-900 dark:focus:border-orange-500 focus:outline-none py-0.5 transition-colors"
          />

          <div class="relative shrink-0" data-preset-wrap>
            <button
              type="button"
              data-preset-trigger="${p.id}"
              aria-haspopup="menu"
              aria-expanded="false"
              title="Pilih preset pro player"
              class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#2b2d31] dark:hover:bg-[#35373c] border border-zinc-200 dark:border-[#383a40] text-[11px] font-semibold text-zinc-700 hover:text-zinc-900 dark:text-[#dbdee1] dark:hover:text-white transition-colors cursor-pointer"
            >
              <svg class="w-3 h-3 text-orange-600 dark:text-orange-400 shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/></svg>
              <span>Preset</span>
            </button>
            <div
              data-preset-menu="${p.id}"
              class="hidden absolute right-0 mt-1.5 w-60 z-50 rounded-xl bg-white dark:bg-[#1e1f22] border border-zinc-200 dark:border-[#35373c] shadow-xl shadow-zinc-900/12 dark:shadow-black/50 p-1.5 max-h-64 overflow-y-auto"
            >
              <div class="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#80848e] border-b border-zinc-100 dark:border-[#2e3036] mb-1">
                Isi Cepat Preset Pro
              </div>
              ${presetItems}
            </div>
          </div>

          ${
            canDelete
              ? `
            <button
              type="button"
              data-delete-btn="${p.id}"
              title="Hapus profil ini"
              aria-label="Hapus profil ${this._escapeAttr(p.name)}"
              class="w-7 h-7 rounded-lg bg-zinc-100 hover:bg-rose-50 dark:bg-[#2b2d31] dark:hover:bg-rose-500/15 border border-zinc-200 hover:border-rose-200 dark:border-[#383a40] dark:hover:border-rose-500/35 text-zinc-500 hover:text-rose-600 dark:text-[#949ba4] dark:hover:text-rose-400 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          `
              : ''
          }
        </div>

        <div class="flex items-center justify-between pl-2.5 mb-3.5">
          <span class="text-[11px] font-medium text-zinc-500 dark:text-[#949ba4]">Warna Aksen</span>
          <div class="flex items-center gap-2">
            ${swatches}
          </div>
        </div>

        <div class="space-y-3 pl-2.5 mb-3.5">
          <div>
            <label class="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4] mb-1">Game (13 Pilihan)</label>
            <div data-game-picker="${p.id}"></div>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4] mb-1">Mouse DPI</label>
              <input
                type="text"
                inputmode="numeric"
                value="${p.dpi}"
                data-input-dpi="${p.id}"
                class="w-full rounded-xl bg-zinc-50 hover:bg-white dark:bg-[#1a1a1e] dark:hover:bg-[#16171a] border border-zinc-300 dark:border-[#35373c] text-xs font-mono font-bold text-zinc-900 dark:text-[#f2f3f5] px-3 py-2 focus:bg-white dark:focus:bg-[#16171a] focus:border-zinc-900 dark:focus:border-orange-500 focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-orange-500/20 focus:outline-none transition-all tabular-nums"
              />
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4] mb-1">In-Game Sens</label>
              <div class="relative">
                <input
                  type="text"
                  inputmode="decimal"
                  value="${sensValStr}"
                  data-input-sens="${p.id}"
                  class="w-full rounded-xl bg-zinc-50 hover:bg-white dark:bg-[#1a1a1e] dark:hover:bg-[#16171a] border border-zinc-300 dark:border-[#35373c] text-xs font-mono font-bold text-zinc-900 dark:text-[#f2f3f5] px-3 py-2 ${p.gameInfo.unit ? 'pr-7' : ''} focus:bg-white dark:focus:bg-[#16171a] focus:border-zinc-900 dark:focus:border-orange-500 focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-orange-500/20 focus:outline-none transition-all tabular-nums"
                />
                ${
                  p.gameInfo.unit
                    ? `<span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-zinc-500 dark:text-[#949ba4] pointer-events-none">${p.gameInfo.unit}</span>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>

        <div class="pl-2.5 space-y-2.5">
          <div class="rounded-xl bg-zinc-50 dark:bg-[#1a1a1e] border border-zinc-200/90 dark:border-[#303238] px-3 py-2.5 flex items-center justify-between gap-2">
            <div>
              <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4]">Jarak 360°</div>
              <div class="font-mono text-base font-extrabold text-zinc-900 dark:text-[#f2f3f5] tabular-nums" data-out-cm="${p.id}">
                ${formatCm(p.cm360)} <span class="text-xs font-semibold text-zinc-500 dark:text-[#949ba4]">cm</span>
              </div>
            </div>
            <div class="text-right">
              <div class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4]">eDPI (${p.gameInfo.shortName})</div>
              <div class="font-mono text-sm font-bold text-zinc-700 dark:text-[#dbdee1] tabular-nums" data-out-edpi="${p.id}">
                ${formatEdpi(p.edpi)}
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-[#2b2d31] border border-zinc-200/80 dark:border-[#383a40] text-zinc-800 dark:text-[#f2f3f5] font-semibold shrink-0"
              data-out-nick="${p.id}"
              title="${this._escapeAttr(p.nickname.desc)}"
            >
              ${p.nickname.emoji} ${p.nickname.label}
            </span>
            <span class="text-zinc-500 dark:text-[#949ba4] truncate" data-out-equiv="${p.id}">${this._escapeHtml(p.equivalent)}</span>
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

    // Input DPI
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

    // Input Sens (ramah koma desimal Indonesia)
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

    // Custom Preset Popover Toggle
    this.el.list.querySelectorAll('[data-preset-trigger]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-preset-trigger');
        const menu = this.el.list?.querySelector(`[data-preset-menu="${id}"]`);
        if (!menu) return;

        const isAlreadyOpen = this.openPresetProfileId === id;
        this._closeAllPresetMenus();

        if (!isAlreadyOpen) {
          this.openPresetProfileId = id;
          menu.classList.remove('hidden');
          menu.classList.remove('dropdown-enter');
          void menu.offsetWidth;
          menu.classList.add('dropdown-enter');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // Pilih Item Preset
    this.el.list.querySelectorAll('[data-preset-pick]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-preset-pick');
        const idx = parseInt(btn.getAttribute('data-preset-idx'), 10);
        this._closeAllPresetMenus();
        if (!Number.isNaN(idx) && PRO_PRESETS[idx]) {
          store.applyPreset(id, PRO_PRESETS[idx]);
          this.onToast(`Preset "${PRO_PRESETS[idx].label}" dipasang!`);
        }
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
        cmEl.innerHTML = `${formatCm(p.cm360)} <span class="text-xs font-semibold text-zinc-500 dark:text-[#949ba4]">cm</span>`;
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
      this.el.ratioBanner.innerHTML = `<span class="text-zinc-600 dark:text-[#b5bac1]">Sensitivitas fisik <strong class="text-zinc-900 dark:text-[#f2f3f5]">nyaris identik</strong> (${formatCm(fastest.cm360)} cm/360°)!</span>`;
      return;
    }

    this.el.ratioBanner.innerHTML = `
      <span class="text-zinc-500 dark:text-[#949ba4]">Selisih:</span>
      <strong class="text-zinc-900 dark:text-[#f2f3f5]">${this._escapeHtml(fastest.name)}</strong>
      <span class="font-mono font-bold text-orange-600 dark:text-orange-400">${ratio.toFixed(2)}×</span>
      <span class="text-zinc-500 dark:text-[#949ba4]">lebih cepat dari</span>
      <strong class="text-zinc-900 dark:text-[#f2f3f5]">${this._escapeHtml(slowest.name)}</strong>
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
