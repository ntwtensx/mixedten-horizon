import { memoryStore } from '../models/db.js';
import { gameActionQueue } from './actionQueue.js';

export const EVENT_TIERS = {
  TIER_1A_DRAW_INSTANT: '1A',
  TIER_1B_DISCARD_REACTION: '1B',
  TIER_2_BOARD_COMBO: '2',
  TIER_1B_2_STORM_DUEL: '1B+2',
  TIER_3_ARMED_RUNE: '3',
  TIER_4_SILENT_RUNE: '4'
};

let berryStormTimer = null;
let rainbowBurnTimer = null;
let berryWitchTimer = null;

function createInitialDirectorState() {
  return {
    activeTier: null,
    activeEventType: null,
    activeEventId: null,
    locks: {
      rainbowBurn: null,
      berryWitch: null,
      berryStorm: null
    },
    runeOrb: {
      // 'idle' | 'armed' | 'revealed' | 'awaiting_draw'
      status: 'idle',
      armedRune: null,
      revealedType: null,
      revealedName: null,
      revealedEventId: null,
      deferredCount: 0,
      updatedAt: 0
    }
  };
}

export function ensureEventDirector() {
  const room = memoryStore.room;
  if (!room.eventDirector) {
    room.eventDirector = createInitialDirectorState();
  }
  return room.eventDirector;
}

export function clearDirectorTimers() {
  if (berryStormTimer) {
    clearTimeout(berryStormTimer);
    berryStormTimer = null;
  }
  if (rainbowBurnTimer) {
    clearTimeout(rainbowBurnTimer);
    rainbowBurnTimer = null;
  }
  if (berryWitchTimer) {
    clearTimeout(berryWitchTimer);
    berryWitchTimer = null;
  }
}

export function resetEventDirector() {
  clearDirectorTimers();
  const room = memoryStore.room;
  room.eventDirector = createInitialDirectorState();
  room.berryStormLock = null;
  room.rainbowBurnLock = null;
}

/**
 * ตรวจว่าโต๊ะกำลังติดเหตุการณ์พักจั่ว/พักเทิร์นอยู่หรือไม่ (Single Source of Truth)
 */
export function isTableActionBlocked() {
  const room = memoryStore.room;
  const dir = ensureEventDirector();
  return Boolean(
    room.duel ||
    room.activeRuneEvent ||
    room.activeFairyPick ||
    room.activeFoxMarket ||
    dir.locks.berryStorm ||
    dir.locks.rainbowBurn ||
    dir.locks.berryWitch
  );
}

export function getTableActionBlockReason() {
  const room = memoryStore.room;
  const dir = ensureEventDirector();
  if (room.activeFoxMarket) {
    return '🦊 พ่อค้าจิ้งจอกกำลังเปิดแผง! รีบแย่งแตะการ์ดให้เสร็จก่อน';
  }
  if (room.duel) {
    return dir.activeEventType === 'storm_duel'
      ? 'กำลังดวลพลังเวทกลางพายุทอนาโด กรุณาดำเนินการดวลให้จบก่อน'
      : 'กำลังอยู่ในช่วงดวลพลังเวท กรุณาดำเนินการดวลให้จบก่อน';
  }
  if (room.activeRuneEvent) {
    return 'กำลังอยู่ในช่วงเหตุการณ์รูนอักขระ กรุณารอให้อีเวนต์จบก่อน';
  }
  if (dir.locks.berryStorm) {
    return 'พายุทอนาโดเบอร์รี่กำลังพัดอยู่ กรุณารอให้พายุสงบก่อน';
  }
  if (dir.locks.rainbowBurn) {
    return 'เปลวเพลิงสีรุ้งกำลังประกอบการ์ดใบใหม่ กรุณารอสักครู่';
  }
  if (dir.locks.berryWitch) {
    return 'แม่มดเบอร์รีกำลังร่ายเวทเปลี่ยนการ์ดในมือ กรุณารอสักครู่';
  }
  if (room.activeFairyPick) {
    return 'กำลังอยู่ในช่วงรับพรจากนางฟ้าเบอร์รี กรุณารอสักครู่';
  }
  return null;
}

// =============================================================================
// จัดการสถานะแท่นวงกลม Tier 3 (Lock Slot — จองได้ทีละ 1 ช่องต่อรอบการวางการ์ด)
// =============================================================================
export function canArmTier3Orb() {
  const dir = ensureEventDirector();
  return dir.runeOrb.status === 'idle';
}

export function getArmedTier3Rune() {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status !== 'armed') return null;
  return dir.runeOrb.armedRune;
}

export function armTier3Orb(queuedRune) {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status !== 'idle') {
    throw new Error('แท่นวงกลมรูนมีคนวางรูนพักจั่วไว้แล้ว รอให้รีเซ็ตหลังคนถัดไปจั่วก่อน');
  }
  dir.runeOrb = {
    status: 'armed',
    armedRune: queuedRune,
    revealedType: null,
    revealedName: null,
    revealedEventId: null,
    deferredCount: 0,
    updatedAt: Date.now()
  };
  return dir.runeOrb;
}

