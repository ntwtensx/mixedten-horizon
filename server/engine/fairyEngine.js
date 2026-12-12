import { memoryStore, pushActivityLog } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';
import { cryptoShuffle, reinsertCardsPreservingSpecialSpacing } from './deckShuffler.js';
import {
  grantBonusRuneToPlayer,
  consumeFrostSealOnDraw,
  activateTurnDiscardCursesOnDraw
} from './runeEngine.js';
import { resetTier3OrbOnCardReceived } from './eventDirector.js';

export const BERRY_FAIRY_CATALOG = {
  hearts: {
    suit: 'hearts',
    name: 'นางฟ้าสตรอเบอร์รี่',
    title: 'Strawberry Fairy',
    fruitName: 'สตรอเบอร์รี่',
    blessingName: 'พรแห่งของขวัญ (Sweet Gift)',
    blessingDesc: 'เลือกการ์ดสตรอเบอร์รี่ 1 ใบเข้ามือ + รับรูนอักขระสุ่มฟรี 1 ชิ้นทันที',
    emoji: '\uD83C\uDF53',
    colorA: '#F43F5E',
    colorB: '#FDA4AF'
  },
  clubs: {
    suit: 'clubs',
    name: 'นางฟ้าบลูเบอร์รี่',
    title: 'Blueberry Fairy',
    fruitName: 'บลูเบอร์รี่',
    blessingName: 'พรแห่งนิมิตใส (Crystal Foresight)',
    blessingDesc: 'เลือกการ์ดบลูเบอร์รี่ 1 ใบเข้ามือ • ใบที่ไม่ได้เลือกจะวางไว้ใบบนสุดกองจั่ว (รู้คนเดียว)',
    emoji: '\uD83E\uDED0',
    colorA: '#0EA5E9',
    colorB: '#7DD3FC'
  },
  diamonds: {
    suit: 'diamonds',
    name: 'นางฟ้าราสเบอร์รี่',
    title: 'Raspberry Fairy',
    fruitName: 'ราสเบอร์รี่',
    blessingName: 'พรแห่งการแลกเปลี่ยน (Twin Exchange)',
    blessingDesc: 'เลือก 1 ใบ หรือหยิบเข้ามือทั้ง 2 ใบแล้วส่งการ์ดในมือ 1 ใบสับคืนกองจั่วแทน',
    emoji: '\uD83C\uDF47',
    colorA: '#EC4899',
    colorB: '#F9A8D4'
  },
  spades: {
    suit: 'spades',
    name: 'นางฟ้าแบล็กเบอร์รี่',
    title: 'Blackberry Fairy',
    fruitName: 'แบล็กเบอร์รี่',
    blessingName: 'พรแห่งม่านเงา (Phantom Veil)',
    blessingDesc: 'เลือกการ์ดแบล็กเบอร์รี่ 1 ใบเข้ามือ พร้อมเกราะม่านเงา 1 รอบเทิร์นกันถูกดูด/ส่อง',
    emoji: '\uD83D\uDDA4',
    colorA: '#8B5CF6',
    colorB: '#DDD6FE'
  }
};

export const BERRY_FAIRY_SUITS = ['hearts', 'clubs', 'diamonds', 'spades'];
const FAIRY_PICK_TIMEOUT_MS = 5000;

let fairyAsyncNotifier = null;
let fairyPickTimer = null;

export function registerFairyNotifier(fn) {
  fairyAsyncNotifier = fn;
}

export function clearFairyTimers() {
  if (fairyPickTimer) {
    clearTimeout(fairyPickTimer);
    fairyPickTimer = null;
  }
}

