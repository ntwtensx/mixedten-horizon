import crypto from 'crypto';
import mongoose from 'mongoose';
import { PlayerModel } from '../models/Player.js';
import { memoryStore, isMongoConnected } from '../models/db.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

const PIN_SALT = process.env.PIN_SALT || 'phasomsib-cozy-ceramic-salt-v1';
const MAX_AVATAR_IMAGE_CHARS = 75_000;
const MAX_AVATAR_CACHE_ENTRIES = 120;
const VALID_OUTFITS = GAME_CONFIG.OUTFITS || ['mage-robe', 'cozy-scarf', 'berry-knight', 'alchemist'];
const VALID_STAFFS = GAME_CONFIG.STAFFS || ['crystal-orb', 'crescent-moon', 'berry-wand', 'star-scepter'];

const AVATAR_URL_RE = /^\/api\/players\/([^/?#]+)\/avatar(?:\?.*)?$/;

const PUBLIC_PLAYER_AGG_PROJECT = {
  _id: 0,
  playerId: 1,
  name: 1,
  avatar: 1,
  hasAvatarImage: {
    $cond: [
      { $eq: [{ $type: '$avatarImage' }, 'string'] },
      { $gt: [{ $strLenCP: '$avatarImage' }, 0] },
      false
    ]
  },
  outfit: 1,
  staff: 1,
  theme: 1,
  coins: 1,
  wins: 1,
  roundsPlayed: 1,
  instantKnocks: 1,
  lastSeenAt: 1,
  updatedAt: 1
};

function normalizePlayerId(playerId) {
  if (typeof playerId !== 'string') return null;
  const t = playerId.trim();
  return t.length > 0 && t.length <= 64 ? t : null;
}

const _avatarBinaryCache = new Map();
const _avatarRawCache = new Map();

function setLruCache(map, key, value, maxSize = MAX_AVATAR_CACHE_ENTRIES) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > maxSize) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

function getLruCache(map, key) {
  if (!map.has(key)) return undefined;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}

function decodeDataUrlToBinary(dataUrl) {
  const m = /^data:(image\/(?:webp|jpeg|jpg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  const contentType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  const buf = Buffer.from(m[2], 'base64');
  const hash = crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
  return { buf, contentType, hash };
}

function toAvatarUrl(playerId, rawValue) {
  if (!playerId || !rawValue || typeof rawValue !== 'string') return '';
  if (rawValue.startsWith('/api/players/')) return rawValue;
  const decoded = decodeDataUrlToBinary(rawValue);
  if (!decoded) return '';
  setLruCache(_avatarBinaryCache, playerId, decoded);
  setLruCache(_avatarRawCache, playerId, rawValue);
  return `/api/players/${encodeURIComponent(playerId)}/avatar?v=${decoded.hash}`;
}

function resolvePublicAvatarUrl(doc) {
  if (!doc?.playerId) return '';
  if (doc.avatarImage) {
    return toAvatarUrl(doc.playerId, doc.avatarImage);
  }
  if (doc.hasAvatarImage) {
    const cached = _avatarBinaryCache.get(doc.playerId);
    const base = `/api/players/${encodeURIComponent(doc.playerId)}/avatar`;
    return cached?.hash ? `${base}?v=${cached.hash}` : base;
  }
  return '';
}

export async function getPlayerAvatarBinary(rawPlayerId) {
  const playerId = normalizePlayerId(rawPlayerId);
  if (!playerId) return null;
  const hit = getLruCache(_avatarBinaryCache, playerId);
  if (hit) return hit;

  let raw = '';
  if (isMongoConnected()) {
    const doc = await PlayerModel.findOne({ playerId }).select('avatarImage').lean();
    raw = typeof doc?.avatarImage === 'string' ? doc.avatarImage : '';
  } else {
    const found = memoryStore.players.get(playerId);
    raw = typeof found?.avatarImage === 'string' ? found.avatarImage : '';
  }
  if (!raw) return null;
  const decoded = decodeDataUrlToBinary(raw);
  if (!decoded) return null;
  setLruCache(_avatarBinaryCache, playerId, decoded);
  setLruCache(_avatarRawCache, playerId, raw);
  return decoded;
}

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

export function sanitizeAvatarImage(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const urlMatch = AVATAR_URL_RE.exec(trimmed);
  if (urlMatch) {
    let pid;
    try {
      pid = decodeURIComponent(urlMatch[1]);
    } catch {
      throw new Error('รูปโปรไฟล์ไม่ถูกต้อง');
    }
    return getLruCache(_avatarRawCache, pid) || '';
  }
  if (trimmed.length > MAX_AVATAR_IMAGE_CHARS) {
    throw new Error('ขนาดรูปโปรไฟล์ใหญ่เกินไป กรุณาเลือกรูปอื่น');
  }
  if (!/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพ PNG, JPG หรือ WebP เท่านั้น');
  }
  return trimmed;
}

export function sanitizeOutfit(outfit) {
  return VALID_OUTFITS.includes(outfit) ? outfit : 'mage-robe';
}

export function sanitizeStaff(staff) {
  return VALID_STAFFS.includes(staff) ? staff : 'crystal-orb';
}

export function toPublicPlayer(doc) {
  if (!doc) return null;
  return {
    playerId: doc.playerId,
    name: doc.name,
    avatar: doc.avatar || '🦊',
    avatarImage: resolvePublicAvatarUrl(doc),
    outfit: sanitizeOutfit(doc.outfit),
    staff: sanitizeStaff(doc.staff),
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
    const docs = await PlayerModel.aggregate([
      { $sort: { lastSeenAt: -1, createdAt: -1 } },
      { $limit: 40 },
      { $project: PUBLIC_PLAYER_AGG_PROJECT }
    ]);
    return docs.map(toPublicPlayer);
  }

  return Array.from(memoryStore.players.values())
    .sort((a, b) => new Date(b.lastSeenAt) - new Date(a.lastSeenAt))
    .slice(0, 40)
    .map(toPublicPlayer);
}

const LEADERBOARD_CACHE_TTL_MS = 10_000;
let _cachedTopAccounts = null;
let _cachedTopAccountsAt = 0;

export function invalidateLeaderboardCache() {
  _cachedTopAccountsAt = 0;
}

export async function getLeaderboard(onlinePlayerIds = new Set(), forceRefresh = false) {
  const now = Date.now();
  if (
    forceRefresh ||
    !_cachedTopAccounts ||
    now - _cachedTopAccountsAt >= LEADERBOARD_CACHE_TTL_MS
  ) {
    if (isMongoConnected()) {
      const docs = await PlayerModel.aggregate([
        { $sort: { wins: -1, coins: -1, lastSeenAt: -1 } },
        { $limit: 12 },
        { $project: PUBLIC_PLAYER_AGG_PROJECT }
      ]);
      _cachedTopAccounts = docs.map(toPublicPlayer);
    } else {
      _cachedTopAccounts = Array.from(memoryStore.players.values())
        .sort((a, b) => b.wins - a.wins || b.coins - a.coins)
        .slice(0, 12)
        .map(toPublicPlayer);
    }
    _cachedTopAccountsAt = now;
  }
  return _cachedTopAccounts.map((p) => ({
    ...p,
    online: onlinePlayerIds.has(p.playerId)
  }));
}

export async function getPlayerById(rawPlayerId) {
  const playerId = normalizePlayerId(rawPlayerId);
  if (!playerId) return null;
  if (isMongoConnected()) {
    const doc = await PlayerModel.findOne({ playerId }).select('-pinHash').lean();
    return doc ? toPublicPlayer(doc) : null;
  }
  const found = memoryStore.players.get(playerId);
  return found ? toPublicPlayer(found) : null;
}

export async function registerAccount({ name, pin, avatar, avatarImage, outfit, staff, theme }) {
  const cleanName = String(name || '').trim().slice(0, 24);
  if (cleanName.length < 2) {
    throw new Error('กรุณาตั้งชื่ออย่างน้อย 2 ตัวอักษร');
  }
  if (!/^\d{4}$/.test(String(pin || ''))) {
    throw new Error('กรุณาตั้งรหัส PIN เป็นตัวเลข 4 หลักเท่านั้น');
  }

  const cleanAvatar = String(avatar || '🦊').trim().slice(0, 4) || '🦊';
  const cleanAvatarImage = sanitizeAvatarImage(avatarImage);
  const cleanOutfit = sanitizeOutfit(outfit);
  const cleanStaff = sanitizeStaff(staff);
  const cleanTheme = sanitizeTheme(theme);
  const pinHash = hashPin(pin);
  const playerId = `pl_${crypto.randomBytes(6).toString('hex')}`;

  if (isMongoConnected()) {
    const existing = await PlayerModel.findOne({
      name: mongoose.trusted({ $regex: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') })
    }).select('_id').lean();
    if (existing) {
      throw new Error('ชื่อนี้มีผู้ใช้งานแล้ว กรุณาเลือกชื่ออื่นหรือเลือกจากรายชื่อบัญชี');
    }

    invalidateLeaderboardCache();
    const created = await PlayerModel.create({
      playerId,
      name: cleanName,
      pinHash,
      avatar: cleanAvatar,
      avatarImage: cleanAvatarImage,
      outfit: cleanOutfit,
      staff: cleanStaff,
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
    avatarImage: cleanAvatarImage,
    outfit: cleanOutfit,
    staff: cleanStaff,
    theme: cleanTheme,
    coins: GAME_CONFIG.SCORING.STARTING_COINS,
    wins: 0,
    roundsPlayed: 0,
    instantKnocks: 0,
    lastSeenAt: new Date().toISOString()
  };
  invalidateLeaderboardCache();
  memoryStore.players.set(playerId, record);
  return toPublicPlayer(record);
}

export async function loginWithPin({ playerId: rawPlayerId, pin }) {
  const playerId = normalizePlayerId(rawPlayerId);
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

export async function updatePlayerAppearance({ playerId: rawPlayerId, theme, avatar, avatarImage, outfit, staff }) {
  const playerId = normalizePlayerId(rawPlayerId);
  if (!playerId) throw new Error('ไม่พบรหัสผู้เล่น');
  const cleanTheme = sanitizeTheme(theme);
  const cleanAvatar = avatar ? String(avatar).trim().slice(0, 4) : null;
  // เก็บรูปเดิมใน DB ไว้ถ้าไคลเอนต์ส่ง URL รูปของตัวเองกลับมา (กันรูปหายหลังรีสตาร์ท)
  let hasAvatarImageField = avatarImage !== undefined;
  let cleanAvatarImage;
  if (hasAvatarImageField) {
    const trimmedImg = typeof avatarImage === 'string' ? avatarImage.trim() : '';
    const urlMatch = trimmedImg ? AVATAR_URL_RE.exec(trimmedImg) : null;
    if (urlMatch) {
      let urlPid = null;
      try {
        urlPid = decodeURIComponent(urlMatch[1]);
      } catch {
        throw new Error('รูปโปรไฟล์ไม่ถูกต้อง');
      }
      if (urlPid !== playerId) throw new Error('ไม่สามารถใช้รูปโปรไฟล์ของบัญชีอื่นได้');
      hasAvatarImageField = false;
    } else if (!trimmedImg) {
      cleanAvatarImage = '';
      _avatarBinaryCache.delete(playerId);
      _avatarRawCache.delete(playerId);
    } else {
      cleanAvatarImage = sanitizeAvatarImage(trimmedImg);
    }
  }
  const cleanOutfit = outfit !== undefined ? sanitizeOutfit(outfit) : undefined;
  const cleanStaff = staff !== undefined ? sanitizeStaff(staff) : undefined;

  if (isMongoConnected()) {
    const update = { theme: cleanTheme, lastSeenAt: new Date() };
    if (cleanAvatar) update.avatar = cleanAvatar;
    if (hasAvatarImageField) update.avatarImage = cleanAvatarImage;
    if (cleanOutfit) update.outfit = cleanOutfit;
    if (cleanStaff) update.staff = cleanStaff;

    invalidateLeaderboardCache();
    const updated = await PlayerModel.findOneAndUpdate(
      { playerId },
      { $set: update },
      { new: true }
    ).select('-pinHash').lean();

    if (!updated) throw new Error('ไม่พบบัญชีผู้เล่น');
    return toPublicPlayer(updated);
  }

  const record = memoryStore.players.get(playerId);
  if (!record) throw new Error('ไม่พบบัญชีผู้เล่น');
  record.theme = cleanTheme;
  if (cleanAvatar) record.avatar = cleanAvatar;
  if (hasAvatarImageField) record.avatarImage = cleanAvatarImage;
  if (cleanOutfit) record.outfit = cleanOutfit;
  if (cleanStaff) record.staff = cleanStaff;
  record.lastSeenAt = new Date().toISOString();
  invalidateLeaderboardCache();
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
      invalidateLeaderboardCache();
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
      ).select('-pinHash').lean();

      if (updated) updatedMap.set(pid, toPublicPlayer(updated));
    } else {
      const rec = memoryStore.players.get(pid);
      invalidateLeaderboardCache();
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