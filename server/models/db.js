import mongoose from 'mongoose';
import { GAME_CONFIG } from '../config/gameConfig.js';

/**
 * ตัวจัดการเชื่อมต่อฐานข้อมูลพร้อม Memory Fallback อัตโนมัติ
 * หากไม่ระบุ MONGO_URI หรือเชื่อมต่อไม่สำเร็จ ระบบจะทำงานต่อในหน่วยความจำโดยไม่แครช
 */
export const memoryStore = {
  players: new Map(),
  room: {
    roomId: GAME_CONFIG.ROOM_ID_DEFAULT,
    atmosphere: 'warm-cream',
    roundNumber: 1,
    status: 'waiting',
    activeSeatIndex: 0,
    seats: [
      { seatIndex: 0, occupied: false, playerId: null, name: 'ที่นั่งทิศใต้', avatar: '🪑', cardCount: 0, theme: GAME_CONFIG.THEME_PRESETS[0] },
      { seatIndex: 1, occupied: false, playerId: null, name: 'ที่นั่งทิศตะวันตก', avatar: '🪑', cardCount: 0, theme: GAME_CONFIG.THEME_PRESETS[1] },
      { seatIndex: 2, occupied: false, playerId: null, name: 'ที่นั่งทิศเหนือ', avatar: '🪑', cardCount: 0, theme: GAME_CONFIG.THEME_PRESETS[2] },
      { seatIndex: 3, occupied: false, playerId: null, name: 'ที่นั่งทิศตะวันออก', avatar: '🪑', cardCount: 0, theme: GAME_CONFIG.THEME_PRESETS[3] }
    ],
    deckCount: 52,
    discardPile: []
  },
  logs: [
    {
      id: 'init-1',
      type: 'system',
      actorName: 'MixedTen Table',
      actorAvatar: '🎴',
      message: 'เปิดโต๊ะ MixedTen-Horizon พร้อมรับผู้เล่นเข้าสู่รอบผสมสิบแล้ว',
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
  } catch (err) {
    dbStatus = { mode: 'memory', connected: false, reason: `Fallback (${err.message})` };
    console.warn(`⚠️  [DB] เชื่อมต่อ MongoDB ไม่สำเร็จ -> สลับใช้ Memory Fallback (${err.message})`);
  }

  return dbStatus;
}