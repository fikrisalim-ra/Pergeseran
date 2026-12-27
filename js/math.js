/**
 * Pergeseran (PE-Lab) — Centralized Game Registry & Precision FPS Sensitivity Math Engine
 * Dipakai bersama oleh Simulator (Tab 1-4) dan Konverter & eDPI (Tab 5).
 *
 * Semua perhitungan menggunakan floating-point penuh; pembulatan hanya saat ditampilkan di UI.
 * - degPerCount  = sens * yaw
 * - in/360°      = 360 / (dpi * sens * yaw)
 * - cm/360°      = (360 / (dpi * sens * yaw)) * 2.54
 * - counts/360°  = 360 / (sens * yaw)
 * - eDPI         = dpi * sens
 * - targetSens   = (sourceDPI * sourceSens * sourceYaw) / (targetDPI * targetYaw)
 */

export const GAMES = {
  cs2: {
    id: 'cs2',
    name: 'CS2 / Source Engine',
    shortName: 'CS2',
    yaw: 0.022,
    decimals: 3,
    unit: '',
    defaultSens: 1.0,
    sensStep: 0.05,
    aliases: ['csgo', 'cs2', 'counter strike', 'source', 'css', 'cs'],
    proRange: {
      minEdpi: 600,
      maxEdpi: 1200,
      avgEdpi: 840,
      note: 'Mayoritas pro CS2 main di 600–1.200 eDPI (~35–69 cm/360°).',
    },
  },
  valorant: {
    id: 'valorant',
    name: 'Valorant',
    shortName: 'Valorant',
    yaw: 0.07,
    decimals: 3,
    unit: '',
    defaultSens: 0.35,
    sensStep: 0.01,
    aliases: ['valo', 'val', 'valorant', 'riot'],
    proRange: {
      minEdpi: 200,
      maxEdpi: 400,
      avgEdpi: 280,
      note: 'Mayoritas pro Valorant main di 200–400 eDPI (~33–65 cm/360°).',
    },
  },
  apex: {
    id: 'apex',
    name: 'Apex Legends',
    shortName: 'Apex',
    yaw: 0.022,
    decimals: 2,
    unit: '',
    defaultSens: 1.5,
    sensStep: 0.05,
    aliases: ['apex', 'apex legends', 'respawn'],
    proRange: {
      minEdpi: 800,
      maxEdpi: 1600,
      avgEdpi: 1200,
      note: 'Pro Apex biasanya di 800–1.600 eDPI (~26–52 cm/360°) buat tracking intens.',
    },
  },
  ow2: {
    id: 'ow2',
    name: 'Overwatch 2',
    shortName: 'OW2',
    yaw: 0.0066,
    decimals: 2,
    unit: '',
    defaultSens: 4.5,
    sensStep: 0.1,
    aliases: ['ow', 'ow2', 'overwatch', 'overwatch 2'],
    proRange: {
      minEdpi: 3200,
      maxEdpi: 5600,
      avgEdpi: 4000,
      note: 'Pro OW2 umumnya di 3.200–5.600 eDPI (~25–43 cm/360°), hitscan cenderung lebih rendah.',
    },
  },
  cod: {
    id: 'cod',
    name: 'Call of Duty (Warzone / MW3 / BO6)',
    shortName: 'COD',
    yaw: 0.0066,
    decimals: 2,
    unit: '',
    defaultSens: 6.0,
    sensStep: 0.1,
    aliases: ['cod', 'call of duty', 'warzone', 'wz', 'mw3', 'mw2', 'bo6', 'black ops'],
    proRange: {
      minEdpi: 3200,
      maxEdpi: 6400,
      avgEdpi: 4800,
      note: 'Pemain kompetitif COD/Warzone MnK umumnya di 3.200–6.400 eDPI (~22–43 cm/360°).',
    },
  },
  destiny2: {
    id: 'destiny2',
    name: 'Destiny 2',
    shortName: 'Destiny 2',
    yaw: 0.0066,
    decimals: 0,
    unit: '',
    defaultSens: 5,
    sensStep: 1,
    aliases: ['d2', 'destiny', 'destiny 2', 'bungie'],
    proRange: {
      minEdpi: 3200,
      maxEdpi: 6400,
      avgEdpi: 4000,
      note: 'Pemain PvP Destiny 2 umumnya di 3.200–6.400 eDPI (~22–43 cm/360°).',
    },
  },
  fortnite: {
    id: 'fortnite',
    name: 'Fortnite (% Slider)',
    shortName: 'Fortnite',
    yaw: 0.005555,
    decimals: 1,
    unit: '%',
    defaultSens: 7.0,
    sensStep: 0.1,
    aliases: ['fn', 'fortnite', 'epic', 'slider'],
    proRange: {
      minEdpi: 4000,
      maxEdpi: 8000,
      avgEdpi: 5600,
      note: 'Pro Fortnite biasanya di 4.000–8.000 eDPI (~21–41 cm/360°) agar cepat building & editing.',
    },
  },
  r6: {
    id: 'r6',
    name: 'Rainbow Six Siege (Default Mult 0.02)',
    shortName: 'R6 Siege',
    yaw: 0.005729578,
    decimals: 0,
    unit: '',
    defaultSens: 6,
    sensStep: 1,
    aliases: ['r6', 'r6s', 'siege', 'rainbow', 'rainbow six'],
    proRange: {
      minEdpi: 3600,
      maxEdpi: 7200,
      avgEdpi: 4800,
      note: 'Pro R6 Siege (multiplier 0.02) rata-rata di 3.600–7.200 eDPI (~22–44 cm/360°).',
    },
  },
  marvelrivals: {
    id: 'marvelrivals',
    name: 'Marvel Rivals',
    shortName: 'M. Rivals',
    yaw: 0.0175,
    decimals: 2,
    unit: '',
    defaultSens: 2.0,
    sensStep: 0.05,
    aliases: ['mr', 'marvel', 'rivals', 'marvel rivals'],
    proRange: {
      minEdpi: 1000,
      maxEdpi: 2400,
      avgEdpi: 1600,
      note: 'Pemain top Marvel Rivals biasanya di 1.000–2.400 eDPI (~22–52 cm/360°).',
    },
  },
  deadlock: {
    id: 'deadlock',
    name: 'Deadlock',
    shortName: 'Deadlock',
    yaw: 0.044,
    decimals: 3,
    unit: '',
    defaultSens: 0.7,
    sensStep: 0.05,
    aliases: ['dl', 'deadlock', 'valve'],
    proRange: {
      minEdpi: 400,
      maxEdpi: 800,
      avgEdpi: 560,
      note: 'Pemain kompetitif Deadlock umumnya di 400–800 eDPI (~26–52 cm/360°).',
    },
  },
  tf2: {
    id: 'tf2',
    name: 'Team Fortress 2',
    shortName: 'TF2',
    yaw: 0.022,
    decimals: 3,
    unit: '',
    defaultSens: 2.0,
    sensStep: 0.05,
    aliases: ['tf2', 'team fortress', 'team fortress 2'],
    proRange: {
      minEdpi: 1000,
      maxEdpi: 2400,
      avgEdpi: 1600,
      note: 'Pro TF2 banyak bermain di 1.000–2.400 eDPI (~17–42 cm/360°) untuk rocket jump & flick.',
    },
  },
  tarkov: {
    id: 'tarkov',
    name: 'Escape from Tarkov',
    shortName: 'Tarkov',
    yaw: 0.125,
    decimals: 2,
    unit: '',
    defaultSens: 0.25,
    sensStep: 0.01,
    aliases: ['eft', 'tarkov', 'escape from tarkov'],
    proRange: {
      minEdpi: 120,
      maxEdpi: 320,
      avgEdpi: 200,
      note: 'Pemain veteran Tarkov umumnya di 120–320 eDPI (~23–61 cm/360°) tanpa penalti armor.',
    },
  },
  haloinfinite: {
    id: 'haloinfinite',
    name: 'Halo Infinite',
    shortName: 'Halo Inf.',
    yaw: 0.0039111,
    decimals: 1,
    unit: '',
    defaultSens: 9.0,
    sensStep: 0.1,
    aliases: ['halo', 'halo infinite', 'infinite'],
    proRange: {
      minEdpi: 5000,
      maxEdpi: 9600,
      avgEdpi: 7200,
      note: 'Pemain MnK Halo Infinite biasanya di 5.000–9.600 eDPI (~24–47 cm/360°).',
    },
  },
};

