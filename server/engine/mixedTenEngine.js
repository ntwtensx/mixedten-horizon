import { GAME_CONFIG, FULL_DECK_SIZE, isValidMixedTenPair } from '../config/gameConfig.js';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { recordRoundOutcome } from './playerService.js';
import { gameActionQueue } from './actionQueue.js';
import {
  resetAllRuneState,
  clearPlayerRuneState,
  clearChiliTimer,
  maybeAttachSecretRuneOnDraw,
  processRunesAfterCleanDiscard,
  activatePendingTier4Runes,
  getPrivateCurseSummary,
  applyStickyHoneyOnDeckDraw,
  applyAcidicBrewOnAcquire,
  activateTurnDiscardCursesOnDraw,
  clearTurnDiscardCurses,
  triggerMischiefTeaAfterDiscard,
  consumeFrostSealOnDraw,
  tickDiscardTableTrapsOnTurnEnd,
  autoShatterFrostIfDeckExhausted
} from './runeEngine.js';
import {
  resetFoxMarketState,
  createFoxMarketCards,
  isFoxMarketCard,
  startFoxMarketFromDraw,
  removePlayerFromFoxMarket
} from './foxMarketEngine.js';
import {
  resetEventDirector,
  isTableActionBlocked,
  getTableActionBlockReason,
  resetTier3OrbOnCardReceived,
  markDuelStarted,
  markDuelFinished,
  scheduleTier1ARainbowBurnLock,
  scheduleTier1ABerryWitchLock,
  scheduleTier2BerryStormLock
} from './eventDirector.js';
import {
  createBerryWitchCards,
  isBerryWitchCard,
  resetBanishedWitches,
  resolveBerryWitchDraw
} from './witchEngine.js';
import {
  deepCryptoShuffle,
  distributeSpecialCardsEvenly,
  reinsertCardsPreservingSpecialSpacing,
  breakNormalClumps
} from './deckShuffler.js';
import {
  createBerryFairyCards,
  isBerryFairyCard,
  resetAllFairyState,
  startBerryFairyPick,
  tickPlayerVeilOnDiscard,
  clearFairyPickForPlayer
} from './fairyEngine.js';
import {
  createBlackCatCards,
  isBlackCatCard,
  hasBlackCatInHand,
  resolveBlackCatDraw,
  resolveBlackCatDiscard
} from './blackCatEngine.js';

export function clearEventLocks() {
  resetEventDirector();
  resetBanishedWitches();
  resetAllFairyState();
  resetFoxMarketState();
}

function scheduleBerryStormUnlock(stormId, durationMs = 5300) {
  scheduleTier2BerryStormLock(stormId, durationMs, async () => {
    const t4 = activatePendingTier4Runes();
    const autoFrostFx = autoShatterFrostIfDeckExhausted();
    const runeFxList = [...(t4.runeFxList || [])];
    if (autoFrostFx) runeFxList.push(autoFrostFx);
    const activeSeat = memoryStore.room.seats[memoryStore.room.activeSeatIndex];

    duelAsyncNotifier?.({
      toast:
        t4.extraToasts?.[0] ||
        (activeSeat
          ? { text: `พายุสงบ`, accent: '#2A9D8F' }
          : null),
      syncHands: true,
      syncRunes: true,
      activatedPeeks: t4.activatedPeeks || [],
      runeFxList
    });
  });
}

function scheduleRainbowBurnUnlock(durationMs = 1750) {
  scheduleTier1ARainbowBurnLock(durationMs, async () => {
    duelAsyncNotifier?.({ syncHands: true, syncRunes: false });
  });
}

function scheduleBerryWitchUnlock(witchEventId, durationMs = 3800) {
  scheduleTier1ABerryWitchLock(witchEventId, durationMs, async () => {
    const activeSeat = memoryStore.room.seats[memoryStore.room.activeSeatIndex];
    duelAsyncNotifier?.({
      toast: activeSeat
        ? { text: `แม่มดเสกครบแล้ว`, accent: '#8A6BC1' }
        : null,
      syncHands: true,
      syncRunes: false
    });
  });
}

const BERRY_LABEL = {
  hearts: 'สตรอว์เบอร์รี',
  diamonds: 'ราสป์เบอร์รี',
  clubs: 'บลูเบอร์รี',
  spades: 'แบล็กเบอร์รี',
  golden: 'เบอร์รี่ทองคำ',
  rainbow: 'เพลิงสีรุ้ง'
};

const BERRY_COLORS = {
  hearts: { colorA: '#D94B5A', colorB: '#FF9AA8' },
  diamonds: { colorA: '#C44B7D', colorB: '#FF94C6' },
  clubs: { colorA: '#3B7FB8', colorB: '#7FD1FF' },
  spades: { colorA: '#6A4FA3', colorB: '#C5A6FF' },
  golden: { colorA: '#E6A817', colorB: '#FFF2A6' }
};

const VALID_RPS = ['rock', 'paper', 'scissors'];
const DUEL_CHOICE_TIMEOUT_MS = 5_000;
const DUEL_SWAP_TIMEOUT_MS = 15_000;

let duelAsyncNotifier = null;
let duelPhaseTimer = null;
let ringClearTimer = null;

export function registerDuelNotifier(fn) {
  duelAsyncNotifier = fn;
}

export function clearDuelTimers() {
  if (duelPhaseTimer) {
    clearTimeout(duelPhaseTimer);
    duelPhaseTimer = null;
  }
}

export function clearRingTimer() {
  if (ringClearTimer) {
    clearTimeout(ringClearTimer);
    ringClearTimer = null;
  }
}

function scheduleDuelPhaseTimer(ms, taskName, fn) {
  clearDuelTimers();
  duelPhaseTimer = setTimeout(() => {
    duelPhaseTimer = null;
    gameActionQueue.enqueue(taskName, fn).catch((err) => {
      console.warn(`⚠️  [DuelTimer] ${taskName}:`, err.message);
    });
  }, ms);
}

function scheduleRingCleanup(ringId, updatedAt) {
  clearRingTimer();
  ringClearTimer = setTimeout(() => {
    ringClearTimer = null;
    gameActionQueue
      .enqueue('table:ring_cleanup', () => {
        const current = memoryStore.room.tableRing;
        if (
          current &&
          current.id === ringId &&
          current.state === 'reversing' &&
          current.updatedAt === updatedAt
        ) {
          memoryStore.room.tableRing = null;
        }
      })
      .catch((err) => {
        console.warn('⚠️  [RingTimer]:', err?.message || err);
      });
  }, 2500);
}

function makeActionId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isGoldenWildCard(card) {
  return Boolean(card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden'));
}

export function formatCardLabel(card) {
  if (!card) return '';
  if (card.type === 'black_cat') return '🐈‍⬛ แมวดำตามติด';
  if (card.type === 'rainbow_burn') return 'การ์ดเวทเพลิงสีรุ้งเผาการ์ด';
  if (isGoldenWildCard(card)) return '✨ เบอร์รี่ทองคำ (Wild)';
  return `${card.rank} ${BERRY_LABEL[card.suit] || ''}`.trim();
}

function syncSeatGoldenFlags() {
  const room = memoryStore.room;
  for (const seat of room.seats) {
    if (!seat.occupied || !seat.playerId) {
      seat.hasGoldenWild = false;
      continue;
    }
    const hand = room.hands[seat.playerId] || [];
    seat.hasGoldenWild = hand.some((c) => isGoldenWildCard(c));
  }
}

export function createShuffledDeck() {
  const deck = [];
  for (const suit of GAME_CONFIG.CARDS.SUITS) {
    for (const rank of GAME_CONFIG.CARDS.RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        rank,
        suit
      });
    }
  }
  const wildCount = GAME_CONFIG.SPECIAL_CARDS?.GOLDEN_WILD_COUNT ?? 1;
  for (let i = 0; i < wildCount; i += 1) {
    deck.push({
      id: wildCount === 1 ? 'WILD-golden' : `WILD-golden-${i + 1}`,
      rank: 'WILD',
      suit: 'golden',
      type: 'golden_wild'
    });
  }
  return breakNormalClumps(deck, 2, 1);
}

export function createRainbowBurnCards() {
  const count = GAME_CONFIG.SPECIAL_CARDS?.RAINBOW_BURN_COUNT ?? 4;
  return Array.from({ length: count }, (_, idx) => ({
    id: `rainbow-burn-${idx + 1}`,
    rank: 'BURN',
    suit: 'rainbow',
    type: 'rainbow_burn'
  }));
}

export function shuffleArray(arr) {
  return deepCryptoShuffle(arr, 3);
}

export function findWinningPairs(cards) {
  if (hasBlackCatInHand(cards)) return null;
  if (!Array.isArray(cards) || cards.length !== GAME_CONFIG.TABLE.WINNING_HAND_SIZE) {
    return null;
  }

  function backtrack(remaining, matched) {
    if (remaining.length === 0) return matched;
    const [first, ...rest] = remaining;

    for (let i = 0; i < rest.length; i += 1) {
      if (isValidMixedTenPair(first.rank, rest[i].rank)) {
        const nextRemaining = [...rest.slice(0, i), ...rest.slice(i + 1)];
        const solved = backtrack(nextRemaining, [...matched, [first, rest[i]]]);
        if (solved) return solved;
      }
    }
    return null;
  }

  return backtrack(cards, []);
}

function findBestPairedCardIds(cards = []) {
  let bestPairs = [];

  function search(remaining, currentPairs) {
    if (currentPairs.length > bestPairs.length) {
      bestPairs = currentPairs;
    }
    if (bestPairs.length === 3 || remaining.length < 2) return;

    for (let i = 0; i < remaining.length; i += 1) {
      for (let j = i + 1; j < remaining.length; j += 1) {
        if (isValidMixedTenPair(remaining[i].rank, remaining[j].rank)) {
          const next = remaining.filter((_, idx) => idx !== i && idx !== j);
          search(next, [...currentPairs, [remaining[i], remaining[j]]]);
          if (bestPairs.length === 3) return;
        }
      }
    }
  }

  search(cards, []);
  const pairedIds = new Set();
  for (const [a, b] of bestPairs) {
    pairedIds.add(a.id);
    pairedIds.add(b.id);
  }
  return pairedIds;
}

function pickWeightedLoserCardIndex(hand) {
  if (!Array.isArray(hand) || hand.length === 0) return -1;
  if (hand.length === 1) return 0;

  const pairedIds = findBestPairedCardIds(hand);
  const pairedWeight = GAME_CONFIG.DUEL?.SWAP_PAIRED_WEIGHT ?? 1.35;
  const unpairedWeight = GAME_CONFIG.DUEL?.SWAP_UNPAIRED_WEIGHT ?? 1.0;

  const weights = hand.map((card) => (pairedIds.has(card.id) ? pairedWeight : unpairedWeight));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return hand.length - 1;
}

