import { memoryStore, createEmptySeat, pushActivityLog } from '../models/db.js';
import { getPlayerById, updatePlayerAppearance, getLeaderboard } from './playerService.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

// ติดตามการเชื่อมต่อ Socket <-> Player และตัวหน่วงเวลาลุกจากที่นั่งตอนรีเฟรชหน้า
const socketToPlayer = new Map();
const playerSockets = new Map();
const disconnectTimers = new Map();

export function getOnlinePlayerIds() {
  return new Set(playerSockets.keys());
}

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
    seats: room.seats.map((s) => ({ ...s })),
    recentLogs: logs.slice(-16)
  };
}

function findPlayerSeat(playerId) {
  return memoryStore.room.seats.find((s) => s.occupied && s.playerId === playerId) || null;
}

function cancelGraceTimer(playerId) {
  const timer = disconnectTimers.get(playerId);
  if (timer) {
    clearTimeout(timer);
    disconnectTimers.delete(playerId);
  }
}

export async function joinTableAutoSeat({ socketId, playerId }) {
  const player = await getPlayerById(playerId);
  if (!player) {
    throw new Error('ไม่พบข้อมูลบัญชีผู้เล่น กรุณาเข้าสู่ระบบใหม่');
  }

  cancelGraceTimer(playerId);

  // ผูก Socket กับ Player
  socketToPlayer.set(socketId, playerId);
  if (!playerSockets.has(playerId)) {
    playerSockets.set(playerId, new Set());
  }
  playerSockets.get(playerId).add(socketId);

  // ตรวจสอบว่ามีที่นั่งอยู่แล้วหรือไม่
  let seat = findPlayerSeat(playerId);
  let newlySeated = false;

  if (seat) {
    seat.online = true;
    seat.name = player.name;
    seat.avatar = player.avatar;
    seat.theme = player.theme;
    seat.coins = player.coins;
    seat.wins = player.wins;
  } else {
    // หาที่นั่งว่างอัตโนมัติ (0 -> 3)
    const emptySeat = memoryStore.room.seats.find((s) => !s.occupied);
    if (emptySeat) {
      seat = emptySeat;
      seat.occupied = true;
      seat.online = true;
      seat.playerId = player.playerId;
      seat.name = player.name;
      seat.avatar = player.avatar;
      seat.theme = player.theme;
      seat.coins = player.coins;
      seat.wins = player.wins;
      seat.cardCount = 0;
      newlySeated = true;
    }
  }

  let log = null;
  if (newlySeated && seat) {
    log = await pushActivityLog({
      type: 'join',
      actorName: player.name,
      actorAvatar: player.avatar,
      message: `${player.name} เข้าสู่โต๊ะกลมจับคู่ผสมสิบอัตโนมัติ (ที่นั่ง #${seat.seatIndex + 1})`,
      accent: player.theme.start
    });
  }

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());

  return {
    player,
    seatIndex: seat ? seat.seatIndex : -1,
    newlySeated,
    spectator: !seat,
    log,
    snapshot: getPublicTableSnapshot(),
    leaderboard
  };
}

export async function leaveTableExplicit({ socketId, playerId }) {
  const targetId = playerId || socketToPlayer.get(socketId);
  if (socketId) socketToPlayer.delete(socketId);

  if (!targetId) {
    return {
      snapshot: getPublicTableSnapshot(),
      leaderboard: await getLeaderboard(getOnlinePlayerIds())
    };
  }

  cancelGraceTimer(targetId);

  const set = playerSockets.get(targetId);
  if (set) {
    if (socketId) set.delete(socketId);
    if (set.size === 0 || !socketId) {
      playerSockets.delete(targetId);
    }
  }

  let log = null;
  const seat = findPlayerSeat(targetId);
  if (seat) {
    const leavingName = seat.name;
    const leavingAvatar = seat.avatar;
    const idx = seat.seatIndex;
    memoryStore.room.seats[idx] = createEmptySeat(idx);

    log = await pushActivityLog({
      type: 'system',
      actorName: leavingName,
      actorAvatar: leavingAvatar,
      message: `${leavingName} ลุกออกจากโต๊ะจับคู่ผสมสิบ`,
      accent: '#7D6C5E'
    });
  }

  return {
    log,
    snapshot: getPublicTableSnapshot(),
    leaderboard: await getLeaderboard(getOnlinePlayerIds())
  };
}

