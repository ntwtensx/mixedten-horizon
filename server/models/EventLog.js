import mongoose from 'mongoose';
import { GAME_CONFIG } from '../config/gameConfig.js';

const EVENT_LOG_TTL_SECONDS = 60 * 60 * 24 * 30; // เก็บ Log ย้อนหลัง 30 วัน

const eventLogSchema = new mongoose.Schema(
  {
    roomId: { type: String, default: GAME_CONFIG.ROOM_ID_DEFAULT, index: true },
    type: {
      type: String,
      enum: ['system', 'join', 'leave', 'draw', 'take', 'discard', 'knock', 'magic', 'theme', 'atmosphere'],
      default: 'system'
    },
    actorName: { type: String, default: 'Horizon Table' },
    actorAvatar: { type: String, default: '✨' },
    message: { type: String, required: true },
    accent: { type: String, default: '#D98A4E' },
    createdAt: { type: Date, default: Date.now, expires: EVENT_LOG_TTL_SECONDS }
  },
  { timestamps: false }
);

export const EventLogModel = mongoose.models.EventLog || mongoose.model('EventLog', eventLogSchema);