export function getNextOccupiedSeatIndex(currentSeatIndex) {
  const room = memoryStore.room;
  const seats = room.seats;
  const dir = room.turnDirection === -1 ? -1 : 1;
  for (let offset = 1; offset <= seats.length; offset += 1) {
    const idx = (currentSeatIndex + offset * dir + seats.length * 4) % seats.length;
    const candidate = seats[idx];
    if (!candidate?.occupied) continue;
    if (room.status === 'playing') {
      const handLen = room.hands[candidate.playerId]?.length || 0;
      if (candidate.waitingNextRound || handLen === 0) continue;
    }
    return idx;
  }
  return currentSeatIndex;
}

export function getPublicDuelState() {
  const d = memoryStore.room.duel;
  if (!d) return null;

  return {
    id: d.id,
    phase: d.phase,
    triggerRank: d.triggerRank,
    prevCard: d.prevCard,
    newCard: d.newCard,
    challenger: {
      playerId: d.challengerId,
      seatIndex: d.challengerSeatIndex,
      name: d.challengerName,
      avatar: d.challengerAvatar,
      avatarImage: d.challengerAvatarImage || '',
      theme: d.challengerTheme
    },
    defender: {
      playerId: d.defenderId,
      seatIndex: d.defenderSeatIndex,
      name: d.defenderName,
      avatar: d.defenderAvatar,
      avatarImage: d.defenderAvatarImage || '',
      theme: d.defenderTheme
    },
    round: d.round,
    scores: { ...d.scores },
    beamBalance: d.beamBalance,
    hasChosen: {
      [d.challengerId]: Boolean(d.choices[d.challengerId]),
      [d.defenderId]: Boolean(d.choices[d.defenderId])
    },
    lastReveal: d.lastReveal ? { ...d.lastReveal } : null,
    winnerId: d.winnerId,
    loserId: d.loserId,
    winnerName: d.winnerName,
    loserName: d.loserName,
    challengerFailed: Boolean(d.challengerFailed),
    swappedDone: Boolean(d.swappedDone),
    deadlineAt: d.deadlineAt || null,
    remainingMs: d.deadlineAt ? Math.max(0, d.deadlineAt - Date.now()) : null,
    updatedAt: d.updatedAt
  };
}

export function getPrivateHandPayload(playerId) {
  const room = memoryStore.room;
  const cards = room.hands[playerId] ? [...room.hands[playerId]] : [];
  const mySeat = room.seats.find((s) => s.occupied && s.playerId === playerId) || null;
  const duelActive = isTableActionBlocked();
  const isMyTurn =
    room.status === 'playing' &&
    !duelActive &&
    Boolean(mySeat) &&
    !mySeat.waitingNextRound &&
    cards.length > 0 &&
    room.activeSeatIndex === mySeat.seatIndex;
  const winningPairs = cards.length === 6 ? findWinningPairs(cards) : null;

  const recentDraw = room.lastDrawnCardByPlayer?.[playerId];
  const lastDrawnCardId =
    recentDraw && Date.now() - recentDraw.at < 2400 ? recentDraw.cardId : null;

  const deckExhausted = room.deck.length === 0 && room.discardPile.length <= 1;

  return {
    cards,
    isMyTurn,
    waitingNextRound: Boolean(mySeat?.waitingNextRound),
    turnPhase: isMyTurn ? room.turnPhase : null,
    canDrawDeck:
      isMyTurn && room.turnPhase === 'draw' && (room.deck.length > 0 || room.discardPile.length > 1),
    canTakeDiscard:
      isMyTurn &&
      room.turnPhase === 'draw' &&
      room.discardPile.length > 0 &&
      (!room.tableTraps?.frostSeal || deckExhausted),
    canDiscard: isMyTurn && room.turnPhase === 'discard' && cards.length === 6,
    canKnock: isMyTurn && room.turnPhase === 'discard' && Boolean(winningPairs),
    winningPairs,
    lastDrawnCardId,
    myDuelChoice: room.duel?.choices?.[playerId] || null,
    ...getPrivateCurseSummary(playerId)
  };
}

export function dealRoundHands(firstSeatIndex) {
  clearDuelTimers();
  clearRingTimer();
  resetAllRuneState();
  resetFoxMarketState();
  clearEventLocks();
  const room = memoryStore.room;
  const deck = createShuffledDeck();
  const hands = {};

  const activeDealSeats = [];
  for (const seat of room.seats) {
    seat.waitingNextRound = false;
    seat.hasGoldenWild = false;
    if (!seat.occupied || !seat.playerId) {
      seat.cardCount = 0;
      continue;
    }
    hands[seat.playerId] = [];
    activeDealSeats.push(seat);
  }

  // แจกการ์ดวนรอบโต๊ะทีละใบ (Round-Robin) เริ่มจากคนเล่นคนแรก
  activeDealSeats.sort((a, b) => {
    const da = (a.seatIndex - firstSeatIndex + room.seats.length) % room.seats.length;
    const db = (b.seatIndex - firstSeatIndex + room.seats.length) % room.seats.length;
    return da - db;
  });

  const maxRounds = Math.max(
    GAME_CONFIG.TABLE.FIRST_PLAYER_HAND_SIZE,
    GAME_CONFIG.TABLE.INITIAL_HAND_SIZE
  );
  for (let lap = 0; lap < maxRounds; lap += 1) {
    for (const seat of activeDealSeats) {
      const targetCount =
        seat.seatIndex === firstSeatIndex
          ? GAME_CONFIG.TABLE.FIRST_PLAYER_HAND_SIZE
          : GAME_CONFIG.TABLE.INITIAL_HAND_SIZE;
      if (hands[seat.playerId].length < targetCount && deck.length > 0) {
        hands[seat.playerId].push(deck.pop());
      }
    }
  }

  // ตรวจสลายกลุ่มหนักในมือเริ่มต้น (กันได้ผลไม้ชนิดเดียวกัน 4+ ใบ หรือเลขเดียวกัน 3+ ใบ)
  for (const seat of activeDealSeats) {
    const hand = hands[seat.playerId];
    for (let fix = 0; fix < 2; fix += 1) {
      const suitCounts = {};
      const rankCounts = {};
      for (const c of hand) {
        if (isGoldenWildCard(c)) continue;
        suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
        rankCounts[c.rank] = (rankCounts[c.rank] || 0) + 1;
      }
      const badIdx = hand.findIndex(
        (c) => !isGoldenWildCard(c) && (suitCounts[c.suit] >= 4 || rankCounts[c.rank] >= 3)
      );
      if (badIdx < 0) break;
      const swapDeckIdx = deck.findIndex(
        (c) =>
          !isGoldenWildCard(c) &&
          (suitCounts[c.suit] || 0) < 2 &&
          (rankCounts[c.rank] || 0) < 2
      );
      if (swapDeckIdx < 0) break;
      [hand[badIdx], deck[swapDeckIdx]] = [deck[swapDeckIdx], hand[badIdx]];
    }
    seat.cardCount = hand.length;
  }

  resetBanishedWitches();
  resetAllFairyState();
  const allSpecials = [
    ...createRainbowBurnCards(),
    ...createBerryWitchCards(),
    ...createBerryFairyCards(),
    ...createBlackCatCards(1),
    ...createFoxMarketCards(GAME_CONFIG.SPECIAL_CARDS?.FOX_MARKET_COUNT ?? 2)
  ];
  // วางการ์ดพิเศษกระจายสมดุล + ระยะห่างแบบสุ่มไม่ตายตัว: กันหัวกอง 3 ใบแรก + ระยะคั่นอีเวนต์ขั้นต่ำ 3 ใบ
  const deckWithMagic = distributeSpecialCardsEvenly(deck, allSpecials, {
    allowRareDouble: false,
    topSafeNormals: 3,
    minGap: 3,
    keepBlackCatAwayFromTop: 5,
    keepBlackCatWithinTopRatio: 0.72
  });
  const firstSeat = room.seats[firstSeatIndex];

  room.deck = deckWithMagic;
  room.deckCount = deckWithMagic.length;
  room.discardPile = [];
  room.hands = hands;
  room.berryStreak = { suit: null, count: 0 };
  room.turnDirection = 1;
  room.lastDrawnCardByPlayer = {};
  room.activeSeatIndex = firstSeatIndex;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'initial';
  room.lastDrawCard = null;
  room.lastRoundResult = null;
  room.duel = null;
  syncSeatGoldenFlags();

  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: firstSeat?.theme?.start || '#D98A4E',
    colorB: firstSeat?.theme?.end || '#FEF5D6',
    seatIndex: firstSeatIndex,
    updatedAt: Date.now()
  };
  room.lastAction = {
    id: makeActionId('deal'),
    type: 'deal',
    seatIndex: firstSeatIndex,
    at: Date.now()
  };

  return { deckCount: room.deckCount };
}

function assertMyTurn(playerId, expectedPhase) {
  const room = memoryStore.room;
  if (room.status !== 'playing') {
    throw new Error('ยังไม่ได้เริ่มรอบเกม');
  }
  const blockReason = getTableActionBlockReason();
  if (blockReason) {
    throw new Error(blockReason);
  }

  const seat = room.seats.find((s) => s.occupied && s.playerId === playerId);
  if (!seat || seat.waitingNextRound) {
    throw new Error('คุณกำลังรอเข้าเล่นในรอบถัดไป');
  }

  if (room.activeSeatIndex !== seat.seatIndex) {
    const activeSeat = room.seats[room.activeSeatIndex];
    throw new Error(`ยังไม่ถึงตาคุณ (ตอนนี้ถึงตา ${activeSeat?.name || 'ผู้เล่นอื่น'})`);
  }

  if (expectedPhase && room.turnPhase !== expectedPhase) {
    if (expectedPhase === 'draw') {
      throw new Error('ถือครบ 6 ใบแล้ว! เลือกทิ้ง 1 ใบหรือกดน็อกได้เลย');
    }
    throw new Error('จั่วกองกลางหรือเก็บกองทิ้งก่อนค่อยทิ้งไพ่นะ');
  }

  return seat;
}

function ensureDeckHasCards() {
  const room = memoryStore.room;
  if (room.deck.length > 0) return false;

  if (room.discardPile.length > 1) {
    const latest = room.discardPile.pop();
    const cleaned = room.discardPile.map(({ id, rank, suit, type }) =>
      type ? { id, rank, suit, type } : { id, rank, suit }
    );
    room.deck = breakNormalClumps(cleaned, 2, 1);
    room.discardPile = [latest];
    room.deckCount = room.deck.length;
    return true;
  }

  return false;
}