export function handleSocketDisconnect(socketId, onVacateSeat) {
  const playerId = socketToPlayer.get(socketId);
  socketToPlayer.delete(socketId);
  if (!playerId) return null;

  const set = playerSockets.get(playerId);
  if (set) {
    set.delete(socketId);
    if (set.size > 0) {
      // ยังเปิดแท็บอื่นอยู่
      return null;
    }
    playerSockets.delete(playerId);
  }

  const seat = findPlayerSeat(playerId);
  if (seat) {
    seat.online = false;

    // หน่วงเวลา 12 วินาที เผื่อผู้เล่นรีเฟรชหน้าเว็บ จะไม่เสียที่นั่งเดิม
    cancelGraceTimer(playerId);
    const timer = setTimeout(async () => {
      disconnectTimers.delete(playerId);
      if (playerSockets.has(playerId)) return;

      const currentSeat = findPlayerSeat(playerId);
      if (currentSeat) {
        const leftName = currentSeat.name;
        const leftAvatar = currentSeat.avatar;
        const idx = currentSeat.seatIndex;
        memoryStore.room.seats[idx] = createEmptySeat(idx);

        const log = await pushActivityLog({
          type: 'system',
          actorName: leftName,
          actorAvatar: leftAvatar,
          message: `${leftName} ขาดการเชื่อมต่อและคืนที่นั่งว่างแล้ว`,
          accent: '#8C7A6B'
        });

        const leaderboard = await getLeaderboard(getOnlinePlayerIds());
        onVacateSeat?.({
          log,
          snapshot: getPublicTableSnapshot(),
          leaderboard
        });
      }
    }, GAME_CONFIG.TABLE.DISCONNECT_GRACE_MS);

    disconnectTimers.set(playerId, timer);
  }

  return {
    playerId,
    snapshot: getPublicTableSnapshot()
  };
}

export async function syncPlayerTheme({ playerId, theme, avatar }) {
  const updated = await updatePlayerAppearance({ playerId, theme, avatar });

  const seat = findPlayerSeat(playerId);
  if (seat) {
    seat.theme = updated.theme;
    seat.avatar = updated.avatar;
  }

  const log = await pushActivityLog({
    type: 'theme',
    actorName: updated.name,
    actorAvatar: updated.avatar,
    message: `${updated.name} ปรับเฉดสีประจำตัวใหม่`,
    accent: updated.theme.start
  });

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());

  return {
    player: updated,
    log,
    snapshot: getPublicTableSnapshot(),
    leaderboard
  };
}

export async function toggleAtmosphere(nextMode) {
  const valid = ['warm-cream', 'misty-sage'];
  const target = valid.includes(nextMode)
    ? nextMode
    : memoryStore.room.atmosphere === 'warm-cream'
      ? 'misty-sage'
      : 'warm-cream';

  memoryStore.room.atmosphere = target;

  const log = await pushActivityLog({
    type: 'atmosphere',
    actorName: 'บรรยากาศโต๊ะ',
    actorAvatar: target === 'warm-cream' ? '☀️' : '🌿',
    message:
      target === 'warm-cream'
        ? 'สลับบรรยากาศเป็นโทน Warm Ceramic Cream'
        : 'สลับบรรยากาศเป็นโทน Misty Sage Forest',
    accent: target === 'warm-cream' ? '#D98A4E' : '#5A9A6E'
  });

  return { atmosphere: target, log };
}