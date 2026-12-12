import { randomInt } from 'node:crypto';
import {
  reinsertCardsPreservingSpecialSpacing,
  isDeckSpecialEventCard,
  cryptoShuffle
} from './deckShuffler.js';
import { GAME_CONFIG } from '../config/gameConfig.js';
import { tickPlayerVeilOnDiscard } from './fairyEngine.js';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';
import {
  EVENT_TIERS,
  canArmTier3Orb,
  getArmedTier3Rune,
  armTier3Orb,
  consumeAndRevealTier3Orb,
  markTier3OrbAwaitingDraw,
  abortTier3OrbToIdle,
  clearPlayerFromEventDirector,
  isTableActionBlocked
} from './eventDirector.js';

const BERRY_SUIT_NAMES = {
  hearts: 'สตรอเบอร์รี่',
  diamonds: 'ราสเบอร์รี่',
  clubs: 'บลูเบอร์รี่',
  spades: 'แบล็กเบอร์รี่'
};

export const RUNE_CATALOG = {
  carousel: {
    type: 'carousel',
    tier: EVENT_TIERS.TIER_3_ARMED_RUNE,
    rarity: 'rare',
    name: 'วงเวียนสลับการ์ด',
    subtitle: 'Arcane Carousel',
    icon: '🌀',
    pausesDraw: true,
    colorA: '#D49A2A',
    colorB: '#2A9D8F',
    description: 'ทุกคนเลือกการ์ด 1 ใบส่งวนให้คนข้างๆ ตามทิศสุ่ม (หมดเวลา 8 วิสุ่มให้)'
  },
  astral_peek: {
    type: 'astral_peek',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'common',
    name: 'เนตรคริสตัลส่องมือ',
    subtitle: 'Astral Peek',
    icon: '👁️',
    pausesDraw: false,
    colorA: '#7B5CD6',
    colorB: '#48CAE4',
    description: 'แอบส่องการ์ดสุ่ม 2 ใบของเพื่อน 1 คน นาน 5 วิ แบบลับเฉพาะคุณ (ไม่พักจั่ว)'
  },
  black_hole: {
    type: 'black_hole',
    tier: EVENT_TIERS.TIER_3_ARMED_RUNE,
    rarity: 'epic',
    name: 'หลุมดำดูดการ์ด',
    subtitle: 'Arcane Black Hole',
    icon: '🕳️',
    pausesDraw: true,
    colorA: '#6C3CE9',
    colorB: '#D946EF',
    description: 'ทุกคนโยนการ์ด 1 ใบเข้าหลุมดำ (ห้ามโยนเบอร์รี่ทองคำ) ยำรวมกับกองจั่วแล้วยิงการ์ดใหม่คืน'
  },
  sticky_honey: {
    type: 'sticky_honey',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'common',
    name: 'น้ำผึ้งสุดเหนียว',
    subtitle: 'Sticky Honey Trap',
    icon: '🍯',
    pausesDraw: false,
    needsTarget: 'berry_suit',
    colorA: '#F59E0B',
    colorB: '#D97706',
    description: 'เลือกเบอร์รี 1 ชนิดวางกับดักบนกองจั่ว ใครจั่วโดนจะติดเหนียวทั้งชนิด ทิ้งทีเดียวรวบทั้งก้อนและจั่วทดแทน'
  },
  inferno_chili: {
    type: 'inferno_chili',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'common',
    name: 'พริกปีศาจเผาปาก',
    subtitle: 'Inferno Chili Potion',
    icon: '🌶️',
    pausesDraw: false,
    colorA: '#EF4444',
    colorB: '#F97316',
    description: 'วางยาเผ็ดใส่คนถัดไป หลังจั่วต้องทิ้งใน 2 วิ! หากไม่ทันระบบสุ่มทิ้ง 2 ใบแล้วจั่วคืน 1 ใบจบเทิร์นทันที'
  },
  phantom_bloom: {
    type: 'phantom_bloom',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'rare',
    name: 'ดอกไม้หลอนประสาท',
    subtitle: 'Phantom Bloom',
    icon: '🥀',
    pausesDraw: false,
    colorA: '#9333EA',
    colorB: '#BE123C',
    description: 'วางคำสาปใส่คนถัดไป หลังจั่วการ์ดทั้งมือจะพลิกคว่ำและวิ่งสลับไปมาจนกว่าจะกดทิ้งโดน 1 ใบ'
  },
  acidic_brew: {
    type: 'acidic_brew',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'rare',
    name: 'น้ำยากรดกัดกร่อน',
    subtitle: 'Acidic Brew Spill',
    icon: '🧪',
    pausesDraw: false,
    needsTarget: 'pile',
    colorA: '#84CC16',
    colorB: '#10B981',
    description: 'วางกรดบนกองจั่วหรือกองทิ้ง (1 ครั้ง) ใครหยิบจากกองนั้นจะถูกกรดละลายการ์ดสุ่มอีก 1 ใบและจบเทิร์นทันที'
  },
  mischief_tea: {
    type: 'mischief_tea',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'epic',
    name: 'ชาสมุนไพรปั่นป่วน',
    subtitle: 'Mischief Laxative',
    icon: '🍵',
    pausesDraw: false,
    colorA: '#10B981',
    colorB: '#0D9488',
    description: 'วางยาออกฤทธิ์ช้าใส่คนถัดไป ทันทีที่เขาทิ้งการ์ดจบเทิร์น มือทั้ง 5 ใบจะถูกสับคืนกองและจั่วใหม่ยกชุด!'
  },
  spore_veil: {
    type: 'spore_veil',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'rare',
    name: 'หมอกสปอร์พรางกองทิ้ง',
    subtitle: 'Spore Veil Trap',
    icon: '🍄',
    pausesDraw: false,
    colorA: '#A855F7',
    colorB: '#E879F9',
    description: 'ปล่อยหมอกสปอร์ม่วงคลุมกองทิ้งนาน 2 เทิร์น บังหน้าไพ่กองทิ้งไม่ให้ใครรู้ (แต่ยังเสี่ยงดวงเก็บได้)'
  },
  frost_seal: {
    type: 'frost_seal',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'rare',
    name: 'ตราผนึกน้ำแข็ง',
    subtitle: 'Frost Seal Trap',
    icon: '❄️',
    pausesDraw: false,
    colorA: '#38BDF8',
    colorB: '#BAE6FD',
    description: 'แช่แข็งกองทิ้ง 1 เทิร์น บังคับให้คนถัดไปห้ามเก็บกองทิ้ง ต้องจั่วจากกองกลางเท่านั้น'
  },
  chrono_sandglass: {
    type: 'chrono_sandglass',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'rare',
    name: 'นาฬิกาทรายย้อนกระแส',
    subtitle: 'Chrono Sandglass',
    icon: '⏳',
    pausesDraw: false,
    colorA: '#F59E0B',
    colorB: '#FEF08A',
    description: 'กลับทิศทางลำดับเทิร์นทั้งโต๊ะ (ตามเข็ม ↔ ทวนเข็ม) พลิกจังหวะคนรอเก็บกองทิ้งทันที'
  },
  news_owl: {
    type: 'news_owl',
    tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
    rarity: 'epic',
    name: 'นกฮูกบอกข่าว',
    subtitle: 'News Owl',
    icon: '🦉',
    pausesDraw: false,
    colorA: '#F59E0B',
    colorB: '#3B82F6',
    description: 'ส่งนกฮูกส่องมือเพื่อน 1 คน เผยการ์ดในมือเป้าหมายครบทุกใบ นาน 6 วิ แบบลับเฉพาะคุณ'
  }
};

let runeAsyncNotifier = null;
let runePhaseTimer = null;
let chiliTimeoutTimer = null;

export function registerRuneNotifier(fn) {
  runeAsyncNotifier = fn;
}

export function clearChiliTimer() {
  if (chiliTimeoutTimer) {
    clearTimeout(chiliTimeoutTimer);
    chiliTimeoutTimer = null;
  }
}

export function clearRuneTimers() {
  if (runePhaseTimer) {
    clearTimeout(runePhaseTimer);
    runePhaseTimer = null;
  }
  clearChiliTimer();
}

function scheduleRuneTimer(ms, taskName, fn) {
  if (runePhaseTimer) {
    clearTimeout(runePhaseTimer);
    runePhaseTimer = null;
  }
  runePhaseTimer = setTimeout(() => {
    runePhaseTimer = null;
    gameActionQueue.enqueue(taskName, fn).catch((err) => {
      console.warn(`⚠️  [RuneTimer] ${taskName}:`, err.message);
    });
  }, ms);
}

function makeRuneId(prefix = 'rune') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function isGoldenWild(card) {
  return Boolean(
    card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')
  );
}

function isBlackCat(card) {
  return Boolean(card && card.type === 'black_cat');
}

function stripTransientCardFlags(card) {
  if (!card) return card;
  const clean = { id: card.id, rank: card.rank, suit: card.suit };
  if (card.type) clean.type = card.type;
  if (card.name) clean.name = card.name;
  return clean;
}

function syncGoldenFlags() {
  const room = memoryStore.room;
  for (const seat of room.seats) {
    if (!seat.occupied || !seat.playerId) {
      seat.hasGoldenWild = false;
      continue;
    }
    const hand = room.hands[seat.playerId] || [];
    seat.hasGoldenWild = hand.some((c) => isGoldenWild(c));
  }
}

