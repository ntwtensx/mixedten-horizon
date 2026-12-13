/**
 * Single Point of Truth สำหรับเกม "จับคู่ผสมสิบ"
 */

export const GAME_CONFIG = {
  APP_NAME: 'จับคู่ผสมสิบ',
  SUBTITLE: 'Cozy 3D Tabletop',
  ROOM_ID_DEFAULT: 'phasomsib-round-table',

  TABLE: {
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 4,
    INITIAL_HAND_SIZE: 5,
    FIRST_PLAYER_HAND_SIZE: 6,
    WINNING_HAND_SIZE: 6,
    REQUIRED_PAIRS: 3,
    TURN_TIMEOUT_MS: 45_000,
    DISCONNECT_GRACE_MS: 12_000,
    MAX_ACTIVITY_LOGS: 40
  },

  CARDS: {
    SUITS: ['spades', 'hearts', 'diamonds', 'clubs'],
    RANKS: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'],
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

  SPECIAL_CARDS: {
    RAINBOW_BURN_COUNT: 4,
    GOLDEN_WILD_COUNT: 1,
    FOX_MARKET_COUNT: 2,
    BERRY_STORM_STREAK: 3
  },

  RUNES: {
    MAX_SLOTS: 3,
    DRAW_ATTACH_CHANCE: 0.42,
    DRAW_COOLDOWN_TURNS: 0,
    PICK_TIMEOUT_MS: 8_000,
    PEEK_DURATION_MS: 5_000,
    OWL_PEEK_DURATION_MS: 6_000,
    PEEK_CARD_COUNT: 2,
    CHILI_TIMEOUT_MS: 2_000,
    TYPES: [
      'carousel',
      'astral_peek',
      'black_hole',
      'sticky_honey',
      'inferno_chili',
      'phantom_bloom',
      'acidic_brew',
      'mischief_tea',
      'news_owl',
      'spore_veil',
      'frost_seal',
      'chrono_sandglass'
    ],
    RARITY_WEIGHTS: {
      // Common (ออกง่ายกว่า)
      astral_peek: 18,
      sticky_honey: 18,
      inferno_chili: 18,
      // Rare (ปานกลาง)
      carousel: 11,
      acidic_brew: 11,
      phantom_bloom: 11,
      spore_veil: 14,
      frost_seal: 14,
      chrono_sandglass: 11,
      // Epic (หายากพิเศษ)
      black_hole: 5,
      mischief_tea: 5,
      news_owl: 5
    }
  },
  DUEL: {
    // สุ่มจริงทุกใบ ไม่ล็อกผล แต่เพิ่มน้ำหนักให้การ์ดที่มีคู่ของคู่อริขึ้นเล็กน้อย
    SWAP_PAIRED_WEIGHT: 1.35,
    SWAP_UNPAIRED_WEIGHT: 1.0
  },

  SCORING: {
    BASE_WIN_COINS: 120,
    INSTANT_KNOCK_BONUS: 80,
    TAKE_DISCARD_KNOCK_BONUS: 30,
    LOSER_CONSOLATION_COINS: 15,
    STARTING_COINS: 500
  },

  THEME_PRESETS: [
    { id: 'caramel-honey', name: 'Caramel Honey', start: '#D98A4E', end: '#D49A2A', angle: 135 },
    { id: 'sea-mint', name: 'Sea Mint', start: '#2A9D8F', end: '#3B9AB2', angle: 135 },
    { id: 'botanical-sage', name: 'Botanical Sage', start: '#5A9A6E', end: '#2A9D8F', angle: 125 },
    { id: 'lavender-rose', name: 'Lavender Rose', start: '#8A6BC1', end: '#C46D8A', angle: 140 },
    { id: 'terracotta-warm', name: 'Warm Terracotta', start: '#C95B49', end: '#D98A4E', angle: 135 },
    { id: 'twilight-sky', name: 'Twilight Sky', start: '#3B9AB2', end: '#7E6BC4', angle: 145 }
  ],

  AVATAR_EMOJIS: ['🦊', '🐱', '🐻', '🐰', '🦉', '🦝', '🦌', '🐸', '☕', '🍵', '🥐', '🌿'],

  OUTFITS: [
    'mage-robe',
    'cozy-scarf',
    'berry-knight',
    'alchemist',
    'cafe-maid',
    'pastry-chef',
    'cozy-hoodie',
    'festival-kimono',
    'berry-witch',
    'academy-uniform',
    'royal-cape',
    'forest-ranger'
  ],
  STAFFS: [
    'crystal-orb',
    'crescent-moon',
    'berry-wand',
    'star-scepter',
    'pastry-spoon',
    'lace-parasol',
    'cat-bell-wand',
    'mushroom-staff',
    'mini-broom',
    'lantern-staff',
    'crystal-blade',
    'chrono-staff'
  ]
};

// 52 ใบผลไม้ปกติ + 1 การ์ดเบอร์รี่ทองคำ (Wild) + 4 การ์ดเวทเพลิงสีรุ้ง = 57 ใบ
export const FULL_DECK_SIZE =
  52 +
  GAME_CONFIG.SPECIAL_CARDS.GOLDEN_WILD_COUNT +
  GAME_CONFIG.SPECIAL_CARDS.RAINBOW_BURN_COUNT;

export function isValidMixedTenPair(rankA, rankB) {
  if (!rankA || !rankB) return false;
  // การ์ดเบอร์รี่ทองคำ (WILD) จับคู่กับการ์ดหน้าไหนก็ได้
  if (rankA === 'WILD' || rankB === 'WILD') return true;

  const { SUM_VALUES, SAME_RANK_ONLY, TARGET_SUM } = GAME_CONFIG.CARDS;
  if (SAME_RANK_ONLY.includes(rankA) || SAME_RANK_ONLY.includes(rankB)) {
    return rankA === rankB;
  }
  const valA = SUM_VALUES[rankA];
  const valB = SUM_VALUES[rankB];
  if (!valA || !valB) return false;
  return valA + valB === TARGET_SUM;
}