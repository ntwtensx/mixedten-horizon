export const SUIT_META = {
  hearts: {
    key: 'hearts',
    name: 'สตรอว์เบอร์รี',
    shortName: 'สตรอว์ฯ',
    emoji: '🍓',
    color: '#D94B5A',
    sparkColor: '#FF9AA8',
    darkColor: '#A82E3C',
    softBg: '#FDECEE',
    cardBg: 'linear-gradient(160deg, #FFFDFD 0%, #FFF2F4 62%, #FDE4E8 100%)',
    borderColor: '#F2B8C0',
    shadowRim: '#E7BAC1',
    buttonBg: 'linear-gradient(135deg, #E55362, #D97268)'
  },
  diamonds: {
    key: 'diamonds',
    name: 'ราสป์เบอร์รี',
    shortName: 'ราสป์ฯ',
    emoji: '🩷',
    color: '#C44B7D',
    sparkColor: '#FF94C6',
    darkColor: '#962E5A',
    softBg: '#FCEBF2',
    cardBg: 'linear-gradient(160deg, #FFFDFD 0%, #FFF2F8 62%, #FBE2EE 100%)',
    borderColor: '#EAB5CA',
    shadowRim: '#DFB6C6',
    buttonBg: 'linear-gradient(135deg, #D9548B, #C46D8A)'
  },
  clubs: {
    key: 'clubs',
    name: 'บลูเบอร์รี',
    shortName: 'บลูฯ',
    emoji: '🫐',
    color: '#3B7FB8',
    sparkColor: '#7FD1FF',
    darkColor: '#255A88',
    softBg: '#E8F3FC',
    cardBg: 'linear-gradient(160deg, #FCFEFF 0%, #EFF7FE 62%, #DFEEFB 100%)',
    borderColor: '#B4D3EE',
    shadowRim: '#B4CBE0',
    buttonBg: 'linear-gradient(135deg, #4C93CE, #3B9AB2)'
  },
  spades: {
    key: 'spades',
    name: 'แบล็กเบอร์รี',
    shortName: 'แบล็กฯ',
    emoji: '🍇',
    color: '#6A4FA3',
    sparkColor: '#C5A6FF',
    darkColor: '#4A337A',
    softBg: '#F1ECFA',
    cardBg: 'linear-gradient(160deg, #FDFCFF 0%, #F5F0FC 62%, #EAE1F8 100%)',
    borderColor: '#CBBDE8',
    shadowRim: '#C3B6DC',
    buttonBg: 'linear-gradient(135deg, #795CB5, #8A6BC1)'
  },
  golden: {
    key: 'golden',
    name: 'เบอร์รี่ทองคำ',
    shortName: 'ทองคำ',
    emoji: '✨',
    color: '#C7850A',
    sparkColor: '#FFE875',
    darkColor: '#8B5804',
    softBg: '#FFF4C4',
    cardBg: 'linear-gradient(155deg, #FFFDF2 0%, #FFF3C4 52%, #FCE08B 100%)',
    borderColor: '#E6A817',
    shadowRim: '#D49A2A',
    buttonBg: 'linear-gradient(135deg, #E6A817, #D98A4E)'
  },
  black_cat: {
    key: 'black_cat',
    name: 'แมวดำตามติด',
    shortName: 'แมวดำ',
    emoji: '🐈‍⬛',
    color: '#FDE047',
    sparkColor: '#F59E0B',
    darkColor: '#FEF08A',
    softBg: '#23173B',
    cardBg: 'linear-gradient(160deg, #1E1433 0%, #120B21 58%, #2B1742 100%)',
    borderColor: '#F59E0B',
    shadowRim: '#4C1D95',
    buttonBg: 'linear-gradient(135deg, #4C1D95, #F59E0B)'
  }
};

const SUM_VALUES = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9
};

const SAME_FACE_RANKS = ['10', 'J', 'Q', 'K'];