export const GAME_LIST = Object.values(GAMES);

export const REAL_OBJECTS = [
  {
    id: 'indomie',
    name: 'Bungkus Indomie',
    cm: 14,
    note: '~14 cm • Indomie Goreng standar',
  },
  {
    id: 'smartphone',
    name: 'Smartphone',
    cm: 16,
    note: '~16 cm • HP layar 6,5 inci',
  },
  {
    id: 'kb65',
    name: 'Keyboard 65%',
    cm: 31,
    note: '~31 cm • Mechanical compact',
  },
  {
    id: 'kbfull',
    name: 'Keyboard Full-Size',
    cm: 44,
    note: '~44 cm • Lengkap pakai numpad',
  },
  {
    id: 'warnet',
    name: 'Lebar Meja Warnet',
    cm: 100,
    note: '~100 cm • Space 1 bilik standar',
  },
];

export const DPI_MIN = 50;
export const DPI_MAX = 32000;
export const SENS_MIN = 0.0001;
export const SENS_MAX = 500;

/**
 * Clamp numeric value safely.
 */
export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Parse input angka ramah Indonesia:
 * Otomatis ubah koma desimal ',' -> '.', buang spasi & simbol '%'.
 * Mengembalikan number positif valid atau null jika kosong / <= 0 / tidak valid.
 */
