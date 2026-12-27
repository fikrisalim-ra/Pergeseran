/**
 * Pergeseran (PE-Lab) — Main Entry Point
 * Mengoordinasikan 5 mode (3D Arena, Mousepad, Radar, Skala Benda, Konverter & eDPI),
 * sidebar profil fleksibel, shareable URL, dan export kartu PNG.
 */

import { store } from './state.js';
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
  const textEl = document.getElementById('toast-message');
  if (!container || !textEl) return;

  textEl.textContent = message;
  container.classList.remove('hidden');
  container.classList.remove('toast-enter');
  void container.offsetWidth;
  container.classList.add('toast-enter');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    container.classList.add('hidden');
  }, 3200);
}

function initApp() {
  const profilesUI = new ProfilesUIController(showToast);
  const arena3d = new Arena3DController();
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
      sidebarToggleBtn.classList.toggle('bg-cyan-500/15', show);
      sidebarToggleBtn.classList.toggle('border-cyan-500/40', show);
      sidebarToggleBtn.classList.toggle('text-cyan-300', show);
      sidebarToggleBtn.classList.toggle('bg-[#111827]', !show);
      sidebarToggleBtn.classList.toggle('border-slate-800', !show);
      sidebarToggleBtn.classList.toggle('text-slate-300', !show);
    }
    if (sidebarToggleLabel) {
      sidebarToggleLabel.textContent = show ? 'Sembunyikan Profil' : 'Panel Profil';
    }
  }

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
      if (isTarget) {
        btn.classList.add('bg-cyan-500/15', 'text-cyan-300', 'border-cyan-500/45', 'shadow-sm');
        btn.classList.remove('text-slate-400', 'border-transparent', 'hover:text-slate-100', 'hover:bg-slate-800/60');
      } else {
        btn.classList.remove('bg-cyan-500/15', 'text-cyan-300', 'border-cyan-500/45', 'shadow-sm');
        btn.classList.add('text-slate-400', 'border-transparent', 'hover:text-slate-100', 'hover:bg-slate-800/60');
      }
    });

    Object.entries(tabPanels).forEach(([id, panel]) => {
      if (!panel) return;
      panel.classList.toggle('hidden', id !== tabId);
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
