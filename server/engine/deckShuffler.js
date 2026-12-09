import { randomInt } from 'node:crypto';

export function isDeckSpecialEventCard(card) {
  return Boolean(
    card &&
      (card.type === 'rainbow_burn' ||
        card.type === 'berry_witch' ||
        card.type === 'berry_fairy')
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
 * คืนไพ่กลับเข้ากองจั่วและสับใหม่โดยยังคงช่วง Stratified Bucket ของการ์ดพิเศษที่เหลือไว้
 * พร้อมล้างธง veilProtected ออกจากไพ่ที่ถูกส่งคืนเข้ากอง
 */
export function reinsertCardsPreservingSpecialSpacing(
  currentDeck,
  cardsToAdd = [],
  { allowRareDouble = false } = {}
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

  return distributeSpecialCardsEvenly(normals, specials, { allowRareDouble });
}