function getNextOccupiedSeatIndexLocal(currentSeatIndex) {
  const room = memoryStore.room;
  const dir = room.turnDirection === -1 ? -1 : 1;
  for (let offset = 1; offset <= room.seats.length; offset += 1) {
    const idx = (currentSeatIndex + offset * dir + room.seats.length * 4) % room.seats.length;
    const s = room.seats[idx];
    if (s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0) {
      return idx;
    }
  }
  return currentSeatIndex;
}

/**
 * จั่วการ์ดปกติ 1 ใบให้ได้เสมอ: กองจั่ว -> สับกองทิ้งคืน -> หยิบจากกองทิ้งตรงๆ (กันมือค้าง 4 ใบ)
 */
function drawGuaranteedNormalCard(room) {
  const takeFromDeck = () => {
    for (let i = room.deck.length - 1; i >= 0; i -= 1) {
      if (!isDeckSpecialEventCard(room.deck[i])) {
        return room.deck.splice(i, 1)[0];
      }
    }
    return null;
  };

  let card = takeFromDeck();
  if (card) return card;

  if (room.discardPile.length > 1) {
    const latest = room.discardPile.pop();
    const recycled = room.discardPile.map(stripTransientCardFlags);
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, recycled, { allowRareDouble: false });
    room.discardPile = [latest];
    card = takeFromDeck();
    if (card) return card;
  }

  const dIdx = room.discardPile.findIndex((c) => !isDeckSpecialEventCard(c) && !isGoldenWild(c));
  if (dIdx >= 0) {
    return stripTransientCardFlags(room.discardPile.splice(dIdx, 1)[0]);
  }
  return null;
}

/**
 * คลายตราผนึกน้ำแข็งอัตโนมัติถ้ากองจั่วหมดและสับใหม่ไม่ได้ (กันโต๊ะ deadlock)
 */
export function autoShatterFrostIfDeckExhausted() {
  const room = memoryStore.room;
  if (room.tableTraps?.frostSeal && room.deck.length === 0 && room.discardPile.length <= 1) {
    room.tableTraps.frostSeal = null;
    return { id: makeRuneId('frost_break'), type: 'frost_seal_shatter' };
  }
  return null;
}

export function ensureRuneStore() {
  const room = memoryStore.room;
  if (!room.runesByPlayer) room.runesByPlayer = {};
  if (!Array.isArray(room.pendingTier4Runes)) room.pendingTier4Runes = [];
  if (room.activeRuneEvent === undefined) room.activeRuneEvent = null;
  if (!room.privatePeekByPlayer) room.privatePeekByPlayer = {};
  if (!room.runeCooldownByPlayer) room.runeCooldownByPlayer = {};
  if (!room.tableTraps) {
    room.tableTraps = { stickyHoney: null, acidDeck: null, acidDiscard: null, sporeVeil: null, frostSeal: null };
  }
  if (!room.cursesByPlayer) room.cursesByPlayer = {};
  return room;
}

export function resetAllRuneState() {
  clearRuneTimers();
  const room = ensureRuneStore();
  room.runesByPlayer = {};
  room.pendingTier4Runes = [];
  room.activeRuneEvent = null;
  room.privatePeekByPlayer = {};
  room.runeCooldownByPlayer = {};
  room.tableTraps = { stickyHoney: null, acidDeck: null, acidDiscard: null, sporeVeil: null, frostSeal: null };
  room.cursesByPlayer = {};
  room.turnDirection = 1;
}

export function clearPlayerRuneState(playerId) {
  const room = ensureRuneStore();
  delete room.runesByPlayer[playerId];
  delete room.privatePeekByPlayer[playerId];
  delete room.runeCooldownByPlayer[playerId];
  if (room.cursesByPlayer?.[playerId]?.infernoChili?.stage === 'active') {
    clearChiliTimer();
  }
  delete room.cursesByPlayer[playerId];
  room.pendingTier4Runes = room.pendingTier4Runes.filter((r) => r.playerId !== playerId);
  clearPlayerFromEventDirector(playerId);

  const ev = room.activeRuneEvent;
  if (ev && ev.phase === 'picking') {
    const hadPlayer = ev.participants.some((p) => p.playerId === playerId);
    if (!hadPlayer) return;

    ev.participants = ev.participants.filter((p) => p.playerId !== playerId);
    delete ev.picks[playerId];
    ev.updatedAt = Date.now();

    if (ev.participants.length < 2) {
      clearRuneTimers();
      room.activeRuneEvent = null;
      abortTier3OrbToIdle();
      scheduleRuneTimer(40, 'rune:abort_insufficient_players', async () => {
        runeAsyncNotifier?.({
          toast: { text: 'ยกเลิกอีเวนต์รูนเนื่องจากผู้เล่นบนโต๊ะไม่ครบ', accent: '#8C7A6B' },
          syncHands: true,
          syncRunes: true
        });
      });
      return;
    }

    const allRemainingPicked = ev.participants.every((p) => Boolean(ev.picks[p.playerId]));
    if (allRemainingPicked) {
      if (runePhaseTimer) {
        clearTimeout(runePhaseTimer);
        runePhaseTimer = null;
      }
      scheduleRuneTimer(40, 'rune:resolve_after_vacate', async () => {
        await resolveActiveRuneEvent();
      });
    }
  }
}

export function hasBlockingRuneEvent() {
  const room = ensureRuneStore();
  return Boolean(room.activeRuneEvent);
}

export function getPublicTableTraps() {
  const room = ensureRuneStore();
  const t = room.tableTraps || {};
  return {
    stickyHoney: t.stickyHoney
      ? {
          id: t.stickyHoney.id,
          suit: t.stickyHoney.suit,
          suitName: BERRY_SUIT_NAMES[t.stickyHoney.suit] || t.stickyHoney.suit,
          casterName: t.stickyHoney.casterName,
          createdAt: t.stickyHoney.createdAt
        }
      : null,
    acidDeck: t.acidDeck
      ? {
          id: t.acidDeck.id,
          pile: 'deck',
          casterName: t.acidDeck.casterName,
          createdAt: t.acidDeck.createdAt
        }
      : null,
    acidDiscard: t.acidDiscard
      ? {
          id: t.acidDiscard.id,
          pile: 'discard',
          casterName: t.acidDiscard.casterName,
          createdAt: t.acidDiscard.createdAt
        }
      : null,
    sporeVeil: t.sporeVeil
      ? {
          id: t.sporeVeil.id,
          remainingTurns: Number(t.sporeVeil.remainingTurns) || 1,
          casterName: t.sporeVeil.casterName,
          createdAt: t.sporeVeil.createdAt
        }
      : null,
    frostSeal: t.frostSeal
      ? {
          id: t.frostSeal.id,
          remainingTurns: Number(t.frostSeal.remainingTurns) || 1,
          casterName: t.frostSeal.casterName,
          createdAt: t.frostSeal.createdAt
        }
      : null
  };
}

export function getPublicPlayerCurses() {
  const room = ensureRuneStore();
  const out = {};
  for (const seat of room.seats || []) {
    if (!seat.occupied || !seat.playerId) continue;
    const c = room.cursesByPlayer?.[seat.playerId];
    const hand = room.hands?.[seat.playerId] || [];
    const stickyCard = hand.find((card) => card?.sticky);
    const hasAny =
      Boolean(c?.infernoChili) ||
      Boolean(c?.phantomBloom) ||
      Boolean(c?.mischiefTea) ||
      Boolean(stickyCard);
    if (!hasAny) continue;

    out[seat.seatIndex] = {
      infernoChili: c?.infernoChili
        ? {
            id: c.infernoChili.id,
            stage: c.infernoChili.stage,
            deadlineAt: c.infernoChili.deadlineAt || null,
            durationMs: c.infernoChili.durationMs || 2000
          }
        : null,
      phantomBloom: c?.phantomBloom
        ? {
            id: c.phantomBloom.id,
            stage: c.phantomBloom.stage
          }
        : null,
      mischiefTea: c?.mischiefTea
        ? {
            id: c.mischiefTea.id,
            stage: c.mischiefTea.stage
          }
        : null,
      stickySuit: stickyCard?.stickySuit || null
    };
  }
  return out;
}

export function getPrivateCurseSummary(playerId) {
  const room = ensureRuneStore();
  const c = room.cursesByPlayer?.[playerId] || {};
  const hand = room.hands?.[playerId] || [];
  const stickyCard = hand.find((card) => card?.sticky);
  return {
    activeChiliDeadline:
      c.infernoChili?.stage === 'active' ? c.infernoChili.deadlineAt || null : null,
    activeChiliRemainingMs:
      c.infernoChili?.stage === 'active' && c.infernoChili.deadlineAt
        ? Math.max(0, c.infernoChili.deadlineAt - Date.now())
        : null,
    hasPendingChili: Boolean(c.infernoChili),
    phantomBloomActive: c.phantomBloom?.stage === 'active',
    hasPendingPhantomBloom: Boolean(c.phantomBloom),
    hasMischiefTea: Boolean(c.mischiefTea),
    stickySuit: stickyCard?.stickySuit || null
  };
}

