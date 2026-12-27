/**
 * Pergeseran (PE-Lab) — Reusable Searchable Game Picker (Clean Light Mode)
 * Dropdown ringan dengan pencarian real-time, animasi dropdown halus, & navigasi keyboard.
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

    const padClass = this.compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-sm';

    this.triggerBtn = document.createElement('button');
    this.triggerBtn.type = 'button';
    this.triggerBtn.setAttribute('aria-haspopup', 'listbox');
    this.triggerBtn.setAttribute('aria-expanded', 'false');
    this.triggerBtn.setAttribute('aria-label', this.ariaLabel);
    this.triggerBtn.className = `w-full rounded-xl bg-zinc-50 hover:bg-white dark:bg-[#1a1a1e] dark:hover:bg-[#16171a] border border-zinc-300 hover:border-zinc-400 dark:border-[#35373c] dark:hover:border-[#4e5058] focus:border-zinc-900 dark:focus:border-orange-500 focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-orange-500/20 focus:outline-none ${padClass} text-left flex items-center justify-between gap-2 transition-all cursor-pointer`;

    this.triggerLabel = document.createElement('span');
    this.triggerLabel.className = 'font-semibold text-zinc-900 dark:text-[#f2f3f5] truncate';

    this.triggerMeta = document.createElement('span');
    this.triggerMeta.className = 'flex items-center gap-1.5 shrink-0';

    this.triggerBtn.appendChild(this.triggerLabel);
    this.triggerBtn.appendChild(this.triggerMeta);

    this.popover = document.createElement('div');
    this.popover.className =
      'hidden absolute left-0 right-0 mt-1.5 z-50 rounded-xl bg-white dark:bg-[#1e1f22] border border-zinc-200 dark:border-[#35373c] shadow-xl shadow-zinc-900/10 dark:shadow-black/50 overflow-hidden';

    // Search header
    const searchWrap = document.createElement('div');
    searchWrap.className = 'p-2 border-b border-zinc-200 dark:border-[#313339] bg-zinc-50 dark:bg-[#16171a]';

    this.searchInput = document.createElement('input');
    this.searchInput.type = 'text';
    this.searchInput.placeholder = 'Cari game... (CS2, Valo, R6, Tarkov)';
    this.searchInput.autocomplete = 'off';
    this.searchInput.className =
      'w-full rounded-lg bg-white dark:bg-[#222327] border border-zinc-300 dark:border-[#383a40] focus:border-zinc-900 dark:focus:border-orange-500 focus:ring-2 focus:ring-zinc-900/10 dark:focus:ring-orange-500/20 focus:outline-none px-2.5 py-1.5 text-xs text-zinc-900 dark:text-[#f2f3f5] placeholder-zinc-400 dark:placeholder-[#80848e]';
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
          ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-[#2b2d31] text-zinc-600 dark:text-[#b5bac1]">yaw ${game.yaw}</span>`
          : ''
      }
      <svg class="w-4 h-4 text-zinc-500 dark:text-[#949ba4] transition-transform duration-150 ${this.isOpen ? 'rotate-180 text-zinc-900 dark:text-[#f2f3f5]' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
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
        <div class="px-3 py-4 text-center text-xs text-zinc-500">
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
          ? 'bg-zinc-900 dark:bg-[#35373c] text-white'
          : isHighlighted
            ? 'bg-zinc-100 dark:bg-[#2b2d31] text-zinc-900 dark:text-[#f2f3f5]'
            : 'text-zinc-700 dark:text-[#dbdee1] hover:bg-zinc-100 dark:hover:bg-[#2b2d31] hover:text-zinc-900 dark:hover:text-white';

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
              <span class="text-[10px] font-mono ${isSelected ? 'text-zinc-300 dark:text-[#b5bac1]' : 'text-zinc-400 dark:text-[#80848e]'}">${g.yaw}${g.unit ? ` (${g.unit})` : ''}</span>
              ${
                isSelected
                  ? `<svg class="w-3.5 h-3.5 text-orange-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`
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
    this.popover.classList.remove('dropdown-enter');
    void this.popover.offsetWidth;
    this.popover.classList.add('dropdown-enter');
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
