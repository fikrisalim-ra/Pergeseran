/**
 * Pergeseran (PE-Lab) — Reactive Application State Store + Shareable URL Support
 */

import { computeProfileStats, GAMES, sanitizeDpi, sanitizeSens } from './math.js';

export const ACCENT_COLORS = [
  { id: 'cyan', name: 'Cyan', hex: '#06b6d4', soft: 'rgba(6, 182, 212, 0.16)' },
  { id: 'rose', name: 'Rose', hex: '#f43f5e', soft: 'rgba(244, 63, 94, 0.16)' },
  { id: 'amber', name: 'Amber', hex: '#f59e0b', soft: 'rgba(245, 158, 11, 0.16)' },
  { id: 'emerald', name: 'Emerald', hex: '#10b981', soft: 'rgba(16, 185, 129, 0.16)' },
  { id: 'violet', name: 'Violet', hex: '#a855f7', soft: 'rgba(168, 85, 247, 0.16)' },
  { id: 'sky', name: 'Sky', hex: '#38bdf8', soft: 'rgba(56, 189, 248, 0.16)' },
];

export const PRO_PRESETS = [
  { label: 'High Sens (3360 eDPI)', game: 'cs2', dpi: 2100, sens: 1.6 },
  { label: 'Low Sens (800 eDPI)', game: 'cs2', dpi: 800, sens: 1.0 },
  { label: 's1mple (CS2)', game: 'cs2', dpi: 400, sens: 3.09 },
  { label: 'NiKo (CS2)', game: 'cs2', dpi: 800, sens: 0.75 },
  { label: 'TenZ (Valorant)', game: 'valorant', dpi: 1600, sens: 0.2 },
  { label: 'f0rsakeN (Valorant)', game: 'valorant', dpi: 800, sens: 0.712 },
  { label: 'ImperialHal (Apex)', game: 'apex', dpi: 800, sens: 1.5 },
  { label: 'Proper (OW2)', game: 'ow2', dpi: 800, sens: 5.5 },
  { label: 'Beaulo (R6 Siege)', game: 'r6', dpi: 400, sens: 11 },
  { label: 'Bugha (Fortnite)', game: 'fortnite', dpi: 800, sens: 6.4 },
];

const EXTRA_TEMPLATES = [
  { name: 'Valo Balanced', game: 'valorant', dpi: 800, sens: 0.4, color: '#f59e0b' },
  { name: 'OW2 Lincah', game: 'ow2', dpi: 1600, sens: 4.5, color: '#10b981' },
  { name: 'Apex Flick', game: 'apex', dpi: 1200, sens: 1.4, color: '#a855f7' },
];

const STORAGE_KEY = 'pe_lab_pergeseran_state_v1';

export const MIN_PROFILES = 2;
export const MAX_PROFILES = 4;

let nextIdCounter = 10;

function createDefaultProfiles() {
  return [
    {
      id: 'p1',
      name: 'High Sens (3360 eDPI)',
      game: 'cs2',
      dpi: 2100,
      sens: 1.6,
      color: '#06b6d4', // Cyan
    },
    {
      id: 'p2',
      name: 'Low Sens (800 eDPI)',
      game: 'cs2',
      dpi: 800,
      sens: 1.0,
      color: '#f43f5e', // Rose
    },
  ];
}

function validateProfileArray(rawProfiles) {
  if (!Array.isArray(rawProfiles) || rawProfiles.length < MIN_PROFILES) return null;
  return rawProfiles.slice(0, MAX_PROFILES).map((p, idx) => ({
    id: typeof p.id === 'string' && p.id ? p.id : `p${idx + 1}`,
    name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 36) : `Pemain ${idx + 1}`,
    game: GAMES[p.game] ? p.game : 'cs2',
    dpi: sanitizeDpi(p.dpi),
    sens: sanitizeSens(p.sens),
    color:
      typeof p.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.color)
        ? p.color
        : ACCENT_COLORS[idx % ACCENT_COLORS.length].hex,
  }));
}