export function getPublicRuneEventState() {
  const room = ensureRuneStore();
  const ev = room.activeRuneEvent;
  if (!ev) return null;

  const pickedMap = {};
  for (const p of ev.participants) {
    pickedMap[p.playerId] = Boolean(ev.picks[p.playerId]);
  }

  return {
    id: ev.id,
    type: ev.type,
    name: RUNE_CATALOG[ev.type]?.name || ev.type,
    subtitle: RUNE_CATALOG[ev.type]?.subtitle || '',
    icon: RUNE_CATALOG[ev.type]?.icon || '✨',
    phase: ev.phase,
    casterSeatIndex: ev.casterSeatIndex,
    casterName: ev.casterName,
    casterAvatar: ev.casterAvatar,
    direction: ev.direction || null,
    deadlineAt: ev.deadlineAt || null,
    remainingMs: ev.deadlineAt ? Math.max(0, ev.deadlineAt - Date.now()) : null,
    participants: ev.participants.map((p) => ({
      playerId: p.playerId,
      seatIndex: p.seatIndex,
      name: p.name,
      avatar: p.avatar
    })),
    hasPicked: pickedMap,
    updatedAt: ev.updatedAt
  };
}

// แนบ remainingMs ให้ client นับถอยหลังจากนาฬิกาเครื่องตัวเอง (กัน Clock Skew)
function withPeekRemaining(session) {
  if (!session) return session;
  return {
    ...session,
    remainingMs: session.expiresAt ? Math.max(0, session.expiresAt - Date.now()) : null
  };
}

export function getPrivateRuneState(playerId) {
  const room = ensureRuneStore();
  const bag = room.runesByPlayer[playerId] ? [...room.runesByPlayer[playerId]] : [];

  const armed = [];
  const tier3Armed = getArmedTier3Rune();
  if (tier3Armed && tier3Armed.playerId === playerId) {
    armed.push({
      id: tier3Armed.id,
      type: tier3Armed.type,
      tier: EVENT_TIERS.TIER_3_ARMED_RUNE,
      name: RUNE_CATALOG[tier3Armed.type]?.name || tier3Armed.type,
      icon: RUNE_CATALOG[tier3Armed.type]?.icon || '✨',
      armedAt: tier3Armed.armedAt
    });
  }

  for (const r of room.pendingTier4Runes) {
    if (r.playerId === playerId) {
      armed.push({
        id: r.id,
        type: r.type,
        tier: EVENT_TIERS.TIER_4_SILENT_RUNE,
        name: RUNE_CATALOG[r.type]?.name || r.type,
        icon: RUNE_CATALOG[r.type]?.icon || '✨',
        options: r.options || null,
        armedAt: r.armedAt
      });
    }
  }

  let peekSession = room.privatePeekByPlayer[playerId] || null;
  if (peekSession && peekSession.expiresAt && Date.now() > peekSession.expiresAt) {
    delete room.privatePeekByPlayer[playerId];
    peekSession = null;
  }

  const activePickCardId = room.activeRuneEvent?.picks?.[playerId] || null;

  return {
    bag,
    armed,
    peekSession: withPeekRemaining(peekSession),
    activePickCardId,
    maxSlots: GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3
  };
}

/**
 * สุ่มชนิดรูนตามน้ำหนักความหายาก และกันไม่ให้ซ้ำกับรูนที่มีอยู่แล้วในกระเป๋าหรือที่กำลังรอใช้ 100%
 */
export function pickWeightedUniqueRuneType(playerId) {
  const room = ensureRuneStore();
  const bag = room.runesByPlayer[playerId] || [];
  const ownedTypes = new Set(bag.map((r) => r?.type).filter(Boolean));

  const tier3Armed = getArmedTier3Rune();
  if (tier3Armed && tier3Armed.playerId === playerId) {
    ownedTypes.add(tier3Armed.type);
  }
  for (const r of room.pendingTier4Runes || []) {
    if (r.playerId === playerId) ownedTypes.add(r.type);
  }

  const allTypes = GAME_CONFIG.RUNES?.TYPES || Object.keys(RUNE_CATALOG);
  const weights = GAME_CONFIG.RUNES?.RARITY_WEIGHTS || {};
  const candidates = allTypes.filter((t) => RUNE_CATALOG[t] && !ownedTypes.has(t));
  if (candidates.length === 0) return null;

  const totalWeight = candidates.reduce((sum, t) => sum + Math.max(1, Number(weights[t]) || 10), 0);
  let roll = randomInt(0, totalWeight);
  for (const t of candidates) {
    roll -= Math.max(1, Number(weights[t]) || 10);
    if (roll < 0) return t;
  }
  return candidates[0];
}

function buildRuneItem(pickedType) {
  const meta = RUNE_CATALOG[pickedType];
  if (!meta) return null;
  return {
    id: makeRuneId(pickedType),
    type: pickedType,
    tier: meta.tier,
    rarity: meta.rarity || 'common',
    name: meta.name,
    subtitle: meta.subtitle,
    icon: meta.icon,
    pausesDraw: meta.pausesDraw,
    needsTarget: meta.needsTarget || null,
    colorA: meta.colorA,
    colorB: meta.colorB,
    description: meta.description,
    acquiredAt: Date.now()
  };
}

export function grantBonusRuneToPlayer(playerId) {
  if (!playerId) return null;
  const room = ensureRuneStore();
  const maxSlots = GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3;
  const bag = room.runesByPlayer[playerId] || [];
  if (bag.length >= maxSlots) return null;

  const pickedType = pickWeightedUniqueRuneType(playerId);
  if (!pickedType) return null;
  const runeItem = buildRuneItem(pickedType);
  if (!runeItem) return null;

  bag.push(runeItem);
  room.runesByPlayer[playerId] = bag;
  return runeItem;
}

export function maybeAttachSecretRuneOnDraw(playerId, drawnCard) {
  if (
    !playerId ||
    !drawnCard ||
    drawnCard.type === 'rainbow_burn' ||
    drawnCard.type === 'berry_witch' ||
    drawnCard.type === 'berry_fairy' ||
    drawnCard.type === 'black_cat'
  ) {
    return null;
  }

  const room = ensureRuneStore();
  const maxSlots = GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3;
  const bag = room.runesByPlayer[playerId] || [];
  if (bag.length >= maxSlots) return null;

  // Cooldown ส่วนตัว 1 เทิร์นหลังเพิ่งได้รับรูน เพื่อไม่ให้รูนเฟ้อติดกันรัวๆ
  const cd = Number(room.runeCooldownByPlayer[playerId] || 0);
  if (cd > 0) {
    room.runeCooldownByPlayer[playerId] = cd - 1;
    return null;
  }

  const chance = GAME_CONFIG.RUNES?.DRAW_ATTACH_CHANCE ?? 0.42;
  if (randomInt(0, 1000) >= Math.round(chance * 1000)) return null;

  const pickedType = pickWeightedUniqueRuneType(playerId);
  if (!pickedType) return null;
  const runeItem = buildRuneItem(pickedType);
  if (!runeItem) return null;

  bag.push(runeItem);
  room.runesByPlayer[playerId] = bag;
  room.runeCooldownByPlayer[playerId] = GAME_CONFIG.RUNES?.DRAW_COOLDOWN_TURNS ?? 0;

  return {
    cardId: drawnCard.id,
    rune: runeItem
  };
}

/**
 * ผู้เล่นกดใช้รูนจากกระเป๋า 3 ช่อง (รองรับ options สำหรับรูนที่ต้องเลือกเป้าหมาย เช่น suit / pile)
 */
export function armPlayerRune(playerId, runeId, options = {}) {
  const room = ensureRuneStore();
  if (room.status !== 'playing') {
    throw new Error('ใช้รูนอักขระได้เฉพาะตอนกำลังเล่นเท่านั้น');
  }

  const seat = room.seats.find((s) => s.occupied && !s.waitingNextRound && s.playerId === playerId);
  if (!seat) {
    throw new Error('คุณไม่ได้อยู่ในรอบการเล่นปัจจุบัน');
  }

  const bag = room.runesByPlayer[playerId] || [];
  const idx = bag.findIndex((r) => r.id === runeId);
  if (idx < 0) {
    throw new Error('ไม่พบรูนนี้ในกระเป๋าของคุณ');
  }

  const targetRune = bag[idx];
  const meta = RUNE_CATALOG[targetRune.type];
  if (!meta) {
    throw new Error('ไม่รู้จักชนิดของรูนนี้');
  }

  const cleanOptions = {};
  if (targetRune.type === 'sticky_honey') {
    const suit = options?.suit;
    if (!['hearts', 'diamonds', 'clubs', 'spades'].includes(suit)) {
      throw new Error('กรุณาเลือกชนิดเบอร์รี่สำหรับวางกับดักน้ำผึ้ง');
    }
    cleanOptions.suit = suit;
  } else if (targetRune.type === 'acidic_brew') {
    const pile = options?.pile;
    if (!['deck', 'discard'].includes(pile)) {
      throw new Error('กรุณาเลือกวางน้ำยากรดบนกองจั่วหรือกองทิ้ง');
    }
    cleanOptions.pile = pile;
  }

  const isTier3 = Boolean(meta.pausesDraw);

  if (isTier3) {
    if (!canArmTier3Orb()) {
      throw new Error('แท่นวงกลมรูนด้านบนมีคนลงอีเวนต์ไว้แล้ว รอให้รีเซ็ตหลังคนถัดไปจั่วก่อน');
    }
  } else {
    const alreadyHasTier4 = room.pendingTier4Runes.find((r) => r.playerId === playerId);
    if (alreadyHasTier4) {
      throw new Error(
        `คุณตั้ง [${RUNE_CATALOG[alreadyHasTier4.type]?.name || 'รูนลับ'}] รอทำงานไว้แล้ว`
      );
    }
  }

  if (targetRune.armed) {
    throw new Error('รูนนี้กำลังรอทำงานอยู่แล้ว (กดซ้ำเพื่อยกเลิกได้)');
  }

  const rune = bag[idx];
  rune.armed = true;
  rune.armedAt = Date.now();
  rune.options = Object.keys(cleanOptions).length > 0 ? cleanOptions : undefined;
  room.runesByPlayer[playerId] = bag;

  const queued = {
    id: rune.id,
    type: rune.type,
    tier: meta.tier || EVENT_TIERS.TIER_3_ARMED_RUNE,
    playerId,
    seatIndex: seat.seatIndex,
    playerName: seat.name,
    playerAvatar: seat.avatar,
    options: cleanOptions,
    armedAt: Date.now()
  };

  if (isTier3) {
    armTier3Orb(queued);
  } else {
    room.pendingTier4Runes.push(queued);
  }

  return {
    armedRune: queued,
    isTier3OrbUpdate: isTier3,
    privateRuneState: getPrivateRuneState(playerId)
  };
}

