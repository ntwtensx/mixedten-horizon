import { randomInt } from 'node:crypto';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';
import { reinsertCardsPreservingSpecialSpacing, isDeckSpecialEventCard } from './deckShuffler.js';
import { isValidMixedTenPair } from '../config/gameConfig.js';

const FOX_INTRO_MS = 1500;
const FOX_COUNTDOWN_MS = 3000;
const FOX_PICK_DURATION_MS = 4500;
const FOX_MARKET_CHEST_COUNT = 4;

export function createFoxMarketCards(count = 2) {
  const safeCount = Math.max(0, Number(count) || 0);
  const stamp = Date.now();
  return Array.from({ length: safeCount }, (_, idx) => ({
    id: `fox_market_${stamp}_${idx + 1}`,
    type: 'fox_market',
    rank: 'FOX',
    suit: 'fox_market',
    name: 'พ่อค้าจิ้งจอก'
  }));
}

export function isFoxMarketCard(card) {
  return Boolean(card && card.type === 'fox_market');
}

let foxTimer = null;
let foxRevealTimer = null;
let onFoxSyncHandler = null;

export function registerFoxMarketHandlers({ onSync } = {}) {
  onFoxSyncHandler = typeof onSync === 'function' ? onSync : null;
}

function clearFoxTimers() {
  if (foxTimer) {
    clearTimeout(foxTimer);
    foxTimer = null;
  }
  if (foxRevealTimer) {
    clearTimeout(foxRevealTimer);
    foxRevealTimer = null;
  }
}

export function resetFoxMarketState() {
  clearFoxTimers();
  const room = memoryStore.room;
  room.activeFoxMarket = null;
  room.foxMarketCooldownTurns = 2;
}

export function getPlayerFoxTradeCardId(playerId) {
  const m = memoryStore.room.activeFoxMarket;
  if (!m || !playerId) return null;
  if (m.claimedPlayerIds?.includes(playerId)) return null;
  return m.tradeCardIdByPlayer?.[playerId] || null;
}

export function getPublicFoxMarketState() {
  const m = memoryStore.room.activeFoxMarket;
  if (!m) return null;
  const now = Date.now();
  const introEndAt = m.introEndAt || m.startedAt + FOX_INTRO_MS;
  const revealAt = m.revealAt || introEndAt + FOX_COUNTDOWN_MS;
  const isRevealed = Boolean(m.revealed || now >= revealAt);

  return {
    id: m.id,
    startedAt: m.startedAt,
    introEndAt,
    revealAt,
    deadlineAt: m.deadlineAt,
    revealed: isRevealed,
    introRemainingMs: Math.max(0, introEndAt - now),
    revealRemainingMs: Math.max(0, revealAt - now),
    remainingMs: Math.max(0, m.deadlineAt - now),
    pickDurationMs: FOX_PICK_DURATION_MS,
    chests: m.chests.map((ch) => ({
      index: ch.index,
      card: isRevealed && ch.card ? { id: ch.card.id, rank: ch.card.rank, suit: ch.card.suit } : null,
      claimedByPlayerId: ch.claimedByPlayerId || null,
      claimedByName: ch.claimedByName || null,
      claimedByAvatar: ch.claimedByAvatar || null,
      claimedBySeatIndex: typeof ch.claimedBySeatIndex === 'number' ? ch.claimedBySeatIndex : null
    }))
  };
}