function makeFairyEventId() {
  return `fairy_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isBerryFairyCard(card) {
  return Boolean(card && card.type === 'berry_fairy');
}

export function isVeilProtectedCard(card) {
  return Boolean(card && card.veilProtected);
}

function isSpecialOrWild(card) {
  return Boolean(
    !card ||
      card.type === 'rainbow_burn' ||
      card.type === 'berry_witch' ||
      card.type === 'berry_fairy' ||
      card.type === 'black_cat' ||
      card.type === 'golden_wild' ||
      card.rank === 'WILD' ||
      card.suit === 'golden'
  );
}

function clonePlainCard(card) {
  if (!card) return null;
  const out = card.type
    ? { id: card.id, rank: card.rank, suit: card.suit, type: card.type }
    : { id: card.id, rank: card.rank, suit: card.suit };
  if (card.veilProtected) {
    out.veilProtected = true;
    out.veilTurnsLeft = card.veilTurnsLeft ?? 2;
  }
  return out;
}

function syncSeatCountsLocal() {
  const room = memoryStore.room;
  for (const s of room.seats) {
    if (!s.occupied || !s.playerId) {
      s.hasGoldenWild = false;
      continue;
    }
    const hand = room.hands[s.playerId] || [];
    s.cardCount = hand.length;
    s.hasGoldenWild = hand.some(
      (c) => c && (c.type === 'golden_wild' || c.rank === 'WILD' || c.suit === 'golden')
    );
  }
}

export function createBerryFairyCards() {
  const stamp = Date.now().toString(36);
  return BERRY_FAIRY_SUITS.map((suit) => {
    const meta = BERRY_FAIRY_CATALOG[suit];
    return {
      id: `berry_fairy_${suit}_${stamp}`,
      type: 'berry_fairy',
      rank: 'FAIRY',
      suit,
      fairyName: meta.name,
      fairyTitle: meta.title
    };
  });
}

export function resetAllFairyState() {
  clearFairyTimers();
  memoryStore.room.banishedFairies = [];
  memoryStore.room.activeFairyPick = null;
}

export function getPublicBanishedFairies() {
  const list = memoryStore.room.banishedFairies;
  return Array.isArray(list) ? list : [];
}

export function getPublicFairyPickState() {
  const pick = memoryStore.room.activeFairyPick;
  if (!pick) return null;
  return {
    id: pick.id,
    suit: pick.suit,
    fairyName: pick.fairyName,
    fairyTitle: pick.fairyTitle,
    fruitName: pick.fruitName,
    blessingName: pick.blessingName,
    colorA: pick.colorA,
    colorB: pick.colorB,
    casterSeatIndex: pick.casterSeatIndex,
    casterName: pick.casterName,
    casterAvatar: pick.casterAvatar,
    optionCount: pick.options.length,
    deadlineAt: pick.deadlineAt
  };
}

export function getPrivateFairyPickState(playerId) {
  const pick = memoryStore.room.activeFairyPick;
  if (!pick || pick.playerId !== playerId) return null;
  const hand = memoryStore.room.hands[playerId] || [];
  return {
    id: pick.id,
    suit: pick.suit,
    fairyName: pick.fairyName,
    fairyTitle: pick.fairyTitle,
    fruitName: pick.fruitName,
    blessingName: pick.blessingName,
    blessingDesc: pick.blessingDesc,
    colorA: pick.colorA,
    colorB: pick.colorB,
    options: pick.options.map(clonePlainCard),
    canTwinExchange: pick.suit === 'diamonds' && pick.options.length === 2,
    handCards: hand.map(clonePlainCard),
    deadlineAt: pick.deadlineAt,
    remainingMs: Math.max(0, pick.deadlineAt - Date.now())
  };
}

export function tickPlayerVeilOnDiscard(playerId) {
  const room = memoryStore.room;
  const topDiscard = room.discardPile?.[room.discardPile.length - 1];
  if (topDiscard && topDiscard.veilProtected) {
    delete topDiscard.veilProtected;
    delete topDiscard.veilTurnsLeft;
  }

  const hand = room.hands?.[playerId];
  if (!Array.isArray(hand)) return;
  for (const card of hand) {
    if (card && card.veilProtected) {
      card.veilTurnsLeft = (card.veilTurnsLeft ?? 1) - 1;
      if (card.veilTurnsLeft <= 0) {
        delete card.veilProtected;
        delete card.veilTurnsLeft;
      }
    }
  }
}

export async function startBerryFairyPick(casterSeat, fairyCard, { drawsFromEnd = true } = {}) {
  const room = memoryStore.room;
  if (!Array.isArray(room.banishedFairies)) {
    room.banishedFairies = [];
  }

  const targetSuit = fairyCard.suit;
  const meta = BERRY_FAIRY_CATALOG[targetSuit] || BERRY_FAIRY_CATALOG.hearts;
  const eventId = makeFairyEventId();
  const now = Date.now();

  const banishedRecord = {
    id: fairyCard.id,
    eventId,
    suit: targetSuit,
    name: meta.name,
    title: meta.title,
    fruitName: meta.fruitName,
    colorA: meta.colorA,
    colorB: meta.colorB,
    triggeredBySeatIndex: casterSeat.seatIndex,
    triggeredByName: casterSeat.name,
    triggeredByAvatar: casterSeat.avatar,
    banishedAt: now
  };
  room.banishedFairies.push(banishedRecord);

  const options = [];
  let pulledFromDiscard = 0;

  const matchingDeckIndices = [];
  room.deck.forEach((c, idx) => {
    if (!isSpecialOrWild(c) && c.suit === targetSuit) {
      matchingDeckIndices.push(idx);
    }
  });

  const pickedDeckIndices = cryptoShuffle(matchingDeckIndices)
    .slice(0, 2)
    .sort((a, b) => b - a);
  for (const idx of pickedDeckIndices) {
    const [card] = room.deck.splice(idx, 1);
    if (card) options.push(clonePlainCard(card));
  }

  if (options.length < 2) {
    const matchingDiscardIndices = [];
    room.discardPile.forEach((c, idx) => {
      if (!isSpecialOrWild(c) && c.suit === targetSuit) {
        matchingDiscardIndices.push(idx);
      }
    });
    const needed = 2 - options.length;
    const pickedDiscIndices = cryptoShuffle(matchingDiscardIndices)
      .slice(0, needed)
      .sort((a, b) => b - a);
    for (const idx of pickedDiscIndices) {
      const [card] = room.discardPile.splice(idx, 1);
      if (card) {
        options.push(clonePlainCard(card));
        pulledFromDiscard += 1;
      }
    }
  }

  if (options.length < 2) {
    const anyNormalIndices = [];
    room.deck.forEach((c, idx) => {
      if (!isSpecialOrWild(c)) anyNormalIndices.push(idx);
    });
    const needed = 2 - options.length;
    const pickedAny = cryptoShuffle(anyNormalIndices)
      .slice(0, needed)
      .sort((a, b) => b - a);
    for (const idx of pickedAny) {
      const [card] = room.deck.splice(idx, 1);
      if (card) options.push(clonePlainCard(card));
    }
  }

  if (options.length < 2) {
    const anyNormalDiscardIndices = [];
    room.discardPile.forEach((c, idx) => {
      if (!isSpecialOrWild(c)) anyNormalDiscardIndices.push(idx);
    });
    const needed = 2 - options.length;
    const pickedDiscAny = cryptoShuffle(anyNormalDiscardIndices)
      .slice(0, needed)
      .sort((a, b) => b - a);
    for (const idx of pickedDiscAny) {
      const [card] = room.discardPile.splice(idx, 1);
      if (card) {
        options.push(clonePlainCard(card));
        pulledFromDiscard += 1;
      }
    }
  }

  room.deckCount = room.deck.length;

  const deadlineAt = now + FAIRY_PICK_TIMEOUT_MS;
  room.activeFairyPick = {
    id: eventId,
    fairyCardId: fairyCard.id,
    suit: targetSuit,
    fairyName: meta.name,
    fairyTitle: meta.title,
    fruitName: meta.fruitName,
    blessingName: meta.blessingName,
    blessingDesc: meta.blessingDesc,
    colorA: meta.colorA,
    colorB: meta.colorB,
    playerId: casterSeat.playerId,
    casterSeatIndex: casterSeat.seatIndex,
    casterName: casterSeat.name,
    casterAvatar: casterSeat.avatar,
    drawsFromEnd: Boolean(drawsFromEnd),
    options,
    pulledFromDiscard,
    deadlineAt
  };

  clearFairyTimers();
  fairyPickTimer = setTimeout(() => {
    fairyPickTimer = null;
    gameActionQueue
      .enqueue('fairy:auto_pick_timeout', async () => {
        const curr = memoryStore.room.activeFairyPick;
        if (!curr || curr.id !== eventId) return;
        const resolved = await resolveFairyPick(curr.playerId, { choiceIndex: 0, autoPicked: true });
        fairyAsyncNotifier?.(resolved);
      })
      .catch((err) => console.warn('[FairyTimer] auto_pick_timeout:', err.message));
  }, FAIRY_PICK_TIMEOUT_MS);

  const openMsg = `✨ ${meta.name} มอบพรให้ ${casterSeat.name}`;
  const log = await pushActivityLog({
    type: 'system',
    actorName: meta.name,
    actorAvatar: meta.emoji,
    message: openMsg,
    accent: meta.colorA
  });

  const fairyEventPayload = {
    id: eventId,
    fairyCardId: fairyCard.id,
    suit: targetSuit,
    fairyName: meta.name,
    fairyTitle: meta.title,
    fruitName: meta.fruitName,
    blessingName: meta.blessingName,
    colorA: meta.colorA,
    colorB: meta.colorB,
    casterSeatIndex: casterSeat.seatIndex,
    casterName: casterSeat.name,
    casterAvatar: casterSeat.avatar,
    pulledFromDiscard,
    banishedRecord
  };

  return {
    fairyEventPayload,
    privateFairyPick: getPrivateFairyPickState(casterSeat.playerId),
    toastText: openMsg,
    log
  };
}

export function clearFairyPickForPlayer(playerId) {
  const room = memoryStore.room;
  const pick = room.activeFairyPick;
  if (!pick || pick.playerId !== playerId) return false;
  clearFairyTimers();
  if (Array.isArray(pick.options) && pick.options.length > 0) {
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, pick.options, {
      allowRareDouble: false,
      keepBlackCatAwayFromTop: 3
    });
    room.deckCount = room.deck.length;
  }
  room.activeFairyPick = null;
  return true;
}

export async function resolveFairyPick(
  playerId,
  { choiceIndex = 0, exchangeHandCardId = null, autoPicked = false } = {}
) {
  const room = memoryStore.room;
  const pick = room.activeFairyPick;
  if (!pick) {
    throw new Error('ไม่มีหน้าต่างเลือกพรนางฟ้าที่เปิดอยู่');
  }
  if (pick.playerId !== playerId) {
    throw new Error('สิทธิ์เลือกพรนางฟ้านี้เป็นของผู้เล่นที่จั่วพบเท่านั้น');
  }

  if (room.status !== 'playing') {
    clearFairyTimers();
    room.activeFairyPick = null;
    throw new Error('รอบเกมไม่ได้กำลังดำเนินอยู่');
  }
  const casterSeat = room.seats.find(
    (s) => s.occupied && !s.waitingNextRound && s.playerId === playerId
  );
  if (!casterSeat || !Array.isArray(room.hands[playerId])) {
    clearFairyPickForPlayer(playerId);
    throw new Error('ผู้เล่นออกจากโต๊ะไปแล้ว');
  }

  clearFairyTimers();
  room.activeFairyPick = null;

  const hand = room.hands[playerId] || [];
  const options = pick.options || [];
  const meta = BERRY_FAIRY_CATALOG[pick.suit] || BERRY_FAIRY_CATALOG.hearts;
  const now = Date.now();

  let chosenCards = [];
  let unpickedCard = null;
  let returnedHandCard = null;
  let bonusRune = null;
  let foresightTopCard = null;
  let veiledCardId = null;

  const wantsTwinExchange =
    pick.suit === 'diamonds' &&
    Boolean(exchangeHandCardId) &&
    options.length === 2;

  if (wantsTwinExchange) {
    const handIdx = hand.findIndex((c) => c.id === exchangeHandCardId && !isSpecialOrWild(c));
    if (handIdx >= 0) {
      const [removed] = hand.splice(handIdx, 1);
      returnedHandCard = clonePlainCard(removed);
      hand.push(options[0], options[1]);
      chosenCards = [options[0], options[1]];
      delete returnedHandCard.veilProtected;
      delete returnedHandCard.veilTurnsLeft;
      room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [returnedHandCard]);
    } else {
      const picked = options[0];
      unpickedCard = options[1] || null;
      if (picked) {
        hand.push(picked);
        chosenCards = [picked];
      }
      if (unpickedCard) {
        room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [unpickedCard]);
      }
    }
  } else {
    const safeIdx = Number(choiceIndex) === 1 && options[1] ? 1 : 0;
    const picked = options[safeIdx] || options[0] || null;
    unpickedCard = options.find((_, i) => i !== safeIdx) || null;

    if (picked) {
      if (pick.suit === 'spades') {
        picked.veilProtected = true;
        picked.veilTurnsLeft = 2;
        veiledCardId = picked.id;
      }
      hand.push(picked);
      chosenCards = [picked];
    }

    if (unpickedCard) {
      if (pick.suit === 'clubs') {
        if (pick.drawsFromEnd) {
          room.deck.push(unpickedCard);
        } else {
          room.deck.unshift(unpickedCard);
        }
        foresightTopCard = clonePlainCard(unpickedCard);
      } else {
        room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [unpickedCard]);
      }
    }

    if (pick.suit === 'hearts') {
      bonusRune = grantBonusRuneToPlayer(playerId);
    }
  }

  if (chosenCards.length > 0) {
    room.lastDrawnCardByPlayer[playerId] = {
      cardId: chosenCards[chosenCards.length - 1].id,
      at: now
    };
  }

  room.hands[playerId] = hand;
  room.deckCount = room.deck.length;
  room.turnPhase = hand.length >= 6 ? 'discard' : 'draw';
  syncSeatCountsLocal();

  resetTier3OrbOnCardReceived();
  room.lastDrawSource = 'fairy';
  room.lastDrawCard = chosenCards[chosenCards.length - 1] || null;
  const runeFxList = [];
  const frostBreak = consumeFrostSealOnDraw();
  if (frostBreak?.fx) runeFxList.push(frostBreak.fx);
  const curseRes = activateTurnDiscardCursesOnDraw(casterSeat);
  if (curseRes?.runeFxList?.length) runeFxList.push(...curseRes.runeFxList);

  let toastText = `✨ ${meta.name}`;
  if (returnedHandCard) {
    toastText = `✨ พรแลกเปลี่ยน`;
  } else if (pick.suit === 'hearts' && bonusRune) {
    toastText = `✨ ${meta.name}`;
  } else if (pick.suit === 'clubs' && foresightTopCard) {
    toastText = `✨ พรนิมิตใส`;
  } else if (pick.suit === 'spades' && veiledCardId) {
    toastText = `✨ พรเกราะม่านเงา`;
  }
  if (autoPicked) {
    toastText = `✨ ${meta.name}`;
  }

  await pushActivityLog({
    type: 'system',
    actorName: meta.name,
    actorAvatar: meta.emoji,
    message: toastText,
    accent: meta.colorA
  });

  const privateResolution = {
    id: pick.id,
    playerId,
    suit: pick.suit,
    fairyName: meta.name,
    blessingName: meta.blessingName,
    chosenCards: chosenCards.map(clonePlainCard),
    returnedHandCard,
    bonusRune,
    foresightTopCard,
    veiledCardId,
    autoPicked
  };

  return {
    toast: { text: toastText, accent: meta.colorA },
    syncHands: true,
    syncRunes: true,
    runeFxList,
    privateResolution,
    publicResolution: {
      id: pick.id,
      suit: pick.suit,
      fairyName: meta.name,
      casterSeatIndex: pick.casterSeatIndex,
      casterName: pick.casterName,
      usedTwinExchange: Boolean(returnedHandCard),
      grantedVeil: Boolean(veiledCardId),
      grantedBonusRune: Boolean(bonusRune),
      placedOnTop: Boolean(foresightTopCard)
    }
  };
}