function getActivePlayingSeats() {
  const room = memoryStore.room;
  return room.seats.filter(
    (s) => s.occupied && !s.waitingNextRound && (room.hands[s.playerId]?.length || 0) > 0
  );
}

/**
 * ปลุก Tier 4 หลังจบเทิร์น/อีเวนต์หลัก (ไม่พักจั่ว):
 * - astral_peek / news_owl: เปิดหน้าต่างเลือกเป้าหมายส่องมือ
 * - sticky_honey / acidic_brew: วางกับดักบนกองจั่วหรือกองทิ้ง (เห็นทั้งโต๊ะ)
 * - inferno_chili / phantom_bloom / mischief_tea: วางคำสาปใส่ผู้เล่นคนถัดไป (activeSeatIndex ปัจจุบัน)
 */
export function activatePendingTier4Runes() {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    return { activatedPeeks: [], runeFxList: [], extraToasts: [] };
  }
  if (room.pendingTier4Runes.length === 0) {
    return { activatedPeeks: [], runeFxList: [], extraToasts: [] };
  }

  const activatedPeeks = [];
  const runeFxList = [];
  const extraToasts = [];

  const toRun = [...room.pendingTier4Runes];
  room.pendingTier4Runes = [];
  const deferredItems = [];

  const nextVictimSeat = room.seats[room.activeSeatIndex];
  const isCurseType = (t) => t === 'inferno_chili' || t === 'phantom_bloom' || t === 'mischief_tea';

  for (const item of toRun) {
    // คำสาปที่ไม่มีเหยื่อที่ถูกต้อง (หรือเป็นตัวเอง) -> เก็บรอรอบหน้า ไม่กินรูนทิ้ง
    if (
      isCurseType(item.type) &&
      (!nextVictimSeat?.occupied ||
        !nextVictimSeat.playerId ||
        nextVictimSeat.playerId === item.playerId)
    ) {
      deferredItems.push(item);
      continue;
    }
    if (item.type === 'astral_peek' || item.type === 'news_owl') {
      const hasTarget = getActivePlayingSeats().some((s) => s.playerId !== item.playerId);
      if (!hasTarget) {
        deferredItems.push(item);
        continue;
      }
    }
    removeArmedRuneFromBag(item.playerId, item.id);
    activateOneTier4Item(item);
  }
  room.pendingTier4Runes = deferredItems;
  return { activatedPeeks, runeFxList, extraToasts };

  function activateOneTier4Item(item) {
    // 1) เนตรส่อง (2 ใบ) & นกฮูกบอกข่าว (ครบทุกใบ)
    if (item.type === 'astral_peek' || item.type === 'news_owl') {
      const targets = getActivePlayingSeats()
        .filter((s) => s.playerId !== item.playerId)
        .map((s) => ({
          playerId: s.playerId,
          seatIndex: s.seatIndex,
          name: s.name,
          avatar: s.avatar,
          avatarImage: s.avatarImage || '',
          theme: s.theme,
          cardCount: room.hands[s.playerId]?.length || 0
        }));

      if (targets.length > 0) {
        const session = {
          id: makeRuneId(item.type === 'news_owl' ? 'owl' : 'peek'),
          mode: item.type,
          stage: 'choosing_target',
          targets,
          targetSeatIndex: null,
          targetName: null,
          targetAvatar: null,
          cards: [],
          startedAt: Date.now(),
          expiresAt: Date.now() + 25_000
        };
        room.privatePeekByPlayer[item.playerId] = session;
        activatedPeeks.push({ playerId: item.playerId, session: withPeekRemaining(session) });
      }
      return;
    }

    // 2) กับดักน้ำผึ้งสุดเหนียวบนกองจั่ว
    if (item.type === 'sticky_honey') {
      const suit = item.options?.suit || 'hearts';
      const suitName = BERRY_SUIT_NAMES[suit] || suit;
      const trap = {
        id: makeRuneId('honey'),
        suit,
        casterId: item.playerId,
        casterName: item.playerName,
        casterSeatIndex: item.seatIndex,
        createdAt: Date.now()
      };
      room.tableTraps.stickyHoney = trap;
      const msg = `🍯 วางกับดักน้ำผึ้ง [${suitName}] บนกองจั่ว`;
      pushActivityLog({
        type: 'system',
        actorName: item.playerName,
        actorAvatar: '🍯',
        message: msg,
        accent: '#F59E0B'
      });
      extraToasts.push({ text: msg, accent: '#F59E0B' });
      runeFxList.push({
        id: trap.id,
        type: 'sticky_honey_place',
        casterSeatIndex: item.seatIndex,
        suit
      });
      return;
    }

    // 3) กับดักน้ำยากรดบนกองจั่วหรือกองทิ้ง
    if (item.type === 'acidic_brew') {
      const pile = item.options?.pile === 'discard' ? 'discard' : 'deck';
      const trap = {
        id: makeRuneId('acid'),
        pile,
        casterId: item.playerId,
        casterName: item.playerName,
        casterSeatIndex: item.seatIndex,
        createdAt: Date.now()
      };
      if (pile === 'discard') room.tableTraps.acidDiscard = trap;
      else room.tableTraps.acidDeck = trap;

      const pileLabel = pile === 'discard' ? 'กองทิ้ง' : 'กองจั่ว';
      const msg = `🧪 วางน้ำยากรดบน${pileLabel}`;
      pushActivityLog({
        type: 'system',
        actorName: item.playerName,
        actorAvatar: '🧪',
        message: msg,
        accent: '#65A30D'
      });
      extraToasts.push({ text: msg, accent: '#65A30D' });
      runeFxList.push({
        id: trap.id,
        type: 'acidic_brew_place',
        casterSeatIndex: item.seatIndex,
        pile
      });
      return;
    }

    // 3.5) กับดัก 🍄 หมอกสปอร์พรางกองทิ้ง (บังหน้ากองทิ้ง 2 เทิร์น)
    if (item.type === 'spore_veil') {
      const trap = {
        id: makeRuneId('spore'),
        remainingTurns: 2,
        casterId: item.playerId,
        casterName: item.playerName,
        casterSeatIndex: item.seatIndex,
        createdAt: Date.now()
      };
      room.tableTraps.sporeVeil = trap;
      const msg = '🍄 หมอกสปอร์สีม่วงคลุมกองทิ้ง! บังหน้าไพ่นาน 2 เทิร์น';
      pushActivityLog({
        type: 'system',
        actorName: item.playerName,
        actorAvatar: '🍄',
        message: msg,
        accent: '#A855F7'
      });
      extraToasts.push({ text: msg, accent: '#A855F7' });
      runeFxList.push({
        id: trap.id,
        type: 'spore_veil_place',
        casterSeatIndex: item.seatIndex
      });
      return;
    }

    // 3.6) กับดัก ❄️ ตราผนึกน้ำแข็ง (ล็อกกองทิ้ง 1 เทิร์น)
    if (item.type === 'frost_seal') {
      const trap = {
        id: makeRuneId('frost'),
        remainingTurns: 1,
        casterId: item.playerId,
        casterName: item.playerName,
        casterSeatIndex: item.seatIndex,
        createdAt: Date.now()
      };
      room.tableTraps.frostSeal = trap;
      const msg = '❄️ ตราผนึกน้ำแข็งแช่แข็งกองทิ้ง 1 เทิร์น! ห้ามเก็บกองทิ้ง';
      pushActivityLog({
        type: 'system',
        actorName: item.playerName,
        actorAvatar: '❄️',
        message: msg,
        accent: '#38BDF8'
      });
      extraToasts.push({ text: msg, accent: '#38BDF8' });
      runeFxList.push({
        id: trap.id,
        type: 'frost_seal_place',
        casterSeatIndex: item.seatIndex
      });
      return;
    }

    // 3.7) ⏳ นาฬิกาทรายย้อนกระแส — กลับทิศลำดับเทิร์นทั้งโต๊ะ
    if (item.type === 'chrono_sandglass') {
      room.turnDirection = room.turnDirection === -1 ? 1 : -1;
      const dirLabel = room.turnDirection === -1 ? 'ทวนเข็มนาฬิกา ↺' : 'ตามเข็มนาฬิกา ↻';
      const msg = `⏳ นาฬิกาทรายย้อนกระแส! ลำดับเทิร์นทั้งโต๊ะเปลี่ยนเป็น ${dirLabel}`;
      pushActivityLog({
        type: 'system',
        actorName: item.playerName,
        actorAvatar: '⏳',
        message: msg,
        accent: '#F59E0B'
      });
      extraToasts.push({ text: msg, accent: '#F59E0B' });
      runeFxList.push({
        id: makeRuneId('chrono'),
        type: 'chrono_sandglass_cast',
        casterSeatIndex: item.seatIndex,
        direction: room.turnDirection
      });
      return;
    }

    // 4) คำสาปใส่ผู้เล่นคนถัดไป: พริกปีศาจ / ดอกไม้หลอนประสาท / ชาสมุนไพรปั่นป่วน
    if (
      (item.type === 'inferno_chili' ||
        item.type === 'phantom_bloom' ||
        item.type === 'mischief_tea') &&
      nextVictimSeat?.occupied &&
      nextVictimSeat.playerId
    ) {
      const vid = nextVictimSeat.playerId;
      if (!room.cursesByPlayer[vid]) room.cursesByPlayer[vid] = {};

      if (item.type === 'inferno_chili') {
        const curseId = makeRuneId('chili');
        room.cursesByPlayer[vid].infernoChili = {
          id: curseId,
          casterName: item.playerName,
          casterSeatIndex: item.seatIndex,
          stage: 'armed',
          deadlineAt: null,
          durationMs: GAME_CONFIG.RUNES?.CHILI_TIMEOUT_MS ?? 2_000
        };
        const msg = `🌶️ วางคำสาปพริกปีศาจ`;
        pushActivityLog({
          type: 'system',
          actorName: item.playerName,
          actorAvatar: '🌶️',
          message: msg,
          accent: '#EF4444'
        });
        extraToasts.push({ text: msg, accent: '#EF4444' });
        runeFxList.push({
          id: curseId,
          type: 'inferno_chili_cast',
          casterSeatIndex: item.seatIndex,
          targetSeatIndex: nextVictimSeat.seatIndex
        });
      } else if (item.type === 'phantom_bloom') {
        const curseId = makeRuneId('bloom');
        room.cursesByPlayer[vid].phantomBloom = {
          id: curseId,
          casterName: item.playerName,
          casterSeatIndex: item.seatIndex,
          stage: 'armed'
        };
        const msg = `🥀 วางคำสาปดอกไม้หลอนประสาท`;
        pushActivityLog({
          type: 'system',
          actorName: item.playerName,
          actorAvatar: '🥀',
          message: msg,
          accent: '#9333EA'
        });
        extraToasts.push({ text: msg, accent: '#9333EA' });
        runeFxList.push({
          id: curseId,
          type: 'phantom_bloom_cast',
          casterSeatIndex: item.seatIndex,
          targetSeatIndex: nextVictimSeat.seatIndex
        });
      } else if (item.type === 'mischief_tea') {
        const curseId = makeRuneId('tea');
        room.cursesByPlayer[vid].mischiefTea = {
          id: curseId,
          casterName: item.playerName,
          casterSeatIndex: item.seatIndex,
          stage: 'armed'
        };
        const msg = `🍵 วางคำสาปชาสมุนไพรปั่นป่วน`;
        pushActivityLog({
          type: 'system',
          actorName: item.playerName,
          actorAvatar: '🍵',
          message: msg,
          accent: '#0D9488'
        });
        extraToasts.push({ text: msg, accent: '#0D9488' });
        runeFxList.push({
          id: curseId,
          type: 'mischief_tea_cast',
          casterSeatIndex: item.seatIndex,
          targetSeatIndex: nextVictimSeat.seatIndex
        });
      }
    }
  }
}