export const PAIR_BADGE_THEMES = [
  { label: 'คู่ 1', bg: '#FDECD8', text: '#B86424', border: '#D98A4E' },
  { label: 'คู่ 2', bg: '#DCF5F0', text: '#1F7F73', border: '#2A9D8F' },
  { label: 'คู่ 3', bg: '#FEF5D6', text: '#A67212', border: '#D49A2A' }
];

export function isGoldenWildCard(card) {
  return Boolean(card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden'));
}

export function isValidPairRank(rankA, rankB) {
  if (!rankA || !rankB) return false;
  // แมวดำ (CAT) และใบที่ถูกปิดบัง ('?') จับคู่กับใครไม่ได้ รวมถึง Wild ด้วย
  if (rankA === 'CAT' || rankB === 'CAT' || rankA === '?' || rankB === '?') return false;
  if (rankA === 'WILD' || rankB === 'WILD') return true;
  if (SAME_FACE_RANKS.includes(rankA) || SAME_FACE_RANKS.includes(rankB)) {
    return rankA === rankB;
  }
  const a = SUM_VALUES[rankA];
  const b = SUM_VALUES[rankB];
  return Boolean(a && b && a + b === 10);
}

export function getNeededRankLabel(rank) {
  if (rank === 'CAT') return null;
  if (rank === 'WILD') return 'ทุกใบ ✨';
  if (SAME_FACE_RANKS.includes(rank)) return rank;
  const val = SUM_VALUES[rank];
  if (!val) return '';
  const need = 10 - val;
  return need === 1 ? 'A' : String(need);
}

function _analyzeHandPairsBase(cards = []) {
  let bestPairs = [];

  function search(remaining, currentPairs) {
    if (currentPairs.length > bestPairs.length) {
      bestPairs = currentPairs;
    }
    if (bestPairs.length === 3 || remaining.length < 2) return;

    for (let i = 0; i < remaining.length; i += 1) {
      for (let j = i + 1; j < remaining.length; j += 1) {
        if (isValidPairRank(remaining[i].rank, remaining[j].rank)) {
          const next = remaining.filter((_, idx) => idx !== i && idx !== j);
          search(next, [...currentPairs, [remaining[i], remaining[j]]]);
          if (bestPairs.length === 3) return;
        }
      }
    }
  }

  search(cards, []);

  const cardPairMap = {};
  const cardPairDetails = {};

  bestPairs.forEach((pair, pairIdx) => {
    const [cardA, cardB] = pair;
    const suitA = SUIT_META[cardA.suit] || SUIT_META.hearts;
    const suitB = SUIT_META[cardB.suit] || SUIT_META.hearts;
    const sameSuit = cardA.suit === cardB.suit;

    const auraA = suitA.color;
    const auraB = sameSuit ? suitA.sparkColor : suitB.color;
    const auraSpark = sameSuit ? '#FFF3D1' : suitB.sparkColor;

    cardPairMap[cardA.id] = pairIdx;
    cardPairMap[cardB.id] = pairIdx;

    cardPairDetails[cardA.id] = {
      pairIdx,
      partnerId: cardB.id,
      colorA: auraA,
      colorB: auraB,
      sparkColor: auraSpark
    };
    cardPairDetails[cardB.id] = {
      pairIdx,
      partnerId: cardA.id,
      colorA: auraB,
      colorB: auraA,
      sparkColor: auraSpark
    };
  });

  const unpaired = cards.filter((c) => cardPairMap[c.id] === undefined);

  return {
    pairs: bestPairs,
    pairCount: bestPairs.length,
    cardPairMap,
    cardPairDetails,
    unpaired,
    isCompleteKnock: cards.length === 6 && bestPairs.length === 3,
    canKnock: cards.length === 6 && bestPairs.length === 3
  };
}

function _sortCardsByPairsBase(cards = []) {
  const { pairs, unpaired } = analyzeHandPairs(cards);
  const rankOrder = ['WILD', 'A', '9', '2', '8', '3', '7', '4', '6', '5', '10', 'J', 'Q', 'K'];
  const sortedUnpaired = [...unpaired].sort(
    (a, b) => rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank)
  );
  return [...pairs.flat(), ...sortedUnpaired];
}

