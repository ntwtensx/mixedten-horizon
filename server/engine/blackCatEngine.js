import { memoryStore, pushActivityLog } from '../models/db.js';
import {
  cryptoShuffle,
  isDeckSpecialEventCard,
  reinsertCardsPreservingSpecialSpacing
} from './deckShuffler.js';

export const BLACK_CAT_META = {
  type: 'black_cat',
  name: 'แมวดำตามติด',
  title: 'The Haunting Black Cat',
  colorA: '#F59E0B',
  colorB: '#4C1D95'
};

export function isBlackCatCard(card) {
  return Boolean(card && card.type === 'black_cat');
}

export function hasBlackCatInHand(hand) {
  return Array.isArray(hand) && hand.some((c) => isBlackCatCard(c));
}

function isGoldenWild(card) {
  return Boolean(
    card &&
      (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')
  );
}

function stripTransientFlags(card) {
  if (!card) return card;
  const out = {
    id: card.id,
    rank: card.rank,
    suit: card.suit
  };
  if (card.type) out.type = card.type;
  if (card.name) out.name = card.name;
  return out;
}

export function createBlackCatCards(count = 1) {
  const safeCount = Math.max(0, Math.min(2, Number(count) || 0));
  return Array.from({ length: safeCount }, (_, idx) => ({
    id: `black_cat_haunt_${idx + 1}`,
    type: 'black_cat',
    rank: 'CAT',
    suit: 'black_cat',
    name: BLACK_CAT_META.name
  }));
}

/**
 * จังหวะที่ 1: จั่วเจอแมวดำ (On Draw — กระโดดเข้ามือ)
 * 1.1 สลัดการ์ดเก่าในมือ 1 ใบคืนเข้ากองจั่ว แล้วแมวดำเข้าแทนที่ (4 เดิม + 1 แมว = 5 ใบ)
 * 1.2 ลากการ์ดปกติสุ่มจากกองจั่วติดมือมาอีก 1 ใบ (ไม่ลากการ์ดอีเวนต์ซ้อน -> รวม 6 ใบ)
 * 1.3 บังคับเข้าช่วงทิ้งการ์ดทันที (ข้ามเช็กชนะ)
 */
export function resolveBlackCatDraw(seat, blackCatCard) {
  const room = memoryStore.room;
  const hand = room.hands[seat.playerId] || [];

  // 1.1 เลือกการ์ดเก่าในมือ 1 ใบสลัดกลับเข้ากองจั่ว (เลี่ยง Wild, เกราะม่านเงา, และแมวดำ)
  let shedEligible = [];
  hand.forEach((c, idx) => {
    if (!isGoldenWild(c) && !c?.veilProtected && !isBlackCatCard(c)) {
      shedEligible.push(idx);
    }
  });
  if (shedEligible.length === 0) {
    hand.forEach((c, idx) => {
      if (!isGoldenWild(c) && !isBlackCatCard(c)) shedEligible.push(idx);
    });
  }

  let shedCard = null;
  if (shedEligible.length > 0) {
    const pickedShedIdx = cryptoShuffle(shedEligible)[0];
    [shedCard] = hand.splice(pickedShedIdx, 1);
  }

  // นำแมวดำกระโดดเข้ามือแทนที่
  const cleanCat = {
    id: blackCatCard.id,
    type: 'black_cat',
    rank: 'CAT',
    suit: 'black_cat',
    name: BLACK_CAT_META.name
  };
  hand.push(cleanCat);

  // คืนการ์ดเก่าที่ถูกสลัดกลับกองจั่วแบบรักษาช่วง Stratified Bucket
  if (shedCard) {
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [stripTransientFlags(shedCard)], {
      allowRareDouble: false
    });
  }

  // 1.2 ลากการ์ดปกติสุ่มจากกองจั่วติดมือมาอีก 1 ใบ (กันไม่ให้ลากการ์ดพิเศษซ้อน)
  let normalDeckIndices = [];
  room.deck.forEach((c, idx) => {
    if (!isDeckSpecialEventCard(c) && !isGoldenWild(c)) {
      normalDeckIndices.push(idx);
    }
  });
  // Fallback 1: ถ้าเหลือแต่ Golden Wild ในกองจั่ว
  if (normalDeckIndices.length === 0) {
    room.deck.forEach((c, idx) => {
      if (!isDeckSpecialEventCard(c)) normalDeckIndices.push(idx);
    });
  }

  let draggedCard = null;
  if (normalDeckIndices.length > 0 && hand.length < 6) {
    const dragIdx = cryptoShuffle(normalDeckIndices)[0];
    [draggedCard] = room.deck.splice(dragIdx, 1);
    if (draggedCard) hand.push(stripTransientFlags(draggedCard));
  }

  // Fallback 2: หากกองจั่วไม่มีการ์ดปกติเหลือเลย ให้ดึงการ์ดปกติจากกองทิ้ง 1 ใบเพื่อให้ครบ 6 ใบ
  if (hand.length < 6 && room.discardPile.length > 0) {
    const discardNormalIndices = [];
    room.discardPile.forEach((c, idx) => {
      if (!isDeckSpecialEventCard(c)) discardNormalIndices.push(idx);
    });
    if (discardNormalIndices.length > 0) {
      const dIdx = cryptoShuffle(discardNormalIndices)[0];
      const [pulled] = room.discardPile.splice(dIdx, 1);
      if (pulled) {
        draggedCard = stripTransientFlags(pulled);
        hand.push(draggedCard);
      }
    }
  }

  // 1.3 อัปเดตมือ + บังคับเข้าช่วงทิ้งการ์ดทันที
  room.hands[seat.playerId] = hand;
  seat.cardCount = hand.length;
  room.deckCount = room.deck.length;
  room.turnPhase = hand.length >= 6 ? 'discard' : 'draw';
  room.lastDrawSource = 'black_cat';
  room.lastDrawCard = draggedCard || cleanCat;
  room.lastDrawnCardByPlayer[seat.playerId] = {
    cardId: cleanCat.id,
    at: Date.now()
  };

  const eventId = `cat_draw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const toastText = `${seat.name} จั่วเจอแมวดำ! สลัดการ์ดคืนกอง 1 ใบ`;
  const log = pushActivityLog({ actorAvatar: '🐈‍⬛', message: toastText, type: 'magic' });

  const blackCatEventPayload = {
    id: eventId,
    phase: 'drawn',
    catCardId: cleanCat.id,
    actorPlayerId: seat.playerId,
    actorSeatIndex: seat.seatIndex,
    actorName: seat.name,
    actorAvatar: seat.avatar,
    colorA: BLACK_CAT_META.colorA,
    colorB: BLACK_CAT_META.colorB,
    at: Date.now()
  };

  const privateBlackCatPayload = {
    id: eventId,
    phase: 'drawn',
    playerId: seat.playerId,
    catCardId: cleanCat.id,
    shedCard: shedCard ? stripTransientFlags(shedCard) : null,
    draggedCard: draggedCard ? stripTransientFlags(draggedCard) : null
  };

  return {
    blackCatCard: cleanCat,
    shedCard,
    draggedCard,
    blackCatEventPayload,
    privateBlackCatPayload,
    toastText,
    log
  };
}

/**
 * จังหวะที่ 3: สลัดแมวดำทิ้ง (On Discard — ทิ้งรอยเท้าอาถรรพ์)
 * 3.1 ไม่ลงกองทิ้ง -> กระโดดสับกลับเข้ากองจั่วทันที (เว้นหัวกอง 3 ใบกันจั่วซ้ำทันที)
 * 3.2 รอยเท้าอาถรรพ์ -> สุ่มสลับการ์ดจริงในมือ 1 ใบกับใบบนสุดกองทิ้ง
 *     (หากกองทิ้งว่างเปล่า ให้สลับกับการ์ดปกติใบบนสุดของกองจั่วแทน)
 */
export function resolveBlackCatDiscard(seat, blackCatCard) {
  const room = memoryStore.room;
  const hand = room.hands[seat.playerId] || [];

  const cleanCat = {
    id: blackCatCard.id,
    type: 'black_cat',
    rank: 'CAT',
    suit: 'black_cat',
    name: BLACK_CAT_META.name
  };

  // 3.1 ส่งแมวดำกลับเข้ากองจั่ว (ไม่ลงกองทิ้ง และเว้นระยะจากหัวกอง 3 ใบ)
  room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [cleanCat], {
    allowRareDouble: false,
    keepBlackCatAwayFromTop: 3
  });

  // 3.2 หาการ์ดจริงในมือ 1 ใบสำหรับสลับรอยเท้าอาถรรพ์ (เลี่ยง Wild, เกราะม่านเงา, และแมวดำ)
  let swapEligible = [];
  hand.forEach((c, idx) => {
    if (!isGoldenWild(c) && !c?.veilProtected && !isBlackCatCard(c)) {
      swapEligible.push(idx);
    }
  });
  if (swapEligible.length === 0) {
    hand.forEach((c, idx) => {
      if (!isGoldenWild(c) && !isBlackCatCard(c)) swapEligible.push(idx);
    });
  }

  let swapSource = 'none';
  let placedOnDiscard = null;
  let receivedCard = null;
  let swappedOutCard = null;

  if (swapEligible.length > 0) {
    const swapIdx = cryptoShuffle(swapEligible)[0];
    swappedOutCard = stripTransientFlags(hand[swapIdx]);

    if (room.discardPile.length > 0) {
      // กรณีกองทิ้งมีการ์ด: สลับกับใบบนสุดกองทิ้งทันที
      const prevTopDiscard = room.discardPile.pop();
      receivedCard = stripTransientFlags(prevTopDiscard);
      hand[swapIdx] = receivedCard;

      placedOnDiscard = {
        ...swappedOutCard,
        discardedByPlayerId: seat.playerId,
        discardedBySeatIndex: seat.seatIndex
      };
      room.discardPile.push(placedOnDiscard);
      swapSource = 'discard';
    } else {
      // กรณีกองทิ้งว่างเปล่า: สลับกับการ์ดปกติใบบนสุดของกองจั่ว (deck.pop() = ท้ายอาร์เรย์)
      let topNormalIdx = -1;
      for (let i = room.deck.length - 1; i >= 0; i -= 1) {
        if (!isDeckSpecialEventCard(room.deck[i])) {
          topNormalIdx = i;
          break;
        }
      }
      if (topNormalIdx >= 0) {
        const [deckTopNormal] = room.deck.splice(topNormalIdx, 1);
        receivedCard = stripTransientFlags(deckTopNormal);
        hand[swapIdx] = receivedCard;

        room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, [swappedOutCard], {
          allowRareDouble: false,
          keepBlackCatAwayFromTop: 2
        });
        swapSource = 'deck';
      }
    }
  }

  room.hands[seat.playerId] = hand;
  seat.cardCount = hand.length;
  room.deckCount = room.deck.length;

  const eventId = `cat_disc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const toastText =
    swapSource === 'discard'
      ? `${seat.name} สลัดแมวดำคืนกอง • รอยเท้าสลับการ์ดกองทิ้ง`
      : swapSource === 'deck'
        ? `${seat.name} สลัดแมวดำคืนกอง • รอยเท้าสลับการ์ดกองจั่ว`
        : `${seat.name} สลัดแมวดำคืนกองจั่วแล้ว`;

  const log = pushActivityLog({ actorAvatar: '🐾', message: toastText, type: 'magic' });

  const blackCatEventPayload = {
    id: eventId,
    phase: 'discarded',
    catCardId: cleanCat.id,
    actorPlayerId: seat.playerId,
    actorSeatIndex: seat.seatIndex,
    actorName: seat.name,
    actorAvatar: seat.avatar,
    swapSource,
    colorA: BLACK_CAT_META.colorA,
    colorB: BLACK_CAT_META.colorB,
    at: Date.now()
  };

  const privateBlackCatPayload = {
    id: eventId,
    phase: 'discarded',
    playerId: seat.playerId,
    swapSource,
    swappedOutCard,
    receivedCard
  };

  return {
    swapSource,
    placedOnDiscard,
    swappedOutCard,
    receivedCard,
    blackCatEventPayload,
    privateBlackCatPayload,
    toastText,
    log
  };
}