function isSpecialOrProtectedCard(card) {
  if (!card) return true;
  if (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden') return true;
  if (card.type === 'black_cat' || card.rank === 'CAT' || card.suit === 'black_cat') return true;
  if (card.veilProtected) return true;
  return false;
}

function pickTradePaymentCardIndex(hand = []) {
  // เลือกใบเดี่ยวที่ไม่ใช่ Wild/แมวดำ/ติดม่านเงา เป็นค่าแลกให้จิ้งจอกก่อน
  const pairedIndices = new Set();
  for (let i = 0; i < hand.length; i += 1) {
    if (pairedIndices.has(i) || isSpecialOrProtectedCard(hand[i])) continue;
    for (let j = i + 1; j < hand.length; j += 1) {
      if (pairedIndices.has(j) || isSpecialOrProtectedCard(hand[j])) continue;
      if (isValidMixedTenPair(hand[i].rank, hand[j].rank)) {
        pairedIndices.add(i);
        pairedIndices.add(j);
        break;
      }
    }
  }

  const unpaired = [];
  const normal = [];
  for (let i = 0; i < hand.length; i += 1) {
    if (isSpecialOrProtectedCard(hand[i])) continue;
    normal.push(i);
    if (!pairedIndices.has(i)) unpaired.push(i);
  }

  if (unpaired.length > 0) return unpaired[randomInt(0, unpaired.length)];
  if (normal.length > 0) return normal[randomInt(0, normal.length)];
  return hand.length > 0 ? 0 : -1;
}

async function revealFoxMarketCards(marketId) {
  foxRevealTimer = null;
  const room = memoryStore.room;
  const m = room.activeFoxMarket;
  if (!m || m.id !== marketId || room.status !== 'playing') return null;
  if (m.revealed) return true;

  m.revealed = true;
  if (onFoxSyncHandler) {
    await onFoxSyncHandler({ toast: null });
  }
  return true;
}

async function finishFoxMarket(marketId) {
  clearFoxTimers();
  const room = memoryStore.room;
  const m = room.activeFoxMarket;
  if (!m || (marketId && m.id !== marketId)) return null;
  if (room.status !== 'playing') {
    room.activeFoxMarket = null;
    return null;
  }

  const returnPool = [...(m.paymentCards || [])];
  for (const ch of m.chests) {
    if (!ch.claimedByPlayerId && ch.card) {
      returnPool.push(ch.card);
    }
  }

  if (returnPool.length > 0) {
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, returnPool, {
      allowRareDouble: false,
      keepBlackCatAwayFromTop: 3
    });
    room.deckCount = room.deck.length;
  }

  room.activeFoxMarket = null;

  if (onFoxSyncHandler) {
    await onFoxSyncHandler({
      toast: { text: '🦊 พ่อค้าจิ้งจอกเก็บแผงแล้ว', accent: '#D97706' }
    });
  }
  return true;
}

export function maybeTriggerFoxMarket() {
  // ปิดการสุ่มเกิดรายเทิร์น — พ่อค้าจิ้งจอกเกิดจากการจั่วการ์ดจริง 2 ใบในกองเท่านั้น
  return null;
}

