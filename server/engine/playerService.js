import crypto from 'crypto';
import { PlayerModel } from '../models/Player.js';
import { memoryStore, isMongoConnected } from '../models/db.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

const PIN_SALT = process.env.PIN_SALT || 'phasomsib-cozy-ceramic-salt-v1';

export function hashPin(pin) {
  return crypto.createHash('sha256').update(`${PIN_SALT}:${String(pin)}`).digest('hex');
}

export function sanitizeTheme(theme) {
  const hexRegex = /^#[0-9A-Fa-f]{6}$/;
  const start = hexRegex.test(theme?.start) ? theme.start : '#D98A4E';
  const end = hexRegex.test(theme?.end) ? theme.end : '#D49A2A';
  const rawAngle = Number(theme?.angle);
  const angle = Number.isFinite(rawAngle) ? Math.max(0, Math.min(360, Math.round(rawAngle))) : 135;
  return { start, end, angle };
}

export function toPublicPlayer(doc) {
  if (!doc) return null;
  return {
    playerId: doc.playerId,
    name: doc.name,
    avatar: doc.avatar || '🦊',
    theme: sanitizeTheme(doc.theme),
    coins: Number.isFinite(doc.coins) ? doc.coins : GAME_CONFIG.SCORING.STARTING_COINS,
    wins: Number.isFinite(doc.wins) ? doc.wins : 0,
    roundsPlayed: Number.isFinite(doc.roundsPlayed) ? doc.roundsPlayed : 0,
    instantKnocks: Number.isFinite(doc.instantKnocks) ? doc.instantKnocks : 0,
    lastSeenAt: doc.lastSeenAt || doc.updatedAt || new Date().toISOString()
  };
}

export async function listAccounts() {
  if (isMongoConnected()) {
    const docs = await PlayerModel.find({})
      .sort({ lastSeenAt: -1, createdAt: -1 })
      .limit(40)
      .lean();
    return docs.map(toPublicPlayer);
  }

  return Array.from(memoryStore.players.values())
    .sort((a, b) => new Date(b.lastSeenAt) - new Date(a.lastSeenAt))
    .map(toPublicPlayer);
}

export async function getLeaderboard(onlinePlayerIds = new Set()) {
  const accounts = await listAccounts();
  return accounts
    .sort((a, b) => b.wins - a.wins || b.coins - a.coins)
    .slice(0, 12)
    .map((p) => ({
      ...p,
      online: onlinePlayerIds.has(p.playerId)
    }));
}

export async function getPlayerById(playerId) {
  if (!playerId) return null;
  if (isMongoConnected()) {
    const doc = await PlayerModel.findOne({ playerId }).lean();
    return doc ? toPublicPlayer(doc) : null;
  }
  const found = memoryStore.players.get(playerId);
  return found ? toPublicPlayer(found) : null;
}

