export const SUIT_META = {
  spades: { symbol: '♠', color: '#3B312B', softBg: '#F7F1E8' },
  clubs: { symbol: '♣', color: '#3B312B', softBg: '#F7F1E8' },
  hearts: { symbol: '♥', color: '#C95B49', softBg: '#FCE8E4' },
  diamonds: { symbol: '♦', color: '#C95B49', softBg: '#FCE8E4' }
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
  { label: 'คู่ 3', bg: '#EDE6FA', text: '#6D4EA8', border: '#8A6BC1' }
];

export function isValidPairRank(rankA, rankB) {
  if (SAME_FACE_RANKS.includes(rankA) || SAME_FACE_RANKS.includes(rankB)) {
    return rankA === rankB;
  }
  const a = SUM_VALUES[rankA];
  const b = SUM_VALUES[rankB];
  return Boolean(a && b && a + b === 10);
}

export function getNeededRankLabel(rank) {
  if (SAME_FACE_RANKS.includes(rank)) return rank;
  const val = SUM_VALUES[rank];
  if (!val) return '';
  const need = 10 - val;
  return need === 1 ? 'A' : String(need);
}

/**
 * หาชุดจับคู่ที่ดีที่สุดในมือ (สูงสุด 3 คู่) เพื่อให้ผู้เล่นมองเห็นคู่ได้ทันที
 */
export function analyzeHandPairs(cards = []) {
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
  bestPairs.forEach((pair, pairIdx) => {
    pair.forEach((c) => {
      cardPairMap[c.id] = pairIdx;
    });
  });

  const unpaired = cards.filter((c) => cardPairMap[c.id] === undefined);

  return {
    pairs: bestPairs,
    pairCount: bestPairs.length,
    cardPairMap,
    unpaired,
    isCompleteKnock: cards.length === 6 && bestPairs.length === 3
  };
}

export function sortCardsByPairs(cards = []) {
  const { pairs, unpaired } = analyzeHandPairs(cards);
  const rankOrder = ['A', '9', '2', '8', '3', '7', '4', '6', '5', '10', 'J', 'Q', 'K'];
  const sortedUnpaired = [...unpaired].sort(
    (a, b) => rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank)
  );
  return [...pairs.flat(), ...sortedUnpaired];
}

export function checkDiscardMatchHint(cards = [], discardTop = null) {
  if (!discardTop || cards.length !== 5) return { canKnockWithIt: false, makesPair: false };
  const simulated = [...cards, discardTop];
  const simResult = analyzeHandPairs(simulated);
  if (simResult.isCompleteKnock) {
    return { canKnockWithIt: true, makesPair: true };
  }
  const current = analyzeHandPairs(cards);
  const makesPair = current.unpaired.some((c) => isValidPairRank(c.rank, discardTop.rank));
  return { canKnockWithIt: false, makesPair };
}