/**
 * Revamp พายุหมุนเบอร์รี่ (เมื่อทิ้งการ์ดผลไม้ชนิดเดียวกันติดกันครบ 3 ครั้ง):
 * - รวบรวมการ์ดเบอร์รี่ชนิดนั้น "ทุกใบจากมือทุกคนบนโต๊ะ" มารวมกองแล้ว "ยำสุ่ม"
 * - แจกกลับคืนเข้ามือผู้เล่นแต่ละคนตามจำนวนการ์ดเบอร์รี่เดิมที่ถืออยู่เป๊ะ
 *   (เช่น คนที่ 1 มี 2 ใบ, คนที่ 2 มี 1 ใบ, คนที่ 3 มี 3 ใบ -> ยำรวม 6 ใบแล้วคืน 2 / 1 / 3 ใบ)
 */
async function executeBerryStormScramble(triggerSeat, targetSuit) {
  const room = memoryStore.room;
  const activeSeats = room.seats.filter(
    (s) => s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0
  );

  const records = [];
  const discardSlots = [];
  const stormPool = [];

  // 1) เก็บการ์ดเบอร์รี่ชนิดนั้นทุกใบจากมือของผู้เล่นทุกคน
  for (const s of activeSeats) {
    const hand = room.hands[s.playerId] || [];
    const matchedIndices = [];
    const oldCards = [];

    hand.forEach((card, idx) => {
      if (card.suit === targetSuit) {
        matchedIndices.push(idx);
        oldCards.push({ id: card.id, rank: card.rank, suit: card.suit });
        stormPool.push({ id: card.id, rank: card.rank, suit: card.suit });
      }
    });

    if (matchedIndices.length > 0) {
      records.push({
        seat: s,
        playerId: s.playerId,
        seatIndex: s.seatIndex,
        name: s.name,
        matchedIndices,
        oldCards,
        newCards: []
      });
    }
  }

  // 2) เก็บการ์ดเบอร์รี่ชนิดนั้นทั้งหมดในกองทิ้งมาร่วมยำสุ่มด้วย
  room.discardPile.forEach((card, pileIdx) => {
    if (card.suit === targetSuit) {
      discardSlots.push({
        pileIdx,
        discardedByPlayerId: card.discardedByPlayerId,
        discardedBySeatIndex: card.discardedBySeatIndex
      });
      stormPool.push({ id: card.id, rank: card.rank, suit: card.suit });
    }
  });

  // 3) ยำสุ่มรวมทั้งมือทุกคนและกองทิ้งแบบสุ่มแท้ แล้วแจกคืนตามจำนวนเดิมเป๊ะ
  const shuffledPool = shuffleArray(stormPool);
  let cursor = 0;

  for (const rec of records) {
    const hand = room.hands[rec.playerId];
    for (const handIdx of rec.matchedIndices) {
      const replacement = shuffledPool[cursor];
      cursor += 1;
      hand[handIdx] = replacement;
      rec.newCards.push(replacement);
    }
    rec.seat.cardCount = hand.length;
  }

  for (const slot of discardSlots) {
    const replacement = shuffledPool[cursor];
    cursor += 1;
    room.discardPile[slot.pileIdx] = {
      ...replacement,
      discardedByPlayerId: slot.discardedByPlayerId,
      discardedBySeatIndex: slot.discardedBySeatIndex
    };
  }

  syncSeatGoldenFlags();

  const stormId = makeActionId('storm');
  const fruitName = BERRY_LABEL[targetSuit] || 'เบอร์รี่';
  const discardScrambledCount = discardSlots.length;
  const participants = records.map((r) => ({
    seatIndex: r.seatIndex,
    name: r.name,
    count: r.oldCards.length
  }));

  const privateBerryStormPayloads = records.map((r) => ({
    id: stormId,
    playerId: r.playerId,
    suit: targetSuit,
    fruitName,
    triggeredByName: triggerSeat.name,
    triggeredByAvatar: triggerSeat.avatar,
    count: r.oldCards.length,
    discardScrambledCount,
    totalCardsScrambled: stormPool.length,
    oldCards: r.oldCards,
    newCards: r.newCards
  }));

  const summaryParts = participants.map((p) => `${p.name} (${p.count} ใบ)`);
  if (discardScrambledCount > 0) {
    summaryParts.push(`กองทิ้ง (${discardScrambledCount} ใบ)`);
  }
  const summaryText = summaryParts.length > 0 ? summaryParts.join(' • ') : 'ไม่มีการ์ดชนิดนี้';

  await pushActivityLog({
    type: 'system',
    actorName: triggerSeat.name,
    actorAvatar: '🌪️',
    message: `🌪️ พายุ${fruitName} ยำ ${stormPool.length} ใบ`,
    accent: BERRY_COLORS[targetSuit]?.colorA || '#D94B5A'
  });

  return {
    berryStormEvent: {
      id: stormId,
      suit: targetSuit,
      fruitName,
      triggeredByName: triggerSeat.name,
      triggeredByAvatar: triggerSeat.avatar,
      discardScrambledCount,
      totalCardsScrambled: stormPool.length,
      participants
    },
    privateBerryStormPayloads
  };
}

async function executeRainbowBurnEvent(drawerSeat, burnCard) {
  const room = memoryStore.room;
  const activeSeats = room.seats.filter(
    (s) => s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0
  );

  const burnedRecords = [];
  for (const s of activeSeats) {
    const hand = room.hands[s.playerId];
    const randIdx = Math.floor(Math.random() * hand.length);
    const burnedCard = hand[randIdx];
    burnedRecords.push({
      seat: s,
      playerId: s.playerId,
      seatIndex: s.seatIndex,
      burnedIndex: randIdx,
      burnedCard
    });
  }

  const burnedIdSet = new Set(burnedRecords.map((r) => r.burnedCard.id));
  for (const rec of burnedRecords) {
    room.deck.push(
      rec.burnedCard.type
        ? {
            id: rec.burnedCard.id,
            rank: rec.burnedCard.rank,
            suit: rec.burnedCard.suit,
            type: rec.burnedCard.type
          }
        : {
            id: rec.burnedCard.id,
            rank: rec.burnedCard.rank,
            suit: rec.burnedCard.suit
          }
    );
  }
  room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, []);

  const privateBurnPayloads = [];
  const now = Date.now();

  for (const rec of burnedRecords) {
    let pickIdx = -1;
    for (let i = room.deck.length - 1; i >= 0; i -= 1) {
      if (
        room.deck[i].type !== 'rainbow_burn' &&
        room.deck[i].type !== 'berry_witch' &&
        room.deck[i].type !== 'berry_fairy' &&
        room.deck[i].type !== 'black_cat' &&
        room.deck[i].type !== 'fox_market'
      ) {
        pickIdx = i;
        break;
      }
    }

    if (pickIdx < 0) {
      pickIdx = room.deck.findIndex((c) => c.id === rec.burnedCard.id);
    }
    if (pickIdx < 0) {
      pickIdx = room.deck.findIndex((c) => burnedIdSet.has(c.id));
    }

    let replacementCard;
    if (pickIdx >= 0) {
      [replacementCard] = room.deck.splice(pickIdx, 1);
    } else {
      replacementCard = {
        ...rec.burnedCard,
        id: `${rec.burnedCard.id}_rb_${now}_${rec.seatIndex}`
      };
    }

    room.hands[rec.playerId][rec.burnedIndex] = replacementCard;
    rec.seat.cardCount = room.hands[rec.playerId].length;
    room.lastDrawnCardByPlayer[rec.playerId] = {
      cardId: replacementCard.id,
      at: now
    };

    privateBurnPayloads.push({
      playerId: rec.playerId,
      triggeredByName: drawerSeat.name,
      triggeredByAvatar: drawerSeat.avatar,
      isDrawer: rec.playerId === drawerSeat.playerId,
      burnedCard: rec.burnedCard,
      replacementCard
    });
  }

  // จัดระยะห่างการ์ดอีเวนต์ใหม่อีกรอบหลังดึงการ์ดปกติชดเชยออกจากหัวกอง เพื่อกันอีเวนต์ไหลมากองติดกัน
  room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [], {
    allowRareDouble: false,
    topSafeNormals: 2,
    minGap: 3,
    keepBlackCatAwayFromTop: 3
  });

  syncSeatGoldenFlags();
  room.deckCount = room.deck.length;

  room.activeSeatIndex = drawerSeat.seatIndex;
  room.turnPhase = 'draw';
  room.lastDrawSource = null;
  room.lastDrawCard = null;

  const actionId = makeActionId('rainbow_burn');
  room.lastAction = {
    id: actionId,
    type: 'rainbow_burn',
    actorName: drawerSeat.name,
    seatIndex: drawerSeat.seatIndex,
    card: burnCard,
    at: now
  };

  const log = await pushActivityLog({
    type: 'system',
    actorName: drawerSeat.name,
    actorAvatar: '🌈',
    message: `🔥🌈 เปลวเพลิงสีรุ้ง! สลับการ์ดทุกคน 1 ใบ`,
    accent: '#8A6BC1'
  });

  scheduleRainbowBurnUnlock(1750);
    return {
    isRainbowBurn: true,
    actionId,
    seat: drawerSeat,
    burnCard,
    burnEventPayload: {
      id: actionId,
      drawerSeatIndex: drawerSeat.seatIndex,
      drawerName: drawerSeat.name,
      drawerAvatar: drawerSeat.avatar,
      affectedSeatIndices: activeSeats.map((s) => s.seatIndex),
      remainingDeckCount: room.deckCount
    },
    privateBurnPayloads,
    log,
    toastText: `🔥🌈 เปลวเพลิงสีรุ้ง`
  };
}

