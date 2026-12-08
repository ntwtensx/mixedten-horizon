import mongoose from 'mongoose';
import { GAME_CONFIG } from '../config/gameConfig.js';

const roomStateSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true, default: GAME_CONFIG.ROOM_ID_DEFAULT },
    atmosphere: { type: String, enum: ['warm-cream', 'misty-sage'], default: 'warm-cream' },
    roundNumber: { type: Number, default: 1 },
    status: { type: String, enum: ['waiting', 'playing', 'round_over'], default: 'waiting' },
    activeSeatIndex: { type: Number, default: 0 },
    seats: { type: Array, default: [] },
    deckCount: { type: Number, default: 52 },
    discardTop: { type: mongoose.Schema.Types.Mixed, default: null },
    updatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const RoomStateModel = mongoose.models.RoomState || mongoose.model('RoomState', roomStateSchema);