export function parsePositiveDecimal(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/,/g, '.').replace(/%/g, '').replace(/\s+/g, '');
  if (!cleaned || cleaned === '.' || cleaned === '-' || cleaned === '+') return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

/**
 * Sanitize DPI & sensitivity values untuk simulator agar tidak pernah bagi 0 / NaN.
 */
export function sanitizeDpi(dpi) {
  const parsed = parsePositiveDecimal(dpi);
  if (parsed === null) return 800;
  return clamp(parsed, DPI_MIN, DPI_MAX);
}

export function sanitizeSens(sens) {
  const parsed = parsePositiveDecimal(sens);
  if (parsed === null) return 1.0;
  return clamp(parsed, SENS_MIN, SENS_MAX);
}

/**
 * Degrees per Count = sens * yaw
 */
export function calcDegPerCount(sens, gameId) {
  const game = GAMES[gameId] || GAMES.cs2;
  const s = parsePositiveDecimal(sens);
  if (s === null) return 0;
  return s * game.yaw;
}

/**
 * Counts per 360° = 360 / (sens * yaw)
 */
export function calcCountsPer360(sens, gameId) {
  const degPerCount = calcDegPerCount(sens, gameId);
  if (degPerCount <= 0) return 0;
  return 360 / degPerCount;
}

/**
 * in/360° = 360 / (dpi * sens * yaw)
 */
export function calcInPer360(dpi, sens, gameId) {
  const game = GAMES[gameId] || GAMES.cs2;
  const d = parsePositiveDecimal(dpi);
  const s = parsePositiveDecimal(sens);
  if (d === null || s === null) return 0;
  return 360 / (d * s * game.yaw);
}

/**
 * cm/360° = (360 / (dpi * sens * yaw)) * 2.54
 */
export function calcCmPer360(dpi, sens, gameId) {
  const inches = calcInPer360(dpi, sens, gameId);
  if (inches <= 0) return 0;
  return inches * 2.54;
}

/**
 * eDPI = dpi * sens
 */
export function calcEdpi(dpi, sens) {
  const d = parsePositiveDecimal(dpi);
  const s = parsePositiveDecimal(sens);
  if (d === null || s === null) return 0;
  return d * s;
}

