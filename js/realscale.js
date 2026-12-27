/**
 * Pergeseran (PE-Lab) — Tab 4: Skala Benda Nyata
 * Perbandingan visual cm/360° disejajarkan secara proporsional dengan benda sehari-hari:
 * Bungkus Indomie (~14 cm), Smartphone (~16 cm), Keyboard 65% (~31 cm),
 * Keyboard Full-Size (~44 cm), Lebar Meja Warnet (~100 cm).
 */

import { formatCm, REAL_OBJECTS } from './math.js';
import { store } from './state.js';

/**
 * Ilustrasi SVG minimalis tapi ikonik untuk tiap benda nyata, pas mengikuti lebar proporsionalnya.
 */
function getObjectSvg(id) {
  switch (id) {
    case 'indomie':
      return `
        <svg class="w-full h-10 block" viewBox="0 0 140 48" preserveAspectRatio="none" aria-hidden="true">
          <!-- Gerigi pinggir kemasan -->
          <rect x="2" y="4" width="136" height="40" rx="5" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
          <rect x="10" y="4" width="120" height="40" fill="#fef3c7" fill-opacity="0.1"/>
          <!-- Pita merah-kuning khas bungkus mie instan -->
          <rect x="10" y="4" width="120" height="12" fill="#dc2626" fill-opacity="0.85"/>
          <rect x="10" y="34" width="120" height="10" fill="#f59e0b" fill-opacity="0.75"/>
          <!-- Gelombang mie -->
          <path d="M26 25 Q35 19 44 25 T62 25 T80 25 T98 25 T114 25" fill="none" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round"/>
          <!-- Lipatan segel samping -->
          <line x1="10" y1="5" x2="10" y2="43" stroke="#f59e0b" stroke-opacity="0.5" stroke-dasharray="3 2"/>
          <line x1="130" y1="5" x2="130" y2="43" stroke="#f59e0b" stroke-opacity="0.5" stroke-dasharray="3 2"/>
        </svg>
      `;
    case 'smartphone':
      return `
        <svg class="w-full h-10 block" viewBox="0 0 160 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="5" width="156" height="38" rx="9" fill="#0f172a" stroke="#64748b" stroke-width="2"/>
          <rect x="9" y="9" width="142" height="30" rx="5" fill="#1e293b"/>
          <!-- Efek kilau layar -->
          <polygon points="22,9 58,9 38,39 14,39" fill="#38bdf8" fill-opacity="0.14"/>
          <!-- Kamera / punch hole & bar gestur -->
          <rect x="14" y="18" width="4" height="12" rx="2" fill="#020617"/>
          <circle cx="144" cy="24" r="3" fill="#334155"/>
        </svg>
      `;
    case 'kb65':
      return `
        <svg class="w-full h-10 block" viewBox="0 0 310 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="4" width="306" height="40" rx="6" fill="#0f172a" stroke="#475569" stroke-width="2"/>
          <!-- Baris keycaps 65% -->
          <rect x="10" y="10" width="18" height="7" rx="1.5" fill="#06b6d4"/>
          <rect x="31" y="10" width="236" height="7" rx="1.5" fill="#334155"/>
          <rect x="270" y="10" width="30" height="7" rx="1.5" fill="#475569"/>

          <rect x="10" y="20" width="24" height="7" rx="1.5" fill="#334155"/>
          <rect x="37" y="20" width="222" height="7" rx="1.5" fill="#1e293b"/>
          <rect x="262" y="20" width="38" height="7" rx="1.5" fill="#f43f5e" fill-opacity="0.8"/>

          <rect x="10" y="30" width="76" height="7" rx="1.5" fill="#334155"/>
          <rect x="90" y="30" width="114" height="7" rx="1.5" fill="#475569"/>
          <rect x="208" y="30" width="92" height="7" rx="1.5" fill="#334155"/>
        </svg>
      `;
    case 'kbfull':
      return `
        <svg class="w-full h-10 block" viewBox="0 0 440 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="4" width="436" height="40" rx="6" fill="#0f172a" stroke="#475569" stroke-width="2"/>
          <!-- Main cluster -->
          <rect x="10" y="10" width="18" height="7" rx="1.5" fill="#06b6d4"/>
          <rect x="32" y="10" width="242" height="7" rx="1.5" fill="#334155"/>
          <rect x="10" y="20" width="264" height="7" rx="1.5" fill="#1e293b"/>
          <rect x="10" y="30" width="74" height="7" rx="1.5" fill="#334155"/>
          <rect x="88" y="30" width="118" height="7" rx="1.5" fill="#475569"/>
          <rect x="210" y="30" width="64" height="7" rx="1.5" fill="#334155"/>
          <!-- Nav / Arrow cluster -->
          <rect x="284" y="10" width="52" height="17" rx="2" fill="#334155"/>
          <rect x="284" y="30" width="52" height="7" rx="2" fill="#475569"/>
          <!-- Numpad -->
          <rect x="346" y="10" width="84" height="27" rx="2" fill="#1e293b" stroke="#475569" stroke-width="1"/>
          <line x1="374" y1="10" x2="374" y2="37" stroke="#334155" stroke-width="1.5"/>
          <line x1="402" y1="10" x2="402" y2="37" stroke="#334155" stroke-width="1.5"/>
          <line x1="346" y1="19" x2="430" y2="19" stroke="#334155" stroke-width="1.5"/>
          <line x1="346" y1="28" x2="430" y2="28" stroke="#334155" stroke-width="1.5"/>
        </svg>
      `;
    case 'warnet':
    default:
      return `
        <svg class="w-full h-10 block" viewBox="0 0 600 48" preserveAspectRatio="none" aria-hidden="true">
          <!-- Permukaan meja warnet -->
          <rect x="2" y="6" width="596" height="36" rx="5" fill="#131c31" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="2"/>
          <!-- Partisi kiri & kanan bilik -->
          <rect x="2" y="4" width="10" height="40" rx="2" fill="#334155"/>
          <rect x="588" y="4" width="10" height="40" rx="2" fill="#334155"/>
          <!-- Siluet monitor + deskmat + PC di meja -->
          <rect x="220" y="10" width="160" height="7" rx="2" fill="#475569"/>
          <rect x="165" y="21" width="270" height="16" rx="3" fill="#0b0f19" stroke="#1e293b"/>
          <rect x="510" y="12" width="58" height="24" rx="3" fill="#1e293b" stroke="#334155"/>
          <!-- Panah ukuran lebar -->
          <line x1="22" y1="24" x2="148" y2="24" stroke="#38bdf8" stroke-opacity="0.35" stroke-dasharray="4 4"/>
          <line x1="450" y1="24" x2="498" y2="24" stroke="#38bdf8" stroke-opacity="0.35" stroke-dasharray="4 4"/>
        </svg>
      `;
  }
}

