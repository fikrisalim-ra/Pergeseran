# Pergeseran — PE-Lab

Simulator visual dan konverter sensitivitas mouse FPS 100% client-side, bagian dari ekosistem [PE-Lab](https://fikrisalim-ra.github.io/PE-LAB/). Siap langsung deploy ke **GitHub Pages** tanpa backend maupun build server.

## Fitur Utama

- **Registry 13 Game FPS Presisi (Terpusat & Searchable):** CS2 / Source Engine, Valorant, Apex Legends, Overwatch 2, Call of Duty (Warzone / MW3 / BO6), Destiny 2, Fortnite (% Slider), Rainbow Six Siege (Default Mult 0.02), Marvel Rivals, Deadlock, Team Fortress 2, Escape from Tarkov, dan Halo Infinite.
- **Tab 1 — 3D Arena (Split-Screen Three.js):** 1 Scene + 2 Camera (`renderer.setScissor()`) dengan Mode Simulasi (slider 0–40 cm & preset 10 cm / Flick 90° / 180° Check) dan Mode Live Pointer Lock.
- **Tab 2 — Mousepad View (Top-Down 2D):** Simulasi deskmat `45×40 cm` & `90×40 cm` lengkap dengan penggaris cm, skenario 90°/180°/360°, animasi **lift-off**, dan penghitung *swipe*.
- **Tab 3 — Radar / Helikopter (Top-Down 2D):** Ikon karakter bergaya radar CS2 + FOV cone 90° dengan animasi putaran untuk geseran 0–30 cm.
- **Tab 4 — Skala Benda Nyata:** Perbandingan proporsional `cm/360°` dengan Bungkus Indomie (~14 cm), Smartphone (~16 cm), Keyboard 65% (~31 cm), Keyboard Full-Size (~44 cm), hingga Lebar Meja Warnet (~100 cm).
- **Tab 5 — Konverter & eDPI:**
  - **Sensitivity Converter** 2 kolom + tombol Swap (`⇄`), output real-time dengan Exact Sens (6 desimal), `cm/360°`, `in/360°`, `Counts/360°`, `Deg/Count`, `eDPI`, ramah koma desimal Indonesia (`,`), tombol **Kirim ke Simulator 3D**, serta **Multi-Game Cheat Sheet** untuk semua 13 game.
  - **Kalkulator eDPI & Gaya Aim** lengkap dengan perbandingan visual rentang umum pro player tiap game.
  - **DPI Swapper ("Ganti DPI, Aim Tetap Sama")** dengan jaminan `eDPI` dan `cm/360°` 100% identik.
- **Export Kartu PNG (16:9) & Bagikan Link:** Render kartu ringkasan rapi 1280×720 untuk Discord (download / copy clipboard) serta tombol Bagikan URL dengan profil ter-encode.

## Deploy ke GitHub Pages

1. Push repository ini ke GitHub.
2. Buka **Settings → Pages**.
3. Pilih **Deploy from a branch** → branch `main` (atau `master`), folder `/ (root)`, lalu klik **Save**.

## Rebuild Tailwind CSS (Opsional)

Jika suatu saat menambah kelas Tailwind baru di `index.html` atau file `js/`:

```bash
npm install
npm run build:css
```