/**
 * ทำงานเมื่อผู้เล่นจั่วการ์ดปกติ/Wild จากกองจั่วแล้วเกิดกับดัก 🍯 น้ำผึ้งสุดเหนียว
 */
export function applyStickyHoneyOnDeckDraw(seat, drawnCard) {
  const room = ensureRuneStore();
  const trap = room.tableTraps?.stickyHoney;
  if (!trap || !seat?.playerId || !drawnCard) return null;
  if (drawnCard.suit !== trap.suit) return null;

  // ใช้กับดักแล้วหายไปจากกองจั่วทันที
  room.tableTraps.stickyHoney = null;

  const hand = room.hands[seat.playerId] || [];
  let stickyCount = 0;
  for (const c of hand) {
    if (c && c.suit === trap.suit) {
      c.sticky = true;
      c.stickySuit = trap.suit;
      stickyCount += 1;
    }
  }

  const suitName = BERRY_SUIT_NAMES[trap.suit] || trap.suit;
  const msg = `🍯 น้ำผึ้งสุดเหนียวทำงาน!`;
  pushActivityLog({
    type: 'system',
    actorName: seat.name,
    actorAvatar: '🍯',
    message: msg,
    accent: '#F59E0B'
  });

  return {
    suit: trap.suit,
    suitName,
    stickyCount,
    toast: { text: msg, accent: '#F59E0B' },
    fx: {
      id: makeRuneId('honey_hit'),
      type: 'sticky_honey_trigger',
      seatIndex: seat.seatIndex,
      suit: trap.suit,
      count: stickyCount
    }
  };
}

/**
 * ทำงานเมื่อผู้เล่นหยิบ/จั่วการ์ดจากกองที่มี 🧪 น้ำยากรด (แบบ A: ละลายสุ่ม 1 ใบ -> เหลือ 5 ใบ จบเทิร์นทันที)
 */
export function applyAcidicBrewOnAcquire(seat, pile, acquiredCard) {
  const room = ensureRuneStore();
  const trapKey = pile === 'discard' ? 'acidDiscard' : 'acidDeck';
  const trap = room.tableTraps?.[trapKey];
  if (!trap || !seat?.playerId || !acquiredCard) return null;

  // กับดักทำงาน 1 ครั้งแล้วหายไป
  room.tableTraps[trapKey] = null;

  const hand = room.hands[seat.playerId] || [];
  // สุ่มละลายการ์ดใบอื่นในมือ 1 ใบ (เลี่ยงใบที่เพิ่งหยิบ, Wild, เกราะม่านเงา, แมวดำ)
  const buildPool = (predicate) => {
    const idxs = [];
    hand.forEach((c, idx) => {
      if (predicate(c)) idxs.push(idx);
    });
    return idxs;
  };

  let candidates = buildPool(
    (c) =>
      c.id !== acquiredCard.id &&
      !isGoldenWild(c) &&
      !c.veilProtected &&
      !isBlackCat(c)
  );
  if (candidates.length === 0) {
    candidates = buildPool((c) => c.id !== acquiredCard.id && !isGoldenWild(c));
  }
  if (candidates.length === 0) {
    candidates = buildPool((c) => !isGoldenWild(c));
  }
  if (candidates.length === 0) return null;

  const chosenIdx = candidates[randomInt(0, candidates.length)];
  const [dissolved] = hand.splice(chosenIdx, 1);
  room.hands[seat.playerId] = hand;
  seat.cardCount = hand.length;

  // คืนการ์ดที่ถูกละลายกลับเข้ากองจั่วอย่างสมดุลเพื่อไม่ให้จำนวนการ์ดในสำรับขาดหาย
  room.deck = reinsertCardsPreservingSpecialSpacing(
    room.deck,
    [stripTransientCardFlags(dissolved)],
    { allowRareDouble: false, keepBlackCatAwayFromTop: 3 }
  );
  room.deckCount = room.deck.length;
  syncGoldenFlags();

  // แบบ A: จบเทิร์นทันทีที่ 5 ใบ -> ล้างคำสาปช่วงทิ้งของเทิร์นนี้ (พริก/ดอกไม้หลอน)
  clearTurnDiscardCurses(seat.playerId);

  const pileLabel = pile === 'discard' ? 'กองทิ้ง' : 'กองจั่ว';
  const msg = `🧪 น้ำยากรดกัดกร่อนทำงาน!`;
  pushActivityLog({
    type: 'system',
    actorName: seat.name,
    actorAvatar: '🧪',
    message: msg,
    accent: '#65A30D'
  });

  const cleanDissolved = stripTransientCardFlags(dissolved);
  return {
    dissolvedCard: cleanDissolved,
    privateAcidPayload: {
      id: makeRuneId('acid_priv'),
      playerId: seat.playerId,
      pile,
      dissolvedCard: cleanDissolved,
      dissolvedIndex: chosenIdx
    },
    toast: { text: msg, accent: '#65A30D' },
    fx: {
      id: makeRuneId('acid_hit'),
      type: 'acidic_brew_trigger',
      pile,
      seatIndex: seat.seatIndex
    }
  };
}

/**
 * เปิดใช้งานคำสาปช่วงทิ้งการ์ดทันทีหลังเหยื่อจั่ว/เก็บการ์ดเข้ามือ (5 -> 6 ใบ):
 * - 🌶️ พริกปีศาจ: เริ่มจับเวลา 2 วินาที (หมดเวลาสุ่มทิ้ง 2 จั่ว 1 เหลือ 5 ใบจบเทิร์นทันที)
 * - 🥀 ดอกไม้หลอนประสาท: เปลี่ยนสถานะเป็น active (พลิกคว่ำ+วิ่งสลับตำแหน่งในมือ)
 */