export function markTier3OrbDeferred() {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status === 'armed') {
    dir.runeOrb.deferredCount += 1;
    dir.runeOrb.updatedAt = Date.now();
    return true;
  }
  return false;
}

export function consumeAndRevealTier3Orb(eventId, runeName) {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status !== 'armed' || !dir.runeOrb.armedRune) return null;

  const rune = dir.runeOrb.armedRune;
  dir.runeOrb = {
    status: 'revealed',
    armedRune: null,
    revealedType: rune.type,
    revealedName: runeName || rune.type,
    revealedEventId: eventId,
    deferredCount: 0,
    updatedAt: Date.now()
  };
  dir.activeTier = EVENT_TIERS.TIER_3_ARMED_RUNE;
  dir.activeEventType = rune.type;
  dir.activeEventId = eventId;
  return rune;
}

export function markTier3OrbAwaitingDraw(eventId) {
  const dir = ensureEventDirector();
  if (dir.activeEventId === eventId) {
    dir.activeTier = null;
    dir.activeEventType = null;
    dir.activeEventId = null;
  }
  if (dir.runeOrb.status === 'revealed') {
    dir.runeOrb.status = 'awaiting_draw';
    dir.runeOrb.updatedAt = Date.now();
  }
}

export function abortTier3OrbToIdle() {
  const dir = ensureEventDirector();
  if (dir.activeTier === EVENT_TIERS.TIER_3_ARMED_RUNE) {
    dir.activeTier = null;
    dir.activeEventType = null;
    dir.activeEventId = null;
  }
  dir.runeOrb = {
    status: 'idle',
    armedRune: null,
    revealedType: null,
    revealedName: null,
    revealedEventId: null,
    deferredCount: 0,
    updatedAt: Date.now()
  };
}

/**
 * รีเซ็ตแท่นวงกลมให้หายไปเมื่อผู้เล่นคนถัดไปรับการ์ดเข้ามือ (จั่วกองกลาง หรือ หยิบกองทิ้ง)
 * - รีเซ็ตเฉพาะตอนที่สถานะเป็น 'awaiting_draw' (จบอีเวนต์แล้ว)
 * - หากสถานะเป็น 'armed' (เพิ่งวางรอหรือถูกข้ามมาจาก Tier 1B/2) จะไม่ลบออก
 */
export function resetTier3OrbOnCardReceived() {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status === 'awaiting_draw') {
    dir.runeOrb = {
      status: 'idle',
      armedRune: null,
      revealedType: null,
      revealedName: null,
      revealedEventId: null,
      deferredCount: 0,
      updatedAt: Date.now()
    };
    return true;
  }
  return false;
}

export function clearPlayerFromEventDirector(playerId) {
  const dir = ensureEventDirector();
  if (dir.runeOrb.status === 'armed' && dir.runeOrb.armedRune?.playerId === playerId) {
    dir.runeOrb = {
      status: 'idle',
      armedRune: null,
      revealedType: null,
      revealedName: null,
      revealedEventId: null,
      deferredCount: 0,
      updatedAt: Date.now()
    };
  }
}

// =============================================================================
// จัดการล็อกเหตุการณ์กลางสำหรับ Tier 1A / 1B / 2 / 1B+2
// =============================================================================
export function markDuelStarted({ duelId, isStormDuel = false } = {}) {
  const dir = ensureEventDirector();
  dir.activeTier = isStormDuel ? EVENT_TIERS.TIER_1B_2_STORM_DUEL : EVENT_TIERS.TIER_1B_DISCARD_REACTION;
  dir.activeEventType = isStormDuel ? 'storm_duel' : 'duel';
  dir.activeEventId = duelId || `duel_${Date.now()}`;
  // หากมีรูน Tier 3 ตั้งรออยู่บนแท่น ให้เลื่อนข้ามไปรอการวางการ์ดรอบถัดไปทันที
  markTier3OrbDeferred();
}

export function markDuelFinished() {
  const dir = ensureEventDirector();
  if (
    dir.activeTier === EVENT_TIERS.TIER_1B_DISCARD_REACTION ||
    dir.activeTier === EVENT_TIERS.TIER_1B_2_STORM_DUEL
  ) {
    dir.activeTier = null;
    dir.activeEventType = null;
    dir.activeEventId = null;
  }
}