export async function startFoxMarketFromDraw(drawerSeat) {
  const room = memoryStore.room;
  const actorName = drawerSeat?.name || 'ผู้เล่น';

  if (room.status !== 'playing' || room.activeFoxMarket) {
    return {
      started: false,
      foxMarketState: null,
      toastText: `🦊 ${actorName} จั่วเจอพ่อค้าจิ้งจอก`,
      log: null
    };
  }

  const activeSeats = room.seats.filter((s) => s.occupied && !s.waitingNextRound);
  const normalDeckIndices = [];
  for (let i = 0; i < room.deck.length; i += 1) {
    const c = room.deck[i];
    if (c && !isDeckSpecialEventCard(c) && !isSpecialOrProtectedCard(c)) {
      normalDeckIndices.push(i);
    }
  }

  if (activeSeats.length < 2 || normalDeckIndices.length === 0) {
    const log = await pushActivityLog({
      type: 'system',
      actorName,
      actorAvatar: '🦊',
      message: `🦊 ${actorName} จั่วเจอพ่อค้าจิ้งจอก แต่ไม่มีไพ่เหลือให้เปิดแผง`,
      accent: '#D97706'
    });
    return {
      started: false,
      foxMarketState: null,
      toastText: `🦊 พ่อค้าจิ้งจอกแวะมา แต่ไพ่ในกองไม่พอเปิดแผง`,
      log
    };
  }

  const targetChestCount = Math.min(FOX_MARKET_CHEST_COUNT, normalDeckIndices.length);
  const pickedCards = [];
  const chosenIndices = new Set();
  while (pickedCards.length < targetChestCount && chosenIndices.size < normalDeckIndices.length) {
    const pickPos = normalDeckIndices[randomInt(0, normalDeckIndices.length)];
    if (chosenIndices.has(pickPos)) continue;
    chosenIndices.add(pickPos);
    pickedCards.push(room.deck[pickPos]);
  }

  room.deck = room.deck.filter((_, idx) => !chosenIndices.has(idx));
  room.deckCount = room.deck.length;

  const tradeCardIdByPlayer = {};
  for (const seat of activeSeats) {
    const hand = room.hands[seat.playerId] || [];
    if (hand.length >= 5) {
      const payIdx = pickTradePaymentCardIndex(hand);
      if (payIdx >= 0 && hand[payIdx]?.id) {
        tradeCardIdByPlayer[seat.playerId] = hand[payIdx].id;
      }
    }
  }

  const now = Date.now();
  const introEndAt = now + FOX_INTRO_MS;
  const revealAt = introEndAt + FOX_COUNTDOWN_MS;
  const deadlineAt = revealAt + FOX_PICK_DURATION_MS;
  const marketId = `fox_${now}_${Math.random().toString(36).slice(2, 6)}`;
  const market = {
    id: marketId,
    startedAt: now,
    introEndAt,
    revealAt,
    deadlineAt,
    revealed: false,
    triggeredBySeatIndex: typeof drawerSeat?.seatIndex === 'number' ? drawerSeat.seatIndex : null,
    participantIds: activeSeats.map((s) => s.playerId),
    claimedPlayerIds: [],
    paymentCards: [],
    tradeCardIdByPlayer,
    chests: pickedCards.map((card, index) => ({
      index,
      card: { id: card.id, rank: card.rank, suit: card.suit },
      claimedByPlayerId: null,
      claimedByName: null,
      claimedByAvatar: null,
      claimedBySeatIndex: null
    }))
  };

  room.activeFoxMarket = market;
  const log = await pushActivityLog({
    type: 'system',
    actorName,
    actorAvatar: '🦊',
    message: `🦊 ${actorName} จั่วเจอพ่อค้าจิ้งจอก! เปิดแผงแลกไพ่`,
    accent: '#D97706'
  });

  clearFoxTimers();
  foxRevealTimer = setTimeout(() => {
    gameActionQueue
      .enqueue('fox:reveal', async () => revealFoxMarketCards(marketId))
      .catch((err) => console.warn('[FOX] reveal err:', err?.message || err));
  }, FOX_INTRO_MS + FOX_COUNTDOWN_MS);

  foxTimer = setTimeout(() => {
    gameActionQueue
      .enqueue('fox:timeout', async () => finishFoxMarket(marketId))
      .catch((err) => console.warn('[FOX] timeout err:', err?.message || err));
  }, FOX_INTRO_MS + FOX_COUNTDOWN_MS + FOX_PICK_DURATION_MS + 150);

  return {
    started: true,
    foxMarketState: getPublicFoxMarketState(),
    toastText: `🦊 ${actorName} จั่วเจอพ่อค้าจิ้งจอก!`,
    log
  };
}

export function removePlayerFromFoxMarket(playerId) {
  const m = memoryStore.room.activeFoxMarket;
  if (!m) return;
  m.participantIds = (m.participantIds || []).filter((pid) => pid !== playerId);
  if (m.tradeCardIdByPlayer) delete m.tradeCardIdByPlayer[playerId];
  if (m.participantIds.length === 0) {
    const room = memoryStore.room;
    const pool = [...(m.paymentCards || [])];
    for (const ch of m.chests) if (!ch.claimedByPlayerId && ch.card) pool.push(ch.card);
    if (pool.length > 0 && room.status === 'playing') {
      room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, pool, { allowRareDouble: false, keepBlackCatAwayFromTop: 3 });
      room.deckCount = room.deck.length;
    }
    resetFoxMarketState();
  }
}