/**
 * Muat profil dari query string URL (?p=...) jika user membuka link bagikan dari Discord.
 */
function loadFromUrlParams() {
  try {
    if (typeof window === 'undefined' || !window.location?.search) return null;
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('p');
    if (!encoded) return null;
    const jsonStr = decodeURIComponent(escape(atob(encoded)));
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) return null;
    const mapped = parsed.map((item, idx) => ({
      id: `p${idx + 1}`,
      name: item.n,
      game: item.g,
      dpi: item.d,
      sens: item.s,
      color: item.c,
    }));
    const valid = validateProfileArray(mapped);
    if (!valid) return null;
    const tab = params.get('tab');
    const validTabs = ['arena3d', 'mousepad', 'radar', 'realscale', 'converter'];
    return {
      profiles: valid,
      activeTab: validTabs.includes(tab) ? tab : 'arena3d',
    };
  } catch {
    return null;
  }
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const validProfiles = validateProfileArray(parsed?.profiles);
    if (!validProfiles) return null;
    return {
      profiles: validProfiles,
      arenaLeftId: parsed.arenaLeftId,
      arenaRightId: parsed.arenaRightId,
      arenaSplit: parsed.arenaSplit === 'horizontal' ? 'horizontal' : 'vertical',
      physicalMouseDpi: sanitizeDpi(parsed.physicalMouseDpi || 800),
    };
  } catch {
    return null;
  }
}

class Store {
  constructor() {
    const fromUrl = loadFromUrlParams();
    const saved = loadSavedState();
    const initialProfiles = fromUrl ? fromUrl.profiles : saved ? saved.profiles : createDefaultProfiles();

    this.state = {
      profiles: initialProfiles,
      activeTab: fromUrl?.activeTab || 'arena3d',
      arenaLeftId: fromUrl ? initialProfiles[0].id : saved?.arenaLeftId || initialProfiles[0].id,
      arenaRightId: fromUrl ? initialProfiles[1].id : saved?.arenaRightId || initialProfiles[1].id,
      arenaSplit: saved?.arenaSplit || 'vertical',
      physicalMouseDpi: saved?.physicalMouseDpi || 800,
    };

    this._ensureValidArenaSelection();
    this.listeners = new Set();
  }

  _ensureValidArenaSelection() {
    const ids = this.state.profiles.map((p) => p.id);
    if (!ids.includes(this.state.arenaLeftId)) {
      this.state.arenaLeftId = ids[0];
    }
    if (!ids.includes(this.state.arenaRightId)) {
      this.state.arenaRightId = ids.find((id) => id !== this.state.arenaLeftId) || ids[0];
    }
    if (this.state.arenaLeftId === this.state.arenaRightId && ids.length > 1) {
      this.state.arenaRightId = ids.find((id) => id !== this.state.arenaLeftId) || ids[1];
    }
  }

