# Pergeseran — PE-Lab

Simulator visual 100% client-side untuk membandingkan sensitivitas mouse FPS antar pemain dan antar game secara intuitif. Siap langsung deploy ke **GitHub Pages** tanpa backend maupun build server.

## Fitur Utama

- **Multi-Game Normalizer (2–4 Profil):** Mendukung **CS2 / Source** (`0.022`), **Valorant** (`0.07`), **Apex Legends** (`0.022`), dan **Overwatch 2** (`0.0066`) dengan rumus presisi:
  `cm/360° = (360 / (DPI × Sens × Yaw)) × 2.54`
- **Tab 1 — 3D Arena (Split-Screen Three.js):** 1 Scene + 2 Camera (`renderer.setScissor()`) untuk membandingkan 2 profil sekaligus dengan **Mode Simulasi** (slider 0–40 cm & preset Geser 10 cm, Flick 90°, 180° Check) dan **Mode Live Pointer Lock**.
- **Tab 2 — Mousepad View (Top-Down 2D):** Simulasi deskmat `45×40 cm` & `90×40 cm` lengkap dengan penggaris cm, skenario 90°/180°/360°, animasi **lift-off**, dan penghitung *swipe*.
- **Tab 3 — Radar / Helikopter (Top-Down 2D):** Ikon karakter ala radar CS2 lengkap dengan FOV cone 90° dan animasi putaran untuk geseran 0–30 cm.
- **Tab 4 — Skala Benda Nyata:** Perbandingan visual `cm/360°` disejajarkan dengan Bungkus Indomie (~14 cm), Smartphone (~16 cm), Keyboard 65% (~31 cm), Keyboard Full-Size (~44 cm), hingga Lebar Meja Warnet (~100 cm).
- **Export Kartu PNG (16:9):** Render kartu ringkasan rapi via HTML5 Canvas untuk langsung diunduh atau disalin ke clipboard (siap paste ke Discord).

## Deploy ke GitHub Pages

Karena `index.html`, `css/styles.css`, `js/*.js`, dan `Assets/` sudah siap pakai di root folder:
1. Push repository ini ke GitHub.
2. Buka **Settings → Pages**.
3. Pada **Source**, pilih **Deploy from a branch** → branch `main` (atau `master`), folder `/ (root)`, lalu klik **Save**.
4. Selesai! Web langsung live.

## Rebuild Tailwind CSS (Opsional)

Jika suatu saat menambah kelas Tailwind baru di `index.html` atau file `js/`:

```bash
npm install
npm run build:css
```