export async function claimFoxMarketChest(playerId, chestIndex) {
  const room = memoryStore.room;
  const m = room.activeFoxMarket;
  if (!m) throw new Error('พ่อค้าจิ้งจอกปิดแผงไปแล้ว');
  if (!m.revealed && Date.now() < (m.revealAt || 0)) {
    throw new Error('รอเปิดไพ่ก่อนนะ');
  }

  const seat = room.seats.find((s) => s.occupied && !s.waitingNextRound && s.playerId === playerId);
  if (!seat) throw new Error('ไม่พบผู้เล่นบนโต๊ะ');
  if (m.claimedPlayerIds.includes(playerId)) {
    throw new Error('คุณแย่งกล่องไปแล้วในรอบนี้');
  }

  const isValidIndexInput =
    typeof chestIndex === 'number' ||
    (typeof chestIndex === 'string' && /^\d+$/.test(chestIndex.trim()));
  const idx = isValidIndexInput ? Number(chestIndex) : -1;
  if (!Number.isInteger(idx) || idx < 0 || idx >= m.chests.length) {
    throw new Error('ไม่พบกล่องที่เลือก');
  }
  const chest = m.chests[idx];
  if (!chest) throw new Error('ไม่พบกล่องที่เลือก');
  if (chest.claimedByPlayerId) {
    throw new Error(`ช้าไปเสี้ยววิ! ${chest.claimedByName} แย่งกล่องนี้ไปแล้ว`);
  }

  const hand = room.hands[playerId] || [];
  const lockedCardId = m.tradeCardIdByPlayer?.[playerId] || null;
  let payIdx = lockedCardId ? hand.findIndex((c) => c && c.id === lockedCardId) : -1;
  if (payIdx < 0) {
    payIdx = pickTradePaymentCardIndex(hand);
  }

  let givenCard = null;
  if (payIdx >= 0 && hand.length >= 5) {
    [givenCard] = hand.splice(payIdx, 1);
    delete givenCard.sticky;
    delete givenCard.stickySuit;
    delete givenCard.veilProtected;
    delete givenCard.veilTurnsLeft;
    m.paymentCards.push(givenCard);
  }

  const takenCard = { id: chest.card.id, rank: chest.card.rank, suit: chest.card.suit };
  hand.push(takenCard);
  room.hands[playerId] = hand;
  seat.cardCount = hand.length;

  chest.claimedByPlayerId = playerId;
  chest.claimedByName = seat.name;
  chest.claimedByAvatar = seat.avatar;
  chest.claimedBySeatIndex = seat.seatIndex;
  m.claimedPlayerIds.push(playerId);

  const allClaimed =
    m.chests.every((c) => Boolean(c.claimedByPlayerId)) ||
    m.claimedPlayerIds.length >= m.participantIds.length;

  if (allClaimed) {
    clearFoxTimers();
    const mid = m.id;
    foxTimer = setTimeout(() => {
      gameActionQueue
        .enqueue('fox:early_end', async () => finishFoxMarket(mid))
        .catch((err) => console.warn('[FOX] early_end err:', err?.message || err));
    }, 700);
  }

  return {
    marketId: m.id,
    chestIndex: idx,
    seatIndex: seat.seatIndex,
    playerId,
    playerName: seat.name,
    takenCard,
    givenCard,
    allClaimed,
    toast: {
      text: `🦊 ${seat.name} แลกไพ่จากพ่อค้าจิ้งจอกแล้ว`,
      accent: '#D97706'
    }
  };
}