export function activateTurnDiscardCursesOnDraw(seat) {
  const room = ensureRuneStore();
  if (!seat?.playerId) return { runeFxList: [], extraToasts: [] };
  const c = room.cursesByPlayer?.[seat.playerId];
  if (!c) return { runeFxList: [], extraToasts: [] };

  const runeFxList = [];
  const extraToasts = [];

  if (c.phantomBloom && c.phantomBloom.stage === 'armed') {
    c.phantomBloom.stage = 'active';
    runeFxList.push({
      id: makeRuneId('bloom_act'),
      type: 'phantom_bloom_trigger',
      seatIndex: seat.seatIndex
    });
  }

  if (c.infernoChili && c.infernoChili.stage === 'armed') {
    const durationMs = c.infernoChili.durationMs || (GAME_CONFIG.RUNES?.CHILI_TIMEOUT_MS ?? 2_000);
    const curseId = c.infernoChili.id;
    const deadlineAt = Date.now() + durationMs;
    c.infernoChili.stage = 'active';
    c.infernoChili.deadlineAt = deadlineAt;

    extraToasts.push({
      text: `🌶️ พริกปีศาจเผาปาก`,
      accent: '#EF4444'
    });
    runeFxList.push({
      id: makeRuneId('chili_act'),
      type: 'inferno_chili_trigger',
      seatIndex: seat.seatIndex,
      deadlineAt,
      durationMs
    });

    clearChiliTimer();
    // เผื่อหน่วงเครือข่าย 350ms ให้หลอดเวลาฝั่งผู้ใช้หมดครบก่อนตัดจบ
    chiliTimeoutTimer = setTimeout(() => {
      chiliTimeoutTimer = null;
      gameActionQueue
        .enqueue('rune:inferno_chili_timeout', async () => {
          await resolveInfernoChiliTimeout(seat.playerId, curseId);
        })
        .catch((err) => console.warn('⚠️  [ChiliTimer]:', err.message));
    }, durationMs + 350);
  }

  return { runeFxList, extraToasts };
}

export function clearTurnDiscardCurses(playerId) {
  const room = ensureRuneStore();
  const c = room.cursesByPlayer?.[playerId];
  if (!c) return;
  if (c.infernoChili) {
    clearChiliTimer();
    delete c.infernoChili;
  }
  if (c.phantomBloom) {
    delete c.phantomBloom;
  }
}

async function resolveInfernoChiliTimeout(playerId, expectedCurseId) {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) return;

  const c = room.cursesByPlayer?.[playerId];
  if (!c?.infernoChili || c.infernoChili.id !== expectedCurseId) return;

  const seat = room.seats.find((s) => s.occupied && s.playerId === playerId);
  const hand = room.hands[playerId] || [];
  if (
    !seat ||
    room.activeSeatIndex !== seat.seatIndex ||
    room.turnPhase !== 'discard' ||
    hand.length !== 6
  ) {
    delete c.infernoChili;
    return;
  }

  // ล้างคำสาปช่วงทิ้ง (พริก + ดอกไม้หลอน)
  clearTurnDiscardCurses(playerId);

  // สุ่มทิ้งการ์ด 2 ใบจากมือ 6 ใบ (เลี่ยง Wild, ม่านเงา, แมวดำ ก่อน)
  const discardedTwo = [];
  for (let k = 0; k < 2; k += 1) {
    let pool = [];
    hand.forEach((card, idx) => {
      if (!isGoldenWild(card) && !card.veilProtected && !isBlackCat(card)) pool.push(idx);
    });
    if (pool.length === 0) {
      hand.forEach((card, idx) => {
        if (!isGoldenWild(card) && !isBlackCat(card)) pool.push(idx);
      });
    }
    if (pool.length === 0) {
      hand.forEach((card, idx) => {
        if (!isGoldenWild(card)) pool.push(idx);
      });
    }
    if (pool.length === 0) break;

    const pickIdx = pool[randomInt(0, pool.length)];
    const [removed] = hand.splice(pickIdx, 1);
    const clean = stripTransientCardFlags(removed);
    room.discardPile.push({
      ...clean,
      discardedByPlayerId: seat.playerId,
      discardedBySeatIndex: seat.seatIndex
    });
    discardedTwo.push(clean);
  }

  // จั่วการ์ดปกติ 1 ใบจากกองจั่วกลับเข้ามือ (4 -> 5 ใบ)
  if (room.deck.length === 0 && room.discardPile.length > 1) {
    const latest = room.discardPile.pop();
    const recycled = room.discardPile.map(stripTransientCardFlags);
    room.deck = reinsertCardsPreservingSpecialSpacing(recycled, []);
    room.discardPile = [latest];
  }

  let replacement = null;
  for (let i = room.deck.length - 1; i >= 0; i -= 1) {
    if (!isDeckSpecialEventCard(room.deck[i])) {
      [replacement] = room.deck.splice(i, 1);
      break;
    }
  }
  if (replacement) {
    hand.push(replacement);
    room.lastDrawnCardByPlayer[playerId] = { cardId: replacement.id, at: Date.now() };
  }

  room.hands[playerId] = hand;
  seat.cardCount = hand.length;
  room.deckCount = room.deck.length;
  syncGoldenFlags();

  // หากมี 🍵 ชาสมุนไพรปั่นป่วนค้างอยู่ด้วย ให้ออกฤทธิ์ท้ายเทิร์นต่อเลย
  const teaRes = triggerMischiefTeaAfterDiscard(seat);

  const nextSeatIdx = getNextOccupiedSeatIndexLocal(seat.seatIndex);
  const nextSeat = room.seats[nextSeatIdx];
  room.activeSeatIndex = nextSeatIdx;
  room.turnPhase = 'draw';
  room.lastDrawSource = null;
  room.lastDrawCard = null;
  room.lastAction = {
    id: makeRuneId('chili_exp'),
    type: 'inferno_chili_explode',
    actorName: seat.name,
    seatIndex: seat.seatIndex,
    nextSeatIndex: nextSeatIdx,
    at: Date.now()
  };

  const msg = `🔥🌶️ พริกปีศาจระเบิด! (สุ่มทิ้ง 2 จั่ว 1)`;
  await pushActivityLog({
    type: 'system',
    actorName: seat.name,
    actorAvatar: '🌶️',
    message: msg,
    accent: '#EF4444'
  });

  const fxList = [
    {
      id: makeRuneId('chili_boom'),
      type: 'inferno_chili_explode',
      seatIndex: seat.seatIndex,
      discardedCount: discardedTwo.length
    }
  ];
  if (teaRes?.fx) fxList.push(teaRes.fx);

  const runeTrigger = await processRunesAfterCleanDiscard();
  if (runeTrigger?.runeFxList?.length) fxList.push(...runeTrigger.runeFxList);

  runeAsyncNotifier?.({
    toast: { text: msg, accent: '#EF4444' },
    syncHands: true,
    syncRunes: true,
    runeFxList: fxList,
    privateTeaPayload: teaRes?.privateTeaPayload || null,
    activatedPeeks: runeTrigger?.activatedPeeks || []
  });
}

/**
 * ทำงานทันทีหลังเหยื่อทิ้งการ์ดจบเทิร์นเมื่อติด 🍵 ชาสมุนไพรปั่นป่วน:
 * สับการ์ดในมือที่เหลือทั้งหมด (5 ใบ) กลับเข้ากองจั่ว และบังคับจั่วใหม่ยกชุด 5 ใบทันที
 */
export function triggerMischiefTeaAfterDiscard(seat) {
  const room = ensureRuneStore();
  if (!seat?.playerId) return null;
  const c = room.cursesByPlayer?.[seat.playerId];
  if (!c?.mischiefTea) return null;

  delete c.mischiefTea;

  const oldHand = room.hands[seat.playerId] || [];
  const countToRedraw = oldHand.length;
  if (countToRedraw === 0) return null;

  // คืนการ์ดทั้งมือกลับเข้ากองจั่วพร้อมรักษาระยะห่างการ์ดพิเศษ (และกันแมวดำโผล่หัวกองทันที)
  const cleanedReturn = oldHand.map(stripTransientCardFlags);
  room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, cleanedReturn, {
    allowRareDouble: false,
    keepBlackCatAwayFromTop: 4
  });

  // จั่วการ์ดปกติชุดใหม่ครบตามจำนวนเดิม (5 ใบ)
  const newHand = [];
  for (let k = 0; k < countToRedraw; k += 1) {
    let pickIdx = -1;
    for (let i = room.deck.length - 1; i >= 0; i -= 1) {
      if (!isDeckSpecialEventCard(room.deck[i])) {
        pickIdx = i;
        break;
      }
    }
    if (pickIdx >= 0) {
      const [card] = room.deck.splice(pickIdx, 1);
      newHand.push(card);
    }
  }

  room.hands[seat.playerId] = newHand;
  seat.cardCount = newHand.length;
  room.deckCount = room.deck.length;
  syncGoldenFlags();

  const msg = `🍵 ชาสมุนไพรปั่นป่วนทำงาน! สับมือใหม่ยกชุด`;
  pushActivityLog({
    type: 'system',
    actorName: seat.name,
    actorAvatar: '🍵',
    message: msg,
    accent: '#0D9488'
  });

  return {
    toast: { text: msg, accent: '#0D9488' },
    privateTeaPayload: {
      id: makeRuneId('tea_priv'),
      playerId: seat.playerId,
      oldCards: cleanedReturn,
      newCards: newHand.map(stripTransientCardFlags)
    },
    fx: {
      id: makeRuneId('tea_hit'),
      type: 'mischief_tea_trigger',
      seatIndex: seat.seatIndex,
      count: newHand.length
    }
  };
}

