/**
 * Pergeseran (PE-Lab) — Reusable Searchable Game Picker
 * Dropdown ringan dengan pencarian real-time (mendukung nama & alias game) + navigasi keyboard.
 */

import { GAME_LIST, GAMES } from './math.js';

const openPickers = new Set();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GamePicker {
  constructor(container, { value = 'cs2', onChange = () => {}, compact = false, ariaLabel = 'Pilih Game' } = {}) {
    this.container = container;
    this.value = GAMES[value] ? value : 'cs2';
    this.onChange = onChange;
    this.compact = compact;
    this.ariaLabel = ariaLabel;

    this.isOpen = false;
    this.query = '';
    this.highlightIdx = 0;
    this.filteredGames = GAME_LIST;

    this._onDocClick = (e) => {
      if (this.isOpen && !this.root.contains(e.target)) {
        this.close();
      }
    };
    this._onDocKeydown = (e) => {
      if (this.isOpen && e.key === 'Escape') {
        this.close();
        this.triggerBtn.focus();
      }
    };

    this._buildDom();
    document.addEventListener('click', this._onDocClick);
    document.addEventListener('keydown', this._onDocKeydown);
  }

  _buildDom() {
    this.container.innerHTML = '';

    this.root = document.createElement('div');
    this.root.className = 'relative w-full';

    const padClass = this.compact ? 'px-2.5 py-2 text-xs' : 'px-3.5 py-2.5 text-sm';

    this.triggerBtn = document.createElement('button');
    this.triggerBtn.type = 'button';
    this.triggerBtn.setAttribute('aria-haspopup', 'listbox');
    this.triggerBtn.setAttribute('aria-expanded', 'false');
    this.triggerBtn.setAttribute('aria-label', this.ariaLabel);
    this.triggerBtn.className = `w-full rounded-xl bg-[#0b0f19] border border-slate-800 hover:border-slate-700 focus:border-cyan-500 focus:outline-none ${padClass} text-left flex items-center justify-between gap-2 transition-colors cursor-pointer`;

    this.triggerLabel = document.createElement('span');
    this.triggerLabel.className = 'font-medium text-slate-100 truncate';

    this.triggerMeta = document.createElement('span');
    this.triggerMeta.className = 'flex items-center gap-1.5 shrink-0';

    this.triggerBtn.appendChild(this.triggerLabel);
    this.triggerBtn.appendChild(this.triggerMeta);

    this.popover = document.createElement('div');
    this.popover.className =
      'hidden absolute left-0 right-0 mt-1.5 z-50 rounded-xl bg-[#0e1526] border border-slate-700/90 shadow-2xl shadow-black/80 overflow-hidden';

    // Search header
    const searchWrap = document.createElement('div');
    searchWrap.className = 'p-2 border-b border-slate-800 bg-[#0b0f19]/90';

    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.placeholder = 'Cari game... (CS2, Valo, R6, Tarkov)';
    this.searchInput.autocomplete = 'off';
    this.searchInput.className =
      'w-full rounded-lg bg-[#111827] border border-slate-800 focus:border-cyan-500 focus:outline-none px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500';
    searchWrap.appendChild(this.searchInput);

    this.listEl = document.createElement('div');
    this.listEl.setAttribute('role', 'listbox');
    this.listEl.className = 'max-h-60 overflow-y-auto p-1.5 space-y-0.5';

    this.popover.appendChild(searchWrap);
    this.popover.appendChild(this.listEl);

    this.root.appendChild(this.triggerBtn);
    this.root.appendChild(this.popover);
    this.container.appendChild(this.root);

    this.triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.isOpen) {
        this.close();
      } else {
        this.open();
      }
    });

    this.searchInput.addEventListener('input', () => {
      this.query = this.searchInput.value;
      this.highlightIdx = 0;
      this._renderOptions();
    });

    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (this.filteredGames.length > 0) {
          this.highlightIdx = (this.highlightIdx + 1) % this.filteredGames.length;
          this._renderOptions();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (this.filteredGames.length > 0) {
          this.highlightIdx = (this.highlightIdx - 1 + this.filteredGames.length) % this.filteredGames.length;
          this._renderOptions();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = this.filteredGames[this.highlightIdx];
        if (chosen) {
          this.select(chosen.id, true);
        }
      }
    });

    this._renderTrigger();
  }

  _renderTrigger() {
    const game = GAMES[this.value] || GAMES.cs2;
    this.triggerLabel.textContent = game.name;
    this.triggerMeta.innerHTML = `
      ${
        !this.compact
          ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-400">yaw ${game.yaw}</span>`
          : ''
      }
      <svg class="w-4 h-4 text-slate-400 transition-transform ${this.isOpen ? 'rotate-180 text-cyan-400' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    `;
  }

  _filterGames() {
    const q = this.query.trim().toLowerCase();
    if (!q) return GAME_LIST;
    return GAME_LIST.filter((g) => {
      if (g.name.toLowerCase().includes(q)) return true;
      if (g.shortName.toLowerCase().includes(q)) return true;
      if (g.id.toLowerCase().includes(q)) return true;
      return Array.isArray(g.aliases) && g.aliases.some((a) => a.toLowerCase().includes(q));
    });
  }

  _renderOptions() {
    this.filteredGames = this._filterGames();
    if (this.filteredGames.length === 0) {
      this.listEl.innerHTML = `
        <div class="px-3 py-4 text-center text-xs text-slate-500">
          Game "${escapeHtml(this.query)}" nggak ketemu.
        </div>
      `;
      return;
    }

    if (this.highlightIdx >= this.filteredGames.length) {
      this.highlightIdx = 0;
    }

    this.listEl.innerHTML = this.filteredGames
      .map((g, idx) => {
        const isSelected = g.id === this.value;
        const isHighlighted = idx === this.highlightIdx;
        const rowClass = isSelected
          ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
          : isHighlighted
            ? 'bg-slate-800/90 text-white border border-transparent'
            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent';

        return `
          <button
            type="button"
            role="option"
            aria-selected="${isSelected}"
            data-picker-option="${g.id}"
            class="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${rowClass}"
          >
            <span class="text-xs font-medium truncate">${escapeHtml(g.name)}</span>
            <span class="flex items-center gap-1.5 shrink-0">
              <span class="text-[10px] font-mono text-slate-500">${g.yaw}${g.unit ? ` (${g.unit})` : ''}</span>
              ${
                isSelected
                  ? `<svg class="w-3.5 h-3.5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`
                  : ''
              }
            </span>
          </button>
        `;
      })
      .join('');

    this.listEl.querySelectorAll('[data-picker-option]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-picker-option');
        if (id) this.select(id, true);
      });
    });
  }

  open() {
    // Tutup picker lain yang sedang terbuka agar tidak tumpang tindih
    for (const other of openPickers) {
      if (other !== this) other.close();
    }
    openPickers.add(this);

    this.isOpen = true;
    this.query = '';
    this.searchInput.value = '';
    this.filteredGames = GAME_LIST;
    this.highlightIdx = Math.max(
      0,
      this.filteredGames.findIndex((g) => g.id === this.value),
    );

    this.popover.classList.remove('hidden');
    this.triggerBtn.setAttribute('aria-expanded', 'true');
    this._renderTrigger();
    this._renderOptions();

    requestAnimationFrame(() => {
      this.searchInput.focus();
    });
  }

  close() {
    if (!this.isOpen) return;
    openPickers.delete(this);
    this.isOpen = false;
    this.popover.classList.add('hidden');
    this.triggerBtn.setAttribute('aria-expanded', 'false');
    this._renderTrigger();
  }

  select(gameId, emit = true) {
    if (!GAMES[gameId]) return;
    const changed = this.value !== gameId;
    this.value = gameId;
    this.close();
    this._renderTrigger();
    if (emit && changed) {
      this.onChange(gameId);
    }
  }

  setValue(gameId) {
    if (!GAMES[gameId]) return;
    this.value = gameId;
    this._renderTrigger();
  }

  destroy() {
    openPickers.delete(this);
    document.removeEventListener('click', this._onDocClick);
    document.removeEventListener('keydown', this._onDocKeydown);
  }
}
