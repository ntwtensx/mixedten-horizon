import { randomInt } from 'node:crypto';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';
import { reinsertCardsPreservingSpecialSpacing, isDeckSpecialEventCard } from './deckShuffler.js';
import { isValidMixedTenPair } from '../config/gameConfig.js';

const FOX_MARKET_DURATION_MS = 4200;
const FOX_MARKET_COOLDOWN_TURNS = 4;
const FOX_MARKET_TRIGGER_CHANCE = 0.24;

let foxTimer = null;
let onFoxSyncHandler = null;

export function registerFoxMarketHandlers({ onSync } = {}) {
  onFoxSyncHandler = typeof onSync === 'function' ? onSync : null;
}

function clearFoxTimer() {
  if (foxTimer) {
    clearTimeout(foxTimer);
    foxTimer = null;
  }
}

export function resetFoxMarketState() {
  clearFoxTimer();
  const room = memoryStore.room;
  room.activeFoxMarket = null;
  room.foxMarketCooldownTurns = 2;
}

export function getPublicFoxMarketState() {
  const m = memoryStore.room.activeFoxMarket;
  if (!m) return null;
  const now = Date.now();
  return {
    id: m.id,
    startedAt: m.startedAt,
    deadlineAt: m.deadlineAt,
    remainingMs: Math.max(0, m.deadlineAt - now),
    chests: m.chests.map((ch) => ({
      index: ch.index,
      card: ch.card ? { id: ch.card.id, rank: ch.card.rank, suit: ch.card.suit } : null,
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

async function finishFoxMarket(marketId) {
  clearFoxTimer();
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
  room.foxMarketCooldownTurns = FOX_MARKET_COOLDOWN_TURNS;

  if (onFoxSyncHandler) {
    await onFoxSyncHandler({
      toast: { text: '🦊 พ่อค้าจิ้งจอกปิดแผงแล้ว! ลุยเทิร์นต่อได้เลย', accent: '#D97706' }
    });
  }
  return true;
}

export function maybeTriggerFoxMarket() {
  const room = memoryStore.room;
  if (room.status !== 'playing') return null;
  if (room.duel || room.activeRuneEvent || room.activeFairyPick || room.activeFoxMarket) return null;

  if ((room.foxMarketCooldownTurns || 0) > 0) {
    room.foxMarketCooldownTurns -= 1;
    return null;
  }

  const activeSeats = room.seats.filter((s) => s.occupied && !s.waitingNextRound);
  if (activeSeats.length < 2) return null;

  // เลือกการ์ดปกติจากกองจั่วจำนวนเท่ากับจำนวนผู้เล่นบนโต๊ะ
  const normalDeckIndices = [];
  for (let i = 0; i < room.deck.length; i += 1) {
    const c = room.deck[i];
    if (c && !isDeckSpecialEventCard(c) && !isSpecialOrProtectedCard(c)) {
      normalDeckIndices.push(i);
    }
  }
  if (normalDeckIndices.length < activeSeats.length + 2) return null;

  if (Math.random() > FOX_MARKET_TRIGGER_CHANCE) return null;

  const pickedCards = [];
  const chosenIndices = new Set();
  while (pickedCards.length < activeSeats.length && chosenIndices.size < normalDeckIndices.length) {
    const pickPos = normalDeckIndices[randomInt(0, normalDeckIndices.length)];
    if (chosenIndices.has(pickPos)) continue;
    chosenIndices.add(pickPos);
    pickedCards.push(room.deck[pickPos]);
  }

  // ถอดการ์ดที่สุ่มได้ออกจากกองจั่วชั่วคราว
  room.deck = room.deck.filter((_, idx) => !chosenIndices.has(idx));
  room.deckCount = room.deck.length;

  const now = Date.now();
  const marketId = `fox_${now}_${Math.random().toString(36).slice(2, 6)}`;
  const market = {
    id: marketId,
    startedAt: now,
    deadlineAt: now + FOX_MARKET_DURATION_MS,
    participantIds: activeSeats.map((s) => s.playerId),
    claimedPlayerIds: [],
    paymentCards: [],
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
  pushActivityLog({
    type: 'system',
    actorName: 'พ่อค้าจิ้งจอก',
    actorAvatar: '🦊',
    message: `🦊 พ่อค้าจิ้งจอกเปิดแผง ${market.chests.length} กล่อง! แย่งแตะการ์ดใน 4 วิ!`,
    accent: '#D97706'
  });

  clearFoxTimer();
  foxTimer = setTimeout(() => {
    gameActionQueue
      .enqueue('fox:timeout', async () => finishFoxMarket(marketId))
      .catch((err) => console.warn('[FOX] timeout err:', err?.message || err));
  }, FOX_MARKET_DURATION_MS + 120);

  return getPublicFoxMarketState();
}

export function removePlayerFromFoxMarket(playerId) {
  const m = memoryStore.room.activeFoxMarket;
  if (!m) return;
  m.participantIds = (m.participantIds || []).filter((pid) => pid !== playerId);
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
  const payIdx = pickTradePaymentCardIndex(hand);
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
    clearFoxTimer();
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
      text: `🦊 ${seat.name} คว้ากล่องพ่อค้าจิ้งจอก #${idx + 1} ไปครอง!`,
      accent: '#D97706'
    }
  };
}
