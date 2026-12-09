import { memoryStore, pushActivityLog } from '../models/db.js';
import { reinsertCardsPreservingSpecialSpacing } from './deckShuffler.js';

export const BERRY_WITCH_CATALOG = {
  hearts: {
    suit: 'hearts',
    name: 'แม่มดสตรอว์เบอร์รี',
    title: 'Strawberry Witch',
    fruitName: 'สตรอว์เบอร์รี',
    emoji: '🍓',
    colorA: '#E55362',
    colorB: '#FF9AA8',
    accentDark: '#7F1D2C'
  },
  clubs: {
    suit: 'clubs',
    name: 'แม่มดบลูเบอร์รี',
    title: 'Blueberry Witch',
    fruitName: 'บลูเบอร์รี',
    emoji: '🫐',
    colorA: '#3B7FB8',
    colorB: '#7FD1FF',
    accentDark: '#1E3A5F'
  },
  diamonds: {
    suit: 'diamonds',
    name: 'แม่มดราสป์เบอร์รี',
    title: 'Raspberry Witch',
    fruitName: 'ราสป์เบอร์รี',
    emoji: '🍇',
    colorA: '#D9548B',
    colorB: '#FF94C6',
    accentDark: '#701A4B'
  },
  spades: {
    suit: 'spades',
    name: 'แม่มดแบล็กเบอร์รี',
    title: 'Blackberry Witch',
    fruitName: 'แบล็กเบอร์รี',
    emoji: '🖤',
    colorA: '#6A4FA3',
    colorB: '#C5A6FF',
    accentDark: '#2E1A5C'
  }
};

export const BERRY_WITCH_SUITS = ['hearts', 'clubs', 'diamonds', 'spades'];

