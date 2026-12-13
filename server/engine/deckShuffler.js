import { randomInt } from 'node:crypto';

const RANK_VALUE = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 10,
  Q: 10,
  K: 10
};

const HIGH_RANKS = new Set(['10', 'J', 'Q', 'K']);
const LOW_RANKS = new Set(['A', '2', '3', '4']);

export function isDeckSpecialEventCard(card) {
  return Boolean(
    card &&
      (card.type === 'rainbow_burn' ||
        card.type === 'berry_witch' ||
        card.type === 'berry_fairy' ||
        card.type === 'black_cat' ||
        card.type === 'fox_market')
  );
}

function isGoldenWild(card) {
  return Boolean(
    card &&
      (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')
  );
}

function isTenComplement(r1, r2) {
  if (!r1 || !r2 || r1 === r2) return false;
  const v1 = RANK_VALUE[r1];
  const v2 = RANK_VALUE[r2];
  return Boolean(v1 && v2 && v1 + v2 === 10);
}

function getRankTier(rank) {
  if (!rank) return null;
  if (HIGH_RANKS.has(rank)) return 'high';
  if (LOW_RANKS.has(rank)) return 'low';
  return 'mid';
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
    arr = cryptoShuffle(arr);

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

      const cutAt = randomInt(1, arr.length);
      arr = [...arr.slice(cutAt), ...arr.slice(0, cutAt)];
    }
  }

  return cryptoShuffle(arr);
}

/**
 * คำนวณคะแนนการกระจุกรอบตำแหน่ง idx ทั้งระยะใกล้ (1-3 ใบ) และหน้าต่าง 5-6 ใบ
 */
function localSpreadPenalty(arr, idx, maxSuitRun = 2, maxRankRun = 1) {
  const curr = arr[idx];
  if (!curr) return 0;
  let score = 0;
  const len = arr.length;

  const prev = idx > 0 ? arr[idx - 1] : null;
  const prev2 = idx > 1 ? arr[idx - 2] : null;
  const prev3 = idx > 2 ? arr[idx - 3] : null;
  const next = idx + 1 < len ? arr[idx + 1] : null;
  const next2 = idx + 2 < len ? arr[idx + 2] : null;
  const next3 = idx + 3 < len ? arr[idx + 3] : null;

  // 1) เลขซ้ำติดกันหรือใกล้กันเกินไป (เช่น 7-7, 7-x-7, 7-x-x-7)
  if (curr.rank && !isGoldenWild(curr)) {
    if (maxRankRun <= 1) {
      if (prev?.rank === curr.rank) score += 28;
      if (next?.rank === curr.rank) score += 28;
    } else {
      if (prev?.rank === curr.rank && prev2?.rank === curr.rank) score += 28;
      if (prev?.rank === curr.rank && next?.rank === curr.rank) score += 28;
      if (next?.rank === curr.rank && next2?.rank === curr.rank) score += 28;
    }
    if (prev2?.rank === curr.rank) score += 11;
    if (next2?.rank === curr.rank) score += 11;
    if (prev3?.rank === curr.rank) score += 4;
    if (next3?.rank === curr.rank) score += 4;

    // โทษเบาเมื่อคู่ผสมสิบ (เช่น 3-7, 4-6) วางติดกันเป๊ะ เพื่อไม่ให้คู่ไหลมาเป็นพวง
    if (isTenComplement(curr.rank, prev?.rank)) score += 5;
    if (isTenComplement(curr.rank, next?.rank)) score += 5;
  }

  // 2) เบอร์รีชนิดเดียวกันกระจุกตัวทั้งติดกันและในหน้าต่าง 5-6 ใบ
  if (curr.suit && !isGoldenWild(curr)) {
    if (maxSuitRun >= 2) {
      if (prev?.suit === curr.suit && prev2?.suit === curr.suit) score += 26;
      if (prev?.suit === curr.suit && next?.suit === curr.suit) score += 26;
      if (next?.suit === curr.suit && next2?.suit === curr.suit) score += 26;
    }
    // โทษเบาสำหรับติดกัน 2 ใบ (ไม่ห้าม 100% เพื่อไม่ให้ผู้เล่นเดาได้ว่าใบถัดไปไม่มีทางซ้ำสีเดิม)
    if (prev?.suit === curr.suit) score += 4;
    if (next?.suit === curr.suit) score += 4;

    let sameInWindow5 = 0;
    const w5Start = Math.max(0, idx - 2);
    const w5End = Math.min(len - 1, idx + 2);
    for (let k = w5Start; k <= w5End; k += 1) {
      if (arr[k]?.suit === curr.suit) sameInWindow5 += 1;
    }
    if (sameInWindow5 >= 3) {
      score += (sameInWindow5 - 2) * 9;
    }

    let sameInWindow6 = 0;
    const w6Start = Math.max(0, idx - 3);
    const w6End = Math.min(len - 1, idx + 2);
    for (let k = w6Start; k <= w6End; k += 1) {
      if (arr[k]?.suit === curr.suit) sameInWindow6 += 1;
    }
    if (sameInWindow6 >= 4) {
      score += (sameInWindow6 - 3) * 14;
    }
  }

  // 3) กันไพ่สูง (10/J/Q/K) หรือไพ่ต่ำ (A-4) เรียงเป็นแถบยาว 4 ใบติด
  const tier = getRankTier(curr.rank);
  if (tier === 'high' || tier === 'low') {
    let run = 1;
    for (let k = idx - 1; k >= Math.max(0, idx - 3); k -= 1) {
      if (getRankTier(arr[k]?.rank) === tier) run += 1;
      else break;
    }
    for (let k = idx + 1; k <= Math.min(len - 1, idx + 3); k += 1) {
      if (getRankTier(arr[k]?.rank) === tier) run += 1;
      else break;
    }
    if (run >= 4) score += (run - 3) * 8;
  }

  return score;
}

