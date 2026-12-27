/**
 * Pergeseran (PE-Lab) — Precision FPS Sensitivity Math & Normalizer Engine
 * Rumus dasar: cm/360 = (360 / (DPI * Sens * Yaw)) * 2.54
 */

export const GAMES = {
  cs2: {
    id: 'cs2',
    name: 'CS2 / Source',
    shortName: 'CS2',
    yaw: 0.022,
    defaultSens: 1.0,
    sensStep: 0.05,
  },
  valorant: {
    id: 'valorant',
    name: 'Valorant',
    shortName: 'Valorant',
    yaw: 0.07,
    defaultSens: 0.35,
    sensStep: 0.01,
  },
  apex: {
    id: 'apex',
    name: 'Apex Legends',
    shortName: 'Apex',
    yaw: 0.022,
    defaultSens: 1.5,
    sensStep: 0.05,
  },
  ow2: {
    id: 'ow2',
    name: 'Overwatch 2',
    shortName: 'OW2',
    yaw: 0.0066,
    defaultSens: 4.0,
    sensStep: 0.1,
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
export const SENS_MIN = 0.001;
export const SENS_MAX = 100;

/**
 * Clamp numeric value safely.
 */
export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Sanitize DPI & sensitivity values so formulas never divide by 0 or yield NaN.
 */
export function sanitizeDpi(dpi) {
  const num = Number(dpi);
  if (!Number.isFinite(num) || num <= 0) return 800;
  return clamp(num, DPI_MIN, DPI_MAX);
}

export function sanitizeSens(sens) {
  const num = Number(sens);
  if (!Number.isFinite(num) || num <= 0) return 1.0;
  return clamp(num, SENS_MIN, SENS_MAX);
}

/**
 * Hitung eDPI (DPI * Sensitivity).
 * Catatan: eDPI bersifat spesifik per game, sedangkan cm/360° bersifat universal.
 */
export function calcEdpi(dpi, sens) {
  return sanitizeDpi(dpi) * sanitizeSens(sens);
}

/**
 * Hitung cm/360° dengan rumus presisi:
 * cm/360 = (360 / (DPI * Sens * Yaw)) * 2.54
 */
export function calcCmPer360(dpi, sens, gameId) {
  const game = GAMES[gameId] || GAMES.cs2;
  const safeDpi = sanitizeDpi(dpi);
  const safeSens = sanitizeSens(sens);
  return (360 / (safeDpi * safeSens * game.yaw)) * 2.54;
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
  // Pilih benda dengan rasio paling dekat ke 1.0 (antara 0.6x sampai 2.5x)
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
  const cm360 = calcCmPer360(dpi, sens, game.id);
  const nickname = getNickname(cm360);
  const equivalent = describeObjectEquivalent(cm360);

  return {
    ...profile,
    dpi,
    sens,
    gameInfo: game,
    edpi,
    cm360,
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
  if (!Number.isFinite(value)) return '0.00';
  if (value >= 1000) return value.toFixed(0);
  if (value >= 100) return value.toFixed(1);
  return value.toFixed(decimals);
}

export function formatEdpi(value) {
  if (!Number.isFinite(value)) return '0';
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