/**
 * Converted Sensitivity (exact floating-point):
 * targetSens = (sourceDPI * sourceSens * sourceYaw) / (targetDPI * targetYaw)
 */
export function convertSensitivity(sourceDpi, sourceSens, sourceGameId, targetDpi, targetGameId) {
  const srcGame = GAMES[sourceGameId] || GAMES.cs2;
  const dstGame = GAMES[targetGameId] || GAMES.valorant;
  const sDpi = parsePositiveDecimal(sourceDpi);
  const sSens = parsePositiveDecimal(sourceSens);
  const tDpi = parsePositiveDecimal(targetDpi);

  if (sDpi === null || sSens === null || tDpi === null) {
    return null;
  }

  const exactSens = (sDpi * sSens * srcGame.yaw) / (tDpi * dstGame.yaw);
  const cm360 = (360 / (sDpi * sSens * srcGame.yaw)) * 2.54;
  const in360 = 360 / (sDpi * sSens * srcGame.yaw);
  const degPerCountTarget = exactSens * dstGame.yaw;
  const countsPer360Target = 360 / degPerCountTarget;
  const sourceEdpi = sDpi * sSens;
  const targetEdpi = tDpi * exactSens;

  return {
    exactSens,
    roundedSens: formatGameSens(exactSens, dstGame.id, false),
    displaySens: formatGameSens(exactSens, dstGame.id, true),
    cm360,
    in360,
    degPerCount: degPerCountTarget,
    countsPer360: countsPer360Target,
    sourceEdpi,
    targetEdpi,
    sourceGame: srcGame,
    targetGame: dstGame,
  };
}

/**
 * DPI Swapper ("Ganti DPI, Aim Tetap Sama"):
 * newSens = oldSens * (oldDpi / newDpi)
 */
export function swapDpiSensitivity(oldDpi, oldSens, newDpi, gameId = 'cs2') {
  const oDpi = parsePositiveDecimal(oldDpi);
  const oSens = parsePositiveDecimal(oldSens);
  const nDpi = parsePositiveDecimal(newDpi);
  if (oDpi === null || oSens === null || nDpi === null) return null;

  const game = GAMES[gameId] || GAMES.cs2;
  const exactNewSens = oSens * (oDpi / nDpi);
  const edpi = oDpi * oSens;
  const cm360 = (360 / (oDpi * oSens * game.yaw)) * 2.54;
  const in360 = cm360 / 2.54;

  return {
    exactNewSens,
    roundedNewSens: formatGameSens(exactNewSens, game.id, false),
    displayNewSens: formatGameSens(exactNewSens, game.id, true),
    edpi,
    cm360,
    in360,
    game,
  };
}

/**
 * Format sensitivity sesuai jumlah desimal in-game & unit (mis. '%' untuk Fortnite).
 */
export function formatGameSens(sens, gameId, includeUnit = true) {
  if (!Number.isFinite(sens) || sens <= 0) return '—';
  const game = GAMES[gameId] || GAMES.cs2;
  const formatted = sens.toFixed(game.decimals);
  return includeUnit && game.unit ? `${formatted}${game.unit}` : formatted;
}

/**
 * Konversi jarak geser mouse fisik (cm) menjadi total rotasi kamera (derajat).
 */
export function calcDegreesForCm(distanceCm, cmPer360) {
  if (!Number.isFinite(distanceCm) || !Number.isFinite(cmPer360) || cmPer360 <= 0) {
    return 0;
  }
  return (distanceCm / cmPer360) * 360;
}

/**
 * Konversi target sudut rotasi (derajat) menjadi jarak geser fisik yang dibutuhkan (cm).
 */
export function calcCmForDegrees(degrees, cmPer360) {
  if (!Number.isFinite(degrees) || !Number.isFinite(cmPer360) || cmPer360 <= 0) {
    return 0;
  }
  return (degrees / 360) * cmPer360;
}

/**
 * Jumlah putaran penuh 360° dari sudut derajat.
 */
export function calcTurns(degrees) {
  return degrees / 360;
}

