export const SUIT_META = {
  hearts: {
    key: 'hearts',
    name: 'สตรอเบอร์รี่',
    shortName: 'สตรอฯ',
    emoji: '🍓',
    color: '#D94B5A',
    darkColor: '#A82E3C',
    softBg: '#FDECEE',
    cardBg: 'linear-gradient(160deg, #FFFDFD 0%, #FFF2F4 62%, #FDE4E8 100%)',
    borderColor: '#F2B8C0',
    shadowRim: '#E7BAC1',
    buttonBg: 'linear-gradient(135deg, #E55362, #D97268)'
  },
  diamonds: {
    key: 'diamonds',
    name: 'ราสเบอร์รี่',
    shortName: 'ราสฯ',
    emoji: '🩷',
    color: '#C44B7D',
    darkColor: '#962E5A',
    softBg: '#FCEBF2',
    cardBg: 'linear-gradient(160deg, #FFFDFD 0%, #FFF2F8 62%, #FBE2EE 100%)',
    borderColor: '#EAB5CA',
    shadowRim: '#DFB6C6',
    buttonBg: 'linear-gradient(135deg, #D9548B, #C46D8A)'
  },
  clubs: {
    key: 'clubs',
    name: 'บลูเบอร์รี่',
    shortName: 'บลูฯ',
    emoji: '🫐',
    color: '#3B7FB8',
    darkColor: '#255A88',
    softBg: '#E8F3FC',
    cardBg: 'linear-gradient(160deg, #FCFEFF 0%, #EFF7FE 62%, #DFEEFB 100%)',
    borderColor: '#B4D3EE',
    shadowRim: '#B4CBE0',
    buttonBg: 'linear-gradient(135deg, #4C93CE, #3B9AB2)'
  },
  spades: {
    key: 'spades',
    name: 'แบล็กเบอร์รี่',
    shortName: 'แบล็กฯ',
    emoji: '🍇',
    color: '#6A4FA3',
    darkColor: '#4A337A',
    softBg: '#F1ECFA',
    cardBg: 'linear-gradient(160deg, #FDFCFF 0%, #F5F0FC 62%, #EAE1F8 100%)',
    borderColor: '#CBBDE8',
    shadowRim: '#C3B6DC',
    buttonBg: 'linear-gradient(135deg, #795CB5, #8A6BC1)'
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