/**
 * สับการ์ดปกติให้แตกกระจายทั่วทั้งกอง (Multi-Scale Anti-Clump + 3-Zone Balance)
 * ใช้ลำดับสุ่มใหม่ทุก pass เพื่อทำลายแพทเทิร์นตายตัว
 */
export function breakNormalClumps(cards, maxSuitRun = 2, maxRankRun = 1) {
  const arr = deepCryptoShuffle(cards, 3);
  const len = arr.length;
  if (len < 4) return arr;

  const zoneCount = len >= 18 ? 3 : 1;
  const getZone = (idx) => Math.min(zoneCount - 1, Math.floor((idx * zoneCount) / len));

  const totalBySuit = new Map();
  let totalHigh = 0;
  const zoneSuitCounts = Array.from({ length: zoneCount }, () => new Map());
  const zoneHighCounts = new Array(zoneCount).fill(0);

  for (let i = 0; i < len; i += 1) {
    const c = arr[i];
    const z = getZone(i);
    if (c?.suit && !isGoldenWild(c)) {
      totalBySuit.set(c.suit, (totalBySuit.get(c.suit) || 0) + 1);
      zoneSuitCounts[z].set(c.suit, (zoneSuitCounts[z].get(c.suit) || 0) + 1);
    }
    if (HIGH_RANKS.has(c?.rank)) {
      totalHigh += 1;
      zoneHighCounts[z] += 1;
    }
  }

  const updateZone = (card, zone, delta) => {
    if (!card || zoneCount <= 1) return;
    if (card.suit && !isGoldenWild(card)) {
      zoneSuitCounts[zone].set(card.suit, (zoneSuitCounts[zone].get(card.suit) || 0) + delta);
    }
    if (HIGH_RANKS.has(card.rank)) {
      zoneHighCounts[zone] += delta;
    }
  };

  const zoneImbalancePenalty = (zone) => {
    if (zoneCount <= 1) return 0;
    let p = 0;
    for (const [suit, total] of totalBySuit.entries()) {
      const cap = Math.ceil(total / zoneCount) + 1;
      const cnt = zoneSuitCounts[zone].get(suit) || 0;
      if (cnt > cap) p += (cnt - cap) * 7;
    }
    const highCap = Math.ceil(totalHigh / zoneCount) + 1;
    if (zoneHighCounts[zone] > highCap) {
      p += (zoneHighCounts[zone] - highCap) * 6;
    }
    return p;
  };

  const sampleSize = Math.min(20, len);

  for (let pass = 0; pass < 8; pass += 1) {
    let improved = false;
    const visitOrder = cryptoShuffle(Array.from({ length: len }, (_, i) => i));

    for (const i of visitOrder) {
      const zi = getZone(i);
      const baseLocalI = localSpreadPenalty(arr, i, maxSuitRun, maxRankRun);
      const baseZoneI = zoneImbalancePenalty(zi);
      if (baseLocalI < 8 && baseZoneI === 0) continue;

      let bestSwap = -1;
      let bestGain = 0;

      for (let s = 0; s < sampleSize; s += 1) {
        const cand = randomInt(0, len);
        if (cand === i || Math.abs(cand - i) <= 1) continue;

        const zc = getZone(cand);
        const beforeScore =
          baseLocalI +
          localSpreadPenalty(arr, cand, maxSuitRun, maxRankRun) +
          baseZoneI +
          (zc !== zi ? zoneImbalancePenalty(zc) : 0);

        const ci = arr[i];
        const cc = arr[cand];
        arr[i] = cc;
        arr[cand] = ci;
        if (zi !== zc) {
          updateZone(ci, zi, -1);
          updateZone(ci, zc, 1);
          updateZone(cc, zc, -1);
          updateZone(cc, zi, 1);
        }

        const afterScore =
          localSpreadPenalty(arr, i, maxSuitRun, maxRankRun) +
          localSpreadPenalty(arr, cand, maxSuitRun, maxRankRun) +
          zoneImbalancePenalty(zi) +
          (zc !== zi ? zoneImbalancePenalty(zc) : 0);

        // คืนค่าเดิมก่อนประเมินตัวถัดไป
        arr[i] = ci;
        arr[cand] = cc;
        if (zi !== zc) {
          updateZone(ci, zc, -1);
          updateZone(ci, zi, 1);
          updateZone(cc, zi, -1);
          updateZone(cc, zc, 1);
        }

        const gain = beforeScore - afterScore;
        if (gain > bestGain || (gain === bestGain && gain > 0 && randomInt(0, 2) === 0)) {
          bestGain = gain;
          bestSwap = cand;
        }
      }

      if (bestSwap >= 0) {
        const zc = getZone(bestSwap);
        const ci = arr[i];
        const cc = arr[bestSwap];
        arr[i] = cc;
        arr[bestSwap] = ci;
        if (zi !== zc) {
          updateZone(ci, zi, -1);
          updateZone(ci, zc, 1);
          updateZone(cc, zc, -1);
          updateZone(cc, zi, 1);
        }
        improved = true;
      }
    }

    if (!improved) break;
  }

  return arr;
}

