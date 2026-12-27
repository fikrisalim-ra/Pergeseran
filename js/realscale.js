/**
 * Pergeseran (PE-Lab) — Tab 4: Skala Benda Nyata (Clean Light Mode + Real Assets/Indomie.png!)
 * Perbandingan visual cm/360° disejajarkan secara proporsional 1:1 dengan benda sehari-hari.
 */

import { formatCm, REAL_OBJECTS } from './math.js';
import { store } from './state.js';

/**
 * Render visual benda nyata:
 * - Bungkus Indomie pakai foto transparan asli ./Assets/Indomie.png!
 * - Benda lain pakai ilustrasi SVG Clean Light Hardware yang tajam & proporsional.
 */
function renderObjectVisual(id) {
  switch (id) {
    case 'indomie':
      return `
        <div class="w-full h-14 relative flex items-center justify-center overflow-hidden rounded-lg group cursor-default">
          <img
            src="./Assets/Indomie.png"
            alt="Bungkus Indomie Mi Goreng (~14 cm)"
            class="w-full h-full object-contain scale-[1.52] group-hover:scale-[1.6] transition-transform duration-200 drop-shadow-[0_4px_8px_rgba(24,24,27,0.16)] select-none"
            loading="lazy"
          />
          <!-- Garis ukur kaliper presisi di tepi kiri-kanan 14 cm -->
          <span class="absolute left-0 top-1 bottom-1 w-[1.5px] bg-orange-500/50 rounded-full pointer-events-none"></span>
          <span class="absolute right-0 top-1 bottom-1 w-[1.5px] bg-orange-500/50 rounded-full pointer-events-none"></span>
        </div>
      `;
    case 'smartphone':
      return `
        <svg class="w-full h-11 block drop-shadow-[0_2px_4px_rgba(24,24,27,0.08)]" viewBox="0 0 160 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="5" width="156" height="38" rx="9" fill="#18181b" stroke="#52525b" stroke-width="1.5"/>
          <rect x="8" y="9" width="144" height="30" rx="5" fill="#f4f4f5"/>
          <polygon points="22,9 60,9 40,39 14,39" fill="#ffffff" fill-opacity="0.7"/>
          <rect x="13" y="18" width="4" height="12" rx="2" fill="#18181b"/>
          <circle cx="145" cy="24" r="2.8" fill="#a1a1aa"/>
        </svg>
      `;
    case 'kb65':
      return `
        <svg class="w-full h-11 block drop-shadow-[0_2px_4px_rgba(24,24,27,0.08)]" viewBox="0 0 310 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="4" width="306" height="40" rx="6" fill="#e4e4e7" stroke="#a1a1aa" stroke-width="1.5"/>
          <rect x="10" y="10" width="18" height="7" rx="1.5" fill="#ea580c"/>
          <rect x="31" y="10" width="236" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="270" y="10" width="30" height="7" rx="1.5" fill="#52525b"/>

          <rect x="10" y="20" width="24" height="7" rx="1.5" fill="#71717a"/>
          <rect x="37" y="20" width="222" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="262" y="20" width="38" height="7" rx="1.5" fill="#18181b"/>

          <rect x="10" y="30" width="76" height="7" rx="1.5" fill="#71717a"/>
          <rect x="90" y="30" width="114" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="208" y="30" width="92" height="7" rx="1.5" fill="#52525b"/>
        </svg>
      `;
    case 'kbfull':
      return `
        <svg class="w-full h-11 block drop-shadow-[0_2px_4px_rgba(24,24,27,0.08)]" viewBox="0 0 440 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="4" width="436" height="40" rx="6" fill="#e4e4e7" stroke="#a1a1aa" stroke-width="1.5"/>
          <rect x="10" y="10" width="18" height="7" rx="1.5" fill="#ea580c"/>
          <rect x="32" y="10" width="242" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="10" y="20" width="264" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="10" y="30" width="74" height="7" rx="1.5" fill="#71717a"/>
          <rect x="88" y="30" width="118" height="7" rx="1.5" fill="#ffffff" stroke="#d4d4d8" stroke-width="0.6"/>
          <rect x="210" y="30" width="64" height="7" rx="1.5" fill="#52525b"/>
          <rect x="284" y="10" width="52" height="17" rx="2" fill="#d4d4d8"/>
          <rect x="284" y="30" width="52" height="7" rx="2" fill="#52525b"/>
          <rect x="346" y="10" width="84" height="27" rx="2" fill="#ffffff" stroke="#a1a1aa" stroke-width="1"/>
          <line x1="374" y1="10" x2="374" y2="37" stroke="#d4d4d8" stroke-width="1.2"/>
          <line x1="402" y1="10" x2="402" y2="37" stroke="#d4d4d8" stroke-width="1.2"/>
          <line x1="346" y1="19" x2="430" y2="19" stroke="#d4d4d8" stroke-width="1.2"/>
          <line x1="346" y1="28" x2="430" y2="28" stroke="#d4d4d8" stroke-width="1.2"/>
        </svg>
      `;
    case 'warnet':
    default:
      return `
        <svg class="w-full h-11 block drop-shadow-[0_2px_4px_rgba(24,24,27,0.06)]" viewBox="0 0 600 48" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="6" width="596" height="36" rx="6" fill="#f4f4f5" stroke="#a1a1aa" stroke-width="1.5"/>
          <rect x="2" y="4" width="10" height="40" rx="2" fill="#52525b"/>
          <rect x="588" y="4" width="10" height="40" rx="2" fill="#52525b"/>
          <rect x="220" y="10" width="160" height="7" rx="2" fill="#27272a"/>
          <rect x="165" y="21" width="270" height="16" rx="3" fill="#27272a" stroke="#52525b"/>
          <rect x="510" y="12" width="58" height="24" rx="3" fill="#e4e4e7" stroke="#a1a1aa"/>
          <line x1="22" y1="24" x2="148" y2="24" stroke="#a1a1aa" stroke-dasharray="4 4"/>
          <line x1="450" y1="24" x2="498" y2="24" stroke="#a1a1aa" stroke-dasharray="4 4"/>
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

    const maxPlayerCm = Math.max(...profiles.map((p) => p.cm360), 0);
    const maxScaleCm = Math.max(105, Math.ceil((maxPlayerCm * 1.08) / 10) * 10);

    if (this.el.scaleRangeBadge) {
      this.el.scaleRangeBadge.textContent = `Skala 0 – ${maxScaleCm} cm (proporsional 1:1)`;
    }

    const tickStep = maxScaleCm > 160 ? 25 : maxScaleCm > 120 ? 20 : 10;
    const ticks = [];
    for (let cm = 0; cm <= maxScaleCm; cm += tickStep) {
      ticks.push(cm);
    }

    const toPct = (cm) => Math.min(100, (cm / maxScaleCm) * 100);

    const playerGuideLines = profiles
      .map((p) => {
        const leftPct = toPct(p.cm360);
        const dim = this.hoveredProfileId && this.hoveredProfileId !== p.id;
        return `
          <div
            class="absolute top-0 bottom-0 w-0 border-l-2 border-dashed pointer-events-none transition-opacity duration-200 z-10"
            style="left: ${leftPct}%; border-color: ${p.color}; opacity: ${dim ? 0.14 : 0.5};"
            data-guide-id="${p.id}"
          ></div>
        `;
      })
      .join('');

    const rulerGridLines = ticks
      .map(
        (cm) => `
        <div
          class="absolute top-0 bottom-0 border-l border-zinc-200/80 dark:border-[#32343a]/80 pointer-events-none"
          style="left: ${toPct(cm)}%;"
        ></div>
      `,
      )
      .join('');

    const rulerHeader = ticks
      .map(
        (cm) => `
        <div
          class="absolute -translate-x-1/2 flex flex-col items-center"
          style="left: ${toPct(cm)}%;"
        >
          <span class="text-[11px] font-mono font-semibold text-zinc-500 dark:text-[#949ba4] tabular-nums whitespace-nowrap">${cm}${cm === ticks[ticks.length - 1] ? ' cm' : ''}</span>
          <span class="w-px h-2 bg-zinc-400 dark:bg-[#4e5058] mt-1"></span>
        </div>
      `,
      )
      .join('');

    const playerRows = profiles
      .map((p) => {
        const widthPct = toPct(p.cm360);
        return `
          <div
            class="group relative py-2.5 transition-opacity"
            data-scale-profile="${p.id}"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2 relative z-20">
              <div class="inline-flex items-center gap-2 px-2 py-0.5 -ml-2 rounded-lg bg-white/95 dark:bg-[#222327]/95">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.color}"></span>
                <span class="text-sm font-bold text-zinc-900 dark:text-[#f2f3f5]">${this._escapeHtml(p.name)}</span>
                <span class="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#2b2d31] border border-zinc-200 dark:border-[#383a40] text-zinc-700 dark:text-[#dbdee1]">${p.gameInfo.shortName}</span>
                <span class="text-xs text-zinc-500 dark:text-[#949ba4] hidden sm:inline">• ${p.nickname.emoji} ${p.nickname.label}</span>
              </div>
              <div class="inline-flex items-center gap-2 text-xs px-2 py-0.5 -mr-2 rounded-lg bg-white/95 dark:bg-[#222327]/95">
                <span class="text-zinc-500 dark:text-[#949ba4]">${this._escapeHtml(p.equivalent)}</span>
                <span class="font-mono font-extrabold text-zinc-900 dark:text-[#f2f3f5] tabular-nums px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-[#1a1a1e] border border-zinc-200 dark:border-[#35373c]">${formatCm(p.cm360)} cm</span>
              </div>
            </div>

            <div class="relative h-8 rounded-xl bg-zinc-100 dark:bg-[#1a1a1e] border border-zinc-200/90 dark:border-[#32343a] overflow-hidden z-20">
              <div
                class="h-full rounded-r-xl transition-all duration-500 ease-out flex items-center justify-end pr-2.5 relative"
                style="width: ${Math.max(widthPct, 1.8)}%; background: linear-gradient(90deg, ${p.color}cc 0%, ${p.color} 100%);"
              >
                ${
                  widthPct > 14
                    ? `<span class="text-xs font-mono font-bold text-white drop-shadow-xs tabular-nums">${formatCm(p.cm360)} cm</span>`
                    : ''
                }
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const objectRows = REAL_OBJECTS.map((obj) => {
      const widthPct = toPct(obj.cm);
      const isIndomie = obj.id === 'indomie';
      return `
        <div class="relative py-2.5">
          <div class="flex items-center justify-between gap-2 mb-2 relative z-20">
            <div class="inline-flex items-center gap-2 px-2 py-0.5 -ml-2 rounded-lg bg-white/95 dark:bg-[#222327]/95">
              <span class="text-xs sm:text-sm font-bold text-zinc-800 dark:text-[#f2f3f5]">${obj.name}</span>
              <span class="text-xs text-zinc-500 dark:text-[#949ba4] hidden sm:inline">${obj.note}</span>
            </div>
            <span class="text-xs font-mono font-semibold text-zinc-600 dark:text-[#b5bac1] tabular-nums px-2 py-0.5 -mr-2 rounded-lg bg-white/95 dark:bg-[#222327]/95">~${obj.cm} cm</span>
          </div>

          <div class="relative ${isIndomie ? 'h-14' : 'h-11'} flex items-center z-20">
            <div
              class="${isIndomie ? 'h-14' : 'h-11'} relative transition-all duration-300"
              style="width: ${widthPct}%; min-width: 56px;"
              title="${obj.name}: ~${obj.cm} cm"
            >
              ${renderObjectVisual(obj.id)}
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.el.container.innerHTML = `
      <div class="rounded-2xl bg-white dark:bg-[#222327] border border-zinc-200 dark:border-[#32343a] shadow-xs p-5 sm:p-6 overflow-x-auto">
        <div class="min-w-[560px] px-4">
          <div class="relative h-7 mb-4 border-b border-zinc-200 dark:border-[#32343a]">
            ${rulerHeader}
          </div>

          <div class="relative">
            ${rulerGridLines}
            ${playerGuideLines}

            <div class="mb-6">
              <div class="inline-block px-2 py-0.5 -ml-2 rounded bg-white/95 dark:bg-[#222327]/95 text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 mb-2 relative z-20">
                Jarak 360° Pemain
              </div>
              <div class="space-y-2.5">
                ${playerRows}
              </div>
            </div>

            <div class="border-t border-zinc-200 dark:border-[#32343a] my-5 relative z-20"></div>

            <div>
              <div class="inline-block px-2 py-0.5 -ml-2 rounded bg-white/95 dark:bg-[#222327]/95 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#949ba4] mb-2 relative z-20">
                Patokan Benda Sehari-hari (Skala Identik)
              </div>
              <div class="space-y-2.5">
                ${objectRows}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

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
      line.style.opacity = dim ? '0.12' : this.hoveredProfileId === id ? '0.95' : '0.5';
    });
  }

  _renderMatrix(profiles) {
    if (!this.el.matrixContainer) return;
    this.el.matrixContainer.innerHTML = `
      <div class="rounded-2xl bg-white dark:bg-[#222327] border border-zinc-200 dark:border-[#32343a] shadow-xs overflow-hidden">
        <div class="px-5 py-3.5 border-b border-zinc-200 dark:border-[#32343a] flex flex-wrap items-center justify-between gap-2 bg-zinc-50/70 dark:bg-[#1c1d21]">
          <h3 class="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#dbdee1]">Konversi Cepat ke Benda Nyata</h3>
          <span class="text-xs text-zinc-500 dark:text-[#949ba4]">Berapa kali panjang benda untuk 1× muter 360°</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="border-b border-zinc-200 dark:border-[#32343a] text-zinc-500 dark:text-[#949ba4] bg-zinc-50 dark:bg-[#1a1a1e]">
                <th class="py-3 px-5 font-semibold">Profil</th>
                ${REAL_OBJECTS.map((o) => `<th class="py-3 px-3 font-semibold text-right whitespace-nowrap">${o.name}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-100 dark:divide-[#2e3036]">
              ${profiles
                .map(
                  (p) => `
                  <tr class="hover:bg-zinc-50 dark:hover:bg-[#2b2d31] transition-colors">
                    <td class="py-3 px-5 font-bold text-zinc-900 dark:text-[#f2f3f5] whitespace-nowrap">
                      <span class="inline-block w-2.5 h-2.5 rounded-full mr-2" style="background:${p.color}"></span>
                      ${this._escapeHtml(p.name)}
                    </td>
                    ${REAL_OBJECTS.map((o) => {
                      const ratio = p.cm360 / o.cm;
                      const isClose = ratio >= 0.85 && ratio <= 1.15;
                      return `<td class="py-3 px-3 text-right font-mono tabular-nums ${isClose ? 'text-orange-600 dark:text-orange-400 font-extrabold' : 'text-zinc-600 dark:text-[#b5bac1]'}">${ratio.toFixed(2)}×</td>`;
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