  _persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profiles: this.state.profiles,
          arenaLeftId: this.state.arenaLeftId,
          arenaRightId: this.state.arenaRightId,
          arenaSplit: this.state.arenaSplit,
          physicalMouseDpi: this.state.physicalMouseDpi,
        }),
      );
    } catch {
      // Abaikan jika localStorage diblokir
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(reason = 'update') {
    this._persist();
    const computed = this.getComputedProfiles();
    for (const listener of this.listeners) {
      listener(this.state, computed, reason);
    }
  }

  getComputedProfiles() {
    return this.state.profiles.map(computeProfileStats);
  }

  getProfileById(id) {
    const found = this.state.profiles.find((p) => p.id === id) || this.state.profiles[0];
    return computeProfileStats(found);
  }

  setActiveTab(tab) {
    if (this.state.activeTab === tab) return;
    this.state.activeTab = tab;
    this.emit('tab');
  }

  setArenaSelection(slot, profileId) {
    if (!this.state.profiles.some((p) => p.id === profileId)) return;
    if (slot === 'left') {
      this.state.arenaLeftId = profileId;
    } else {
      this.state.arenaRightId = profileId;
    }
    this.emit('arena-config');
  }

  setArenaSplit(mode) {
    if (mode !== 'vertical' && mode !== 'horizontal') return;
    this.state.arenaSplit = mode;
    this.emit('arena-config');
  }

  setPhysicalMouseDpi(dpi) {
    this.state.physicalMouseDpi = sanitizeDpi(dpi);
    this.emit('arena-config');
  }

  addProfile() {
    if (this.state.profiles.length >= MAX_PROFILES) return null;
    const usedColors = new Set(this.state.profiles.map((p) => p.color.toLowerCase()));
    const availableColor =
      ACCENT_COLORS.find((c) => !usedColors.has(c.hex.toLowerCase()))?.hex ||
      ACCENT_COLORS[this.state.profiles.length % ACCENT_COLORS.length].hex;

    const template = EXTRA_TEMPLATES[(this.state.profiles.length - 2) % EXTRA_TEMPLATES.length] || {
      name: `Pemain ${this.state.profiles.length + 1}`,
      game: 'valorant',
      dpi: 800,
      sens: 0.35,
    };

    const newProfile = {
      id: `p_${Date.now().toString(36)}_${nextIdCounter++}`,
      name: template.name,
      game: template.game,
      dpi: template.dpi,
      sens: template.sens,
      color: availableColor,
    };

    this.state.profiles.push(newProfile);
    this.emit('profiles-structure');
    return newProfile;
  }

  removeProfile(id) {
    if (this.state.profiles.length <= MIN_PROFILES) return false;
    const idx = this.state.profiles.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    this.state.profiles.splice(idx, 1);
    this._ensureValidArenaSelection();
    this.emit('profiles-structure');
    return true;
  }

  updateProfile(id, patch, structural = false) {
    const profile = this.state.profiles.find((p) => p.id === id);
    if (!profile) return;

    if (typeof patch.name === 'string') {
      profile.name = patch.name.slice(0, 36);
    }
    if (patch.game && GAMES[patch.game]) {
      profile.game = patch.game;
    }
    if (patch.dpi !== undefined) {
      profile.dpi = sanitizeDpi(patch.dpi);
    }
    if (patch.sens !== undefined) {
      profile.sens = sanitizeSens(patch.sens);
    }
    if (typeof patch.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.color)) {
      profile.color = patch.color;
    }

    this.emit(structural ? 'profiles-structure' : 'profiles-value');
  }

  /**
   * Kirim hasil dari Konverter / eDPI langsung ke Profil A atau Profil B yang sedang aktif di 3D Arena.
   */
  sendToArenaSlot(slot, { name, game, dpi, sens }) {
    const targetId = slot === 'a' ? this.state.arenaLeftId : this.state.arenaRightId;
    const profile = this.state.profiles.find((p) => p.id === targetId);
    if (!profile) return null;

    if (typeof name === 'string' && name.trim()) {
      profile.name = name.trim().slice(0, 36);
    }
    if (game && GAMES[game]) {
      profile.game = game;
    }
    profile.dpi = sanitizeDpi(dpi);
    profile.sens = sanitizeSens(sens);

    this.emit('profiles-structure');
    return computeProfileStats(profile);
  }

  applyPreset(id, preset) {
    this.updateProfile(
      id,
      {
        name: preset.label,
        game: preset.game,
        dpi: preset.dpi,
        sens: preset.sens,
      },
      true,
    );
  }

  /**
   * Buat URL shareable berisi konfigurasi profil saat ini (untuk dikirim ke Discord).
   */
  buildShareUrl() {
    const compact = this.state.profiles.map((p) => ({
      n: p.name,
      g: p.game,
      d: p.dpi,
      s: Number(p.sens.toFixed(6)),
      c: p.color,
    }));
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?p=${encodeURIComponent(encoded)}&tab=${encodeURIComponent(this.state.activeTab)}`;
  }

  resetDefaults() {
    this.state.profiles = createDefaultProfiles();
    this.state.arenaLeftId = this.state.profiles[0].id;
    this.state.arenaRightId = this.state.profiles[1].id;
    this.emit('profiles-structure');
  }
}

export const store = new Store();
