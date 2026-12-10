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

function isGoldenWild(card) {
  return Boolean(
    card &&
      (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')
  );
}

export function cryptoShuffle(list) {
  const arr = [...(list || [])];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * สับการ์ดแบบละเอียดหลายชั้น (Crypto Fisher-Yates -> Riffle Interleave -> Cut -> Fisher-Yates)
 */
export function deepCryptoShuffle(list, rounds = 3) {
  let arr = [...(list || [])];
  if (arr.length <= 1) return arr;

  const safeRounds = Math.max(1, Math.min(6, Number(rounds) || 3));
  for (let r = 0; r < safeRounds; r += 1) {
    // 1) Fisher-Yates
    arr = cryptoShuffle(arr);

    // 2) Riffle shuffle (แบ่งกองแถวกึ่งกลางแล้วกรีดสลับทีละ 1-2 ใบ)
    if (arr.length >= 6) {
      const mid = Math.floor(arr.length / 2);
      const jitter = Math.min(3, Math.floor(arr.length / 6));
      const split = Math.max(1, Math.min(arr.length - 1, mid + randomInt(-jitter, jitter + 1)));
      const left = arr.slice(0, split);
      const right = arr.slice(split);
      const riffled = [];
      let li = 0;
      let ri = 0;

      while (li < left.length || ri < right.length) {
        const takeLeft =
          ri >= right.length
            ? true
            : li >= left.length
              ? false
              : randomInt(0, left.length - li + (right.length - ri)) < left.length - li;
        const burst = randomInt(1, 3);
        if (takeLeft) {
          for (let k = 0; k < burst && li < left.length; k += 1) {
            riffled.push(left[li]);
            li += 1;
          }
        } else {
          for (let k = 0; k < burst && ri < right.length; k += 1) {
            riffled.push(right[ri]);
            ri += 1;
          }
        }
      }
      arr = riffled;

      // 3) Random Cut
      const cutAt = randomInt(1, arr.length);
      arr = [...arr.slice(cutAt), ...arr.slice(0, cutAt)];
    }
  }

  return cryptoShuffle(arr);
}

/**
 * คำนวณคะแนนการเกาะกลุ่มรอบตำแหน่ง idx (ยิ่งต่ำยิ่งแตกกระจายดี)
 */
function localClumpPenalty(arr, idx) {
  const curr = arr[idx];
  if (!curr) return 0;
  let score = 0;

  const prev = idx > 0 ? arr[idx - 1] : null;
  const prev2 = idx > 1 ? arr[idx - 2] : null;
  const next = idx + 1 < arr.length ? arr[idx + 1] : null;
  const next2 = idx + 2 < arr.length ? arr[idx + 2] : null;

  // โทษหนักเมื่อเลขซ้ำติดกัน (เช่น 7-7, K-K)
  if (curr.rank && prev?.rank === curr.rank) score += 10;
  if (curr.rank && next?.rank === curr.rank) score += 10;

  // โทษหนักเมื่อผลไม้ชนิดเดียวกันติดกัน 3 ใบ
  if (curr.suit) {
    if (prev?.suit === curr.suit && prev2?.suit === curr.suit) score += 12;
    if (prev?.suit === curr.suit && next?.suit === curr.suit) score += 12;
    if (next?.suit === curr.suit && next2?.suit === curr.suit) score += 12;

    // โทษเบาเมื่อผลไม้ชนิดเดียวกันติดกัน 2 ใบ เพื่อช่วยกระจายสีให้สลับตาขึ้น
    if (prev?.suit === curr.suit) score += 2;
    if (next?.suit === curr.suit) score += 2;
  }

  return score;
}

/**
 * สับการ์ดปกติให้แตกกระจาย ลดเลขซ้ำติดกันและผลไม้ชนิดเดียวกันเรียงติดกัน
 */
export function breakNormalClumps(cards, maxSuitRun = 2, maxRankRun = 1) {
  const arr = deepCryptoShuffle(cards, 3);
  if (arr.length < 4) return arr;

  const sampleSize = Math.min(14, arr.length);

  for (let pass = 0; pass < 6; pass += 1) {
    let improved = false;

    for (let i = 1; i < arr.length; i += 1) {
      const sameRankAdjacent =
        maxRankRun <= 1
          ? Boolean(arr[i]?.rank && arr[i].rank === arr[i - 1]?.rank)
          : Boolean(
              i >= 2 &&
                arr[i]?.rank &&
                arr[i].rank === arr[i - 1]?.rank &&
                arr[i].rank === arr[i - 2]?.rank
            );

      const sameSuitRun =
        maxSuitRun >= 2 &&
        i >= 2 &&
        Boolean(
          arr[i]?.suit &&
            arr[i].suit === arr[i - 1]?.suit &&
            arr[i].suit === arr[i - 2]?.suit
        );

      // แตกคู่ผลไม้ชนิดเดียวกันติดกันบางส่วนเพื่อเพิ่มความกระจาย (55%)
      const softSuitPair =
        pass < 2 &&
        Boolean(arr[i]?.suit && arr[i].suit === arr[i - 1]?.suit) &&
        randomInt(0, 100) < 55;

      if (!sameRankAdjacent && !sameSuitRun && !softSuitPair) continue;

      const beforeLocal = localClumpPenalty(arr, i);
      let bestSwap = -1;
      let bestGain = 0;

      for (let s = 0; s < sampleSize; s += 1) {
        const cand = randomInt(0, arr.length);
        if (cand === i || Math.abs(cand - i) <= 1) continue;

        const beforeCand = localClumpPenalty(arr, cand);
        [arr[i], arr[cand]] = [arr[cand], arr[i]];
        const afterTotal = localClumpPenalty(arr, i) + localClumpPenalty(arr, cand);
        [arr[i], arr[cand]] = [arr[cand], arr[i]];

        const gain = beforeLocal + beforeCand - afterTotal;
        if (gain > bestGain) {
          bestGain = gain;
          bestSwap = cand;
        }
      }

      if (bestSwap >= 0) {
        [arr[i], arr[bestSwap]] = [arr[bestSwap], arr[i]];
        improved = true;
      }
    }

    if (!improved) break;
  }

  return arr;
}

/**
 * จัดลำดับการ์ดพิเศษแบบสุ่ม โดยไม่ให้การ์ดพิเศษชนิดเดียวกัน (เช่น แม่มด-แม่มด / เพลิง-เพลิง) ออกต่อกัน
 */
export function interleaveSpecialCardTypes(specialCards = []) {
  if (!Array.isArray(specialCards) || specialCards.length <= 1) {
    return [...(specialCards || [])];
  }

  const byType = new Map();
  for (const card of deepCryptoShuffle(specialCards, 2)) {
    const key = card?.type || 'special';
    if (!byType.has(key)) byType.set(key, []);
    byType.get(key).push(card);
  }

  const ordered = [];
  let lastType = null;
  let remaining = specialCards.length;

  while (remaining > 0) {
    const eligible = [];
    for (const [type, list] of byType.entries()) {
      if (list.length > 0 && type !== lastType) {
        eligible.push([type, list]);
      }
    }

    let pool = eligible;
    if (pool.length === 0) {
      // Fallback เฉพาะกรณีเหลือกองเดียวในรอบกลางเกม
      pool = [...byType.entries()].filter(([, list]) => list.length > 0);
    }

    // ถ้ามีชนิดใดเหลือจำนวนเกินครึ่งของที่เหลือ ต้องเลือกออกก่อนทันทีเพื่อกันไปชนกันท้ายกอง
    const mustThreshold = Math.ceil((remaining - 1) / 2);
    const urgent = pool.filter(([, list]) => list.length > mustThreshold);
    const pickPool = urgent.length > 0 ? urgent : pool;

    const totalWeight = pickPool.reduce((sum, [, list]) => sum + list.length, 0);
    let ticket = randomInt(0, totalWeight);
    let chosen = pickPool[0];
    for (const entry of pickPool) {
      ticket -= entry[1].length;
      if (ticket < 0) {
        chosen = entry;
        break;
      }
    }

    const [chosenType, chosenList] = chosen;
    ordered.push(chosenList.pop());
    lastType = chosenType;
    remaining -= 1;
  }

  return ordered;
}

/**
 * สลับการ์ดพิเศษในกองเพื่อคุมตำแหน่งแมวดำโดยไม่ทำลายระยะห่างระหว่างการ์ดพิเศษ
 */
function adjustBlackCatZone(deck, { keepBlackCatAwayFromTop = 0, keepBlackCatWithinTopRatio = 0 } = {}) {
  if (!Array.isArray(deck) || deck.length < 6) return deck;
  const catIdx = deck.findIndex((c) => c?.type === 'black_cat');
  if (catIdx < 0) return deck;

  // deck.pop() จั่วจากท้ายอาร์เรย์ -> ท้ายอาร์เรย์คือหัวกองจั่ว
  const maxSafeIdx =
    keepBlackCatAwayFromTop > 0
      ? Math.max(0, deck.length - 1 - keepBlackCatAwayFromTop)
      : deck.length - 1;
  const minSweetIdx =
    keepBlackCatWithinTopRatio > 0 && keepBlackCatWithinTopRatio < 1
      ? Math.min(maxSafeIdx, Math.floor(deck.length * (1 - keepBlackCatWithinTopRatio)))
      : 0;

  if (catIdx >= minSweetIdx && catIdx <= maxSafeIdx) {
    return deck;
  }

  // วิธีหลัก: สลับตำแหน่งกับ "การ์ดพิเศษใบอื่น" ที่อยู่ในโซนเป้าหมาย เพื่อรักษาระยะห่างการ์ดพิเศษเป๊ะ
  const specialTargets = [];
  for (let i = minSweetIdx; i <= maxSafeIdx; i += 1) {
    if (i === catIdx) continue;
    if (isDeckSpecialEventCard(deck[i]) && deck[i].type !== 'black_cat') {
      specialTargets.push(i);
    }
  }

  if (specialTargets.length > 0) {
    const swapIdx = specialTargets[randomInt(0, specialTargets.length)];
    [deck[catIdx], deck[swapIdx]] = [deck[swapIdx], deck[catIdx]];
    return deck;
  }

  // Fallback: สลับกับช่องการ์ดปกติที่ห่างจากการ์ดพิเศษใบอื่น
  const safeNormalTargets = [];
  const anyNormalTargets = [];
  for (let i = minSweetIdx; i <= maxSafeIdx; i += 1) {
    if (isDeckSpecialEventCard(deck[i])) continue;
    anyNormalTargets.push(i);
    const leftSpec = i > 0 && isDeckSpecialEventCard(deck[i - 1]);
    const rightSpec = i + 1 < deck.length && isDeckSpecialEventCard(deck[i + 1]);
    if (!leftSpec && !rightSpec) {
      safeNormalTargets.push(i);
    }
  }

  const pool = safeNormalTargets.length > 0 ? safeNormalTargets : anyNormalTargets;
  if (pool.length > 0) {
    const swapIdx = pool[randomInt(0, pool.length)];
    [deck[catIdx], deck[swapIdx]] = [deck[swapIdx], deck[catIdx]];
  }
  return deck;
}

/**
 * แจกจ่ายการ์ดพิเศษลงในกองการ์ดปกติอย่างสมดุล:
 * - ไม่ให้การ์ดพิเศษชนติดกัน (คุมระยะห่างขั้นต่ำอัตโนมัติตามสัดส่วนกอง)
 * - ไม่ให้การ์ดพิเศษชนิดเดียวกันออกต่อกัน
 * - กันหัวกองจั่ว (topSafeNormals) ไม่ให้เปิดมาเจอการ์ดพิเศษทันทีเทิร์นแรก
 * - คุมโซนแมวดำไม่ให้อยู่หัวกองทันทีและไม่จมลึกจนเกินไป
 */
export function distributeSpecialCardsEvenly(
  normalDeck,
  specialCards,
  {
    allowRareDouble = false,
    topSafeNormals = 0,
    keepBlackCatAwayFromTop = 0,
    keepBlackCatWithinTopRatio = 0
  } = {}
) {
  const base = breakNormalClumps(normalDeck);
  const specials = interleaveSpecialCardTypes(specialCards);
  if (specials.length === 0) return base;

  const S = specials.length;
  const N = base.length;

  // ถ้าการ์ดปกติน้อยมาก ให้สลับแทรกดีที่สุดเท่าที่มี
  if (N === 0) return specials;

  // แบ่งการ์ดปกติเป็น S + 1 ช่วง:
  // seg[0] = ใต้สุดของกอง (จั่วหลังสุด)
  // seg[1..S-1] = ช่วงคั่นระหว่างการ์ดพิเศษแต่ละใบ
  // seg[S] = บนสุดของกองจั่ว (จั่วก่อนสุด เพราะ room.deck.pop() ดึงจากท้ายอาร์เรย์)
  const segments = new Array(S + 1).fill(0);
  let remaining = N;

  // 1) กันหัวกองจั่ว (seg[S]) เป็นการ์ดปกติ
  const safeTop = Math.min(Math.max(0, topSafeNormals), remaining);
  segments[S] = safeTop;
  remaining -= safeTop;

  // 2) กำหนดระยะห่างขั้นต่ำระหว่างการ์ดพิเศษทุกคู่ (seg[1..S-1])
  const internalCount = S - 1;
  if (internalCount > 0 && remaining > 0) {
    const desiredMinGap = allowRareDouble ? 1 : remaining >= internalCount * 2 + 1 ? 2 : 1;
    const actualMinGap = Math.min(desiredMinGap, Math.floor(remaining / internalCount));
    for (let i = 1; i <= internalCount; i += 1) {
      segments[i] = actualMinGap;
      remaining -= actualMinGap;
    }
  }

  // 3) กันก้นกองอย่างน้อย 1 ใบถ้ายังเหลือ
  if (remaining > 0) {
    segments[0] += 1;
    remaining -= 1;
  }

  // 4) กระจายการ์ดปกติที่เหลือแบบสุ่มพร้อมเพดานไม่ให้ช่วงใดยาวเหยียดเกินไป
  const avgPerSeg = Math.max(1, Math.ceil(N / (S + 1)));
  const maxSegCap = avgPerSeg + 2;
  let guard = 0;
  while (remaining > 0 && guard < 1000) {
    guard += 1;
    const candidates = [];
    for (let i = 0; i <= S; i += 1) {
      if (segments[i] < maxSegCap) candidates.push(i);
    }
    const targetSeg =
      candidates.length > 0
        ? candidates[randomInt(0, candidates.length)]
        : randomInt(0, S + 1);
    segments[targetSeg] += 1;
    remaining -= 1;
  }

  // 5) ประกอบกองการ์ดจากล่างขึ้นบน (seg[0], special[0], seg[1], special[1], ..., seg[S])
  const result = [];
  let cursor = 0;
  for (let i = 0; i < S; i += 1) {
    const count = segments[i];
    if (count > 0) {
      result.push(...base.slice(cursor, cursor + count));
      cursor += count;
    }
    result.push(specials[i]);
  }
  if (cursor < base.length) {
    result.push(...base.slice(cursor));
  }

  // 6) หาก Golden Wild ยังอยู่ในกองจั่วและบังเอิญไปอยู่ที่ index 0 (ใบสุดท้ายของกอง) ให้ขยับขึ้นมากลางกอง
  if (result.length >= 10 && isGoldenWild(result[0])) {
    const midCandidates = [];
    for (let i = Math.floor(result.length * 0.25); i < Math.floor(result.length * 0.85); i += 1) {
      if (!isDeckSpecialEventCard(result[i])) midCandidates.push(i);
    }
    if (midCandidates.length > 0) {
      const swapIdx = midCandidates[randomInt(0, midCandidates.length)];
      [result[0], result[swapIdx]] = [result[swapIdx], result[0]];
    }
  }

  // 7) คุมโซนแมวดำตามเงื่อนไข
  return adjustBlackCatZone(result, {
    keepBlackCatAwayFromTop,
    keepBlackCatWithinTopRatio
  });
}

/**
 * คืนการ์ดกลับเข้ากองจั่วและสับใหม่โดยยังคงระยะห่างการ์ดพิเศษที่เหลือไว้
 * - ล้างธง veilProtected ออกจากการ์ดที่ถูกส่งคืนเข้ากอง
 * - รองรับ keepBlackCatAwayFromTop เพื่อกันแมวดำโผล่หัวกองทันที (deck.pop() จั่วจากท้ายอาร์เรย์)
 */
export function reinsertCardsPreservingSpecialSpacing(
  currentDeck,
  cardsToAdd = [],
  {
    allowRareDouble = false,
    keepBlackCatAwayFromTop = 0,
    topSafeNormals = 0
  } = {}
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

  return distributeSpecialCardsEvenly(normals, specials, {
    allowRareDouble,
    topSafeNormals,
    keepBlackCatAwayFromTop
  });
}