export async function registerAccount({ name, pin, avatar, theme }) {
  const cleanName = String(name || '').trim().slice(0, 24);
  if (cleanName.length < 2) {
    throw new Error('กรุณาตั้งชื่ออย่างน้อย 2 ตัวอักษร');
  }
  if (!/^\d{4}$/.test(String(pin || ''))) {
    throw new Error('กรุณาตั้งรหัส PIN เป็นตัวเลข 4 หลักเท่านั้น');
  }

  const cleanAvatar = String(avatar || '🦊').trim().slice(0, 4) || '🦊';
  const cleanTheme = sanitizeTheme(theme);
  const pinHash = hashPin(pin);
  const playerId = `pl_${crypto.randomBytes(6).toString('hex')}`;

  if (isMongoConnected()) {
    const existing = await PlayerModel.findOne({
      name: { $regex: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    }).lean();
    if (existing) {
      throw new Error('ชื่อนี้มีผู้ใช้งานแล้ว กรุณาเลือกชื่ออื่นหรือเลือกจากรายชื่อบัญชี');
    }

    const created = await PlayerModel.create({
      playerId,
      name: cleanName,
      pinHash,
      avatar: cleanAvatar,
      theme: cleanTheme,
      coins: GAME_CONFIG.SCORING.STARTING_COINS,
      wins: 0,
      roundsPlayed: 0,
      instantKnocks: 0,
      lastSeenAt: new Date()
    });
    return toPublicPlayer(created.toObject());
  }

  for (const p of memoryStore.players.values()) {
    if (p.name.toLowerCase() === cleanName.toLowerCase()) {
      throw new Error('ชื่อนี้มีผู้ใช้งานแล้ว กรุณาเลือกชื่ออื่นหรือเลือกจากรายชื่อบัญชี');
    }
  }

  const record = {
    playerId,
    name: cleanName,
    pinHash,
    avatar: cleanAvatar,
    theme: cleanTheme,
    coins: GAME_CONFIG.SCORING.STARTING_COINS,
    wins: 0,
    roundsPlayed: 0,
    instantKnocks: 0,
    lastSeenAt: new Date().toISOString()
  };
  memoryStore.players.set(playerId, record);
  return toPublicPlayer(record);
}

export async function loginWithPin({ playerId, pin }) {
  if (!playerId) throw new Error('กรุณาเลือกบัญชีก่อนเข้าสู่ระบบ');
  if (!/^\d{4}$/.test(String(pin || ''))) {
    throw new Error('รหัส PIN ต้องเป็นตัวเลข 4 หลัก');
  }

  const expectedHash = hashPin(pin);

  if (isMongoConnected()) {
    const doc = await PlayerModel.findOne({ playerId });
    if (!doc) throw new Error('ไม่พบบัญชีผู้เล่นนี้ในระบบ');
    if (doc.pinHash !== expectedHash) throw new Error('รหัส PIN 4 หลักไม่ถูกต้อง');

    doc.lastSeenAt = new Date();
    await doc.save();
    return toPublicPlayer(doc.toObject());
  }

  const record = memoryStore.players.get(playerId);
  if (!record) throw new Error('ไม่พบบัญชีผู้เล่นนี้ในระบบ');
  if (record.pinHash !== expectedHash) throw new Error('รหัส PIN 4 หลักไม่ถูกต้อง');

  record.lastSeenAt = new Date().toISOString();
  return toPublicPlayer(record);
}

export async function updatePlayerAppearance({ playerId, theme, avatar }) {
  if (!playerId) throw new Error('ไม่พบรหัสผู้เล่น');
  const cleanTheme = sanitizeTheme(theme);
  const cleanAvatar = avatar ? String(avatar).trim().slice(0, 4) : null;

  if (isMongoConnected()) {
    const update = { theme: cleanTheme, lastSeenAt: new Date() };
    if (cleanAvatar) update.avatar = cleanAvatar;

    const updated = await PlayerModel.findOneAndUpdate(
      { playerId },
      { $set: update },
      { new: true }
    ).lean();

    if (!updated) throw new Error('ไม่พบบัญชีผู้เล่น');
    return toPublicPlayer(updated);
  }

  const record = memoryStore.players.get(playerId);
  if (!record) throw new Error('ไม่พบบัญชีผู้เล่น');
  record.theme = cleanTheme;
  if (cleanAvatar) record.avatar = cleanAvatar;
  record.lastSeenAt = new Date().toISOString();
  return toPublicPlayer(record);
}

export async function recordRoundOutcome({
  winnerId,
  participantIds = [],
  winnerReward = GAME_CONFIG.SCORING.BASE_WIN_COINS,
  consolationCoins = GAME_CONFIG.SCORING.LOSER_CONSOLATION_COINS,
  isInstantKnock = false
}) {
  const updatedMap = new Map();

  for (const pid of participantIds) {
    const isWinner = pid === winnerId;
    const coinDelta = isWinner ? winnerReward : consolationCoins;
    const winDelta = isWinner ? 1 : 0;
    const instantDelta = isWinner && isInstantKnock ? 1 : 0;

    if (isMongoConnected()) {
      const updated = await PlayerModel.findOneAndUpdate(
        { playerId: pid },
        {
          $inc: {
            coins: coinDelta,
            wins: winDelta,
            roundsPlayed: 1,
            instantKnocks: instantDelta
          },
          $set: { lastSeenAt: new Date() }
        },
        { new: true }
      ).lean();

      if (updated) updatedMap.set(pid, toPublicPlayer(updated));
    } else {
      const rec = memoryStore.players.get(pid);
      if (rec) {
        rec.coins = (rec.coins || 0) + coinDelta;
        rec.wins = (rec.wins || 0) + winDelta;
        rec.roundsPlayed = (rec.roundsPlayed || 0) + 1;
        rec.instantKnocks = (rec.instantKnocks || 0) + instantDelta;
        rec.lastSeenAt = new Date().toISOString();
        updatedMap.set(pid, toPublicPlayer(rec));
      }
    }
  }

  return updatedMap;
}