export function checkDiscardMatchHint(cards = [], discardTop = null) {
  if (!discardTop || discardTop.hidden || !discardTop.suit || cards.length !== 5) {
    return { canKnockWithIt: false, makesPair: false, matchingCardIds: [] };
  }
  const current = analyzeHandPairs(cards);
  const matchesTop = (c) =>
    Boolean(
      c &&
        !isBlackCatCard(c) &&
        (isGoldenWildCard(c) || isGoldenWildCard(discardTop) || isValidPairRank(c.rank, discardTop.rank))
    );

  const directMatchIds = (current.unpaired || []).filter(matchesTop).map((c) => c.id);
  const simulated = [...cards, discardTop];
  const simResult = analyzeHandPairs(simulated);

  // เคสหยิบแล้วปลดล็อก Wild: ใบที่จับคู่กับ Wild อยู่แล้วไปจับกับกองทิ้ง แล้ว Wild หลุดไปจับใบเดี่ยวใบอื่นแทน
  // ในมือปัจจุบันไม่มีใบเดี่ยวตรงๆ ที่ตรงกับกองทิ้ง แต่คู่รวมเพิ่มขึ้นจริง
  const pairGain = (simResult.pairCount || 0) > (current.pairCount || 0);
  let reshuffleMatchIds = [];
  if (pairGain && directMatchIds.length === 0) {
    const nonWild = cards.filter((c) => matchesTop(c) && !isGoldenWildCard(c));
    reshuffleMatchIds = (nonWild.length > 0 ? nonWild : cards.filter(matchesTop)).map((c) => c.id);
  }
  const allMatchIds = directMatchIds.length > 0 ? directMatchIds : reshuffleMatchIds;

  if (simResult.isCompleteKnock) {
    const knockMatchIds =
      allMatchIds.length > 0
        ? allMatchIds
        : cards.filter(matchesTop).map((c) => c.id).slice(0, 1);
    return { canKnockWithIt: true, makesPair: true, matchingCardIds: knockMatchIds };
  }

  return {
    canKnockWithIt: false,
    makesPair: allMatchIds.length > 0,
    matchingCardIds: allMatchIds
  };
}

export function isBlackCatCard(card) {
  return Boolean(
    card &&
      (card.type === 'black_cat' ||
        card.suit === 'black_cat' ||
        card.rank === 'CAT')
  );
}

export function hasBlackCatInHand(cards) {
  return Array.isArray(cards) && cards.some((c) => isBlackCatCard(c));
}

export function analyzeHandPairs(cards = []) {
  const list = Array.isArray(cards) ? cards : [];
  const catCards = list.filter((c) => isBlackCatCard(c));
  if (catCards.length === 0) {
    return _analyzeHandPairsBase(list);
  }
  const normalOnly = list.filter((c) => !isBlackCatCard(c));
  const base = _analyzeHandPairsBase(normalOnly);
  if (!base || typeof base !== 'object') return base;

  const out = {
    ...base,
    isCompleteKnock: false,
    canKnock: false,
    isWinning: false,
    hasBlackCat: true
  };
  if (Array.isArray(base.unpaired)) out.unpaired = [...base.unpaired, ...catCards];
  if (Array.isArray(base.leftovers)) out.leftovers = [...base.leftovers, ...catCards];
  if (Array.isArray(base.singles)) out.singles = [...base.singles, ...catCards];
  return out;
}

export function sortCardsByPairs(cards = []) {
  const list = Array.isArray(cards) ? cards : [];
  const catCards = list.filter((c) => isBlackCatCard(c));
  if (catCards.length === 0) {
    return _sortCardsByPairsBase(list);
  }
  const normalOnly = list.filter((c) => !isBlackCatCard(c));
  return [..._sortCardsByPairsBase(normalOnly), ...catCards];
}
