import { memoryStore } from '../models/db.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * Engine เบื้องต้นสำหรับ Phase 1 (จัดการบรรยากาศโต๊ะ & สถานะสาธารณะ)
 * ใน Phase 3 จะต่อยอดเป็น MixedTenGameEngine เต็มรูปแบบพร้อมสำรับ 52 ใบและการตรวจน็อก 3 คู่
 */
export function getPublicTableSnapshot() {
  const { room, logs } = memoryStore;
  return {
    roomId: room.roomId,
    atmosphere: room.atmosphere,
    roundNumber: room.roundNumber,
    status: room.status,
    activeSeatIndex: room.activeSeatIndex,
    deckCount: room.deckCount,
    discardTop: room.discardPile[room.discardPile.length - 1] || null,
    discardCount: room.discardPile.length,
    seats: room.seats,
    recentLogs: logs.slice(-12)
  };
}

export function toggleAtmosphere(nextMode) {
  const valid = ['warm-cream', 'misty-sage'];
  const target = valid.includes(nextMode)
    ? nextMode
    : memoryStore.room.atmosphere === 'warm-cream'
      ? 'misty-sage'
      : 'warm-cream';

  memoryStore.room.atmosphere = target;

  const entry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'atmosphere',
    actorName: 'Table Ambience',
    actorAvatar: target === 'warm-cream' ? '☀️' : '🌿',
    message: target === 'warm-cream'
      ? 'ปรับบรรยากาศโต๊ะเป็นโทน Warm Ceramic Cream'
      : 'ปรับบรรยากาศโต๊ะเป็นโทน Misty Sage Forest',
    accent: target === 'warm-cream' ? '#D98A4E' : '#5A9A6E',
    createdAt: new Date().toISOString()
  };

  memoryStore.logs.push(entry);
  if (memoryStore.logs.length > GAME_CONFIG.TABLE.MAX_ACTIVITY_LOGS) {
    memoryStore.logs.shift();
  }

  return { atmosphere: target, log: entry };
}