export async function performDrawFromDeck(playerId) {
  const seat = assertMyTurn(playerId, 'draw');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 5) {
    throw new Error('จำนวนการ์ดในมือไม่ถูกต้องสำหรับการจั่ว');
  }

  const reshuffled = ensureDeckHasCards();
  if (room.deck.length === 0) {
    autoShatterFrostIfDeckExhausted();
    throw new Error('กองจั่วเกลี้ยงแล้ว! หยิบใบล่าสุดจากกองทิ้งแทนนะ');
  }

  const drawnCard = room.deck.pop();

  if (isBlackCatCard(drawnCard)) {
    resetTier3OrbOnCardReceived();
    const catRes = resolveBlackCatDraw(seat, drawnCard);
    const actionId = makeActionId('black_cat_draw');
    syncSeatGoldenFlags();
    clearRingTimer();
    room.tableRing = {
      id: makeActionId('ring'),
      state: 'spinning',
      colorA: '#F59E0B',
      colorB: '#4C1D95',
      seatIndex: seat.seatIndex,
      updatedAt: Date.now()
    };
    room.lastAction = {
      id: actionId,
      type: 'black_cat_draw',
      actorSeatIndex: seat.seatIndex,
      seatIndex: seat.seatIndex,
      at: Date.now()
    };

    return {
      isRainbowBurn: false,
      isBerryWitch: false,
      isBerryFairy: false,
      isBlackCatDraw: true,
      actionId,
      seat,
      drawnCard: catRes.blackCatCard,
      blackCatEventPayload: catRes.blackCatEventPayload,
      privateBlackCatPayload: catRes.privateBlackCatPayload,
      toastText: catRes.toastText,
      log: catRes.log,
      reshuffled: typeof reshuffled !== 'undefined' ? reshuffled : false
    };
  }

    if (isBerryFairyCard(drawnCard)) {
    const fairyRes = await startBerryFairyPick(seat, drawnCard, { drawsFromEnd: true });
    const actionId = `fairy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    room.lastAction = {
      id: actionId,
      type: 'berry_fairy',
      actorSeatIndex: seat.seatIndex,
      suit: drawnCard.suit,
      at: Date.now()
    };

    return {
      isRainbowBurn: false,
      isBerryWitch: false,
      isBerryFairy: true,
      actionId,
      seat,
      fairyEventPayload: fairyRes.fairyEventPayload,
      privateFairyPick: fairyRes.privateFairyPick,
      toastText: fairyRes.toastText,
      log: fairyRes.log,
      reshuffled: typeof reshuffled !== 'undefined' ? reshuffled : false
    };
  }

  if (isBerryWitchCard(drawnCard)) {
    const witchRes = await resolveBerryWitchDraw(seat, drawnCard);
    const actionId = `witch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    room.turnPhase = 'draw';
    room.lastAction = {
      id: actionId,
      type: 'berry_witch',
      actorSeatIndex: seat.seatIndex,
      suit: drawnCard.suit,
      at: Date.now()
    };

    scheduleBerryWitchUnlock(witchRes.witchEventPayload.id, 3800);

    return {
      isRainbowBurn: false,
      isBerryWitch: true,
      actionId,
      seat,
      witchEventPayload: witchRes.witchEventPayload,
      privateWitchPayloads: witchRes.privateWitchPayloads,
      toastText: witchRes.toastText,
      log: witchRes.log,
      reshuffled: typeof reshuffled !== 'undefined' ? reshuffled : false
    };
  }

  if (isFoxMarketCard(drawnCard)) {
    const foxRes = await startFoxMarketFromDraw(seat, drawnCard);
    const actionId = `fox_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    room.turnPhase = 'draw';
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    room.deckCount = room.deck.length;
    room.lastAction = {
      id: actionId,
      type: 'fox_market',
      actorSeatIndex: seat.seatIndex,
      seatIndex: seat.seatIndex,
      at: Date.now()
    };

    return {
      isRainbowBurn: false,
      isBerryWitch: false,
      isBerryFairy: false,
      isBlackCatDraw: false,
      isFoxMarket: true,
      actionId,
      seat,
      foxMarketState: foxRes.foxMarketState,
      toastText: foxRes.toastText,
      log: foxRes.log,
      reshuffled: typeof reshuffled !== 'undefined' ? reshuffled : false
    };
  }

  if (drawnCard.type === 'rainbow_burn') {
    return executeRainbowBurnEvent(seat, drawnCard);
  }

  resetTier3OrbOnCardReceived();
  hand.push(drawnCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.deckCount = room.deck.length;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'deck';
  room.lastDrawCard = drawnCard;
  room.lastDrawnCardByPlayer[playerId] = { cardId: drawnCard.id, at: Date.now() };
  syncSeatGoldenFlags();

  const isWild = isGoldenWildCard(drawnCard);
  clearRingTimer();
  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: isWild ? '#E6A817' : seat.theme?.start || '#D98A4E',
    colorB: isWild ? '#FFF2A6' : seat.theme?.end || '#FEF5D6',
    seatIndex: seat.seatIndex,
    updatedAt: Date.now()
  };

  const actionId = makeActionId('draw');
  room.lastAction = {
    id: actionId,
    type: 'draw_deck',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    playerTheme: isWild ? { start: '#E6A817', end: '#FFF2A6' } : seat.theme,
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'draw',
    actorName: seat.name,
    actorAvatar: isWild ? '✨' : seat.avatar,
    message: isWild
      ? `✨ ${seat.name} จั่วได้เบอร์รี่ทองคำ`
      : reshuffled
        ? `${seat.name} สับกองและจั่วการ์ด`
        : `${seat.name} จั่วการ์ด`,
    accent: isWild ? '#D49A2A' : '#D98A4E'
  });

  const secretRune = maybeAttachSecretRuneOnDraw(playerId, drawnCard);
  const runeFxList = [];
  let overrideToast = null;

  // 0) คลายกับดัก ❄️ ตราผนึกน้ำแข็งหลังคนถัดไปจั่วกองกลาง
  const frostBreak = consumeFrostSealOnDraw();
  if (frostBreak?.fx) {
    runeFxList.push(frostBreak.fx);
  }

  // 1) ตรวจกับดัก 🍯 น้ำผึ้งสุดเหนียวบนกองจั่ว
  const honeyRes = applyStickyHoneyOnDeckDraw(seat, drawnCard);
  if (honeyRes) {
    runeFxList.push(honeyRes.fx);
    overrideToast = honeyRes.toast.text;
  }

  // 2) ตรวจกับดัก 🧪 น้ำยากรดบนกองจั่ว (แบบ A: ละลายสุ่ม 1 ใบ เหลือ 5 ใบแล้วจบเทิร์นทันที)
  const acidRes = applyAcidicBrewOnAcquire(seat, 'deck', drawnCard);
  if (acidRes) {
    runeFxList.push(acidRes.fx);
    overrideToast = acidRes.toast.text;
    tickPlayerVeilOnDiscard(playerId);
    const trapTickFx = tickDiscardTableTrapsOnTurnEnd();
    if (trapTickFx.length > 0) runeFxList.push(...trapTickFx);

    const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
    const nextSeat = room.seats[nextSeatIdx];
    room.activeSeatIndex = nextSeatIdx;
    room.turnPhase = 'draw';
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    const runeTrigger = await processRunesAfterCleanDiscard();
    if (runeTrigger?.runeFxList?.length) runeFxList.push(...runeTrigger.runeFxList);
    const autoFrostFx = autoShatterFrostIfDeckExhausted();
    if (autoFrostFx) runeFxList.push(autoFrostFx);

    return {
      isRainbowBurn: false,
      actionId,
      seat,
      nextSeat,
      drawnCard,
      secretRune,
      reshuffled,
      acidTriggered: true,
      privateAcidPayload: acidRes.privateAcidPayload || null,
      runeTrigger,
      runeFxList,
      log,
      toastText: overrideToast
    };
  }

  // 3) เปิดใช้งานคำสาปช่วงทิ้ง (🌶️ พริกปีศาจ 2 วิ / 🥀 ดอกไม้หลอนประสาท)
  const curseRes = activateTurnDiscardCursesOnDraw(seat);
  if (curseRes.runeFxList.length) runeFxList.push(...curseRes.runeFxList);
  if (!overrideToast && curseRes.extraToasts.length) overrideToast = curseRes.extraToasts[0].text;

  return {
    isRainbowBurn: false,
    actionId,
    seat,
    drawnCard,
    secretRune,
    reshuffled,
    runeFxList,
    log,
    toastText:
      overrideToast ||
      (isWild
        ? `✨ เบอร์รี่ทองคำ`
        : reshuffled
          ? `สับกองจั่วใหม่`
          : `${seat.name} จั่วการ์ด`)
  };
}

export async function performTakeLatestDiscard(playerId) {
  const seat = assertMyTurn(playerId, 'draw');
  resetTier3OrbOnCardReceived();
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 5) {
    throw new Error('จำนวนการ์ดในมือไม่ถูกต้องสำหรับการเก็บการ์ด');
  }
  const initialAutoFrostFx = autoShatterFrostIfDeckExhausted();
  if (room.tableTraps?.frostSeal) {
    throw new Error('❄️ โดนแช่แข็ง! ตานี้ห้ามเก็บกองทิ้ง ไปจั่วกองกลางแทนนะ');
  }
  if (room.discardPile.length === 0) {
    throw new Error('กองทิ้งยังว่างอยู่เลย ไปจั่วกองกลางก่อนนะ');
  }

  const rawTaken = room.discardPile.pop();
  const takenCard = rawTaken.type
    ? { id: rawTaken.id, rank: rawTaken.rank, suit: rawTaken.suit, type: rawTaken.type }
    : { id: rawTaken.id, rank: rawTaken.rank, suit: rawTaken.suit };
  hand.push(takenCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.turnPhase = 'discard';
  room.lastDrawSource = 'discard';
  room.lastDrawCard = takenCard;
  room.lastDrawnCardByPlayer[playerId] = { cardId: takenCard.id, at: Date.now() };
  room.berryStreak = { suit: null, count: 0 };
  syncSeatGoldenFlags();

  clearRingTimer();
  const fruitCol = BERRY_COLORS[takenCard.suit] || { colorA: '#2A9D8F', colorB: '#DCF5F0' };
  room.tableRing = {
    id: makeActionId('ring'),
    state: 'spinning',
    colorA: fruitCol.colorA,
    colorB: fruitCol.colorB,
    seatIndex: seat.seatIndex,
    updatedAt: Date.now()
  };

  const actionId = makeActionId('take');
  room.lastAction = {
    id: actionId,
    type: 'take_discard',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    card: takenCard,
    playerTheme: seat.theme,
    at: Date.now()
  };

  const label = formatCardLabel(takenCard);
  const log = await pushActivityLog({
    type: 'take',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: `${seat.name} เก็บ [${label}]`,
    accent: '#2A9D8F'
  });

  const runeFxList = initialAutoFrostFx ? [initialAutoFrostFx] : [];
  let overrideToast = null;

  // ตรวจกับดัก 🧪 น้ำยากรดบนกองทิ้ง (แบบ A: ละลายสุ่ม 1 ใบ เหลือ 5 ใบแล้วจบเทิร์นทันที)
  const acidRes = applyAcidicBrewOnAcquire(seat, 'discard', takenCard);
  if (acidRes) {
    runeFxList.push(acidRes.fx);
    overrideToast = acidRes.toast.text;
    tickPlayerVeilOnDiscard(playerId);
    const trapTickFx = tickDiscardTableTrapsOnTurnEnd();
    if (trapTickFx.length > 0) runeFxList.push(...trapTickFx);

    const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
    const nextSeat = room.seats[nextSeatIdx];
    room.activeSeatIndex = nextSeatIdx;
    room.turnPhase = 'draw';
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    const runeTrigger = await processRunesAfterCleanDiscard();
    if (runeTrigger?.runeFxList?.length) runeFxList.push(...runeTrigger.runeFxList);
    const postFrostFx = autoShatterFrostIfDeckExhausted();
    if (postFrostFx) runeFxList.push(postFrostFx);

    return {
      actionId,
      seat,
      nextSeat,
      takenCard,
      acidTriggered: true,
      privateAcidPayload: acidRes.privateAcidPayload || null,
      runeTrigger,
      runeFxList,
      log,
      toastText: overrideToast
    };
  }

  // เปิดใช้งานคำสาปช่วงทิ้ง (🌶️ พริกปีศาจ 2 วิ / 🥀 ดอกไม้หลอนประสาท)
  const curseRes = activateTurnDiscardCursesOnDraw(seat);
  if (curseRes.runeFxList.length) runeFxList.push(...curseRes.runeFxList);
  if (!overrideToast && curseRes.extraToasts.length) overrideToast = curseRes.extraToasts[0].text;

  return {
    actionId,
    seat,
    takenCard,
    runeFxList,
    log,
    toastText: overrideToast || `เก็บ [${label}]`
  };
}

// =============================================================================
// กติกาเสริมดวลพลังเวท (ชาร์จพลัง 1.35 วิ -> ยิงลำแสง เป่ายิ้งฉุบ 1 Hit ชนะทันที)
// =============================================================================
function evaluateRps(a, b) {
  if (a === b) return 'draw';
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'scissors' && b === 'paper') ||
    (a === 'paper' && b === 'rock')
  ) {
    return 'challenger';
  }
  return 'defender';
}

function armDuelChoiceTimeout(duelId, roundNum) {
  const deadline = Date.now() + DUEL_CHOICE_TIMEOUT_MS;
  if (memoryStore.room.duel && memoryStore.room.duel.id === duelId) {
    memoryStore.room.duel.deadlineAt = deadline;
  }

  scheduleDuelPhaseTimer(DUEL_CHOICE_TIMEOUT_MS, 'duel:auto_choice_timeout', async () => {
    const curr = memoryStore.room.duel;
    if (!curr || curr.id !== duelId || curr.phase !== 'choosing' || curr.round !== roundNum) {
      return;
    }
    if (!curr.choices[curr.challengerId]) {
      curr.choices[curr.challengerId] = VALID_RPS[Math.floor(Math.random() * VALID_RPS.length)];
    }
    if (!curr.choices[curr.defenderId]) {
      curr.choices[curr.defenderId] = VALID_RPS[Math.floor(Math.random() * VALID_RPS.length)];
    }
    const resolved = await resolveBothDuelChoices();
    duelAsyncNotifier?.({
      toast: resolved.toastText ? { text: resolved.toastText, accent: '#8A6BC1' } : null,
      syncHands: true
    });
  });
}

function armSwapPickTimeout(duelId) {
  const deadline = Date.now() + DUEL_SWAP_TIMEOUT_MS;
  if (memoryStore.room.duel && memoryStore.room.duel.id === duelId) {
    memoryStore.room.duel.deadlineAt = deadline;
  }

  scheduleDuelPhaseTimer(DUEL_SWAP_TIMEOUT_MS, 'duel:auto_swap_timeout', async () => {
    const curr = memoryStore.room.duel;
    if (!curr || curr.id !== duelId || curr.phase !== 'picking_swap') return;
    const winnerHand = memoryStore.room.hands[curr.winnerId] || [];
    if (winnerHand.length === 0) return;
    const randomCard = winnerHand[Math.floor(Math.random() * winnerHand.length)];
    const swapped = await executeWinnerCardSwap(curr.winnerId, randomCard.id);
    duelAsyncNotifier?.({
      toast: { text: swapped.toastText, accent: '#D49A2A' },
      syncHands: true,
      duelSwapArc: swapped.duelSwapArc,
      privateSwapPayloads: swapped.privateSwapPayloads
    });
  });
}

async function resolveBothDuelChoices() {
  const duel = memoryStore.room.duel;
  if (!duel) return { bothChosen: false, toastText: null };

  clearDuelTimers();

  const cChoice = duel.choices[duel.challengerId];
  const dChoice = duel.choices[duel.defenderId];
  const outcome = evaluateRps(cChoice, dChoice);

  if (outcome === 'challenger') {
    duel.scores.challenger += 1;
  } else if (outcome === 'defender') {
    duel.scores.defender += 1;
  }

  const scoreDiff = duel.scores.challenger - duel.scores.defender;
  if (duel.scores.challenger >= 1) {
    duel.beamBalance = 100;
  } else if (duel.scores.defender >= 1) {
    duel.beamBalance = -100;
  } else {
    duel.beamBalance = Math.max(-70, Math.min(70, scoreDiff * 44));
  }

  duel.lastReveal = {
    round: duel.round,
    challengerChoice: cChoice,
    defenderChoice: dChoice,
    outcome
  };
  duel.phase = 'round_reveal';
  duel.deadlineAt = null;
  duel.updatedAt = Date.now();

  const duelIdSnapshot = duel.id;
  const challengerWonMatch = duel.scores.challenger >= 1;
  const defenderWonMatch = duel.scores.defender >= 1;

  if (challengerWonMatch) {
    scheduleDuelPhaseTimer(1200, 'duel:challenger_victory', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelIdSnapshot) return;

      curr.phase = 'picking_swap';
      curr.winnerId = curr.challengerId;
      curr.loserId = curr.defenderId;
      curr.winnerName = curr.challengerName;
      curr.loserName = curr.defenderName;
      curr.updatedAt = Date.now();

      armSwapPickTimeout(curr.id);

      const log = await pushActivityLog({
        type: 'system',
        actorName: curr.challengerName,
        actorAvatar: '💥',
        message: `💥 ${curr.challengerName} ชนะดวล (${curr.scores.challenger}-${curr.scores.defender})`,
        accent: '#D49A2A'
      });

      duelAsyncNotifier?.({
        toast: { text: log.message, accent: '#D49A2A' },
        syncHands: true,
        duelExplosion: {
          duelId: curr.id,
          winnerSeatIndex: curr.challengerSeatIndex,
          loserSeatIndex: curr.defenderSeatIndex,
          winnerTheme: curr.challengerTheme,
          loserTheme: curr.defenderTheme
        }
      });
    });
  } else if (defenderWonMatch) {
    scheduleDuelPhaseTimer(1200, 'duel:challenger_defeated', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelIdSnapshot) return;

      curr.phase = 'finished';
      curr.challengerFailed = true;
      curr.swappedDone = false;
      curr.winnerId = curr.defenderId;
      curr.loserId = curr.challengerId;
      curr.winnerName = curr.defenderName;
      curr.loserName = curr.challengerName;
      curr.deadlineAt = null;
      curr.updatedAt = Date.now();

      const log = await pushActivityLog({
        type: 'system',
        actorName: curr.defenderName,
        actorAvatar: '🛡️',
        message: `🛡️ ${curr.defenderName} กันเวทสำเร็จ`,
        accent: '#5A9A6E'
      });

      duelAsyncNotifier?.({
        toast: { text: log.message, accent: '#5A9A6E' },
        syncHands: true,
        duelExplosion: {
          duelId: curr.id,
          winnerSeatIndex: curr.defenderSeatIndex,
          loserSeatIndex: curr.challengerSeatIndex,
          winnerTheme: curr.defenderTheme,
          loserTheme: curr.challengerTheme
        }
      });

      scheduleDuelPhaseTimer(2500, 'duel:close_after_defeat', async () => {
        const latestDuel = memoryStore.room.duel;
        if (!latestDuel || latestDuel.id !== duelIdSnapshot) return;

        const nextIdx = latestDuel.pendingNextSeatIndex;
        const nextSeat = memoryStore.room.seats[nextIdx];
        memoryStore.room.duel = null;
        markDuelFinished();
        memoryStore.room.activeSeatIndex = nextIdx;
        memoryStore.room.turnPhase = 'draw';

        const _t4Res = activatePendingTier4Runes();
        const autoFrostFx = autoShatterFrostIfDeckExhausted();
        const runeFxList = [...(_t4Res.runeFxList || [])];
        if (autoFrostFx) runeFxList.push(autoFrostFx);
        const activatedPeeks = _t4Res.activatedPeeks || [];

        duelAsyncNotifier?.({
          toast:
            _t4Res.extraToasts?.[0] || {
              text: `จบศึกดวลเวท`,
              accent: '#2A9D8F'
            },
          syncHands: true,
          syncRunes: true,
          activatedPeeks,
          runeFxList
        });
      });
    });
  } else {
    scheduleDuelPhaseTimer(1500, 'duel:next_round', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelIdSnapshot) return;

      curr.round += 1;
      curr.choices = {};
      curr.phase = 'choosing';
      curr.updatedAt = Date.now();

      armDuelChoiceTimeout(curr.id, curr.round);

      duelAsyncNotifier?.({
        toast: null,
        syncHands: true
      });
    });
  }

  let toastText = '⚡ ดวลเวทเสมอ';
  if (outcome === 'challenger') {
    toastText = `⚡ ดวลเวท (${duel.scores.challenger}-${duel.scores.defender})`;
  } else if (outcome === 'defender') {
    toastText = `⚡ ดวลเวท (${duel.scores.challenger}-${duel.scores.defender})`;
  }

  return { bothChosen: true, outcome, toastText };
}

async function executeWinnerCardSwap(playerId, cardId) {
  const room = memoryStore.room;
  const duel = room.duel;
  if (!duel || duel.phase !== 'picking_swap') {
    throw new Error('ไม่ได้อยู่ในช่วงเลือกการ์ดสลับจากการดวล');
  }
  if (playerId !== duel.winnerId) {
    throw new Error('เฉพาะผู้ชนะการดวลเท่านั้นที่มีสิทธิ์เลือกการ์ดสลับ');
  }

  const winnerHand = room.hands[duel.winnerId] || [];
  const loserHand = room.hands[duel.loserId] || [];

  const chosenIdx = winnerHand.findIndex((c) => c.id === cardId);
  if (chosenIdx < 0) {
    throw new Error('ไม่พบการ์ดใบนี้ในมือของคุณ');
  }
  if (loserHand.length === 0) {
    throw new Error('คู่อริไม่มีการ์ดในมือให้สลับ');
  }

  clearDuelTimers();

  const weightedLoserIdx = pickWeightedLoserCardIndex(loserHand);
  const cardFromWinner = winnerHand[chosenIdx];
  const cardFromLoser = loserHand[weightedLoserIdx];

  winnerHand[chosenIdx] = cardFromLoser;
  loserHand[weightedLoserIdx] = cardFromWinner;
  syncSeatGoldenFlags();

  room.lastDrawnCardByPlayer[duel.winnerId] = { cardId: cardFromLoser.id, at: Date.now() };
  room.lastDrawnCardByPlayer[duel.loserId] = { cardId: cardFromWinner.id, at: Date.now() };

  duel.phase = 'finished';
  duel.swappedDone = true;
  duel.deadlineAt = null;
  duel.updatedAt = Date.now();

  const duelIdSnapshot = duel.id;
  const stoleGolden = isGoldenWildCard(cardFromLoser);
  const log = await pushActivityLog({
    type: 'system',
    actorName: duel.winnerName,
    actorAvatar: stoleGolden ? '✨' : '🔄',
    message: stoleGolden
      ? `✨ ${duel.winnerName} แย่งเบอร์รี่ทองคำจาก ${duel.loserName}`
      : `🔄 ${duel.winnerName} สลับการ์ดกับ ${duel.loserName}`,
    accent: '#D49A2A'
  });

  scheduleDuelPhaseTimer(2600, 'duel:close_after_swap', async () => {
    const latestDuel = memoryStore.room.duel;
    if (!latestDuel || latestDuel.id !== duelIdSnapshot) return;

    const nextIdx = latestDuel.pendingNextSeatIndex;
    const nextSeat = memoryStore.room.seats[nextIdx];
    memoryStore.room.duel = null;
    markDuelFinished();
    memoryStore.room.activeSeatIndex = nextIdx;
    memoryStore.room.turnPhase = 'draw';

    const t4Res = activatePendingTier4Runes();
    const autoFrostFx = autoShatterFrostIfDeckExhausted();
    const runeFxList = [...(t4Res.runeFxList || [])];
    if (autoFrostFx) runeFxList.push(autoFrostFx);
    const activatedPeeks = t4Res.activatedPeeks || [];

    duelAsyncNotifier?.({
      toast:
        t4Res.extraToasts?.[0] || {
          text: `จบศึกดวลเวท • ถึงตา ${nextSeat?.name || 'ผู้เล่นคนถัดไป'}`,
          accent: '#2A9D8F'
        },
      syncHands: true,
      syncRunes: true,
      activatedPeeks,
      runeFxList
    });
  });

  return {
    log,
    toastText: log.message,
    duelSwapArc: {
      duelId: duel.id,
      winnerSeatIndex: duel.challengerSeatIndex,
      loserSeatIndex: duel.defenderSeatIndex,
      winnerTheme: duel.challengerTheme,
      loserTheme: duel.defenderTheme
    },
    privateSwapPayloads: [
      {
        playerId: duel.winnerId,
        role: 'winner',
        opponentName: duel.loserName,
        receivedCard: cardFromLoser,
        givenCard: cardFromWinner
      },
      {
        playerId: duel.loserId,
        role: 'loser',
        opponentName: duel.winnerName,
        receivedCard: cardFromWinner,
        givenCard: cardFromLoser
      }
    ]
  };
}

export async function performDiscardCard(playerId, cardId) {
  const seat = assertMyTurn(playerId, 'discard');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hand.length !== 6) {
    throw new Error('ต้องมีการ์ด 6 ใบในมือก่อนทิ้งการ์ด');
  }

  const curseState = getPrivateCurseSummary(playerId);
  let cardIdx = hand.findIndex((c) => c.id === cardId);
  if (cardIdx < 0) {
    throw new Error('ไม่พบการ์ดใบนี้ในมือของคุณ');
  }

  // หากกำลังติด 🥀 ดอกไม้หลอนประสาท (หน้าการ์ดคว่ำ) และคลิกโดนเบอร์รี่ทองคำ ให้เบี่ยงไปทิ้งใบปกติอื่นแทนไม่ให้ค้าง
  if (isGoldenWildCard(hand[cardIdx])) {
    if (curseState.phantomBloomActive) {
      const altIdx = hand.findIndex((c) => !isGoldenWildCard(c));
      if (altIdx >= 0) {
        cardIdx = altIdx;
      } else {
        throw new Error('ห้ามทิ้งการ์ดเบอร์รี่ทองคำ (Wild) ลงกองทิ้ง!');
      }
    } else {
      throw new Error('ห้ามทิ้งการ์ดเบอร์รี่ทองคำ (Wild) ลงกองทิ้ง!');
    }
  }

  // ล้างคำสาปช่วงทิ้ง (หยุดจับเวลา 🌶️ 5 วิ และคลาย 🥀 ดอกไม้หลอนประสาททันทีเมื่อส่งการ์ดออก)
  clearTurnDiscardCurses(playerId);
  const discardRuneFxList = [];

  // จังหวะสลัดแมวดำทิ้ง: กระโดดกลับกองจั่ว + ทิ้งรอยเท้าอาถรรพ์สลับการ์ด 1 ใบ -> เปิดหน้าต่างรูน
  if (isBlackCatCard(hand[cardIdx])) {
    const [catCard] = hand.splice(cardIdx, 1);
    room.hands[playerId] = hand;
    delete room.lastDrawnCardByPlayer[playerId];
    tickPlayerVeilOnDiscard(playerId);
    const catDiscRes = resolveBlackCatDiscard(seat, catCard);
    syncSeatGoldenFlags();
    const catTeaRes = triggerMischiefTeaAfterDiscard(seat);
    if (catTeaRes?.fx) discardRuneFxList.push(catTeaRes.fx);

    const ringId = room.tableRing?.id || makeActionId('ring');
    const ringUpdatedAt = Date.now();
    room.tableRing = {
      id: ringId,
      state: 'reversing',
      colorA: '#F59E0B',
      colorB: '#4C1D95',
      seatIndex: seat.seatIndex,
      updatedAt: ringUpdatedAt
    };
    scheduleRingCleanup(ringId, ringUpdatedAt);

    const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
    const nextSeat = room.seats[nextSeatIdx];
    const actionId = makeActionId('black_cat_discard');

    room.activeSeatIndex = nextSeatIdx;
    room.turnPhase = 'draw';
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    room.lastAction = {
      id: actionId,
      type: 'black_cat_discard',
      seatIndex: seat.seatIndex,
      actorSeatIndex: seat.seatIndex,
      swapSource: catDiscRes.swapSource,
      at: Date.now()
    };

    // นับลดเทิร์นกับดักบนกองทิ้งและเปิดหน้าต่างรูนหลังแมวดำกระโดดกลับกองจั่วเรียบร้อยแล้ว
    const catTrapTickFx = tickDiscardTableTrapsOnTurnEnd();
    if (catTrapTickFx.length > 0) discardRuneFxList.push(...catTrapTickFx);
    const runeTrigger = await processRunesAfterCleanDiscard();
    const catFrostFx = autoShatterFrostIfDeckExhausted();
    if (catFrostFx) discardRuneFxList.push(catFrostFx);

    return {
      discarded: catDiscRes.placedOnDiscard || catCard,
      actionId,
      seat,
      nextSeat,
      triggeredDuel: false,
      berryStormEvent: null,
      privateBerryStormPayloads: [],
      runeTrigger,
      isBlackCatDiscard: true,
      privateTeaPayload: catTeaRes?.privateTeaPayload || null,
      blackCatEventPayload: catDiscRes.blackCatEventPayload,
      privateBlackCatPayload: catDiscRes.privateBlackCatPayload,
      runeFxList: [...discardRuneFxList, ...(runeTrigger?.runeFxList || [])],
      toastText: catTeaRes?.toast?.text || catDiscRes.toastText
    };
  }

  const prevTop = room.discardPile[room.discardPile.length - 1] || null;

  const clickedCard = hand[cardIdx];
  let discarded = null;
  let stickyClusterInfo = null;

  if (clickedCard?.sticky) {
    // ทางเลือก B: ทิ้งรวบยอดการ์ดติดเหนียวทั้ง N ใบ (ใบอื่นลงล่าง ใบที่คลิกวางบนสุดกองทิ้ง)
    const stickyCards = [];
    const keptCards = [];
    for (const c of hand) {
      if (c && c.sticky) stickyCards.push(c);
      else if (c) keptCards.push(c);
    }

    const totalStickyN = stickyCards.length;
    const secondarySticky = stickyCards.filter((c) => c.id !== clickedCard.id);
    const cleanStickyCard = (c) => {
      const out = { id: c.id, rank: c.rank, suit: c.suit };
      if (c.type) out.type = c.type;
      return out;
    };

    for (const sec of secondarySticky) {
      room.discardPile.push({
        ...cleanStickyCard(sec),
        discardedByPlayerId: seat.playerId,
        discardedBySeatIndex: seat.seatIndex
      });
    }

    discarded = cleanStickyCard(clickedCard);
    room.discardPile.push({
      ...discarded,
      discardedByPlayerId: seat.playerId,
      discardedBySeatIndex: seat.seatIndex
    });

    // สูตรจั่วทดแทนให้เหลือ 5 ใบเป๊ะ: ทิ้ง N ใบจาก 6 -> จั่วทดแทน N - 1 ใบ (ห้ามน็อกในจังหวะชดเชย)
    const compNeed = Math.max(0, totalStickyN - 1);
    const pendingCompWitches = [];
    const deferredCompFoxCards = [];
    let pendingCompBurn = false;
    let compSpecialNote = '';

    while (keptCards.length < 5) {
      ensureDeckHasCards();
      if (room.deck.length === 0) break;
      const drawn = room.deck.pop();

      if (isBlackCatCard(drawn)) {
        keptCards.push({
          id: drawn.id,
          type: 'black_cat',
          rank: 'CAT',
          suit: 'black_cat',
          name: 'แมวดำตามติด'
        });
        compSpecialNote = ' • 🐈‍⬛ แมวดำกระโดดเข้ามือระหว่างจั่วชดเชย!';
      } else if (isFoxMarketCard(drawn)) {
        deferredCompFoxCards.push(drawn);
      } else if (isBerryWitchCard(drawn)) {
        pendingCompWitches.push(drawn);
      } else if (isBerryFairyCard(drawn)) {
        // นางฟ้าช่วยดึงการ์ดผลไม้ตรงชนิดเข้ามือ 1 ใบ (รักษาจำนวนมือ = 5 เป๊ะ)
        let matchIdx = -1;
        for (let i = room.deck.length - 1; i >= 0; i -= 1) {
          if (
            room.deck[i].suit === drawn.suit &&
            room.deck[i].type !== 'rainbow_burn' &&
            room.deck[i].type !== 'berry_witch' &&
            room.deck[i].type !== 'berry_fairy' &&
            room.deck[i].type !== 'black_cat' &&
            room.deck[i].type !== 'fox_market'
          ) {
            matchIdx = i;
            break;
          }
        }
        if (matchIdx < 0) {
          for (let i = room.deck.length - 1; i >= 0; i -= 1) {
            if (
              room.deck[i].type !== 'rainbow_burn' &&
              room.deck[i].type !== 'berry_witch' &&
              room.deck[i].type !== 'berry_fairy' &&
              room.deck[i].type !== 'black_cat' &&
              room.deck[i].type !== 'fox_market'
            ) {
              matchIdx = i;
              break;
            }
          }
        }
        if (matchIdx >= 0) {
          const [blessed] = room.deck.splice(matchIdx, 1);
          keptCards.push(blessed);
        }
        compSpecialNote = ' • 🧚 นางฟ้าประทานการ์ดให้ระหว่างจั่วชดเชย!';
      } else if (drawn.type === 'rainbow_burn') {
        pendingCompBurn = true;
      } else {
        keptCards.push(drawn);
      }
    }

    if (deferredCompFoxCards.length > 0) {
      room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, deferredCompFoxCards, {
        allowRareDouble: false,
        keepBlackCatAwayFromTop: 3
      });
    }

    room.hands[playerId] = keptCards;
    seat.cardCount = keptCards.length;
    room.deckCount = room.deck.length;

    // เรียกเอฟเฟกต์การ์ดพิเศษที่จั่วเจอระหว่างชดเชยหลังมือครบ 5 ใบแล้ว
    for (const wCard of pendingCompWitches) {
      await resolveBerryWitchDraw(seat, wCard);
      compSpecialNote = ' • 🧙‍♀️ แม่มดร่ายเวทระหว่างจั่วชดเชย!';
    }
    if (pendingCompBurn) {
      const activeSeatsNow = room.seats.filter(
        (s) => s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0
      );
      for (const s of activeSeatsNow) {
        const sHand = room.hands[s.playerId];
        const bIdx = sHand.findIndex((c) => !isGoldenWildCard(c) && !isBlackCatCard(c));
        if (bIdx < 0) continue;
        let repIdx = -1;
        for (let i = room.deck.length - 1; i >= 0; i -= 1) {
          if (
            room.deck[i].type !== 'rainbow_burn' &&
            room.deck[i].type !== 'berry_witch' &&
            room.deck[i].type !== 'berry_fairy' &&
            room.deck[i].type !== 'black_cat' &&
            room.deck[i].type !== 'fox_market'
          ) {
            repIdx = i;
            break;
          }
        }
        if (repIdx >= 0) {
          const [rep] = room.deck.splice(repIdx, 1);
          const [oldC] = sHand.splice(bIdx, 1, rep);
          room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [cleanStickyCard(oldC)]);
        }
      }
      room.deckCount = room.deck.length;
      compSpecialNote = ' • 🔥🌈 เพลิงสีรุ้งเผาเปลี่ยนการ์ดระหว่างจั่วชดเชย!';
    }

    stickyClusterInfo = {
      discardedCount: totalStickyN,
      compensatedCount: compNeed,
      specialNote: compSpecialNote
    };
    discardRuneFxList.push({
      id: makeActionId('honey_dump'),
      type: 'sticky_honey_cluster_discard',
      seatIndex: seat.seatIndex,
      suit: discarded.suit,
      discardedCount: totalStickyN,
      compensatedCount: compNeed
    });
  } else {
    const [removed] = hand.splice(cardIdx, 1);
    discarded = removed;
    room.hands[playerId] = hand;
    seat.cardCount = hand.length;
    room.discardPile.push({
      ...discarded,
      discardedByPlayerId: seat.playerId,
      discardedBySeatIndex: seat.seatIndex
    });
  }

  delete room.lastDrawnCardByPlayer[playerId];
  tickPlayerVeilOnDiscard(playerId);
  syncSeatGoldenFlags();

  // ตรวจคำสาปออกฤทธิ์ช้า 🍵 ชาสมุนไพรปั่นป่วน (สับ 5 ใบคืนกองแล้วจั่วใหม่ยกชุดทันทีหลังทิ้ง)
  const teaRes = triggerMischiefTeaAfterDiscard(seat);
  if (teaRes?.fx) discardRuneFxList.push(teaRes.fx);

  // นับคอมโบพายุเบอร์รี่ (ทิ้งผลไม้ชนิดเดียวกันติดกันครบ 3 ครั้ง -> ยำสุ่มการ์ดเบอร์รี่ชนิดนั้นของทุกคนคืนตามจำนวนเดิม)
  const streakTarget = GAME_CONFIG.SPECIAL_CARDS?.BERRY_STORM_STREAK ?? 3;
  if (room.berryStreak?.suit === discarded.suit) {
    room.berryStreak = {
      suit: discarded.suit,
      count: (room.berryStreak.count || 0) + 1
    };
  } else {
    room.berryStreak = { suit: discarded.suit, count: 1 };
  }

  let berryStormEvent = null;
  let privateBerryStormPayloads = [];
  if (room.berryStreak.count >= streakTarget) {
    room.berryStreak = { suit: null, count: 0 };
    const stormRes = await executeBerryStormScramble(seat, discarded.suit);
    berryStormEvent = stormRes.berryStormEvent;
    privateBerryStormPayloads = stormRes.privateBerryStormPayloads;
  }

  const fruitCol = BERRY_COLORS[discarded.suit] || { colorA: '#D98A4E', colorB: '#FDECD8' };
  const ringId = room.tableRing?.id || makeActionId('ring');
  const ringUpdatedAt = Date.now();
  room.tableRing = {
    id: ringId,
    state: 'reversing',
    colorA: fruitCol.colorA,
    colorB: fruitCol.colorB,
    seatIndex: seat.seatIndex,
    updatedAt: ringUpdatedAt
  };
  scheduleRingCleanup(ringId, ringUpdatedAt);

  const nextSeatIdx = getNextOccupiedSeatIndex(seat.seatIndex);
  const nextSeat = room.seats[nextSeatIdx];
  const label = formatCardLabel(discarded);
  const actionId = makeActionId('discard');

  const trapTickFx = tickDiscardTableTrapsOnTurnEnd();
  if (trapTickFx.length > 0) discardRuneFxList.push(...trapTickFx);

  const defenderSeat =
    prevTop &&
    prevTop.rank === discarded.rank &&
    prevTop.discardedByPlayerId &&
    prevTop.discardedByPlayerId !== seat.playerId
      ? room.seats.find(
          (s) => s.occupied && !s.waitingNextRound && s.playerId === prevTop.discardedByPlayerId
        )
      : null;

  if (defenderSeat && (room.hands[defenderSeat.playerId]?.length || 0) > 0) {
    room.lastDrawSource = null;
    room.lastDrawCard = null;
    const duelId = makeActionId('duel');
    room.duel = {
      id: duelId,
      phase: 'charging',
      triggerRank: discarded.rank,
      prevCard: { id: prevTop.id, rank: prevTop.rank, suit: prevTop.suit },
      newCard: { id: discarded.id, rank: discarded.rank, suit: discarded.suit },
      challengerId: seat.playerId,
      challengerSeatIndex: seat.seatIndex,
      challengerName: seat.name,
      challengerAvatar: seat.avatar,
      challengerAvatarImage: seat.avatarImage || '',
      challengerTheme: seat.theme,
      defenderId: defenderSeat.playerId,
      defenderSeatIndex: defenderSeat.seatIndex,
      defenderName: defenderSeat.name,
      defenderAvatar: defenderSeat.avatar,
      defenderAvatarImage: defenderSeat.avatarImage || '',
      defenderTheme: defenderSeat.theme,
      pendingNextSeatIndex: nextSeatIdx,
      round: 1,
      scores: { challenger: 0, defender: 0 },
      beamBalance: 0,
      choices: {},
      lastReveal: null,
      winnerId: null,
      loserId: null,
      winnerName: null,
      loserName: null,
      challengerFailed: false,
      swappedDone: false,
      deadlineAt: null,
      updatedAt: Date.now()
    };

    scheduleDuelPhaseTimer(1350, 'duel:finish_charge', async () => {
      const curr = memoryStore.room.duel;
      if (!curr || curr.id !== duelId || curr.phase !== 'charging') return;
      curr.phase = 'choosing';
      curr.updatedAt = Date.now();
      armDuelChoiceTimeout(curr.id, 1);
      duelAsyncNotifier?.({
        toast: null,
        syncHands: true
      });
    });

    room.lastAction = {
      id: actionId,
      type: 'discard',
      actorName: seat.name,
      seatIndex: seat.seatIndex,
      nextSeatIndex: nextSeatIdx,
      card: discarded,
      triggeredDuel: true,
      triggeredBerryStorm: Boolean(berryStormEvent),
      at: Date.now()
    };

    const log = await pushActivityLog({
      type: 'system',
      actorName: seat.name,
      actorAvatar: '⚡',
      message: `⚡ ${seat.name} ดวลเวท ${defenderSeat.name} (หน้า ${discarded.rank})`,
      accent: '#8A6BC1'
    });

        if (berryStormEvent) {
      berryStormEvent.isStormDuel = true;
      berryStormEvent.durationMs = 3400;
      if (memoryStore.room.duel) memoryStore.room.duel.isStormDuel = true;
    }
    markDuelStarted({
      duelId: memoryStore.room.duel?.id,
      isStormDuel: Boolean(berryStormEvent)
    });

    return {
      actionId,
      seat,
      nextSeat,
      discarded,
      triggeredDuel: true,
      berryStormEvent,
      privateBerryStormPayloads,
      runeFxList: discardRuneFxList,
      privateTeaPayload: teaRes?.privateTeaPayload || null,
      log,
      toastText: `⚡ ศึกดวลพลังเวท`
    };
  }

  room.activeSeatIndex = nextSeatIdx;
  room.turnPhase = 'draw';
  room.lastDrawSource = null;
  room.lastDrawCard = null;
  room.lastAction = {
    id: actionId,
    type: 'discard',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    nextSeatIndex: nextSeatIdx,
    card: discarded,
    triggeredBerryStorm: Boolean(berryStormEvent),
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'discard',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: `${seat.name} ทิ้ง [${label}]`,
    accent: '#3B9AB2'
  });

  // หากเกิดพายุทอนาโดเบอร์รี่ 5.3 วิ ให้ล็อกโต๊ะและพักรูนในคิวไว้ก่อน เพื่อไม่ให้เกิดเหตุการณ์ซ้อนทับกัน
  let runeTrigger = { startedBlockingEvent: null, activatedPeeks: [] };

  let foxMarketStarted = null;
  if (berryStormEvent) {
    scheduleBerryStormUnlock(berryStormEvent.id, 5300);
  } else {
    runeTrigger = await processRunesAfterCleanDiscard();
    const autoFrostFx = autoShatterFrostIfDeckExhausted();
    if (autoFrostFx) discardRuneFxList.push(autoFrostFx);
    // พ่อค้าจิ้งจอกเกิดจากการจั่วการ์ดจริง 2 ใบในกองเท่านั้น
  }

  return {
    actionId,
    seat,
    nextSeat,
    discarded,
    triggeredDuel: false,
    berryStormEvent,
    privateBerryStormPayloads,
    runeTrigger,
    runeFxList: [...discardRuneFxList, ...(runeTrigger?.runeFxList || [])],
    privateTeaPayload: teaRes?.privateTeaPayload || null,
    foxMarketStarted,
    log,
    toastText: foxMarketStarted
      ? `🦊 พ่อค้าจิ้งจอกเปิดแผง ${foxMarketStarted.chests.length} กล่อง! รีบแย่งแตะใน 4 วิ!`
      : berryStormEvent
      ? `🌪️ พายุ${berryStormEvent.fruitName}`
      : teaRes?.toast?.text
        ? teaRes.toast.text
        : stickyClusterInfo && stickyClusterInfo.discardedCount > 1
          ? `🍯 ทิ้งรวบติดเหนียว ${stickyClusterInfo.discardedCount} ใบ`
          : `ทิ้ง [${label}]`
  };
}

export async function submitDuelChoice({ playerId, choice }) {
  const room = memoryStore.room;
  const duel = room.duel;
  if (!duel || duel.phase !== 'choosing') {
    throw new Error('ยังไม่ถึงจังหวะเลือกเป่ายิ้งฉุบ');
  }
  if (!VALID_RPS.includes(choice)) {
    throw new Error('ตัวเลือกเป่ายิ้งฉุบไม่ถูกต้อง');
  }
  if (playerId !== duel.challengerId && playerId !== duel.defenderId) {
    throw new Error('คุณไม่ได้อยู่ในศึกดวลครั้งนี้');
  }

  duel.choices[playerId] = choice;
  duel.updatedAt = Date.now();

  const cChoice = duel.choices[duel.challengerId];
  const dChoice = duel.choices[duel.defenderId];

  if (!cChoice || !dChoice) {
    return { bothChosen: false, toastText: null };
  }

  return resolveBothDuelChoices();
}

export async function submitDuelSwapCard({ playerId, cardId }) {
  return executeWinnerCardSwap(playerId, cardId);
}

export async function performDeclareKnock(playerId) {
  const seat = assertMyTurn(playerId, 'discard');
  const room = memoryStore.room;
  const hand = room.hands[playerId] || [];

  if (hasBlackCatInHand(hand)) {
    throw new Error('🐈‍⬛ ติดอาถรรพ์แมวดำตามติด! ต้องสลัดแมวดำทิ้งก่อนจึงจะประกาศน็อกได้');
  }

  const winningPairs = findWinningPairs(hand);
  if (!winningPairs) {
    throw new Error('การ์ดในมือยังไม่ครบ 3 คู่ที่ถูกต้องตามกติกาผสมสิบ');
  }

  clearChiliTimer();

  const isInstantKnock = room.lastDrawSource === 'initial';
  const isDiscardKnock = room.lastDrawSource === 'discard';

  let rewardCoins = GAME_CONFIG.SCORING.BASE_WIN_COINS;
  let knockBadge = 'น็อกผสมสิบ!';
  if (isInstantKnock) {
    rewardCoins += GAME_CONFIG.SCORING.INSTANT_KNOCK_BONUS;
    knockBadge = 'น็อกทันทีตั้งแต่แจก 6 ใบ!';
  } else if (isDiscardKnock) {
    rewardCoins += GAME_CONFIG.SCORING.TAKE_DISCARD_KNOCK_BONUS;
    knockBadge = 'เก็บการ์ดทิ้งแล้วน็อก!';
  }

  const consolationCoins = GAME_CONFIG.SCORING.LOSER_CONSOLATION_COINS;
  const activeSeats = room.seats.filter((s) => s.occupied && !s.waitingNextRound && s.playerId);
  const participantIds = activeSeats.map((s) => s.playerId);

  const updatedPlayers = await recordRoundOutcome({
    winnerId: playerId,
    participantIds,
    winnerReward: rewardCoins,
    consolationCoins,
    isInstantKnock
  });

  for (const s of room.seats) {
    if (!s.occupied) continue;
    const updated = updatedPlayers.get(s.playerId);
    if (updated) {
      s.coins = updated.coins;
      s.wins = updated.wins;
    }
    s.ready = false;
    s.waitingNextRound = false;
    s.hasGoldenWild = false;
  }

  const pairDescriptions = winningPairs.map(([a, b]) => {
    if (isGoldenWildCard(a) || isGoldenWildCard(b)) {
      return `${formatCardLabel(a)} + ${formatCardLabel(b)} (ปิดคู่ด้วยเบอร์รี่ทองคำ)`;
    }
    const isSameFace = GAME_CONFIG.CARDS.SAME_RANK_ONLY.includes(a.rank);
    return `${formatCardLabel(a)} + ${formatCardLabel(b)} (${isSameFace ? 'คู่หน้าเดียวกัน' : 'ผสมสิบ'})`;
  });

  const step1Text = isInstantKnock
    ? `${seat.name} เปิดการ์ดเริ่มต้นทั้ง 6 ใบในมือแรกแล้วจับคู่ลงตัวครบทุกใบโดยไม่ต้องรอจั่ว!`
    : isDiscardKnock
      ? `${seat.name} ตาไวคว้าการ์ดทิ้งล่าสุด [${formatCardLabel(room.lastDrawCard)}] ขึ้นมือเป็นจิ๊กซอว์ชิ้นสุดท้าย`
      : `${seat.name} ลุ้นจั่วการ์ดใบเด็ดจากกองกลางได้ [${formatCardLabel(room.lastDrawCard)}] เข้าชุดพอดีเป๊ะ`;

  const step2Text = `หงายการ์ดครบ 3 คู่บนโต๊ะกลม: ${pairDescriptions.join(' • ')}`;

  const step3Text = `${seat.name} ชนะรอบที่ ${room.roundNumber} รับรางวัล +${rewardCoins} เหรียญ (เพื่อนร่วมโต๊ะรับกำลังใจคนละ +${consolationCoins} เหรียญ)`;

  const roundResult = {
    roundNumber: room.roundNumber,
    knockBadge,
    isInstantKnock,
    isDiscardKnock,
    rewardCoins,
    consolationCoins,
    winner: {
      playerId: seat.playerId,
      name: seat.name,
      avatar: seat.avatar,
      avatarImage: seat.avatarImage || '',
      theme: seat.theme,
      coins: seat.coins,
      wins: seat.wins
    },
    winningPairs,
    storySteps: [
      { step: 1, label: 'จังหวะเริ่มต้น', text: step1Text },
      { step: 2, label: 'จังหวะหักมุม — หงาย 3 คู่', text: step2Text },
      { step: 3, label: 'ผลลัพธ์รอบนี้', text: step3Text }
    ],
    endedAt: new Date().toISOString()
  };

  clearDuelTimers();
  clearRingTimer();
  resetAllRuneState();
  clearEventLocks();
  room.status = 'round_over';
  room.duel = null;
  room.tableRing = null;
  room.berryStreak = { suit: null, count: 0 };
  room.lastDrawnCardByPlayer = {};
  room.lastRoundResult = roundResult;
  room.lastAction = {
    id: makeActionId('knock'),
    type: 'knock',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    at: Date.now()
  };

  const log = await pushActivityLog({
    type: 'knock',
    actorName: seat.name,
    actorAvatar: '👑',
    message: `👑 ${seat.name} น็อก! (+${rewardCoins}🪙)`,
    accent: '#D49A2A'
  });

  return {
    roundResult,
    updatedPlayers,
    log,
    toastText: `👑 ${seat.name} ประกาศน็อก!`
  };
}

export function handleSeatVacatedDuringPlay(vacatedSeatIndex, vacatedPlayerId) {
  const room = memoryStore.room;
  clearPlayerRuneState(vacatedPlayerId);
  clearFairyPickForPlayer(vacatedPlayerId);
  removePlayerFromFoxMarket(vacatedPlayerId);
  if (room.status !== 'playing') return { aborted: false };

  const leftCards = room.hands[vacatedPlayerId] || [];
  delete room.hands[vacatedPlayerId];
  delete room.lastDrawnCardByPlayer[vacatedPlayerId];
  if (leftCards.length > 0) {
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, leftCards);
    room.deckCount = room.deck.length;
  }
  syncSeatGoldenFlags();

  if (
    room.duel &&
    (room.duel.challengerId === vacatedPlayerId || room.duel.defenderId === vacatedPlayerId)
  ) {
    clearDuelTimers();
    const fallbackNext = getNextOccupiedSeatIndex(vacatedSeatIndex);
    room.duel = null;
    markDuelFinished();
    room.activeSeatIndex = fallbackNext;
    room.turnPhase = 'draw';
  }

  const activeRemaining = room.seats.filter(
    (s) => s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0
  );
  if (activeRemaining.length < GAME_CONFIG.TABLE.MIN_PLAYERS) {
    clearDuelTimers();
    clearRingTimer();
    resetAllRuneState();
  clearEventLocks();
    room.status = 'waiting';
    room.deck = [];
    room.deckCount = FULL_DECK_SIZE;
    room.discardPile = [];
    room.hands = {};
    room.berryStreak = { suit: null, count: 0 };
    room.lastDrawnCardByPlayer = {};
    room.duel = null;
    room.tableRing = null;
    room.seats.forEach((s) => {
      if (s.occupied) {
        s.ready = false;
        s.waitingNextRound = false;
        s.hasGoldenWild = false;
        s.cardCount = 0;
      }
    });
    return { aborted: true };
  }

  if (room.activeSeatIndex === vacatedSeatIndex) {
    room.activeSeatIndex = getNextOccupiedSeatIndex(vacatedSeatIndex);
    room.turnPhase = 'draw';
    room.tableRing = null;
  }

  return { aborted: false };
}