/**
 * เรียกหลังวางการ์ดทิ้งปิดเทิร์น (กรณีไม่มี Tier 1B / Tier 2 แทรก):
 */
export async function processRunesAfterCleanDiscard() {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    return { startedBlockingEvent: null, activatedPeeks: [], runeFxList: [] };
  }

  const armedTier3 = getArmedTier3Rune();
  if (armedTier3) {
    const participants = getActivePlayingSeats().map((s) => ({
      playerId: s.playerId,
      seatIndex: s.seatIndex,
      name: s.name,
      avatar: s.avatar
    }));

    if (participants.length < 2) {
      abortTier3OrbToIdle();
      const t4 = activatePendingTier4Runes();
      return {
        startedBlockingEvent: null,
        activatedPeeks: t4.activatedPeeks,
        runeFxList: t4.runeFxList,
        toast: t4.extraToasts[0] || null
      };
    }

    const meta = RUNE_CATALOG[armedTier3.type];
    const timeoutMs = GAME_CONFIG.RUNES?.PICK_TIMEOUT_MS ?? 8_000;
    const eventId = makeRuneId(`re_${armedTier3.type}`);
    const direction = armedTier3.type === 'carousel' ? (randomInt(0, 2) === 0 ? 'cw' : 'ccw') : null;

    consumeAndRevealTier3Orb(eventId, meta?.name || armedTier3.type);
    removeArmedRuneFromBag(armedTier3.playerId, armedTier3.id);

    room.privatePeekByPlayer = {};

    room.activeRuneEvent = {
      id: eventId,
      type: armedTier3.type,
      phase: 'picking',
      casterId: armedTier3.playerId,
      casterSeatIndex: armedTier3.seatIndex,
      casterName: armedTier3.playerName,
      casterAvatar: armedTier3.playerAvatar,
      direction,
      participants,
      picks: {},
      deadlineAt: Date.now() + timeoutMs,
      updatedAt: Date.now()
    };

    const dirLabel = direction === 'cw' ? 'ตามเข็มนาฬิกา ↻' : 'ทวนเข็มนาฬิกา ↺';
    const openMsg =
      armedTier3.type === 'carousel'
        ? `วงเวียนสลับการ์ด (${dirLabel})`
        : `หลุมดำดูดการ์ด`;

    await pushActivityLog({
      type: 'system',
      actorName: meta.name,
      actorAvatar: meta.icon,
      message: openMsg,
      accent: meta.colorA
    });

    scheduleRuneTimer(timeoutMs, 'rune:auto_pick_timeout', async () => {
      const curr = memoryStore.room.activeRuneEvent;
      if (!curr || curr.id !== eventId || curr.phase !== 'picking') return;
      await fillMissingPicksAndResolve();
    });

    return {
      startedBlockingEvent: getPublicRuneEventState(),
      toast: { text: openMsg, accent: meta.colorA },
      activatedPeeks: [],
      runeFxList: []
    };
  }

  // ไม่มี Tier 3 -> ปลุก Tier 4 (กับดัก/คำสาป/เนตรส่อง/นกฮูก) ทันทีโดยไม่พักจั่ว
  const t4 = activatePendingTier4Runes();
  return {
    startedBlockingEvent: null,
    activatedPeeks: t4.activatedPeeks,
    runeFxList: t4.runeFxList,
    toast: t4.extraToasts[0] || null
  };
}

export async function submitRuneCardPick(playerId, cardId) {
  const room = ensureRuneStore();
  const ev = room.activeRuneEvent;
  if (!ev || ev.phase !== 'picking') {
    throw new Error('ไม่ได้อยู่ในช่วงเลือกการ์ดของรูนอักขระ');
  }

  const isParticipant = ev.participants.some((p) => p.playerId === playerId);
  if (!isParticipant) {
    throw new Error('คุณไม่ได้เข้าร่วมอีเวนต์รูนครั้งนี้');
  }

  const hand = room.hands[playerId] || [];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    throw new Error('ไม่พบการ์ดใบนี้ในมือของคุณ');
  }

  if (card.type === 'black_cat') {
    throw new Error('🐈‍⬛ แมวดำตามติดไม่ยอมถูกสลับหรือดูด! ต้องสลัดทิ้งในช่วงทิ้งการ์ดเท่านั้น');
  }
  if (card.veilProtected) {
    throw new Error('การ์ดใบนี้ติดเกราะม่านเงาของนางฟ้าแบล็กเบอร์รี ป้องกันการถูกสลับหรือดูด!');
  }
  if (ev.type === 'black_hole' && isGoldenWild(card)) {
    throw new Error('✨ ห้ามโยนการ์ดเบอร์รี่ทองคำ (Wild) ลงหลุมดำ!');
  }

  ev.picks[playerId] = card.id;
  ev.updatedAt = Date.now();

  const allPicked = ev.participants.every((p) => Boolean(ev.picks[p.playerId]));
  if (allPicked) {
    if (runePhaseTimer) {
      clearTimeout(runePhaseTimer);
      runePhaseTimer = null;
    }
    return resolveActiveRuneEvent();
  }

  return { resolved: false };
}

async function fillMissingPicksAndResolve() {
  const room = ensureRuneStore();
  const ev = room.activeRuneEvent;
  if (!ev || ev.phase !== 'picking') return;

  for (const p of ev.participants) {
    if (ev.picks[p.playerId]) continue;
    const hand = room.hands[p.playerId] || [];
    if (hand.length === 0) continue;

    const eligible = hand.filter(
      (c) => !isGoldenWild(c) && !c.veilProtected && c.type !== 'black_cat'
    );
    const pool = eligible.length > 0 ? eligible : hand;
    const chosen = pool[randomInt(0, pool.length)];
    ev.picks[p.playerId] = chosen.id;
  }

  await resolveActiveRuneEvent();
}

async function resolveActiveRuneEvent() {
  const room = ensureRuneStore();
  const ev = room.activeRuneEvent;
  if (!ev || ev.phase !== 'picking') return { resolved: false };

  const evId = ev.id;
  const evType = ev.type;
  const participants = ev.participants.filter((p) => (room.hands[p.playerId]?.length || 0) > 0);
  if (participants.length < 2) {
    clearRuneTimers();
    room.activeRuneEvent = null;
    abortTier3OrbToIdle();
    runeAsyncNotifier?.({ syncHands: true, syncRunes: true });
    return { resolved: false };
  }

  const privatePayloads = [];
  const now = Date.now();
  let vfxPayload = null;
  let toastText = '';

  if (evType === 'carousel') {
    const ordered = [...participants].sort((a, b) => a.seatIndex - b.seatIndex);
    const n = ordered.length;
    const step = ev.direction === 'cw' ? 1 : -1;

    const extracted = ordered.map((p) => {
      const hand = room.hands[p.playerId] || [];
      const pickId = ev.picks[p.playerId];
      let idx = hand.findIndex((c) => c.id === pickId);
      if (idx < 0) idx = 0;
      return {
        player: p,
        handIdx: idx,
        givenCard: stripTransientCardFlags(hand[idx])
      };
    });

    for (let i = 0; i < n; i += 1) {
      const fromItem = extracted[i];
      const toIndex = (i + step + n) % n;
      const toItem = extracted[toIndex];

      const targetHand = room.hands[toItem.player.playerId];
      targetHand[toItem.handIdx] = fromItem.givenCard;
      room.lastDrawnCardByPlayer[toItem.player.playerId] = {
        cardId: fromItem.givenCard.id,
        at: now
      };

      privatePayloads.push({
        id: evId,
        type: 'carousel',
        playerId: toItem.player.playerId,
        direction: ev.direction,
        givenCard: toItem.givenCard,
        receivedCard: fromItem.givenCard,
        fromName: fromItem.player.name,
        toName: extracted[(toIndex + step + n) % n].player.name
      });
    }

    syncGoldenFlags();

    const dirLabel = ev.direction === 'cw' ? 'ตามเข็มนาฬิกา ↻' : 'ทวนเข็มนาฬิกา ↺';
    toastText = `วงเวียนสลับการ์ด`;
    vfxPayload = {
      id: evId,
      type: 'carousel',
      direction: ev.direction,
      transfers: ordered.map((p, idx) => ({
        fromSeatIndex: p.seatIndex,
        toSeatIndex: ordered[(idx + step + n) % n].seatIndex
      }))
    };

    await pushActivityLog({
      type: 'system',
      actorName: 'วงเวียนสลับการ์ด',
      actorAvatar: '🌀',
      message: toastText,
      accent: RUNE_CATALOG.carousel.colorA
    });
  } else if (evType === 'black_hole') {
    const entries = [];
    for (const p of participants) {
      const hand = room.hands[p.playerId] || [];
      const pickId = ev.picks[p.playerId];
      let idx = hand.findIndex((c) => c.id === pickId && !isGoldenWild(c));
      if (idx < 0) idx = hand.findIndex((c) => !isGoldenWild(c));
      if (idx < 0) continue;

      const thrownCard = hand[idx];
      entries.push({ player: p, handIdx: idx, thrownCard });
    }

    for (const e of entries) {
      room.deck.push(stripTransientCardFlags(e.thrownCard));
    }
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, []);

    for (const e of entries) {
      let pickIdx = -1;
      for (let i = room.deck.length - 1; i >= 0; i -= 1) {
        if (!isDeckSpecialEventCard(room.deck[i])) {
          pickIdx = i;
          break;
        }
      }
      const [newCard] = pickIdx >= 0 ? room.deck.splice(pickIdx, 1) : [e.thrownCard];
      room.hands[e.player.playerId][e.handIdx] = newCard;
      room.lastDrawnCardByPlayer[e.player.playerId] = {
        cardId: newCard.id,
        at: now
      };

      privatePayloads.push({
        id: evId,
        type: 'black_hole',
        playerId: e.player.playerId,
        givenCard: e.thrownCard,
        receivedCard: newCard
      });
    }

    room.deckCount = room.deck.length;
    syncGoldenFlags();

    toastText = `หลุมดำดูดการ์ด`;
    vfxPayload = {
      id: evId,
      type: 'black_hole',
      seatIndices: entries.map((e) => e.player.seatIndex)
    };

    await pushActivityLog({
      type: 'system',
      actorName: 'หลุมดำดูดการ์ด',
      actorAvatar: '🕳️',
      message: toastText,
      accent: RUNE_CATALOG.black_hole.colorA
    });
  }

  ev.phase = 'animating';
  ev.deadlineAt = null;
  ev.updatedAt = Date.now();

  runeAsyncNotifier?.({
    toast: { text: toastText, accent: RUNE_CATALOG[evType]?.colorA || '#8A6BC1' },
    syncHands: true,
    syncRunes: true,
    runeVfx: vfxPayload,
    privateRuneEventPayloads: privatePayloads
  });

  scheduleRuneTimer(evType === 'black_hole' ? 5600 : 3300, 'rune:close_event', async () => {
    const curr = memoryStore.room.activeRuneEvent;
    if (!curr || curr.id !== evId) return;

    memoryStore.room.activeRuneEvent = null;
    markTier3OrbAwaitingDraw(evId);

    const t4 = activatePendingTier4Runes();
    const activeSeat = memoryStore.room.seats[memoryStore.room.activeSeatIndex];

    runeAsyncNotifier?.({
      toast:
        t4.extraToasts[0] ||
        (activeSeat
          ? { text: `ตา ${activeSeat.name}`, accent: '#2A9D8F' }
          : null),
      syncHands: true,
      syncRunes: true,
      activatedPeeks: t4.activatedPeeks,
      runeFxList: t4.runeFxList
    });
  });

  return { resolved: true };
}

