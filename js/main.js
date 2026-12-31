/**
 * Pergeseran (PE-Lab) — Main Entry Point
 * Mengoordinasikan 5 mode (3D Arena, Mousepad, Radar, Skala Benda, Konverter & eDPI),
 * sidebar profil fleksibel, shareable URL, dan export kartu PNG.
 */

import { store } from './state.js';
import { themeManager } from './theme.js';
import { ProfilesUIController } from './profilesUI.js';
import { Arena3DController } from './arena3d.js';
import { MousepadViewController } from './mousepad.js';
import { RadarViewController } from './radar.js';
import { RealScaleViewController } from './realscale.js';
import { ConverterController } from './converter.js';
import { ExportCardController } from './exportCard.js';

let toastTimeout = null;

function showToast(message) {
  const container = document.getElementById('toast-container');
  const pill = document.getElementById('toast-pill');
  const textEl = document.getElementById('toast-message');
  if (!container || !pill || !textEl) return;

  textEl.textContent = message;
  container.classList.remove('hidden');
  pill.classList.remove('toast-enter');
  void pill.offsetWidth;
  pill.classList.add('toast-enter');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    container.classList.add('hidden');
  }, 3200);
}

function initApp() {
  const profilesUI = new ProfilesUIController(showToast);
  const arena3d = new Arena3DController(showToast);
  const mousepad = new MousepadViewController();
  const radar = new RadarViewController();
  const realscale = new RealScaleViewController();
  const converter = new ConverterController(showToast);
  new ExportCardController(showToast);

  const tabButtons = document.querySelectorAll('[data-tab-btn]');
  const tabPanels = {
    arena3d: document.getElementById('panel-arena3d'),
    mousepad: document.getElementById('panel-mousepad'),
    radar: document.getElementById('panel-radar'),
    realscale: document.getElementById('panel-realscale'),
    converter: document.getElementById('panel-converter'),
  };

  // Sidebar fleksibel: otomatis sembunyi di Tab 5 (Konverter) agar lega penuh,
  // dan bisa di-toggle manual kapan pun (termasuk mode layar penuh 3D Arena!).
  const sidebarEl = document.getElementById('profiles-sidebar');
  const sidebarToggleBtn = document.getElementById('toggle-sidebar-btn');
  const sidebarToggleLabel = document.getElementById('toggle-sidebar-label');
  const mobileToggleBtn = document.getElementById('mobile-sidebar-toggle');
  const sidebarCollapsible = document.getElementById('sidebar-collapsible');
  const mobileChevron = document.getElementById('mobile-sidebar-chevron');

  let userSidebarPrefSim = true; // Preferensi sidebar user pada tab 1-4
  let sidebarVisible = true;
  let mobileExpanded = true;

  function applySidebarVisibility(show) {
    sidebarVisible = show;
    sidebarEl?.classList.toggle('hidden', !show);
    if (sidebarToggleBtn) {
      sidebarToggleBtn.setAttribute('aria-pressed', String(show));
      const activeCls = ['bg-zinc-900', 'border-zinc-900', 'text-white', 'dark:bg-[#35373c]', 'dark:border-[#464950]', 'dark:text-[#f2f3f5]'];
      const idleCls = ['bg-white', 'border-zinc-200', 'text-zinc-700', 'dark:bg-[#222327]', 'dark:border-[#32343a]', 'dark:text-[#b5bac1]'];
      sidebarToggleBtn.classList.remove(...(show ? idleCls : activeCls));
      sidebarToggleBtn.classList.add(...(show ? activeCls : idleCls));
    }
    if (sidebarToggleLabel) {
      sidebarToggleLabel.textContent = show ? 'Sembunyikan Profil' : 'Panel Profil';
    }
    const countPill = document.getElementById('header-profiles-count');
    if (countPill) {
      const activePill = ['bg-white/15', 'text-white'];
      const idlePill = ['bg-zinc-100', 'text-zinc-700', 'dark:bg-[#1a1a1e]', 'dark:text-[#b5bac1]'];
      countPill.classList.remove(...(show ? idlePill : activePill));
      countPill.classList.add(...(show ? activePill : idlePill));
    }
  }

  // Switcher tema Light Mode ↔ Discord Dark Mode
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIconSun = document.getElementById('theme-icon-sun');
  const themeIconMoon = document.getElementById('theme-icon-moon');
  const themeToggleLabel = document.getElementById('theme-toggle-label');

  function syncThemeButton(isDark) {
    themeIconSun?.classList.toggle('hidden', !isDark);
    themeIconMoon?.classList.toggle('hidden', isDark);
    if (themeToggleLabel) {
      themeToggleLabel.textContent = isDark ? 'Light' : 'Dark';
    }
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute(
        'title',
        isDark ? 'Pindah ke Clean Light Mode' : 'Pindah ke Discord Dark Mode',
      );
    }
  }

  syncThemeButton(themeManager.isDark());
  themeManager.subscribe((_mode, isDark) => syncThemeButton(isDark));
  themeToggleBtn?.addEventListener('click', () => {
    const next = themeManager.toggle();
    showToast(next === 'dark' ? 'Discord Dark Mode aktif!' : 'Clean Light Mode aktif!');
  });

  sidebarToggleBtn?.addEventListener('click', () => {
    const next = !sidebarVisible;
    if (store.state.activeTab !== 'converter') {
      userSidebarPrefSim = next;
    }
    applySidebarVisibility(next);
  });

  mobileToggleBtn?.addEventListener('click', () => {
    mobileExpanded = !mobileExpanded;
    sidebarCollapsible?.classList.toggle('hidden', !mobileExpanded);
    mobileChevron?.classList.toggle('rotate-180', !mobileExpanded);
  });

  // Tombol Bagikan Link (encode profil saat ini ke URL)
  const shareUrlBtn = document.getElementById('share-url-btn');
  shareUrlBtn?.addEventListener('click', async () => {
    try {
      const url = store.buildShareUrl();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast('Link perbandingan disalin! Kirim ke temen Discord biar langsung kebuka profil yang sama.');
    } catch {
      showToast('Gagal menyalin link otomatis.');
    }
  });

  function applyActiveTab(tabId) {
    tabButtons.forEach((btn) => {
      const isTarget = btn.getAttribute('data-tab-btn') === tabId;
      btn.setAttribute('aria-selected', String(isTarget));
      const activeCls = ['bg-zinc-900', 'text-white', 'border-zinc-900', 'shadow-xs', 'dark:bg-[#35373c]', 'dark:text-[#f2f3f5]', 'dark:border-[#464950]'];
      const idleCls = ['text-zinc-600', 'border-transparent', 'hover:text-zinc-900', 'hover:bg-zinc-100', 'dark:text-[#949ba4]', 'dark:hover:text-[#f2f3f5]', 'dark:hover:bg-[#2b2d31]'];
      btn.classList.remove(...(isTarget ? idleCls : activeCls));
      btn.classList.add(...(isTarget ? activeCls : idleCls));
    });

    Object.entries(tabPanels).forEach(([id, panel]) => {
      if (!panel) return;
      const show = id === tabId;
      panel.classList.toggle('hidden', !show);
      if (show) {
        panel.classList.remove('tab-panel-enter');
        void panel.offsetWidth;
        panel.classList.add('tab-panel-enter');
      }
    });

    // Di Tab 5 (Konverter & eDPI) tampil lega full-width; di Tab 1-4 ikuti preferensi sidebar user
    if (tabId === 'converter') {
      applySidebarVisibility(false);
    } else {
      applySidebarVisibility(userSidebarPrefSim);
    }

    // Aktifkan / jeda loop animasi sesuai tab agar hemat GPU & tetap 144 FPS
    arena3d.setActive(tabId === 'arena3d');
    mousepad.setActive(tabId === 'mousepad');
    radar.setActive(tabId === 'radar');
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab-btn');
      if (tabId) store.setActiveTab(tabId);
    });
  });

  // Hubungkan semua modul ke store reaktif
  store.subscribe((state, computedProfiles, reason) => {
    if (reason === 'tab') {
      applyActiveTab(state.activeTab);
      return;
    }

    profilesUI.syncWithStore(state, computedProfiles, reason);
    arena3d.syncWithStore(state, computedProfiles, reason);
    mousepad.syncWithStore(state, computedProfiles, reason);
    radar.syncWithStore(state, computedProfiles, reason);
    realscale.syncWithStore(state, computedProfiles, reason);
    converter.syncWithStore(state, computedProfiles, reason);
  });

  // Inisialisasi tab aktif (termasuk dukungan URL ?tab=...)
  applyActiveTab(store.state.activeTab);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