export function scheduleTier1ARainbowBurnLock(durationMs = 1750, onUnlocked) {
  const dir = ensureEventDirector();
  if (rainbowBurnTimer) clearTimeout(rainbowBurnTimer);

  const lockId = `rb_${Date.now()}`;
  const lockObj = { id: lockId, endsAt: Date.now() + durationMs };
  dir.locks.rainbowBurn = lockObj;
  memoryStore.room.rainbowBurnLock = lockObj;
  dir.activeTier = EVENT_TIERS.TIER_1A_DRAW_INSTANT;
  dir.activeEventType = 'rainbow_burn';
  dir.activeEventId = lockId;

  rainbowBurnTimer = setTimeout(() => {
    rainbowBurnTimer = null;
    gameActionQueue
      .enqueue('director:rainbow_burn_unlock', async () => {
        const currDir = ensureEventDirector();
        if (currDir.locks.rainbowBurn?.id !== lockId) return;
        currDir.locks.rainbowBurn = null;
        memoryStore.room.rainbowBurnLock = null;
        if (currDir.activeEventId === lockId) {
          currDir.activeTier = null;
          currDir.activeEventType = null;
          currDir.activeEventId = null;
        }
        if (memoryStore.room.status !== 'playing') return;
        await onUnlocked?.();
      })
      .catch((err) => console.warn('⚠️ [Director/RainbowBurn]:', err.message));
  }, durationMs);
}


export function scheduleTier1ABerryWitchLock(witchEventId, durationMs = 3800, onUnlocked) {
  const dir = ensureEventDirector();
  if (berryWitchTimer) clearTimeout(berryWitchTimer);

  const lockId = witchEventId || `bw_${Date.now()}`;
  const lockObj = { id: lockId, endsAt: Date.now() + durationMs };
  dir.locks.berryWitch = lockObj;
  dir.activeTier = EVENT_TIERS.TIER_1A_DRAW_INSTANT;
  dir.activeEventType = 'berry_witch';
  dir.activeEventId = lockId;

  berryWitchTimer = setTimeout(() => {
    berryWitchTimer = null;
    gameActionQueue
      .enqueue('director:berry_witch_unlock', async () => {
        const currDir = ensureEventDirector();
        if (currDir.locks.berryWitch?.id !== lockId) return;
        currDir.locks.berryWitch = null;
        if (currDir.activeEventId === lockId) {
          currDir.activeTier = null;
          currDir.activeEventType = null;
          currDir.activeEventId = null;
        }
        if (memoryStore.room.status !== 'playing') return;
        await onUnlocked?.();
      })
      .catch((err) => console.warn('[Director/BerryWitch]:', err.message));
  }, durationMs);
}

export function scheduleTier2BerryStormLock(stormId, durationMs = 5300, onUnlocked) {
  const dir = ensureEventDirector();
  if (berryStormTimer) clearTimeout(berryStormTimer);

  const lockObj = { id: stormId, endsAt: Date.now() + durationMs };
  dir.locks.berryStorm = lockObj;
  memoryStore.room.berryStormLock = lockObj;
  dir.activeTier = EVENT_TIERS.TIER_2_BOARD_COMBO;
  dir.activeEventType = 'berry_storm';
  dir.activeEventId = stormId;

  // หากมีรูน Tier 3 ตั้งรออยู่บนแท่น ให้เลื่อนข้ามไปรอการวางการ์ดรอบถัดไปทันที
  markTier3OrbDeferred();

  // ปิด session ส่องเนตรที่อาจค้างอยู่ไม่ให้บังพายุ
  if (memoryStore.room.privatePeekByPlayer) {
    memoryStore.room.privatePeekByPlayer = {};
  }

  berryStormTimer = setTimeout(() => {
    berryStormTimer = null;
    gameActionQueue
      .enqueue('director:berry_storm_unlock', async () => {
        const currDir = ensureEventDirector();
        if (currDir.locks.berryStorm?.id !== stormId) return;
        currDir.locks.berryStorm = null;
        memoryStore.room.berryStormLock = null;
        if (currDir.activeEventId === stormId) {
          currDir.activeTier = null;
          currDir.activeEventType = null;
          currDir.activeEventId = null;
        }
        if (memoryStore.room.status !== 'playing') return;
        await onUnlocked?.();
      })
      .catch((err) => console.warn('⚠️ [Director/BerryStorm]:', err.message));
  }, durationMs);
}

/**
 * สถานะสาธารณะของ EventDirector ที่ส่งให้ทุกคนบนโต๊ะ
 * - ห้ามเปิดเผยเจ้าของหรือชนิดรูนบนแท่นวงกลมระหว่างสถานะ 'armed' โดยเด็ดขาด
 */
export function getPublicEventDirectorState() {
  const dir = ensureEventDirector();
  const orb = dir.runeOrb;
  const showFace = orb.status === 'revealed' || orb.status === 'awaiting_draw';

  return {
    activeTier: dir.activeTier,
    activeEventType: dir.activeEventType,
    isDrawPaused: isTableActionBlocked(),
    isStormDuel: dir.activeEventType === 'storm_duel',
    runeOrb: {
      status: orb.status,
      locked: orb.status !== 'idle',
      revealedType: showFace ? orb.revealedType : null,
      revealedName: showFace ? orb.revealedName : null,
      deferred: orb.status === 'armed' && orb.deferredCount > 0,
      updatedAt: orb.updatedAt
    }
  };
}