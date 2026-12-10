import { randomInt } from 'node:crypto';

export function isDeckSpecialEventCard(card) {
  return Boolean(
    card &&
      (card.type === 'rainbow_burn' ||
        card.type === 'berry_witch' ||
        card.type === 'berry_fairy' ||
        card.type === 'black_cat')
  );
}

export function cryptoShuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function breakNormalClumps(cards, maxSuitRun = 2, maxRankRun = 2) {
  const arr = cryptoShuffle(cards);
  if (arr.length < 4) return arr;

  for (let pass = 0; pass < 3; pass += 1) {
    for (let i = 2; i < arr.length; i += 1) {
      const sameSuitRun =
        maxSuitRun >= 2 &&
        arr[i]?.suit &&
        arr[i].suit === arr[i - 1]?.suit &&
        arr[i].suit === arr[i - 2]?.suit;
      const sameRankRun =
        maxRankRun >= 2 &&
        arr[i]?.rank &&
        arr[i].rank === arr[i - 1]?.rank &&
        arr[i].rank === arr[i - 2]?.rank;

      if (sameSuitRun || sameRankRun) {
        const swapIdx = randomInt(0, arr.length);
        [arr[i], arr[swapIdx]] = [arr[swapIdx], arr[i]];
      }
    }
  }
  return arr;
}

export function distributeSpecialCardsEvenly(
  normalDeck,
  specialCards,
  { allowRareDouble = false } = {}
) {
  const base = breakNormalClumps(normalDeck);
  const specials = cryptoShuffle(specialCards);
  if (specials.length === 0) return base;

  const bucketCount = specials.length;
  const result = [];
  let cursor = 0;

  for (let b = 0; b < bucketCount; b += 1) {
    const remainingNormal = base.length - cursor;
    const remainingBuckets = bucketCount - b;
    const size = Math.round(remainingNormal / remainingBuckets);
    const chunk = base.slice(cursor, cursor + size);
    cursor += size;

    const prevWasSpecial =
      result.length > 0 && Boolean(result[result.length - 1]?.__isSpecialBucketCard);
    const prevTwoSpecial =
      result.length >= 2 &&
      Boolean(result[result.length - 1]?.__isSpecialBucketCard) &&
      Boolean(result[result.length - 2]?.__isSpecialBucketCard);

    const minPos =
      (!allowRareDouble && prevWasSpecial) || prevTwoSpecial
        ? Math.min(1, chunk.length)
        : 0;
    const span = Math.max(1, chunk.length - minPos + 1);
    const insertPos = minPos + randomInt(0, span);

    chunk.splice(insertPos, 0, { ...specials[b], __isSpecialBucketCard: true });
    result.push(...chunk);
  }

  return result.map(({ __isSpecialBucketCard, ...card }) => card);
}

/**
 * คืนการ์ดกลับเข้ากองจั่วและสับใหม่โดยยังคงช่วง Stratified Bucket ของการ์ดพิเศษที่เหลือไว้
 * - ล้างธง veilProtected ออกจากการ์ดที่ถูกส่งคืนเข้ากอง
 * - รองรับ keepBlackCatAwayFromTop เพื่อกันแมวดำโผล่หัวกองทันที (deck.pop() จั่วจากท้ายอาร์เรย์)
 */
export function reinsertCardsPreservingSpecialSpacing(
  currentDeck,
  cardsToAdd = [],
  { allowRareDouble = false, keepBlackCatAwayFromTop = 0 } = {}
) {
  const normals = [];
  const specials = [];

  for (const raw of [...(currentDeck || []), ...(cardsToAdd || [])]) {
    if (!raw) continue;
    const card = raw.veilProtected
      ? { ...raw, veilProtected: undefined, veilTurnsLeft: undefined }
      : raw;
    if (card.veilProtected === undefined) {
      delete card.veilProtected;
      delete card.veilTurnsLeft;
    }
    if (isDeckSpecialEventCard(card)) {
      specials.push(card);
    } else {
      normals.push(card);
    }
  }

  const distributed = distributeSpecialCardsEvenly(normals, specials, { allowRareDouble });

  // deck.pop() ดึงจากท้ายอาร์เรย์ -> ถ้าแมวดำอยู่ใกล้ท้ายอาร์เรย์เกินไป ให้สลับลงลึกกว่านั้น
  if (keepBlackCatAwayFromTop > 0 && distributed.length > keepBlackCatAwayFromTop + 2) {
    const safeTopLimit = distributed.length - keepBlackCatAwayFromTop;
    const catIdx = distributed.findIndex((c) => c?.type === 'black_cat');
    if (catIdx >= safeTopLimit) {
      const candidateSlots = [];
      for (let i = 0; i < safeTopLimit; i += 1) {
        if (isDeckSpecialEventCard(distributed[i])) continue;
        const leftSpec = i > 0 && isDeckSpecialEventCard(distributed[i - 1]);
        const rightSpec = i + 1 < distributed.length && isDeckSpecialEventCard(distributed[i + 1]);
        if (!leftSpec && !rightSpec) {
          candidateSlots.push(i);
        }
      }
      const fallbackSlots = [];
      if (candidateSlots.length === 0) {
        for (let i = 0; i < safeTopLimit; i += 1) {
          if (!isDeckSpecialEventCard(distributed[i])) fallbackSlots.push(i);
        }
      }
      const pool = candidateSlots.length > 0 ? candidateSlots : fallbackSlots;
      if (pool.length > 0) {
        const swapIdx = pool[randomInt(0, pool.length)];
        [distributed[catIdx], distributed[swapIdx]] = [distributed[swapIdx], distributed[catIdx]];
      }
    }
  }

  return distributed;
}