export class RealScaleViewController {
  constructor() {
    this.el = {
      container: document.getElementById('realscale-container'),
      matrixContainer: document.getElementById('realscale-matrix'),
      scaleRangeBadge: document.getElementById('realscale-range-badge'),
    };
    this.hoveredProfileId = null;
    this.render();
  }

  syncWithStore() {
    this.render();
  }

  render() {
    if (!this.el.container) return;
    const profiles = store.getComputedProfiles();

    // Tentukan skala maksimum bersama (minimal 105 cm agar Lebar Meja Warnet 100 cm muat penuh)
    const maxPlayerCm = Math.max(...profiles.map((p) => p.cm360), 0);
    const maxScaleCm = Math.max(105, Math.ceil((maxPlayerCm * 1.08) / 10) * 10);

    if (this.el.scaleRangeBadge) {
      this.el.scaleRangeBadge.textContent = `Skala 0 – ${maxScaleCm} cm (proporsional 1:1)`;
    }

    // Tick penggaris tiap 10 cm (atau 20 cm kalau skala sangat besar)
    const tickStep = maxScaleCm > 160 ? 25 : maxScaleCm > 120 ? 20 : 10;
    const ticks = [];
    for (let cm = 0; cm <= maxScaleCm; cm += tickStep) {
      ticks.push(cm);
    }

    const toPct = (cm) => Math.min(100, (cm / maxScaleCm) * 100);

    // Garis panduan vertikal untuk tiap profil (turun menembus area benda nyata!)
    const playerGuideLines = profiles
      .map((p) => {
        const leftPct = toPct(p.cm360);
        const dim = this.hoveredProfileId && this.hoveredProfileId !== p.id;
        return `
          <div
            class="absolute top-0 bottom-0 w-0 border-l-2 border-dashed pointer-events-none transition-opacity duration-150 z-10"
            style="left: ${leftPct}%; border-color: ${p.color}; opacity: ${dim ? 0.16 : 0.55};"
            data-guide-id="${p.id}"
          ></div>
        `;
      })
      .join('');

    // Grid latar tick penggaris
    const rulerGridLines = ticks
      .map(
        (cm) => `
        <div
          class="absolute top-0 bottom-0 border-l border-slate-800/70 pointer-events-none"
          style="left: ${toPct(cm)}%;"
        ></div>
      `,
      )
      .join('');

    // Baris penggaris atas (dengan padding aman agar label 0 & max tidak kepotong)
    const rulerHeader = ticks
      .map(
        (cm) => `
        <div
          class="absolute -translate-x-1/2 flex flex-col items-center"
          style="left: ${toPct(cm)}%;"
        >
          <span class="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">${cm}${cm === ticks[ticks.length - 1] ? ' cm' : ''}</span>
          <span class="w-px h-2 bg-slate-600 mt-1"></span>
        </div>
      `,
      )
      .join('');

    // Baris profil pemain (label punya background halus agar tidak pernah tertabrak garis vertikal)
    const playerRows = profiles
      .map((p) => {
        const widthPct = toPct(p.cm360);
        return `
          <div
            class="group relative py-2.5 transition-opacity"
            data-scale-profile="${p.id}"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2 relative z-20">
              <div class="inline-flex items-center gap-2 px-2 py-0.5 -ml-2 rounded-lg bg-[#111827]/95">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.color}"></span>
                <span class="text-sm font-semibold text-white">${this._escapeHtml(p.name)}</span>
                <span class="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">${p.gameInfo.shortName}</span>
                <span class="text-xs text-slate-400 hidden sm:inline">• ${p.nickname.emoji} ${p.nickname.label}</span>
              </div>
              <div class="inline-flex items-center gap-2 text-xs px-2 py-0.5 -mr-2 rounded-lg bg-[#111827]/95">
                <span class="text-slate-400">${this._escapeHtml(p.equivalent)}</span>
                <span class="font-mono font-bold text-white tabular-nums px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80">${formatCm(p.cm360)} cm</span>
              </div>
            </div>

            <div class="relative h-8 rounded-xl bg-[#0b0f19]/95 border border-slate-800/90 overflow-hidden z-20">
              <div
                class="h-full rounded-r-xl transition-all duration-300 flex items-center justify-end pr-2.5 relative"
                style="width: ${Math.max(widthPct, 1.5)}%; background: linear-gradient(90deg, ${p.color}55 0%, ${p.color}dd 100%); box-shadow: 0 0 18px ${p.color}44;"
              >
                ${
                  widthPct > 14
                    ? `<span class="text-xs font-mono font-bold text-slate-950 drop-shadow-sm tabular-nums">${formatCm(p.cm360)} cm</span>`
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    // Baris benda nyata
    const objectRows = REAL_OBJECTS.map((obj) => {
      const widthPct = toPct(obj.cm);
      return `
        <div class="relative py-2.5">
          <div class="flex items-center justify-between gap-2 mb-2 relative z-20">
            <div class="inline-flex items-center gap-2 px-2 py-0.5 -ml-2 rounded-lg bg-[#111827]/95">
              <span class="text-xs sm:text-sm font-semibold text-slate-200">${obj.name}</span>
              <span class="text-xs text-slate-500 hidden sm:inline">${obj.note}</span>
            </div>
            <span class="text-xs font-mono text-slate-300 tabular-nums px-2 py-0.5 -mr-2 rounded-lg bg-[#111827]/95">~${obj.cm} cm</span>
          </div>

          <div class="relative h-10 flex items-center z-20">
            <div
              class="h-10 relative transition-all duration-300"
              style="width: ${widthPct}%; min-width: 48px;"
              title="${obj.name}: ~${obj.cm} cm"
            >
              ${getObjectSvg(obj.id)}
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.el.container.innerHTML = `
      <div class="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 sm:p-6 overflow-x-auto">
        <div class="min-w-[560px] px-4">
          <!-- Penggaris cm bersama -->
          <div class="relative h-7 mb-4 border-b border-slate-800">
            ${rulerHeader}
          </div>

          <!-- Area konten dengan garis bantu vertikal bersama -->
          <div class="relative">
            ${rulerGridLines}
            ${playerGuideLines}

            <!-- Bagian 1: Profil Pemain -->
            <div class="mb-6">
              <div class="inline-block px-2 py-0.5 -ml-2 rounded bg-[#111827]/95 text-[11px] font-semibold uppercase tracking-wider text-cyan-400 mb-2 relative z-20">
                Jarak 360° Pemain
              </div>
              <div class="space-y-2.5">
                ${playerRows}
              </div>
            </div>

            <!-- Pemisah -->
            <div class="border-t border-slate-800 my-5 relative z-20"></div>

            <!-- Bagian 2: Referensi Benda Sehari-hari -->
            <div>
              <div class="inline-block px-2 py-0.5 -ml-2 rounded bg-[#111827]/95 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 relative z-20">
                Patokan Benda Sehari-hari (Skala Identik)
              </div>
              <div class="space-y-2">
                ${objectRows}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Interaksi hover pada bar profil untuk menyorot garis proyeksinya
    this.el.container.querySelectorAll('[data-scale-profile]').forEach((row) => {
      const id = row.getAttribute('data-scale-profile');
      row.addEventListener('mouseenter', () => {
        this.hoveredProfileId = id;
        this._updateGuideOpacity();
      });
      row.addEventListener('mouseleave', () => {
        this.hoveredProfileId = null;
        this._updateGuideOpacity();
      });
    });

    this._renderMatrix(profiles);
  }

  _updateGuideOpacity() {
    if (!this.el.container) return;
    this.el.container.querySelectorAll('[data-guide-id]').forEach((line) => {
      const id = line.getAttribute('data-guide-id');
      const dim = this.hoveredProfileId && this.hoveredProfileId !== id;
      line.style.opacity = dim ? '0.14' : this.hoveredProfileId === id ? '0.95' : '0.55';
    });
  }

  _renderMatrix(profiles) {
    if (!this.el.matrixContainer) return;
    this.el.matrixContainer.innerHTML = `
      <div class="rounded-2xl bg-[#111827] border border-slate-800/90 overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-800/90 flex items-center justify-between">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Konversi Cepat ke Benda Nyata</h3>
          <span class="text-[11px] text-slate-500">Berapa kali panjang benda untuk 1× muter 360°</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-slate-800/80 text-slate-400 bg-[#0b0f19]/60">
                <th class="py-2.5 px-4 font-semibold">Profil</th>
                ${REAL_OBJECTS.map((o) => `<th class="py-2.5 px-3 font-medium text-right whitespace-nowrap">${o.name}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/60">
              ${profiles
                .map(
                  (p) => `
                  <tr class="hover:bg-slate-800/30 transition-colors">
                    <td class="py-2.5 px-4 font-medium text-white whitespace-nowrap">
                      <span class="inline-block w-2 h-2 rounded-full mr-2" style="background:${p.color}"></span>
                      ${this._escapeHtml(p.name)}
                    </td>
                    ${REAL_OBJECTS.map((o) => {
                      const ratio = p.cm360 / o.cm;
                      const isClose = ratio >= 0.85 && ratio <= 1.15;
                      return `<td class="py-2.5 px-3 text-right font-mono tabular-nums ${isClose ? 'text-cyan-300 font-bold' : 'text-slate-300'}">${ratio.toFixed(2)}×</td>`;
                    }).join('')}
                  </tr>
                `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
