/**
 * Single Point of Truth สำหรับ MixedTen-Horizon (เกมไพ่ผสมสิบ)
 * แก้ไขตัวเลขสมดุล กติกา สีตั้งต้น และคอนฟิกห้องทั้งหมดจากไฟล์นี้จุดเดียว
 */

export const GAME_CONFIG = {
  APP_NAME: 'MixedTen-Horizon',
  SUBTITLE: 'Cozy Tabletop ผสมสิบ',
  ROOM_ID_DEFAULT: 'horizon-lounge',

  TABLE: {
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 4,
    INITIAL_HAND_SIZE: 5,
    FIRST_PLAYER_HAND_SIZE: 6,
    WINNING_HAND_SIZE: 6,
    REQUIRED_PAIRS: 3,
    TURN_TIMEOUT_MS: 45_000,
    MAX_ACTIVITY_LOGS: 40
  },

  CARDS: {
    SUITS: ['spades', 'hearts', 'diamonds', 'clubs'],
    RANKS: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
    // ค่าตัวเลขสำหรับกลุ่มผสมสิบ (1-9) ส่วน 10, J, Q, K จับคู่หน้าเดียวกัน
    SUM_VALUES: {
      A: 1,
      '2': 2,
      '3': 3,
      '4': 4,
      '5': 5,
      '6': 6,
      '7': 7,
      '8': 8,
      '9': 9
    },
    SAME_RANK_ONLY: ['10', 'J', 'Q', 'K'],
    TARGET_SUM: 10
  },

  SCORING: {
    BASE_WIN_COINS: 120,
    INSTANT_KNOCK_BONUS: 80, // น็อกทันทีตั้งแต่ 6 ใบแรก
    TAKE_DISCARD_KNOCK_BONUS: 30, // เก็บไพ่ทิ้งแล้วน็อก
    LOSER_CONSOLATION_COINS: 15,
    STARTING_COINS: 500
  },

  THEME_PRESETS: [
    { id: 'caramel-honey', name: 'Caramel Honey', start: '#D98A4E', end: '#D49A2A', angle: 135 },
    { id: 'sea-mint', name: 'Sea Mint Breeze', start: '#2A9D8F', end: '#3B9AB2', angle: 135 },
    { id: 'botanical-sage', name: 'Botanical Sage', start: '#5A9A6E', end: '#2A9D8F', angle: 125 },
    { id: 'lavender-rose', name: 'Lavender Rose', start: '#8A6BC1', end: '#C46D8A', angle: 140 },
    { id: 'terracotta-warm', name: 'Warm Terracotta', start: '#C95B49', end: '#D98A4E', angle: 135 },
    { id: 'twilight-sky', name: 'Twilight Sky', start: '#3B9AB2', end: '#7E6BC4', angle: 145 }
  ],

  AVATAR_EMOJIS: ['🦊', '🐱', '🐻', '🐰', '🦉', '🦝', '🦌', '🐸', '☕', '🍵', '🥐', '🌿']
};

export function isValidMixedTenPair(rankA, rankB) {
  const { SUM_VALUES, SAME_RANK_ONLY, TARGET_SUM } = GAME_CONFIG.CARDS;
  if (SAME_RANK_ONLY.includes(rankA) || SAME_RANK_ONLY.includes(rankB)) {
    return rankA === rankB;
  }
  const valA = SUM_VALUES[rankA];
  const valB = SUM_VALUES[rankB];
  if (!valA || !valB) return false;
  return valA + valB === TARGET_SUM;
}