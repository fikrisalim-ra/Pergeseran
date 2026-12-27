/**
 * Pergeseran (PE-Lab) — Main Entry Point
 * Mengoordinasikan 4 mode simulasi visual, panel profil, dan export PNG.
 */

import { store } from './state.js';
import { ProfilesUIController } from './profilesUI.js';
import { Arena3DController } from './arena3d.js';
import { MousepadViewController } from './mousepad.js';
import { RadarViewController } from './radar.js';
import { RealScaleViewController } from './realscale.js';
import { ExportCardController } from './exportCard.js';

let toastTimeout = null;

function showToast(message) {
  const container = document.getElementById('toast-container');
  const textEl = document.getElementById('toast-message');
  if (!container || !textEl) return;

  textEl.textContent = message;
  container.classList.remove('hidden');
  container.classList.remove('toast-enter');
  // Trigger reflow supaya animasi bisa berulang mulus
  void container.offsetWidth;
  container.classList.add('toast-enter');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    container.classList.add('hidden');
  }, 3000);
}

function initApp() {
  const profilesUI = new ProfilesUIController(showToast);
  const arena3d = new Arena3DController();
  const mousepad = new MousepadViewController();
  const radar = new RadarViewController();
  const realscale = new RealScaleViewController();
  new ExportCardController(showToast);

  const tabButtons = document.querySelectorAll('[data-tab-btn]');
  const tabPanels = {
    arena3d: document.getElementById('panel-arena3d'),
    mousepad: document.getElementById('panel-mousepad'),
    radar: document.getElementById('panel-radar'),
    realscale: document.getElementById('panel-realscale'),
  };

  function applyActiveTab(tabId) {
    // Update tombol tab
    tabButtons.forEach((btn) => {
      const isTarget = btn.getAttribute('data-tab-btn') === tabId;
      btn.setAttribute('aria-selected', String(isTarget));
      if (isTarget) {
        btn.classList.add('bg-cyan-500/15', 'text-cyan-300', 'border-cyan-500/45', 'shadow-sm');
        btn.classList.remove('text-slate-400', 'border-transparent', 'hover:text-slate-200', 'hover:bg-slate-800/60');
      } else {
        btn.classList.remove('bg-cyan-500/15', 'text-cyan-300', 'border-cyan-500/45', 'shadow-sm');
        btn.classList.add('text-slate-400', 'border-transparent', 'hover:text-slate-200', 'hover:bg-slate-800/60');
      }
    });

    // Tampilkan hanya panel yang aktif
    Object.entries(tabPanels).forEach(([id, panel]) => {
      if (!panel) return;
      panel.classList.toggle('hidden', id !== tabId);
    });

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

  // Toggle panel profil pada layar mobile
  const mobileToggleBtn = document.getElementById('mobile-sidebar-toggle');
  const sidebarContent = document.getElementById('sidebar-collapsible');
  const mobileChevron = document.getElementById('mobile-sidebar-chevron');
  let mobileExpanded = true;

  mobileToggleBtn?.addEventListener('click', () => {
    mobileExpanded = !mobileExpanded;
    sidebarContent?.classList.toggle('hidden', !mobileExpanded);
    mobileChevron?.classList.toggle('rotate-180', !mobileExpanded);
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
  });

  // Inisialisasi tab utama (3D Arena)
  applyActiveTab(store.state.activeTab);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