/**
 * จัดลำดับการ์ดอีเวนต์แบบสุ่ม:
 * - ห้ามชนิดเดียวกันออกติดกัน (lastType)
 * - ลดโอกาสสลับเป็นแพทเทิร์น A-B-A-B (เลี่ยง secondLastType และสีผลไม้เดียวกับใบก่อน)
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
  let secondLastType = null;
  let lastSuit = null;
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
      pool = [...byType.entries()].filter(([, list]) => list.length > 0);
    }

    const mustThreshold = Math.ceil((remaining - 1) / 2);
    const urgent = pool.filter(([, list]) => list.length > mustThreshold);
    const pickPool = urgent.length > 0 ? urgent : pool;

    const weighted = pickPool.map(([type, list]) => {
      let w = list.length * 10;
      if (type !== secondLastType) w *= 3;
      const topCard = list[list.length - 1];
      if (lastSuit && topCard?.suit && topCard.suit !== lastSuit) w = Math.round(w * 1.5);
      return { type, list, weight: Math.max(1, w) };
    });

    const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    let ticket = randomInt(0, totalWeight);
    let chosen = weighted[0];
    for (const entry of weighted) {
      ticket -= entry.weight;
      if (ticket < 0) {
        chosen = entry;
        break;
      }
    }

    // ถ้ามีหลายใบในชนิดที่เลือก ให้สุ่มใบที่สีต่างจากใบก่อนหน้าถ้าทำได้
    let pickIdx = chosen.list.length - 1;
    if (lastSuit && chosen.list.length > 1) {
      const diffSuitIndices = [];
      for (let k = 0; k < chosen.list.length; k += 1) {
        if (chosen.list[k]?.suit !== lastSuit) diffSuitIndices.push(k);
      }
      if (diffSuitIndices.length > 0) {
        pickIdx = diffSuitIndices[randomInt(0, diffSuitIndices.length)];
      }
    }

    const [pickedCard] = chosen.list.splice(pickIdx, 1);
    ordered.push(pickedCard);
    secondLastType = lastType;
    lastType = chosen.type;
    lastSuit = pickedCard?.suit || null;
    remaining -= 1;
  }

  return ordered;
}

/**
 * สลับการ์ดพิเศษในกองเพื่อคุมตำแหน่งแมวดำโดยไม่ทำลายระยะห่างระหว่างการ์ดอีเวนต์
 */