function shuffleLocal(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeWitchEventId() {
  return `witch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isBerryWitchCard(card) {
  return Boolean(card && card.type === 'berry_witch');
}

export function isSpecialEventCard(card) {
  return Boolean(
    card &&
      (card.type === 'rainbow_burn' ||
        card.type === 'berry_witch' ||
        card.type === 'berry_fairy')
  );
}

function isGoldenWild(card) {
  return Boolean(
    card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')
  );
}

function clonePlainCard(card) {
  if (!card) return null;
  return card.type
    ? { id: card.id, rank: card.rank, suit: card.suit, type: card.type }
    : { id: card.id, rank: card.rank, suit: card.suit };
}

function syncSeatGoldenFlagsLocal() {
  const room = memoryStore.room;
  for (const s of room.seats) {
    if (!s.occupied || !s.playerId) {
      s.hasGoldenWild = false;
      continue;
    }
    const hand = room.hands[s.playerId] || [];
    s.hasGoldenWild = hand.some((c) => isGoldenWild(c));
    s.cardCount = hand.length;
  }
}

export function createBerryWitchCards() {
  const stamp = Date.now().toString(36);
  return BERRY_WITCH_SUITS.map((suit) => {
    const meta = BERRY_WITCH_CATALOG[suit];
    return {
      id: `berry_witch_${suit}_${stamp}`,
      type: 'berry_witch',
      rank: 'WITCH',
      suit,
      witchName: meta.name,
      witchTitle: meta.title
    };
  });
}

export function insertWitchesIntoPlayableDeck(deck, witchCards, drawsFromEnd = true) {
  const result = [...deck];
  const shuffledWitches = shuffleLocal(witchCards);
  const bands = [
    [1, 4],
    [5, 10],
    [11, 17],
    [18, 24]
  ];

  for (let i = shuffledWitches.length - 1; i >= 0; i -= 1) {
    const [minOff, maxOff] = bands[i] || [2, Math.max(3, result.length)];
    const clampedMin = Math.min(minOff, result.length);
    const clampedMax = Math.min(maxOff, result.length);
    const offsetFromTop =
      clampedMin + Math.floor(Math.random() * (Math.max(0, clampedMax - clampedMin) + 1));

    const insertIdx = drawsFromEnd
      ? Math.max(0, result.length - offsetFromTop)
      : Math.min(result.length, offsetFromTop);

    result.splice(insertIdx, 0, shuffledWitches[i]);
  }

  return result;
}

export function resetBanishedWitches() {
  memoryStore.room.banishedWitches = [];
}

export function getPublicBanishedWitches() {
  const list = memoryStore.room.banishedWitches;
  return Array.isArray(list) ? list : [];
}

export async function resolveBerryWitchDraw(casterSeat, witchCard) {
  const room = memoryStore.room;
  if (!Array.isArray(room.banishedWitches)) {
    room.banishedWitches = [];
  }

  const targetSuit = witchCard.suit;
  const meta = BERRY_WITCH_CATALOG[targetSuit] || BERRY_WITCH_CATALOG.hearts;
  const eventId = makeWitchEventId();
  const now = Date.now();

  const banishedRecord = {
    id: witchCard.id,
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
  room.banishedWitches.push(banishedRecord);

  const casterHand = room.hands[casterSeat.playerId] || [];
  const replaceIndices = [];
  casterHand.forEach((card, idx) => {
    if (card.suit !== targetSuit && !isGoldenWild(card) && !card.veilProtected) {
      replaceIndices.push(idx);
    }
  });

  const needCount = replaceIndices.length;
  const oldCasterCards = [];
  const newCasterCards = [];
  const stolenFromSeats = [];
  let pulledFromDeck = 0;
  let pulledFromDiscard = 0;

  if (needCount > 0) {
    const targetPool = [];
    const remainingDeck = [];
    for (const c of room.deck) {
      if (!isSpecialEventCard(c) && !isGoldenWild(c) && c.suit === targetSuit) {
        targetPool.push(clonePlainCard(c));
        pulledFromDeck += 1;
      } else {
        remainingDeck.push(c);
      }
    }
    room.deck = remainingDeck;

    const remainingDiscard = [];
    for (const c of room.discardPile) {
      if (!isSpecialEventCard(c) && !isGoldenWild(c) && c.suit === targetSuit) {
        targetPool.push(clonePlainCard(c));
        pulledFromDiscard += 1;
      } else {
        remainingDiscard.push(c);
      }
    }
    room.discardPile = remainingDiscard;

    const stolenSlots = [];
    if (targetPool.length < needCount) {
      const deficit = needCount - targetPool.length;
      const opponentCandidates = [];

      for (const s of room.seats) {
        if (!s.occupied || s.waitingNextRound || !s.playerId || s.playerId === casterSeat.playerId) {
          continue;
        }
        const oppHand = room.hands[s.playerId] || [];
        oppHand.forEach((card, hIdx) => {
          if (!isSpecialEventCard(card) && !isGoldenWild(card) && !card.veilProtected && card.suit === targetSuit) {
            opponentCandidates.push({
              seat: s,
              playerId: s.playerId,
              handIdx: hIdx,
              card
            });
          }
        });
      }

      const chosenStolen = shuffleLocal(opponentCandidates).slice(0, deficit);
      for (const item of chosenStolen) {
        targetPool.push(clonePlainCard(item.card));
        stolenSlots.push({
          seat: item.seat,
          playerId: item.playerId,
          handIdx: item.handIdx,
          stolenCard: clonePlainCard(item.card),
          replacementCard: null
        });
      }
    }

    const shuffledTargets = shuffleLocal(targetPool);
    const swapCount = Math.min(needCount, shuffledTargets.length);

    for (let i = 0; i < swapCount; i += 1) {
      const handIdx = replaceIndices[i];
      const oldCard = clonePlainCard(casterHand[handIdx]);
      const newCard = shuffledTargets[i];
      oldCasterCards.push(oldCard);
      newCasterCards.push(newCard);
      casterHand[handIdx] = newCard;
    }

    for (const oldC of oldCasterCards) {
      room.deck.push(oldC);
    }
    for (let i = swapCount; i < shuffledTargets.length; i += 1) {
      room.deck.push(shuffledTargets[i]);
    }
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, []);

    const stolenSummaryByPlayer = new Map();
    for (const slot of stolenSlots) {
      let pickIdx = -1;
      for (let i = room.deck.length - 1; i >= 0; i -= 1) {
        if (!isSpecialEventCard(room.deck[i])) {
          pickIdx = i;
          break;
        }
      }
      const [replacement] =
        pickIdx >= 0 ? room.deck.splice(pickIdx, 1) : [slot.stolenCard];

      const oppHand = room.hands[slot.playerId];
      if (oppHand && slot.handIdx < oppHand.length) {
        oppHand[slot.handIdx] = replacement;
      }
      slot.replacementCard = clonePlainCard(replacement);
      room.lastDrawnCardByPlayer[slot.playerId] = {
        cardId: replacement.id,
        at: now
      };

      if (!stolenSummaryByPlayer.has(slot.playerId)) {
        stolenSummaryByPlayer.set(slot.playerId, {
          playerId: slot.playerId,
          seatIndex: slot.seat.seatIndex,
          name: slot.seat.name,
          avatar: slot.seat.avatar,
          stolenCards: [],
          replacementCards: []
        });
      }
      const rec = stolenSummaryByPlayer.get(slot.playerId);
      rec.stolenCards.push(slot.stolenCard);
      rec.replacementCards.push(slot.replacementCard);
    }

    for (const rec of stolenSummaryByPlayer.values()) {
      stolenFromSeats.push(rec);
    }

    if (newCasterCards.length > 0) {
      room.lastDrawnCardByPlayer[casterSeat.playerId] = {
        cardId: newCasterCards[newCasterCards.length - 1].id,
        at: now
      };
    }
  }

  room.deckCount = room.deck.length;
  syncSeatGoldenFlagsLocal();

  const stolenTotal = stolenFromSeats.reduce((sum, s) => sum + s.stolenCards.length, 0);
  const publicVictims = stolenFromSeats.map((s) => ({
    seatIndex: s.seatIndex,
    name: s.name,
    avatar: s.avatar,
    count: s.stolenCards.length
  }));

  let toastText = '';
  if (needCount === 0) {
    toastText = `${meta.name} ปรากฏกาย! มือของ ${casterSeat.name} มี${meta.fruitName}ครบทุกใบอยู่แล้ว • จั่วไพ่ต่อได้เลย!`;
  } else if (stolenTotal > 0) {
    const victimNames = publicVictims.map((v) => `${v.name} (${v.count})`).join(', ');
    toastText = `${meta.name} เสกมือ ${casterSeat.name} เป็น${meta.fruitName}ทั้ง 5 ใบ! (ดูดจาก ${victimNames} และคืนไพ่ใหม่ให้แล้ว)`;
  } else {
    toastText = `${meta.name} เสกไพ่ ${oldCasterCards.length} ใบในมือ ${casterSeat.name} ให้กลายเป็น${meta.fruitName}ทั้งหมด! • จั่วไพ่ต่อได้เลย`;
  }

  const log = await pushActivityLog({
    type: 'system',
    actorName: meta.name,
    actorAvatar: meta.emoji,
    message: toastText,
    accent: meta.colorA
  });

  const witchEventPayload = {
    id: eventId,
    witchCardId: witchCard.id,
    suit: targetSuit,
    witchName: meta.name,
    witchTitle: meta.title,
    fruitName: meta.fruitName,
    colorA: meta.colorA,
    colorB: meta.colorB,
    casterSeatIndex: casterSeat.seatIndex,
    casterName: casterSeat.name,
    casterAvatar: casterSeat.avatar,
    transformedCount: oldCasterCards.length,
    pulledFromDeck,
    pulledFromDiscard,
    stolenTotal,
    victims: publicVictims,
    banishedRecord
  };

  const privateWitchPayloads = [
    {
      id: eventId,
      role: 'caster',
      playerId: casterSeat.playerId,
      suit: targetSuit,
      witchName: meta.name,
      witchTitle: meta.title,
      fruitName: meta.fruitName,
      colorA: meta.colorA,
      colorB: meta.colorB,
      casterName: casterSeat.name,
      casterAvatar: casterSeat.avatar,
      oldCards: oldCasterCards,
      newCards: newCasterCards,
      pulledFromDeck,
      pulledFromDiscard,
      victims: publicVictims
    },
    ...stolenFromSeats.map((v) => ({
      id: eventId,
      role: 'victim',
      playerId: v.playerId,
      suit: targetSuit,
      witchName: meta.name,
      witchTitle: meta.title,
      fruitName: meta.fruitName,
      colorA: meta.colorA,
      colorB: meta.colorB,
      casterName: casterSeat.name,
      casterAvatar: casterSeat.avatar,
      oldCards: v.stolenCards,
      newCards: v.replacementCards,
      pulledFromDeck,
      pulledFromDiscard,
      victims: publicVictims
    }))
  ];

  return {
    witchEventPayload,
    privateWitchPayloads,
    toastText,
    log
  };
}
