import { GAME_CONFIG } from '../config/gameConfig.js';
import { memoryStore, pushActivityLog } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';

export const RUNE_CATALOG = {
  carousel: {
    type: 'carousel',
    name: 'วงเวียนสลับไพ่',
    subtitle: 'Arcane Carousel',
    icon: '🌀',
    pausesDraw: true,
    colorA: '#D49A2A',
    colorB: '#2A9D8F',
    description: 'ทุกคนเลือกไพ่ 1 ใบส่งวนให้คนข้างๆ ตามทิศสุ่ม (หมดเวลา 8 วิสุ่มให้)'
  },
  astral_peek: {
    type: 'astral_peek',
    name: 'เนตรคริสตัลส่องมือ',
    subtitle: 'Astral Peek',
    icon: '👁️',
    pausesDraw: false,
    colorA: '#7B5CD6',
    colorB: '#48CAE4',
    description: 'แอบส่องไพ่สุ่ม 2 ใบของเพื่อน 1 คน นาน 5 วิ แบบลับเฉพาะคุณ (ไม่พักจั่ว)'
  },
  black_hole: {
    type: 'black_hole',
    name: 'หลุมดำดูดไพ่',
    subtitle: 'Arcane Black Hole',
    icon: '🕳️',
    pausesDraw: true,
    colorA: '#6C3CE9',
    colorB: '#D946EF',
    description: 'ทุกคนโยนไพ่ 1 ใบเข้าหลุมดำ (ห้ามโยนเบอร์รี่ทองคำ) ยำรวมกับกองจั่วแล้วยิงไพ่ใหม่คืน'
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
  if (!Array.isArray(room.pendingRunes)) room.pendingRunes = [];
  if (room.activeRuneEvent === undefined) room.activeRuneEvent = null;
  if (!room.privatePeekByPlayer) room.privatePeekByPlayer = {};
  return room;
}

export function resetAllRuneState() {
  clearRuneTimers();
  const room = ensureRuneStore();
  room.runesByPlayer = {};
  room.pendingRunes = [];
  room.activeRuneEvent = null;
  room.privatePeekByPlayer = {};
}

export function clearPlayerRuneState(playerId) {
  const room = ensureRuneStore();
  delete room.runesByPlayer[playerId];
  delete room.privatePeekByPlayer[playerId];
  room.pendingRunes = room.pendingRunes.filter((r) => r.playerId !== playerId);

  const ev = room.activeRuneEvent;
  if (ev && ev.phase === 'picking') {
    const hadPlayer = ev.participants.some((p) => p.playerId === playerId);
    if (!hadPlayer) return;

    ev.participants = ev.participants.filter((p) => p.playerId !== playerId);
    delete ev.picks[playerId];
    ev.updatedAt = Date.now();

    // กันโต๊ะค้าง: หากคนออกจนเหลือผู้เล่นน้อยกว่า 2 คน ให้ยกเลิกอีเวนต์รูนทันที
    if (ev.participants.length < 2) {
      clearRuneTimers();
      room.activeRuneEvent = null;
      scheduleRuneTimer(40, 'rune:abort_insufficient_players', async () => {
        runeAsyncNotifier?.({
          toast: { text: 'ยกเลิกอีเวนต์รูนเนื่องจากผู้เล่นบนโต๊ะไม่ครบ', accent: '#8C7A6B' },
          syncHands: true,
          syncRunes: true
        });
      });
      return;
    }

    // หากคนที่เหลือเลือกไพ่ครบทุกคนแล้ว ให้ Resolve ทันทีไม่ต้องรอจนครบ 8 วิ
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
  const armed = room.pendingRunes
    .filter((r) => r.playerId === playerId)
    .map((r) => ({
      id: r.id,
      type: r.type,
      name: RUNE_CATALOG[r.type]?.name || r.type,
      icon: RUNE_CATALOG[r.type]?.icon || '✨',
      armedAt: r.armedAt
    }));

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

export function maybeAttachSecretRuneOnDraw(playerId, drawnCard) {
  if (!playerId || !drawnCard || drawnCard.type === 'rainbow_burn') return null;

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

  const alreadyArmed = room.pendingRunes.find((r) => r.playerId === playerId);
  if (alreadyArmed) {
    throw new Error(`คุณตั้งรูน [${RUNE_CATALOG[alreadyArmed.type]?.name || 'รูน'}] รอทำงานหลังจบเทิร์นนี้ไว้แล้ว`);
  }

  const [rune] = bag.splice(idx, 1);
  room.runesByPlayer[playerId] = bag;

  const queued = {
    id: rune.id,
    type: rune.type,
    playerId,
    seatIndex: seat.seatIndex,
    playerName: seat.name,
    playerAvatar: seat.avatar,
    armedAt: Date.now()
  };

  room.pendingRunes.push(queued);
  return {
    armedRune: queued,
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
 * ลำดับคิวปลุกรูนอักขระแบบป้องกันการซ้อนทับ 100%:
 * - ไม่ปลุกขณะติด Duel / Berry Storm / Rainbow Burn / Active Rune Event
 * - หากรูนพักจั่ว (Carousel / Black Hole) อยู่ในคิว ให้รันรูนพักจั่วก่อน และพัก Astral Peek ไว้ในคิว
 *   เพื่อไม่ให้มิติส่องเนตร (z-60) บังหน้าต่างเลือกไพ่ 8 วิ (z-50)
 * - เมื่อรูนพักจั่วจบครบทุกใบแล้ว จึงปลุก Astral Peek ที่รออยู่แบบลับเฉพาะเจ้าของ
 */
export async function processPendingRunesAfterTurnEnd() {
  const room = ensureRuneStore();
  if (
    room.status !== 'playing' ||
    room.duel ||
    room.activeRuneEvent ||
    room.berryStormLock ||
    room.rainbowBurnLock
  ) {
    return { startedBlockingEvent: null, activatedPeeks: [] };
  }

  // 1) เช็กว่ามีรูนประเภทพักจั่ว (carousel / black_hole) รออยู่หรือไม่
  const blockingIdx = room.pendingRunes.findIndex((r) => RUNE_CATALOG[r.type]?.pausesDraw);

  if (blockingIdx >= 0) {
    const [nextRune] = room.pendingRunes.splice(blockingIdx, 1);
    const participants = getActivePlayingSeats().map((s) => ({
      playerId: s.playerId,
      seatIndex: s.seatIndex,
      name: s.name,
      avatar: s.avatar
    }));

    if (participants.length < 2) {
      return { startedBlockingEvent: null, activatedPeeks: [] };
    }

    // ปิด session ส่องเนตรที่อาจเปิดค้างอยู่ก่อนหน้า เพื่อไม่ให้บังหน้าต่างเลือกไพ่ 8 วิ
    room.privatePeekByPlayer = {};

    const timeoutMs = GAME_CONFIG.RUNES?.PICK_TIMEOUT_MS ?? 8_000;
    const eventId = makeRuneId(`re_${nextRune.type}`);
    const direction = nextRune.type === 'carousel' ? (Math.random() < 0.5 ? 'cw' : 'ccw') : null;

    room.activeRuneEvent = {
      id: eventId,
      type: nextRune.type,
      phase: 'picking',
      casterId: nextRune.playerId,
      casterSeatIndex: nextRune.seatIndex,
      casterName: nextRune.playerName,
      casterAvatar: nextRune.casterAvatar,
      direction,
      participants,
      picks: {},
      deadlineAt: Date.now() + timeoutMs,
      updatedAt: Date.now()
    };

    const meta = RUNE_CATALOG[nextRune.type];
    const dirLabel = direction === 'cw' ? 'ตามเข็มนาฬิกา ↻' : 'ทวนเข็มนาฬิกา ↺';
    const openMsg =
      nextRune.type === 'carousel'
        ? `รูนอักขระ [วงเวียนสลับไพ่] ทำงาน! ทุกคนเลือกไพ่ 1 ใบส่งวน${dirLabel}ภายใน 8 วิ`
        : `รูนอักขระ [หลุมดำดูดไพ่] เปิดกลางโต๊ะ! ทุกคนโยนไพ่ 1 ใบเข้าหลุมดำภายใน 8 วิ`;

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

  // 2) ไม่มีรูนพักจั่วค้างแล้ว -> ปลุก Astral Peek ที่รออยู่ทั้งหมดแบบลับเฉพาะเจ้าของ (ไม่พักจั่ว)
  const activatedPeeks = [];
  const remaining = [];

  for (const item of room.pendingRunes) {
    if (item.type === 'astral_peek') {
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
    } else {
      remaining.push(item);
    }
  }
  room.pendingRunes = remaining;

  return { startedBlockingEvent: null, activatedPeeks };
}

export async function submitRuneCardPick(playerId, cardId) {
  const room = ensureRuneStore();
  const ev = room.activeRuneEvent;
  if (!ev || ev.phase !== 'picking') {
    throw new Error('ไม่ได้อยู่ในช่วงเลือกไพ่ของรูนอักขระ');
  }

  const isParticipant = ev.participants.some((p) => p.playerId === playerId);
  if (!isParticipant) {
    throw new Error('คุณไม่ได้เข้าร่วมอีเวนต์รูนครั้งนี้');
  }

  const hand = room.hands[playerId] || [];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    throw new Error('ไม่พบไพ่ใบนี้ในมือของคุณ');
  }

  if (ev.type === 'black_hole' && isGoldenWild(card)) {
    throw new Error('✨ ห้ามโยนไพ่เบอร์รี่ทองคำ (Wild) ลงหลุมดำ!');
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

    const eligible = hand.filter((c) => !isGoldenWild(c));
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
    toastText = `วงเวียนสลับไพ่หมุนวน${dirLabel} ส่งไพ่ข้ามโต๊ะครบทุกคนแล้ว!`;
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
      actorName: 'วงเวียนสลับไพ่',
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
    room.deck = shuffleLocal(room.deck);

    for (const e of entries) {
      let pickIdx = -1;
      for (let i = room.deck.length - 1; i >= 0; i -= 1) {
        if (room.deck[i].type !== 'rainbow_burn') {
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

    toastText = `หลุมดำกลืนไพ่ ${entries.length} ใบยำรวมกับกองจั่วแล้วยิงไพ่ใหม่คืนทุกคนแล้ว!`;
    vfxPayload = {
      id: evId,
      type: 'black_hole',
      seatIndices: entries.map((e) => e.player.seatIndex)
    };

    await pushActivityLog({
      type: 'system',
      actorName: 'หลุมดำดูดไพ่',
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
    const chained = await processPendingRunesAfterTurnEnd();
    const activeSeat = memoryStore.room.seats[memoryStore.room.activeSeatIndex];

    runeAsyncNotifier?.({
      toast:
        chained.toast ||
        (activeSeat
          ? { text: `อีเวนต์รูนจบลงแล้ว • ถึงตา ${activeSeat.name} จั่วไพ่ได้เลย`, accent: '#2A9D8F' }
          : null),
      syncHands: true,
      syncRunes: true,
      activatedPeeks: chained.activatedPeeks
    });
  });

  return { resolved: true };
}

export function selectAstralPeekTarget(playerId, targetSeatIndex) {
  const room = ensureRuneStore();
  if (room.status !== 'playing' || room.duel || room.activeRuneEvent || room.berryStormLock) {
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
    throw new Error('เป้าหมายไม่มีไพ่ในมือให้ส่อง');
  }

  const peekCount = Math.min(GAME_CONFIG.RUNES?.PEEK_CARD_COUNT ?? 2, targetHand.length);
  const revealedCards = shuffleLocal(targetHand)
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