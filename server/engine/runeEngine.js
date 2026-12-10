import { reinsertCardsPreservingSpecialSpacing } from './deckShuffler.js';
import { GAME_CONFIG } from '../config/gameConfig.js';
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

export const RUNE_CATALOG = {
  carousel: {
    type: 'carousel',
    tier: EVENT_TIERS.TIER_3_ARMED_RUNE,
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
    name: 'หลุมดำดูดการ์ด',
    subtitle: 'Arcane Black Hole',
    icon: '🕳️',
    pausesDraw: true,
    colorA: '#6C3CE9',
    colorB: '#D946EF',
    description: 'ทุกคนโยนการ์ด 1 ใบเข้าหลุมดำ (ห้ามโยนเบอร์รี่ทองคำ) ยำรวมกับกองจั่วแล้วยิงการ์ดใหม่คืน'
  }
};

let runeAsyncNotifier = null;
let runePhaseTimer = null;

export function registerRuneNotifier(fn) {
  runeAsyncNotifier = fn;
}

export function clearRuneTimers() {
  if (runePhaseTimer) {
    clearTimeout(runePhaseTimer);
    runePhaseTimer = null;
  }
}

function scheduleRuneTimer(ms, taskName, fn) {
  clearRuneTimers();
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

function shuffleLocal(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isGoldenWild(card) {
  return Boolean(card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden'));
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

export function ensureRuneStore() {
  const room = memoryStore.room;
  if (!room.runesByPlayer) room.runesByPlayer = {};
  if (!Array.isArray(room.pendingTier4Runes)) room.pendingTier4Runes = [];
  if (room.activeRuneEvent === undefined) room.activeRuneEvent = null;
  if (!room.privatePeekByPlayer) room.privatePeekByPlayer = {};
  return room;
}

export function resetAllRuneState() {
  clearRuneTimers();
  const room = ensureRuneStore();
  room.runesByPlayer = {};
  room.pendingTier4Runes = [];
  room.activeRuneEvent = null;
  room.privatePeekByPlayer = {};
}

export function clearPlayerRuneState(playerId) {
  const room = ensureRuneStore();
  delete room.runesByPlayer[playerId];
  delete room.privatePeekByPlayer[playerId];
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
      clearRuneTimers();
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
    peekSession,
    activePickCardId,
    maxSlots: GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3
  };
}


export function grantBonusRuneToPlayer(playerId) {
  if (!playerId) return null;
  const room = ensureRuneStore();
  const maxSlots = GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3;
  const bag = room.runesByPlayer[playerId] || [];
  if (bag.length >= maxSlots) return null;

  const types = GAME_CONFIG.RUNES?.TYPES || ['carousel', 'astral_peek', 'black_hole'];
  const pickedType = types[Math.floor(Math.random() * types.length)];
  const meta = RUNE_CATALOG[pickedType];
  if (!meta) return null;

  const runeItem = {
    id: `rune_${pickedType}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: pickedType,
    tier: meta.tier,
    name: meta.name,
    subtitle: meta.subtitle,
    icon: meta.icon,
    pausesDraw: meta.pausesDraw,
    colorA: meta.colorA,
    colorB: meta.colorB,
    description: meta.description,
    acquiredAt: Date.now()
  };

  bag.push(runeItem);
  room.runesByPlayer[playerId] = bag;
  return runeItem;
}

export function maybeAttachSecretRuneOnDraw(playerId, drawnCard) {
  if (!playerId || !drawnCard || (drawnCard.type === 'rainbow_burn' || drawnCard.type === 'berry_witch' || drawnCard.type === 'berry_fairy')) return null;

  const room = ensureRuneStore();
  const maxSlots = GAME_CONFIG.RUNES?.MAX_SLOTS ?? 3;
  const bag = room.runesByPlayer[playerId] || [];
  if (bag.length >= maxSlots) return null;

  const chance = GAME_CONFIG.RUNES?.DRAW_ATTACH_CHANCE ?? 0.38;
  if (Math.random() > chance) return null;

  const types = GAME_CONFIG.RUNES?.TYPES || ['carousel', 'astral_peek', 'black_hole'];
  const pickedType = types[Math.floor(Math.random() * types.length)];
  const meta = RUNE_CATALOG[pickedType];
  if (!meta) return null;

  const runeItem = {
    id: makeRuneId(pickedType),
    type: pickedType,
    tier: meta.tier,
    name: meta.name,
    subtitle: meta.subtitle,
    icon: meta.icon,
    pausesDraw: meta.pausesDraw,
    colorA: meta.colorA,
    colorB: meta.colorB,
    description: meta.description,
    acquiredAt: Date.now()
  };

  bag.push(runeItem);
  room.runesByPlayer[playerId] = bag;

  return {
    cardId: drawnCard.id,
    rune: runeItem
  };
}

/**
 * ผู้เล่นกดใช้รูนจากกระเป๋า 3 ช่อง:
 * - Tier 3 (พักจั่ว): จองแท่นวงกลมด้านบน (จองได้ทีละ 1 คนทั่วทั้งโต๊ะ -> Broadcast วงกลมเรืองแสงลับ)
 * - Tier 4 (ไม่พักจั่ว): ตั้งคิวลับส่วนตัว ไม่กินช่องแท่นวงกลม และไม่แจ้งเตือนใคร
 */
export function armPlayerRune(playerId, runeId) {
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
  const isTier3 = Boolean(meta?.pausesDraw);

  if (isTier3) {
    if (!canArmTier3Orb()) {
      throw new Error('แท่นวงกลมรูนด้านบนมีคนลงอีเวนต์ไว้แล้ว รอให้รีเซ็ตหลังคนถัดไปจั่วก่อน');
    }
  } else {
    const alreadyHasTier4 = room.pendingTier4Runes.find((r) => r.playerId === playerId);
    if (alreadyHasTier4) {
      throw new Error(`คุณตั้ง [${RUNE_CATALOG[alreadyHasTier4.type]?.name || 'รูนลับ'}] รอทำงานไว้แล้ว`);
    }
  }

  if (targetRune.armed) {
    throw new Error('รูนนี้กำลังรอทำงานอยู่แล้ว (กดซ้ำเพื่อยกเลิกได้)');
  }
  const rune = bag[idx];
  rune.armed = true;
  rune.armedAt = Date.now();
  room.runesByPlayer[playerId] = bag;

  const queued = {
    id: rune.id,
    type: rune.type,
    tier: meta?.tier || EVENT_TIERS.TIER_3_ARMED_RUNE,
    playerId,
    seatIndex: seat.seatIndex,
    playerName: seat.name,
    playerAvatar: seat.avatar,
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
 * ปลุก Tier 4 (เนตรคริสตัลส่องมือ) ทันทีหลังอีเวนต์หลักของเทิร์นจบลง (ไม่ว่าจบจาก Tier 1B / 2 / 1B+2 / 3)
 * - ไม่พักจั่ว และเป็นความลับเฉพาะผู้ร่าย
 */
export function activatePendingTier4Runes() {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    return [];
  }
  if (room.pendingTier4Runes.length === 0) return [];

  const activatedPeeks = [];
  const toRun = [...room.pendingTier4Runes];
  room.pendingTier4Runes = [];
  for (const item of toRun) {
    removeArmedRuneFromBag(item.playerId, item.id);
  }

  for (const item of toRun) {
    if (item.type !== 'astral_peek') continue;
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
        id: makeRuneId('peek'),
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
      activatedPeeks.push({ playerId: item.playerId, session });
    }
  }

  return activatedPeeks;
}

/**
 * เรียกหลังวางการ์ดทิ้งปิดเทิร์น (กรณีไม่มี Tier 1B / Tier 2 แทรก):
 * - หากแท่นวงกลม Tier 3 มีรูนวางรอไว้ -> เผยหน้าวงกลมแล้วเริ่มอีเวนต์ Tier 3 ทันที (พักจั่ว)
 * - หากไม่มี Tier 3 -> ปลุก Tier 4 ทันที (ไม่พักจั่ว)
 */
export async function processRunesAfterCleanDiscard() {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    return { startedBlockingEvent: null, activatedPeeks: [] };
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
      return { startedBlockingEvent: null, activatedPeeks: activatePendingTier4Runes() };
    }

    const meta = RUNE_CATALOG[armedTier3.type];
    const timeoutMs = GAME_CONFIG.RUNES?.PICK_TIMEOUT_MS ?? 8_000;
    const eventId = makeRuneId(`re_${armedTier3.type}`);
    const direction = armedTier3.type === 'carousel' ? (Math.random() < 0.5 ? 'cw' : 'ccw') : null;

    // เผยหน้าแท่นวงกลมด้านบนทันทีเมื่อผู้เล่นวางการ์ดทิ้ง!
    consumeAndRevealTier3Orb(eventId, meta?.name || armedTier3.type);
    removeArmedRuneFromBag(armedTier3.playerId, armedTier3.id);

    // ปิด session ส่องเนตรเก่าที่อาจค้างอยู่ไม่ให้บังหน้าต่างเลือกการ์ด 8 วิ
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
        ? `รูนอักขระ [วงเวียนสลับการ์ด] เผยโฉม! ทุกคนเลือกการ์ด 1 ใบส่งวน${dirLabel}ภายใน 8 วิ`
        : `รูนอักขระ [หลุมดำดูดการ์ด] เผยโฉมกลางโต๊ะ! ทุกคนโยนการ์ด 1 ใบเข้าหลุมดำภายใน 8 วิ`;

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
      activatedPeeks: []
    };
  }

  // ไม่มี Tier 3 -> ปลุก Tier 4 (เนตรคริสตัล) ทันทีโดยไม่พักจั่ว
  return {
    startedBlockingEvent: null,
    activatedPeeks: activatePendingTier4Runes()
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
    clearRuneTimers();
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

    const eligible = hand.filter((c) => !isGoldenWild(c) && !c.veilProtected && c.type !== 'black_cat');
    const pool = eligible.length > 0 ? eligible : hand;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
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
        givenCard: hand[idx]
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
    toastText = `วงเวียนหมุน${dirLabel} สลับการ์ดทุกคนแล้ว!`;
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
      room.deck.push(
        e.thrownCard.type
          ? {
              id: e.thrownCard.id,
              rank: e.thrownCard.rank,
              suit: e.thrownCard.suit,
              type: e.thrownCard.type
            }
          : {
              id: e.thrownCard.id,
              rank: e.thrownCard.rank,
              suit: e.thrownCard.suit
            }
      );
    }
    room.deck = reinsertCardsPreservingSpecialSpacing(room.deck, []);

    for (const e of entries) {
      let pickIdx = -1;
      for (let i = room.deck.length - 1; i >= 0; i -= 1) {
        if (room.deck[i].type !== 'rainbow_burn' && room.deck[i].type !== 'berry_witch' && room.deck[i].type !== 'berry_fairy' && room.deck[i].type !== 'black_cat') {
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

    toastText = `หลุมดำกลืน ${entries.length} ใบ ยิงการ์ดใหม่คืนทุกคน!`;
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

  scheduleRuneTimer(evType === 'black_hole' ? 5600 : 2350, 'rune:close_event', async () => {
    const curr = memoryStore.room.activeRuneEvent;
    if (!curr || curr.id !== evId) return;

    memoryStore.room.activeRuneEvent = null;
    // เปลี่ยนสถานะแท่นวงกลมเป็น awaiting_draw เพื่อรอรีเซ็ตหายไปตอนผู้เล่นคนถัดไปจั่ว/หยิบการ์ด
    markTier3OrbAwaitingDraw(evId);

    // ปลุก Tier 4 (เนตรคริสตัล) ทันทีหลัง Tier 3 จบ
    const activatedPeeks = activatePendingTier4Runes();
    const activeSeat = memoryStore.room.seats[memoryStore.room.activeSeatIndex];

    runeAsyncNotifier?.({
      toast: activeSeat
        ? { text: `อีเวนต์รูนจบลงแล้ว • ถึงตา ${activeSeat.name} จั่วการ์ดได้เลย`, accent: '#2A9D8F' }
        : null,
      syncHands: true,
      syncRunes: true,
      activatedPeeks
    });
  });

  return { resolved: true };
}

export function selectAstralPeekTarget(playerId, targetSeatIndex) {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || isTableActionBlocked()) {
    throw new Error('ไม่สามารถส่องเนตรระหว่างมีเหตุการณ์ใหญ่บนโต๊ะได้');
  }

  const session = room.privatePeekByPlayer[playerId];
  if (!session || session.stage !== 'choosing_target') {
    throw new Error('ไม่มีสิทธิ์เนตรคริสตัลส่องมือที่กำลังรอเลือกเป้าหมาย');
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

  const peekCount = Math.min(GAME_CONFIG.RUNES?.PEEK_CARD_COUNT ?? 2, targetHand.length);
  const peekableHand = targetHand.filter((c) => !c.veilProtected);
  const revealedCards = shuffleLocal(peekableHand.length > 0 ? peekableHand : targetHand)
    .slice(0, peekCount)
    .map((c) =>
      c.type
        ? { id: c.id, rank: c.rank, suit: c.suit, type: c.type }
        : { id: c.id, rank: c.rank, suit: c.suit }
    );

  const durationMs = GAME_CONFIG.RUNES?.PEEK_DURATION_MS ?? 5_000;
  const now = Date.now();
  const updatedSession = {
    ...session,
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
  return updatedSession;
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

  // 1) ตรวจว่าเป็นรูน Tier 3 ที่กำลังรออยู่หรือไม่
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
      cancelledMeta = bagRune;
    } else {
      const cat = RUNE_CATALOG[tier3Armed.type] || {};
      cancelledMeta = { id: tier3Armed.id, type: tier3Armed.type, name: cat.name || tier3Armed.type };
    }
  } else {
    // 2) ตรวจว่าเป็นรูน Tier 4 (เนตรคริสตัล) ที่รอทำงานอยู่หรือไม่
    const t4Idx = room.pendingTier4Runes.findIndex(
      (r) => r && r.playerId === playerId && (!runeId || r.id === runeId)
    );
    if (t4Idx >= 0) {
      const [removed] = room.pendingTier4Runes.splice(t4Idx, 1);
      const bagRune = bag.find((r) => r && r.id === removed.id);
      if (bagRune) {
        delete bagRune.armed;
        delete bagRune.armedAt;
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
