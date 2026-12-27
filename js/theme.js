/**
 * Pergeseran (PE-Lab) — Dual Theme Manager (Clean Light Mode ↔ Discord Dark Mode)
 * Persistensi lokal + deteksi otomatis sistem jika belum pernah memilih.
 */

const THEME_STORAGE_KEY = 'pe_lab_pergeseran_theme_v1';

class ThemeManager {
  constructor() {
    this.listeners = new Set();
    this.theme = this._resolveInitialTheme();
    this._applyToDom(this.theme);
  }

  _resolveInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Abaikan jika storage diblokir
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  _applyToDom(mode) {
    if (typeof document === 'undefined') return;
    const isDark = mode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }

  getTheme() {
    return this.theme;
  }

  isDark() {
    return this.theme === 'dark';
  }

  setTheme(mode) {
    if (mode !== 'light' && mode !== 'dark') return;
    if (this.theme === mode) return;
    this.theme = mode;
    this._applyToDom(mode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Abaikan
    }
    for (const fn of this.listeners) {
      fn(this.theme, this.isDark());
    }
  }

  toggle() {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
    return this.theme;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const themeManager = new ThemeManager();

/**
 * Sedikit cerahkan warna aksen profil untuk teks angka di atas background Discord Dark
 * agar kontras tetap tajam pada kedua mode.
 */
export function getReadableAccent(hex, isDark) {
  if (!isDark || typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex;
  }
  const clean = hex.slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Campur 24% menuju putih agar selalu terbaca jelas di atas #222327
  const nr = Math.round(r + (255 - r) * 0.24);
  const ng = Math.round(g + (255 - g) * 0.24);
  const nb = Math.round(b + (255 - b) * 0.24);
  return `rgb(${nr}, ${ng}, ${nb})`;
}