export function selectAstralPeekTarget(playerId, targetSeatIndex) {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    throw new Error('ไม่สามารถส่องมือระหว่างมีเหตุการณ์ใหญ่บนโต๊ะได้');
  }

  const session = room.privatePeekByPlayer[playerId];
  if (!session || session.stage !== 'choosing_target') {
    throw new Error('ไม่มีสิทธิ์ส่องมือที่กำลังรอเลือกเป้าหมาย');
  }

  const targetSeat = room.seats.find(
    (s) =>
      s.occupied &&
      !s.waitingNextRound &&
      s.seatIndex === Number(targetSeatIndex) &&
      s.playerId !== playerId
  );
  if (!targetSeat) {
    throw new Error('ไม่พบผู้เล่นเป้าหมายที่เลือก');
  }

  const targetHand = room.hands[targetSeat.playerId] || [];
  if (targetHand.length === 0) {
    throw new Error('เป้าหมายไม่มีการ์ดในมือให้ส่อง');
  }

  const isNewsOwl = session.mode === 'news_owl';
  const peekableHand = targetHand.filter((c) => !c.veilProtected);
  const sourceHand = peekableHand.length > 0 ? peekableHand : targetHand;

  const revealedCards = (
    isNewsOwl
      ? sourceHand
      : cryptoShuffle(sourceHand).slice(0, Math.min(GAME_CONFIG.RUNES?.PEEK_CARD_COUNT ?? 2, sourceHand.length))
  ).map(stripTransientCardFlags);

  const durationMs = isNewsOwl
    ? GAME_CONFIG.RUNES?.OWL_PEEK_DURATION_MS ?? 6_000
    : GAME_CONFIG.RUNES?.PEEK_DURATION_MS ?? 5_000;
  const now = Date.now();
  const updatedSession = {
    ...session,
    mode: isNewsOwl ? 'news_owl' : 'astral_peek',
    stage: 'peeking',
    targetSeatIndex: targetSeat.seatIndex,
    targetName: targetSeat.name,
    targetAvatar: targetSeat.avatar,
    targetAvatarImage: targetSeat.avatarImage || '',
    targetTheme: targetSeat.theme,
    cards: revealedCards,
    revealedAt: now,
    expiresAt: now + durationMs
  };

  room.privatePeekByPlayer[playerId] = updatedSession;
  return withPeekRemaining(updatedSession);
}

function removeArmedRuneFromBag(playerId, runeId) {
  const room = ensureRuneStore();
  if (!playerId || !runeId) return;
  const bag = room.runesByPlayer[playerId];
  if (!Array.isArray(bag)) return;
  const idx = bag.findIndex((r) => r && r.id === runeId);
  if (idx >= 0) {
    bag.splice(idx, 1);
  }
}

export function cancelArmedRune(playerId, runeId) {
  const room = ensureRuneStore();
  if (room.status !== 'playing') {
    throw new Error('ยกเลิกรูนได้เฉพาะตอนกำลังเล่นเท่านั้น');
  }
  if (!playerId) {
    throw new Error('ไม่พบข้อมูลผู้เล่น');
  }

  const bag = room.runesByPlayer[playerId] || [];
  let cancelledMeta = null;
  let isTier3OrbUpdate = false;

  const tier3Armed = getArmedTier3Rune();
  if (
    tier3Armed &&
    tier3Armed.playerId === playerId &&
    (!runeId || tier3Armed.id === runeId)
  ) {
    abortTier3OrbToIdle();
    isTier3OrbUpdate = true;
    const bagRune = bag.find((r) => r && r.id === tier3Armed.id);
    if (bagRune) {
      delete bagRune.armed;
      delete bagRune.armedAt;
      delete bagRune.options;
      cancelledMeta = bagRune;
    } else {
      const cat = RUNE_CATALOG[tier3Armed.type] || {};
      cancelledMeta = { id: tier3Armed.id, type: tier3Armed.type, name: cat.name || tier3Armed.type };
    }
  } else {
    const t4Idx = room.pendingTier4Runes.findIndex(
      (r) => r && r.playerId === playerId && (!runeId || r.id === runeId)
    );
    if (t4Idx >= 0) {
      const [removed] = room.pendingTier4Runes.splice(t4Idx, 1);
      const bagRune = bag.find((r) => r && r.id === removed.id);
      if (bagRune) {
        delete bagRune.armed;
        delete bagRune.armedAt;
        delete bagRune.options;
        cancelledMeta = bagRune;
      } else {
        const cat = RUNE_CATALOG[removed.type] || {};
        cancelledMeta = { id: removed.id, type: removed.type, name: cat.name || removed.type };
      }
    }
  }

  if (!cancelledMeta) {
    throw new Error('รูนนี้ไม่ได้อยู่ในสถานะรอทำงาน หรือเริ่มทำงานไปแล้ว');
  }

  return {
    cancelledRune: cancelledMeta,
    isTier3OrbUpdate,
    toastText: `ยกเลิกการใช้รูน ${cancelledMeta.name || 'อักขระ'} คืนกลับสู่กระเป๋าแล้ว`,
    privateRuneState: getPrivateRuneState(playerId)
  };
}


/**
 * คลาย ❄️ ตราผนึกน้ำแข็งหลังผู้เล่นคนถัดไปจั่วกองกลางเสร็จ (พร้อมเอฟเฟกต์น้ำแข็งแตกร้าว)
 */
export function consumeFrostSealOnDraw() {
  const room = ensureRuneStore();
  const frost = room.tableTraps?.frostSeal;
  if (!frost) return null;
  frost.remainingTurns = (Number(frost.remainingTurns) || 1) - 1;
  if (frost.remainingTurns <= 0) {
    room.tableTraps.frostSeal = null;
    return {
      fx: {
        id: makeRuneId('frost_break'),
        type: 'frost_seal_shatter'
      }
    };
  }
  return null;
}

/**
 * นับลดจำนวนเทิร์นของ 🍄 หมอกสปอร์ (และเคลียร์ผนึกน้ำแข็งที่ค้าง) เมื่อจบทิ้งไพ่ 1 เทิร์น
 */
export function tickDiscardTableTrapsOnTurnEnd() {
  const room = ensureRuneStore();
  const fxList = [];
  const spore = room.tableTraps?.sporeVeil;
  if (spore) {
    spore.remainingTurns = (Number(spore.remainingTurns) || 1) - 1;
    if (spore.remainingTurns <= 0) {
      room.tableTraps.sporeVeil = null;
      fxList.push({
        id: makeRuneId('spore_fade'),
        type: 'spore_veil_fade'
      });
    }
  }
  if (room.tableTraps?.frostSeal) {
    room.tableTraps.frostSeal = null;
    fxList.push({
      id: makeRuneId('frost_break'),
      type: 'frost_seal_shatter'
    });
  }
  return fxList;
}
