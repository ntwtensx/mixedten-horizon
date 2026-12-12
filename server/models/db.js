import mongoose from 'mongoose';
import { GAME_CONFIG, FULL_DECK_SIZE } from '../config/gameConfig.js';
import { EventLogModel } from './EventLog.js';

mongoose.set('sanitizeFilter', true);

export function createEmptySeat(seatIndex) {
  return {
    seatIndex,
    occupied: false,
    online: false,
    ready: false,
    waitingNextRound: false,
    hasGoldenWild: false,
    playerId: null,
    name: `ที่นั่งว่าง #${seatIndex + 1}`,
    avatar: '🪑',
    avatarImage: '',
    outfit: 'mage-robe',
    staff: 'crystal-orb',
    cardCount: 0,
    coins: 0,
    wins: 0,
    theme: GAME_CONFIG.THEME_PRESETS[seatIndex % GAME_CONFIG.THEME_PRESETS.length]
  };
}

export const memoryStore = {
  players: new Map(),
  room: {
    roomId: GAME_CONFIG.ROOM_ID_DEFAULT,
    atmosphere: 'warm-cream',
    roundNumber: 1,
    status: 'waiting', // 'waiting' | 'starting' | 'playing' | 'round_over'
    countdownSec: null,
    activeSeatIndex: 0,
    firstPlayerSeatIndex: null,
    turnPhase: 'draw', // 'draw' | 'discard'
    lastDrawSource: 'initial',
    lastDrawCard: null,
    lastDrawnCardByPlayer: {}, // { [playerId]: { cardId, at } }
    lastAction: null,
    lastRoundResult: null,
    tableRing: null,
    duel: null,
    berryStreak: { suit: null, count: 0 },
    seats: [0, 1, 2, 3].map((idx) => createEmptySeat(idx)),
    deck: [],
    deckCount: FULL_DECK_SIZE,
    discardPile: [],
    hands: {}
  },
  logs: [
    {
      id: 'init-1',
      type: 'system',
      actorName: 'โต๊ะจับคู่ผสมสิบ',
      actorAvatar: '🎴',
      message: 'เปิดโต๊ะกลมจับคู่ผสมสิบแล้ว เข้าระบบและกดพร้อมเพื่อเริ่มแจกการ์ดได้เลย',
      accent: '#D98A4E',
      createdAt: new Date().toISOString()
    }
  ]
};

let dbStatus = {
  mode: 'memory',
  connected: false,
  reason: 'MONGO_URI not configured'
};

export function getDbStatus() {
  return { ...dbStatus };
}

export function isMongoConnected() {
  return dbStatus.connected && mongoose.connection.readyState === 1;
}

export function pushActivityLog({
  type = 'system',
  actorName = 'โต๊ะจับคู่ผสมสิบ',
  actorAvatar = '✨',
  message,
  accent = '#D98A4E'
}) {
  const entry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    actorName,
    actorAvatar,
    message,
    accent,
    createdAt: new Date().toISOString()
  };

  memoryStore.logs.push(entry);
  if (memoryStore.logs.length > GAME_CONFIG.TABLE.MAX_ACTIVITY_LOGS) {
    memoryStore.logs.shift();
  }

  if (isMongoConnected()) {
    // เขียน Log ลง DB แบบ non-blocking ไม่ขวางคิวเกม
    EventLogModel.create({
      roomId: GAME_CONFIG.ROOM_ID_DEFAULT,
      type,
      actorName,
      actorAvatar,
      message,
      accent
    }).catch(() => {
      // ไม่ให้การบันทึก Log มาขัดจังหวะเกม
    });
  }

  return entry;
}

export async function hydrateRecentLogs() {
  if (!isMongoConnected()) return;
  try {
    const docs = await EventLogModel.find({ roomId: GAME_CONFIG.ROOM_ID_DEFAULT })
      .sort({ createdAt: -1 })
      .limit(18)
      .lean();

    if (docs.length > 0) {
      memoryStore.logs = docs.reverse().map((d) => ({
        id: String(d._id),
        type: d.type,
        actorName: d.actorName,
        actorAvatar: d.actorAvatar,
        message: d.message,
        accent: d.accent,
        createdAt: d.createdAt?.toISOString?.() || new Date().toISOString()
      }));
    }
  } catch (err) {
    console.warn('⚠️  [DB] โหลดประวัติเหตุการณ์ไม่สำเร็จ:', err.message);
  }
}

export async function initDatabase() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    dbStatus = { mode: 'memory', connected: false, reason: 'Running in Memory Fallback mode' };
    console.log('⚠️  [DB] ไม่พบ MONGO_URI -> เปิดโหมด Memory Fallback อัตโนมัติ');
    return dbStatus;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    dbStatus = { mode: 'mongodb', connected: true, reason: 'Connected to MongoDB' };
    console.log('✅ [DB] เชื่อมต่อ MongoDB สำเร็จ');
    await hydrateRecentLogs();
  } catch (err) {
    dbStatus = { mode: 'memory', connected: false, reason: `Fallback (${err.message})` };
    console.warn(`⚠️  [DB] เชื่อมต่อ MongoDB ไม่สำเร็จ -> สลับใช้ Memory Fallback (${err.message})`);
  }

  return dbStatus;
}