/**
 * Hitung jumlah swipe dan lift-off yang dibutuhkan di mousepad dengan lebar tertentu.
 */
export function calcSwipes(distanceCm, padWidthCm) {
  const dist = Math.max(0, Number(distanceCm) || 0);
  const width = Math.max(1, Number(padWidthCm) || 45);
  if (dist === 0) {
    return { swipes: 1, liftOffs: 0, remainderCm: 0 };
  }
  const EPS = 1e-6;
  const swipes = Math.max(1, Math.ceil((dist - EPS) / width));
  const liftOffs = Math.max(0, swipes - 1);
  const remainder = dist - liftOffs * width;
  return {
    swipes,
    liftOffs,
    remainderCm: Math.max(0, remainder),
  };
}

/**
 * Normalisasi sudut ke rentang [0, 360).
 */
export function normalizeAngle360(deg) {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Kategori gaya aim 3-tier untuk eDPI Calculator (Wrist/High, Hybrid, Arm/Low).
 */
export function getAimStyleCategory(cmPer360) {
  if (cmPer360 < 25) {
    return {
      label: 'Wrist / High',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
      desc: 'Sens cepat — dominan pakai pergelangan tangan, lincah untuk flick jarak dekat.',
    };
  }
  if (cmPer360 <= 40) {
    return {
      label: 'Hybrid',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
      desc: 'Seimbang antara pergelangan & lengan bawah — fleksibel untuk flick sekaligus tracking.',
    };
  }
  return {
    label: 'Arm / Low',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    desc: 'Sens rendah — dominan lengan & bahu, ekstra stabil untuk headshot & micro-adjustment.',
  };
}

/**
 * Bandingkan eDPI user dengan rentang umum pro player game tersebut.
 */
export function evaluateProComparison(edpi, gameId) {
  const game = GAMES[gameId] || GAMES.cs2;
  const { minEdpi, maxEdpi, avgEdpi, note } = game.proRange;

  // Posisi visual pada skala 0 .. maxEdpi * 1.6
  const scaleMax = maxEdpi * 1.65;
  const userPct = clamp((edpi / scaleMax) * 100, 1, 99);
  const proMinPct = clamp((minEdpi / scaleMax) * 100, 0, 100);
  const proMaxPct = clamp((maxEdpi / scaleMax) * 100, 0, 100);
  const proAvgPct = clamp((avgEdpi / scaleMax) * 100, 0, 100);

  let status = 'within';
  let verdict = `Masuk zona nyaman pro ${game.shortName} (${formatEdpi(minEdpi)}–${formatEdpi(maxEdpi)} eDPI)!`;
  let verdictTone = 'text-emerald-700 dark:text-emerald-400';

  if (edpi < minEdpi) {
    const pctLower = Math.round(((minEdpi - edpi) / minEdpi) * 100);
    status = 'lower';
    verdict = `${pctLower}% lebih rendah (lebih lambat) dari rentang umum pro ${game.shortName}.`;
    verdictTone = 'text-amber-700 dark:text-amber-400';
  } else if (edpi > maxEdpi) {
    const ratio = edpi / maxEdpi;
    status = 'higher';
    verdict =
      ratio >= 2
        ? `${ratio.toFixed(1)}× lebih tinggi dari batas atas pro ${game.shortName} — super licin!`
        : `Lebih tinggi dari mayoritas pro ${game.shortName} (batas umum ${formatEdpi(maxEdpi)} eDPI).`;
    verdictTone = 'text-rose-700 dark:text-rose-400';
  }

  return {
    status,
    verdict,
    verdictTone,
    note,
    minEdpi,
    maxEdpi,
    avgEdpi,
    userPct,
    proMinPct,
    proMaxPct,
    proAvgPct,
  };
}

/**
 * Julukan otomatis khas tongkrongan PE-Lab berdasarkan cm/360°.
 */
export function getNickname(cmPer360) {
  if (cmPer360 < 15) {
    return {
      label: 'Mode Helikopter',
      shortLabel: 'Helikopter',
      emoji: '🚁',
      tier: 'ultra-high',
      desc: 'Geser dikit langsung 360°, cocok buat bikin lawan (dan diri sendiri) pusing.',
    };
  }
  if (cmPer360 < 25) {
    return {
      label: 'Wrist Aim Cepat',
      shortLabel: 'Wrist Aim',
      emoji: '⚡',
      tier: 'high',
      desc: 'Cukup gerak pergelangan tangan, lincah buat flick mendadak.',
    };
  }
  if (cmPer360 < 35) {
    return {
      label: 'Hybrid Balanced',
      shortLabel: 'Balanced',
      emoji: '🎯',
      tier: 'mid',
      desc: 'Sweet spot pergelangan + lengan bawah, enak buat flick sekaligus tracking.',
    };
  }
  if (cmPer360 <= 45) {
    return {
      label: 'Tactical Control',
      shortLabel: 'Tactical',
      emoji: '🧠',
      tier: 'low',
      desc: 'Santai & stabil buat jaga angle atau headshot tipis-tipis.',
    };
  }
  return {
    label: 'Arm Aim',
    shortLabel: 'Arm Aim',
    emoji: '💪',
    tier: 'ultra-low',
    desc: 'Olahraga bahu sejati — presisi tajam, tapi siap-siap sering angkat mouse!',
  };
}

/**
 * Bandingkan jarak cm/360° dengan benda nyata terdekat agar langsung kebayang.
 */
export function describeObjectEquivalent(cmPer360) {
  let best = REAL_OBJECTS[0];
  let bestScore = Infinity;

  for (const obj of REAL_OBJECTS) {
    const ratio = cmPer360 / obj.cm;
    const score = Math.abs(Math.log(ratio));
    if (score < bestScore) {
      bestScore = score;
      best = obj;
    }
  }

  const ratio = cmPer360 / best.cm;
  if (ratio >= 0.94 && ratio <= 1.06) {
    return `Sepanjang 1 ${best.name}`;
  }
  return `≈ ${ratio.toFixed(2)}× ${best.name}`;
}

/**
 * Enrich objek profil mentah dengan kalkulasi real-time.
 */
export function computeProfileStats(profile) {
  const game = GAMES[profile.game] || GAMES.cs2;
  const dpi = sanitizeDpi(profile.dpi);
  const sens = sanitizeSens(profile.sens);
  const edpi = calcEdpi(dpi, sens);
  const in360 = calcInPer360(dpi, sens, game.id);
  const cm360 = in360 * 2.54;
  const degPerCount = calcDegPerCount(sens, game.id);
  const countsPer360 = calcCountsPer360(sens, game.id);
  const nickname = getNickname(cm360);
  const equivalent = describeObjectEquivalent(cm360);

  return {
    ...profile,
    dpi,
    sens,
    gameInfo: game,
    edpi,
    cm360,
    in360,
    degPerCount,
    countsPer360,
    cm90: calcCmForDegrees(90, cm360),
    cm180: calcCmForDegrees(180, cm360),
    degPer10Cm: calcDegreesForCm(10, cm360),
    nickname,
    equivalent,
  };
}

/**
 * Formatting angka konsisten & rapi.
 */
export function formatCm(value, decimals = 2) {
  if (!Number.isFinite(value) || value <= 0) return '0.00';
  if (value >= 1000) return value.toFixed(0);
  if (value >= 100) return value.toFixed(1);
  return value.toFixed(decimals);
}

export function formatEdpi(value) {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (Number.isInteger(value) || Math.abs(value - Math.round(value)) < 0.01) {
    return Math.round(value).toLocaleString('id-ID');
  }
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
}

export function formatDeg(value, decimals = 1) {
  if (!Number.isFinite(value)) return '0.0';
  return value.toFixed(decimals);
}

export function formatTurns(turns) {
  if (!Number.isFinite(turns)) return '0.00';
  return Math.abs(turns) >= 10 ? turns.toFixed(1) : turns.toFixed(2);
}

export function formatInt(value) {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return Math.round(value).toLocaleString('id-ID');
}