function adjustBlackCatZone(deck, { keepBlackCatAwayFromTop = 0, keepBlackCatWithinTopRatio = 0 } = {}) {
  if (!Array.isArray(deck) || deck.length < 6) return deck;
  const catIdx = deck.findIndex((c) => c?.type === 'black_cat');
  if (catIdx < 0) return deck;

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

  const safeNormalTargets = [];
  const anyNormalTargets = [];
  for (let i = minSweetIdx; i <= maxSafeIdx; i += 1) {
    if (isDeckSpecialEventCard(deck[i]) || isGoldenWild(deck[i])) continue;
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
 * แจกจ่ายการ์ดอีเวนต์ลงในกองการ์ดปกติด้วยระยะห่างขั้นต่ำ + Organic Jitter:
 * - ไม่ให้การ์ดอีเวนต์ออกติดกัน (คุม minGap อัตโนมัติตามสัดส่วนกอง)
 * - ระยะคั่นระหว่างอีเวนต์แปรผันแบบสุ่ม (ไม่ซ้ำจังหวะตายตัวจนจับทางได้)
 * - กันหัวกองจั่ว (topSafeNormals) พร้อมสุ่มบวกเผื่อไม่ให้อีเวนต์แรกออกเทิร์นเดิมทุกเกม
 * - กันเบอร์รี่ทองคำไม่ให้วางชิดการ์ดอีเวนต์หรือจมก้นกอง
 */
export function distributeSpecialCardsEvenly(
  normalDeck,
  specialCards,
  {
    allowRareDouble = false,
    topSafeNormals = 2,
    minGap = 3,
    keepBlackCatAwayFromTop = 0,
    keepBlackCatWithinTopRatio = 0
  } = {}
) {
  const base = breakNormalClumps(normalDeck);
  const specials = interleaveSpecialCardTypes(specialCards);
  if (specials.length === 0) return base;

  const S = specials.length;
  const N = base.length;
  if (N === 0) return specials;

  // seg[0] = ก้นกอง (จั่วหลังสุด), seg[1..S-1] = ช่วงคั่นระหว่างอีเวนต์, seg[S] = หัวกอง (จั่วก่อนสุด)
  const segments = new Array(S + 1).fill(0);
  let remaining = N;

  // 1) กันหัวกองจั่ว (seg[S]) เป็นการ์ดปกติ
  const safeTop = Math.min(Math.max(0, Number(topSafeNormals) || 0), remaining);
  segments[S] = safeTop;
  remaining -= safeTop;

  // 2) ล็อกระยะห่างขั้นต่ำระหว่างการ์ดอีเวนต์ทุกคู่ (seg[1..S-1])
  const internalCount = S - 1;
  let actualMinGap = 0;
  if (internalCount > 0 && remaining > 0) {
    const desiredMinGap = allowRareDouble ? 1 : Math.max(1, Number(minGap) || 3);
    actualMinGap = Math.min(desiredMinGap, Math.floor(remaining / internalCount));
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

  // 4) กระจายการ์ดปกติที่เหลือแบบ Organic Jitter (สุ่มเติมทีละ 1-3 ใบ) เพื่อทำลายแพทเทิร์นระยะเท่ากันเป๊ะ
  const avgPerSeg = Math.max(1, Math.ceil(N / (S + 1)));
  const maxSegCap = Math.max(actualMinGap + 4, avgPerSeg + 4);
  const topMaxCap = Math.min(maxSegCap, safeTop + 3);
  let guard = 0;

  while (remaining > 0 && guard < 1200) {
    guard += 1;
    const candidates = [];
    for (let i = 0; i <= S; i += 1) {
      const cap = i === S ? topMaxCap : maxSegCap;
      if (segments[i] < cap) candidates.push(i);
    }

    const targetSeg =
      candidates.length > 0
        ? candidates[randomInt(0, candidates.length)]
        : randomInt(0, S + 1);
    const cap = targetSeg === S ? topMaxCap : maxSegCap;
    const roomLeft = Math.max(1, cap - segments[targetSeg]);
    const burst = Math.min(remaining, roomLeft, randomInt(1, 4));
    segments[targetSeg] += burst;
    remaining -= burst;
  }

  // สลับลำดับระยะห่างช่วงกลาง (seg[1..S-1]) เพื่อไม่ให้ช่วงยาว/สั้นกระจุกฝั่งใดฝั่งหนึ่ง
  if (internalCount > 1) {
    const shuffledGaps = cryptoShuffle(segments.slice(1, S));
    for (let i = 1; i < S; i += 1) {
      segments[i] = shuffledGaps[i - 1];
    }
  }

  // 5) ประกอบกองการ์ดจากล่างขึ้นบน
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

  // 6) จัดตำแหน่ง Golden Wild ไม่ให้วางติดการ์ดอีเวนต์หรืออยู่สุดขอบกอง
  if (result.length >= 10) {
    for (let gIdx = 0; gIdx < result.length; gIdx += 1) {
      if (!isGoldenWild(result[gIdx])) continue;
      const nearEdge = gIdx === 0 || gIdx >= result.length - 2;
      const touchingSpecial =
        (gIdx > 0 && isDeckSpecialEventCard(result[gIdx - 1])) ||
        (gIdx + 1 < result.length && isDeckSpecialEventCard(result[gIdx + 1]));
      if (!nearEdge && !touchingSpecial) continue;

      const idealSlots = [];
      const fallbackSlots = [];
      const minPos = Math.floor(result.length * 0.2);
      const maxPos = Math.floor(result.length * 0.85);
      for (let i = minPos; i < maxPos; i += 1) {
        if (isDeckSpecialEventCard(result[i]) || isGoldenWild(result[i])) continue;
        fallbackSlots.push(i);
        const leftSpec = i > 0 && isDeckSpecialEventCard(result[i - 1]);
        const rightSpec = i + 1 < result.length && isDeckSpecialEventCard(result[i + 1]);
        if (!leftSpec && !rightSpec) idealSlots.push(i);
      }
      const pool = idealSlots.length > 0 ? idealSlots : fallbackSlots;
      if (pool.length > 0) {
        const swapIdx = pool[randomInt(0, pool.length)];
        [result[gIdx], result[swapIdx]] = [result[swapIdx], result[gIdx]];
      }
    }
  }

  // 7) คุมโซนแมวดำตามเงื่อนไข
  return adjustBlackCatZone(result, {
    keepBlackCatAwayFromTop,
    keepBlackCatWithinTopRatio
  });
}

/**
 * คืนการ์ดกลับเข้ากองจั่วและสับใหม่โดยรักษาระยะห่างการ์ดอีเวนต์และกันหัวกองไม่ให้อีเวนต์โผล่ซ้อนทันที
 */
export function reinsertCardsPreservingSpecialSpacing(
  currentDeck,
  cardsToAdd = [],
  {
    allowRareDouble = false,
    keepBlackCatAwayFromTop = 3,
    topSafeNormals = 2,
    minGap = 3
  } = {}
) {
  const normals = [];
  const specials = [];

  for (const raw of [...(currentDeck || []), ...(cardsToAdd || [])]) {
    if (!raw) continue;
    const card = { ...raw };
    delete card.veilProtected;
    delete card.veilTurnsLeft;
    delete card.sticky;
    delete card.stickySuit;
    delete card.discardedByPlayerId;
    delete card.discardedBySeatIndex;
    if (isDeckSpecialEventCard(card)) {
      specials.push(card);
    } else {
      normals.push(card);
    }
  }

  return distributeSpecialCardsEvenly(normals, specials, {
    allowRareDouble,
    topSafeNormals,
    minGap,
    keepBlackCatAwayFromTop
  });
}