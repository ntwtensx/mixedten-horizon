import mongoose from 'mongoose';
import { GAME_CONFIG } from '../config/gameConfig.js';

const gradientThemeSchema = new mongoose.Schema(
  {
    start: { type: String, default: '#D98A4E' },
    end: { type: String, default: '#D49A2A' },
    angle: { type: Number, default: 135, min: 0, max: 360 }
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    playerId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 24 },
    pinHash: { type: String, required: true },
    avatar: { type: String, default: '🦊' },
    avatarImage: { type: String, default: '' },
    outfit: { type: String, default: 'mage-robe' },
    staff: { type: String, default: 'crystal-orb' },
    theme: { type: gradientThemeSchema, default: () => ({}) },
    coins: { type: Number, default: GAME_CONFIG.SCORING.STARTING_COINS },
    wins: { type: Number, default: 0 },
    roundsPlayed: { type: Number, default: 0 },
    instantKnocks: { type: Number, default: 0 },
    lastSeenAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const PlayerModel = mongoose.models.Player || mongoose.model('Player', playerSchema);