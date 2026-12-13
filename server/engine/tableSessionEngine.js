import { getPublicFairyPickState, getPublicBanishedFairies } from './fairyEngine.js';
import { getPublicFoxMarketState, resetFoxMarketState } from './foxMarketEngine.js';
import { getPublicBanishedWitches } from './witchEngine.js';
import { getPublicEventDirectorState } from './eventDirector.js';
import { getPublicRuneEventState, getPublicTableTraps, getPublicPlayerCurses, resetAllRuneState } from './runeEngine.js';
import { gameActionQueue } from './actionQueue.js';
import { memoryStore, createEmptySeat, pushActivityLog } from '../models/db.js';
import { getPlayerById, updatePlayerAppearance, getLeaderboard } from './playerService.js';
import {
  dealRoundHands,
  getPrivateHandPayload,
  getPublicDuelState,
  clearDuelTimers,
  clearEventLocks,
  clearRingTimer,
  handleSeatVacatedDuringPlay
} from './mixedTenEngine.js';
import { GAME_CONFIG, FULL_DECK_SIZE } from '../config/gameConfig.js';

const socketToPlayer = new Map();
const playerSockets = new Map();
const disconnectTimers = new Map();

let countdownTimer = null;
let broadcastHook = null;

export function registerTableBroadcaster(fn) {
  broadcastHook = fn;
}

export function getOnlinePlayerIds() {
  return new Set(playerSockets.keys());
}

export function getSocketsForPlayer(playerId) {
  const set = playerSockets.get(playerId);
  return set ? Array.from(set) : [];
}

export function getReadySummary() {
  const occupiedSeats = memoryStore.room.seats.filter((s) => s.occupied);
  const readySeats = occupiedSeats.filter((s) => s.ready);
  const minPlayers = GAME_CONFIG.TABLE.MIN_PLAYERS;
  const canStart =
    occupiedSeats.length >= minPlayers &&
    readySeats.length === occupiedSeats.length &&
    memoryStore.room.status !== 'playing';

  return {
    occupiedCount: occupiedSeats.length,
    readyCount: readySeats.length,
    minPlayers,
    allReady: occupiedSeats.length > 0 && readySeats.length === occupiedSeats.length,
    canStart
  };
}

const ORBIT_NORMAL_SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const ORBIT_SUIT_ORDER = { hearts: 0, diamonds: 1, clubs: 2, spades: 3 };

function hashOrbitMaskSuit(seedStr) {
  let h = 2166136261;
  const str = String(seedStr || 'card');
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ORBIT_NORMAL_SUITS[(h >>> 0) % ORBIT_NORMAL_SUITS.length];
}

function resolveSeatHandCards(room, seat) {
  if (!seat?.occupied || !seat?.playerId) return [];
  const pid = seat.playerId;
  const stores = [
    room?.hands,
    memoryStore?.hands,
    room?.playerHands,
    memoryStore?.playerHands,
    room?.privateHands,
    memoryStore?.privateHands
  ];
  for (const store of stores) {
    if (!store) continue;
    if (store instanceof Map) {
      const v = store.get(pid) ?? store.get(seat.seatIndex);
      if (Array.isArray(v)) return v;
      if (v && Array.isArray(v.cards)) return v.cards;
    } else {
      const v = store[pid] ?? store[seat.seatIndex];
      if (Array.isArray(v)) return v;
      if (v && Array.isArray(v.cards)) return v.cards;
    }
  }
  if (Array.isArray(seat.hand)) return seat.hand;
  if (Array.isArray(seat.cards)) return seat.cards;
  return [];
}

function buildPublicOrbitSuits(room, seat) {
  if (room?.status !== 'playing' || !seat?.occupied || seat.waitingNextRound) return [];
  const hand = resolveSeatHandCards(room, seat);
  if (!hand.length) return [];
  const suits = hand.map((card, idx) => {
    if (card && (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden')) {
      return 'golden';
    }
    const isHiddenSpecial =
      !card ||
      card.type === 'black_cat' ||
      card.type === 'rainbow_burn' ||
      !ORBIT_NORMAL_SUITS.includes(card.suit);
    if (isHiddenSpecial) {
      // พรางแมวดำและการ์ดพิเศษอื่นเป็นสีผลไม้คงที่จาก ID (เปิดเผยเฉพาะเบอร์รีทอง)
      return hashOrbitMaskSuit(`${room.roundNumber || 1}:${seat.playerId}:${card?.id || idx}`);
    }
    return card.suit;
  });
  suits.sort((a, b) => {
    const oa = a === 'golden' ? -1 : (ORBIT_SUIT_ORDER[a] ?? 9);
    const ob = b === 'golden' ? -1 : (ORBIT_SUIT_ORDER[b] ?? 9);
    return oa - ob;
  });
  return suits;
}

export function getPublicTableSnapshot() {
  const { room, logs } = memoryStore;
  const topDiscard = room.discardPile[room.discardPile.length - 1] || null;
  return {
    roomId: room.roomId,
    atmosphere: room.atmosphere,
    roundNumber: room.roundNumber,
    status: room.status,
    countdownSec: room.countdownSec,
    activeSeatIndex: room.activeSeatIndex,
    firstPlayerSeatIndex: room.firstPlayerSeatIndex,
    turnPhase: room.turnPhase,
    turnDirection: room.turnDirection === -1 ? -1 : 1,
    // ageMs = อายุวงแหวน ณ ตอนส่ง (ให้ client นับต่อจากเวลาเครื่องตัวเอง กันนาฬิกาเพี้ยน)
    tableRing: room.tableRing
      ? { ...room.tableRing, ageMs: Math.max(0, Date.now() - (room.tableRing.updatedAt || Date.now())) }
      : null,
    duel: getPublicDuelState(),
    activeRuneEvent: getPublicRuneEventState(),
    tableTraps: getPublicTableTraps(),
    playerCurses: getPublicPlayerCurses(),
    eventState: getPublicEventDirectorState(),
    banishedWitches: getPublicBanishedWitches(),
    banishedFairies: getPublicBanishedFairies(),
    activeFairyPick: getPublicFairyPickState(),
    activeFoxMarket: getPublicFoxMarketState(),
    berryStreak: room.berryStreak ? { ...room.berryStreak } : { suit: null, count: 0 },
    lastAction: room.lastAction,
    resetVote: getPublicResetVoteState(),
    tutorialShow: getPublicTutorialShowState(),
    lastRoundResult: room.lastRoundResult,
    deckCount: room.deckCount,
    discardTop: topDiscard
      ? room.tableTraps?.sporeVeil
        ? {
            id: topDiscard.id,
            hidden: true,
            rank: '?',
            suit: null,
            discardedByPlayerId: null
          }
        : {
            id: topDiscard.id,
            rank: topDiscard.rank,
            suit: topDiscard.suit,
            discardedByPlayerId: topDiscard.discardedByPlayerId || null
          }
      : null,
    discardCount: room.discardPile.length,
    readySummary: getReadySummary(),
    seats: room.seats.map((s) => {
      const hand = s.occupied && s.playerId ? room.hands?.[s.playerId] || [] : [];
      const hasGoldenWild =
        room.status === 'playing' &&
        hand.some(
          (c) => c && (c.type === 'golden_wild' || c.rank === 'WILD' || c.suit === 'golden')
        );
      return {
        ...s,
        hasGoldenWild,
        orbitSuits: buildPublicOrbitSuits(room, s)
      };
    }),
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

export function cancelRoundCountdown(reasonMessage = null) {
  const wasCounting = Boolean(countdownTimer || memoryStore.room.status === 'starting');
  if (countdownTimer) {
    clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  if (memoryStore.room.status === 'starting') {
    memoryStore.room.status = 'waiting';
    memoryStore.room.countdownSec = null;
  }
  return wasCounting ? reasonMessage : null;
}

async function emitFullSync(toastText = null, accent = '#D98A4E', syncHands = false) {
  if (!broadcastHook) return;
  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  broadcastHook({
    snapshot: getPublicTableSnapshot(),
    leaderboard,
    toast: toastText ? { text: toastText, accent } : null,
    syncHands
  });
}

export async function startRoundNow({ triggeredByName = 'โต๊ะจับคู่ผสมสิบ' } = {}) {
  memoryStore.room.tutorialShow = null;
  cancelRoundCountdown();
  clearDuelTimers();
  clearEventLocks();
  resetAllRuneState();
  clearRingTimer();

  const summary = getReadySummary();
  const occupiedSeats = memoryStore.room.seats.filter((s) => s.occupied);

  if (occupiedSeats.length < GAME_CONFIG.TABLE.MIN_PLAYERS) {
    throw new Error(`ต้องมีผู้เล่นบนโต๊ะอย่างน้อย ${GAME_CONFIG.TABLE.MIN_PLAYERS} คน`);
  }
  if (!summary.allReady) {
    throw new Error('ยังมีผู้เล่นที่ยังไม่ได้กดพร้อมบนโต๊ะ');
  }

  if (memoryStore.room.status === 'round_over') {
    memoryStore.room.roundNumber += 1;
  }

  const firstIdx =
    memoryStore.room.firstPlayerSeatIndex === null
      ? occupiedSeats[Math.floor(Math.random() * occupiedSeats.length)].seatIndex
      : (() => {
          const currentPos = occupiedSeats.findIndex(
            (s) => s.seatIndex === memoryStore.room.firstPlayerSeatIndex
          );
          const nextPos = currentPos >= 0 ? (currentPos + 1) % occupiedSeats.length : 0;
          return occupiedSeats[nextPos].seatIndex;
        })();

  memoryStore.room.status = 'playing';
  memoryStore.room.countdownSec = null;
  memoryStore.room.firstPlayerSeatIndex = firstIdx;

  const { deckCount } = dealRoundHands(firstIdx);

  const firstSeat = memoryStore.room.seats[firstIdx];
  const log = await pushActivityLog({
    type: 'system',
    actorName: triggeredByName,
    actorAvatar: '🎴',
    message: `เริ่มรอบที่ ${memoryStore.room.roundNumber}! แจกการ์ดแล้ว — ${firstSeat.name} เริ่มก่อน (6 ใบ) • กองจั่วเหลือ ${deckCount} ใบ`,
    accent: '#2A9D8F'
  });

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  return {
    log,
    firstSeat,
    snapshot: getPublicTableSnapshot(),
    leaderboard
  };
}

function beginAutoCountdown() {
  if (countdownTimer || memoryStore.room.status === 'playing' || memoryStore.room.status === 'starting') return;

  memoryStore.room.status = 'starting';
  memoryStore.room.countdownSec = 3;

  const scheduleNextTick = () => {
    countdownTimer = setTimeout(() => {
      countdownTimer = null;
      gameActionQueue
        .enqueue('table:auto_countdown_tick', async () => {
          if (memoryStore.room.status !== 'starting') return;

          const summary = getReadySummary();
          if (!summary.canStart) {
            cancelRoundCountdown();
            await emitFullSync('ยกเลิกการนับถอยหลังเนื่องจากสถานะผู้เล่นเปลี่ยนไป', '#C95B49', false);
            return;
          }

          const nextSec = (memoryStore.room.countdownSec ?? 1) - 1;
          if (nextSec > 0) {
            memoryStore.room.countdownSec = nextSec;
            await emitFullSync(null, '#D98A4E', false);
            scheduleNextTick();
            return;
          }

          try {
            const started = await startRoundNow({ triggeredByName: 'ระบบโต๊ะอัตโนมัติ' });
            await emitFullSync(started.log.message, '#2A9D8F', true);
          } catch (err) {
            memoryStore.room.status = 'waiting';
            memoryStore.room.countdownSec = null;
            await emitFullSync(err.message, '#C95B49', false);
          }
        })
        .catch((err) => {
          console.warn('⚠️  [CountdownTimer]:', err?.message || err);
        });
    }, 1000);
  };

  scheduleNextTick();
}

export async function togglePlayerReady({ playerId, ready }) {
  const seat = findPlayerSeat(playerId);
  if (!seat) {
    throw new Error('ยังไม่ได้นั่งที่โต๊ะเลย กดพร้อมไม่ได้นะ');
  }
  if (memoryStore.room.status === 'playing') {
    throw new Error('รอบเกมกำลังดำเนินอยู่แล้ว');
  }

  if (memoryStore.room.status === 'round_over') {
    memoryStore.room.roundNumber += 1;
    memoryStore.room.status = 'waiting';
    memoryStore.room.deck = [];
    memoryStore.room.deckCount = FULL_DECK_SIZE;
    memoryStore.room.discardPile = [];
    memoryStore.room.hands = {};
    memoryStore.room.lastDrawnCardByPlayer = {};
    memoryStore.room.duel = null;
    memoryStore.room.tableRing = null;
    memoryStore.room.berryStreak = { suit: null, count: 0 };
    memoryStore.room.seats.forEach((s) => {
      s.cardCount = 0;
      s.waitingNextRound = false;
      s.hasGoldenWild = false;
    });
  }

  const nextReady = typeof ready === 'boolean' ? ready : !seat.ready;
  seat.ready = nextReady;

  let toastMsg = nextReady ? `${seat.name} กดพร้อมแล้ว!` : `${seat.name} ยกเลิกสถานะพร้อม`;

  const log = await pushActivityLog({
    type: 'system',
    actorName: seat.name,
    actorAvatar: seat.avatar,
    message: toastMsg,
    accent: nextReady ? '#2A9D8F' : '#8C7A6B'
  });

  const summary = getReadySummary();
  if (summary.canStart) {
    beginAutoCountdown();
    toastMsg = `พร้อมครบ ${summary.readyCount} คนแล้ว! แจกการ์ดรอบที่ ${memoryStore.room.roundNumber} ใน 3 วินาที...`;
  } else {
    const canceled = cancelRoundCountdown('ยกเลิกการนับถอยหลังแล้ว');
    if (canceled) toastMsg = `${seat.name} ยกเลิกพร้อม — หยุดการนับถอยหลัง`;
  }

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  return {
    seat: { ...seat },
    log,
    toastMsg,
    snapshot: getPublicTableSnapshot(),
    leaderboard
  };
}

export async function resetRoundToLobby({ playerId } = {}) {
  clearResetVoteState();
  cancelRoundCountdown();
  clearDuelTimers();
  clearEventLocks();
  resetFoxMarketState();
  resetAllRuneState();
  clearRingTimer();

  const actor = playerId ? findPlayerSeat(playerId) : null;
  if (memoryStore.room.status === 'playing' || memoryStore.room.status === 'round_over') {
    memoryStore.room.roundNumber += 1;
  }

  memoryStore.room.status = 'waiting';
  memoryStore.room.countdownSec = null;
  memoryStore.room.deck = [];
  memoryStore.room.deckCount = FULL_DECK_SIZE;
  memoryStore.room.discardPile = [];
  memoryStore.room.hands = {};
  memoryStore.room.lastDrawnCardByPlayer = {};
  memoryStore.room.duel = null;
  memoryStore.room.tableRing = null;
  memoryStore.room.berryStreak = { suit: null, count: 0 };
  memoryStore.room.lastRoundResult = null;

  for (const seat of memoryStore.room.seats) {
    seat.ready = false;
    seat.waitingNextRound = false;
    seat.hasGoldenWild = false;
    seat.cardCount = 0;
  }

  const log = await pushActivityLog({
    type: 'system',
    actorName: actor?.name || 'โต๊ะจับคู่ผสมสิบ',
    actorAvatar: actor?.avatar || '🔄',
    message: `ตั้งโต๊ะรอบที่ ${memoryStore.room.roundNumber} แล้ว — กดพร้อมครบเมื่อไหร่แจกไพ่เลย!`,
    accent: '#D98A4E'
  });

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  return {
    log,
    snapshot: getPublicTableSnapshot(),
    leaderboard
  };
}

export async function joinTableAutoSeat({ socketId, playerId }) {
  const player = await getPlayerById(playerId);
  if (!player) {
    throw new Error('ไม่เจอบัญชีผู้เล่น ลองล็อกอินเข้าโต๊ะใหม่อีกทีนะ');
  }

  cancelGraceTimer(playerId);

  socketToPlayer.set(socketId, playerId);
  if (!playerSockets.has(playerId)) {
    playerSockets.set(playerId, new Set());
  }
  playerSockets.get(playerId).add(socketId);

  let seat = findPlayerSeat(playerId);
  let newlySeated = false;

  if (seat) {
    seat.online = true;
    seat.name = player.name;
    seat.avatar = player.avatar;
    seat.avatarImage = player.avatarImage || '';
    seat.outfit = player.outfit || 'mage-robe';
    seat.staff = player.staff || 'crystal-orb';
    seat.theme = player.theme;
    seat.coins = player.coins;
    seat.wins = player.wins;
  } else {
    let emptySeat = memoryStore.room.seats.find((s) => !s.occupied);
    if (!emptySeat && memoryStore.room.status !== 'playing') {
      const vacatedBot = [...memoryStore.room.seats]
        .reverse()
        .find((s) => s.occupied && String(s.playerId || '').startsWith('bot_'));
      if (vacatedBot) {
        const vacatedBotId = vacatedBot.playerId;
        memoryStore.room.seats[vacatedBot.seatIndex] = createEmptySeat(vacatedBot.seatIndex);
        emptySeat = memoryStore.room.seats[vacatedBot.seatIndex];
        await syncResetVoteAfterSeatLeave(vacatedBotId);
      }
    }
    if (emptySeat) {
      const joinedMidRound = memoryStore.room.status === 'playing';
      seat = emptySeat;
      seat.occupied = true;
      seat.online = true;
      seat.ready = false;
      seat.waitingNextRound = joinedMidRound;
      seat.playerId = player.playerId;
      seat.name = player.name;
      seat.avatar = player.avatar;
      seat.avatarImage = player.avatarImage || '';
      seat.outfit = player.outfit || 'mage-robe';
      seat.staff = player.staff || 'crystal-orb';
      seat.theme = player.theme;
      seat.coins = player.coins;
      seat.wins = player.wins;
      seat.cardCount = 0;
      newlySeated = true;

      if (memoryStore.room.status === 'starting') {
        cancelRoundCountdown();
      }
    }
  }

  let log = null;
  if (newlySeated && seat) {
    log = await pushActivityLog({
      type: 'join',
      actorName: player.name,
      actorAvatar: player.avatar,
      message: seat.waitingNextRound
        ? `${player.name} นั่งรอเข้าเล่นรอบถัดไป (ที่นั่ง #${seat.seatIndex + 1})`
        : `${player.name} เข้าสู่โต๊ะกลมจับคู่ผสมสิบอัตโนมัติ (ที่นั่ง #${seat.seatIndex + 1})`,
      accent: player.theme.start
    });
  }

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  const privateHand = getPrivateHandPayload(player.playerId);

  return {
    player,
    seatIndex: seat ? seat.seatIndex : -1,
    newlySeated,
    waitingNextRound: Boolean(seat?.waitingNextRound),
    spectator: !seat,
    privateHand,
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

    if (memoryStore.room.status === 'starting' && !getReadySummary().canStart) {
      cancelRoundCountdown();
    }
    if (memoryStore.room.status === 'playing') {
      handleSeatVacatedDuringPlay(idx, targetId);
    }
    await syncResetVoteAfterSeatLeave(targetId);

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
    if (set.size > 0) return null;
    playerSockets.delete(playerId);
  }

  const seat = findPlayerSeat(playerId);
  if (seat) {
    seat.online = false;

    cancelGraceTimer(playerId);
    const timer = setTimeout(() => {
      disconnectTimers.delete(playerId);
      gameActionQueue
        .enqueue('player:disconnect_grace_expire', async () => {
          if (playerSockets.has(playerId)) return;

          const currentSeat = findPlayerSeat(playerId);
          if (currentSeat) {
            const leftName = currentSeat.name;
            const leftAvatar = currentSeat.avatar;
            const idx = currentSeat.seatIndex;
            memoryStore.room.seats[idx] = createEmptySeat(idx);

            if (memoryStore.room.status === 'starting' && !getReadySummary().canStart) {
              cancelRoundCountdown();
            }
            if (memoryStore.room.status === 'playing') {
              handleSeatVacatedDuringPlay(idx, playerId);
            }
            await syncResetVoteAfterSeatLeave(playerId);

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
        })
        .catch((err) => {
          console.warn('⚠️  [DisconnectGraceTimer]:', err?.message || err);
        });
    }, GAME_CONFIG.TABLE.DISCONNECT_GRACE_MS);

    disconnectTimers.set(playerId, timer);
  }

  return {
    playerId,
    snapshot: getPublicTableSnapshot()
  };
}

export async function syncPlayerTheme({ playerId, theme, avatar, avatarImage, outfit, staff }) {
  const updated = await updatePlayerAppearance({ playerId, theme, avatar, avatarImage, outfit, staff });

  const seat = findPlayerSeat(playerId);
  if (seat) {
    seat.theme = updated.theme;
    seat.avatar = updated.avatar;
    seat.avatarImage = updated.avatarImage || '';
    seat.outfit = updated.outfit || 'mage-robe';
    seat.staff = updated.staff || 'crystal-orb';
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

// =============================================================================
// ระบบโหวตยืนยันเริ่มรอบใหม่ (ต้องยืนยันครบทุกคนบนโต๊ะก่อนเสมอ)
// =============================================================================
let resetVoteTimer = null;

export function clearResetVoteState() {
  if (resetVoteTimer) {
    clearTimeout(resetVoteTimer);
    resetVoteTimer = null;
  }
  if (memoryStore?.room) {
    memoryStore.room.resetVote = null;
  }
}

export async function syncResetVoteAfterSeatLeave(vacatedPlayerId) {
  const room = memoryStore?.room;
  const rv = room?.resetVote;
  if (!rv) return null;

  // หากรอบเกมถูกยกเลิกกลับหน้า waiting ไปแล้ว (เช่น คนเหลือไม่ถึงขั้นต่ำ) ให้ล้างโหวตที่ค้างทันที
  if (room.status === 'waiting') {
    clearResetVoteState();
    return { cleared: true, approvedAll: false };
  }

  const seatedSet = new Set(
    room.seats.filter((s) => s.occupied && s.playerId).map((s) => s.playerId)
  );
  rv.requiredPlayerIds = (rv.requiredPlayerIds || []).filter(
    (pid) => pid !== vacatedPlayerId && seatedSet.has(pid)
  );
  if (rv.votes && vacatedPlayerId) {
    delete rv.votes[vacatedPlayerId];
  }

  const approvedCount = rv.requiredPlayerIds.filter((pid) => rv.votes?.[pid] === true).length;
  if (rv.requiredPlayerIds.length === 0 || approvedCount === 0) {
    clearResetVoteState();
    return { cleared: true, approvedAll: false };
  }

  if (approvedCount >= rv.requiredPlayerIds.length) {
    const requesterId = seatedSet.has(rv.requesterId)
      ? rv.requesterId
      : rv.requiredPlayerIds[0];
    clearResetVoteState();
    await resetRoundToLobby({ playerId: requesterId });
    return { cleared: true, approvedAll: true };
  }

  return { cleared: false, approvedAll: false, resetVote: getPublicResetVoteState() };
}

export function getPublicResetVoteState() {
  const rv = memoryStore?.room?.resetVote;
  if (!rv) return null;
  const approvedIds = Object.keys(rv.votes || {}).filter((pid) => rv.votes[pid] === true);
  return {
    id: rv.id,
    requesterId: rv.requesterId,
    requesterName: rv.requesterName,
    requiredPlayerIds: [...rv.requiredPlayerIds],
    approvedPlayerIds: approvedIds,
    approvedCount: approvedIds.length,
    totalRequired: rv.requiredPlayerIds.length,
    expiresAt: rv.expiresAt,
    remainingMs: Math.max(0, (rv.expiresAt || 0) - Date.now())
  };
}

export function requestResetLobbyVote(playerId, onExpired) {
  const room = memoryStore.room;
  const requesterSeat = room.seats.find((s) => s.occupied && s.playerId === playerId);
  if (!requesterSeat) {
    throw new Error('เฉพาะผู้เล่นที่นั่งบนโต๊ะเท่านั้นที่ขอเริ่มรอบใหม่ได้');
  }

  const occupiedPlayers = room.seats
    .filter((s) => s.occupied && s.playerId)
    .map((s) => s.playerId);

  // ถ้าอยู่คนเดียวบนโต๊ะ ไม่ต้องรอใคร รีเซ็ตได้ทันที
  if (occupiedPlayers.length <= 1) {
    clearResetVoteState();
    return {
      approvedAll: true,
      toastText: `${requesterSeat.name} เริ่มรอบใหม่แล้ว`
    };
  }

  // หากมีโหวตค้างอยู่แล้ว ให้ถือว่ากดยืนยันโหวตนั้น
  if (room.resetVote) {
    return submitResetLobbyVote(playerId, true);
  }

  const voteId = `rv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const expiresAt = Date.now() + 20000;
  room.resetVote = {
    id: voteId,
    requesterId: playerId,
    requesterName: requesterSeat.name,
    requiredPlayerIds: occupiedPlayers,
    votes: { [playerId]: true },
    expiresAt
  };

  if (resetVoteTimer) clearTimeout(resetVoteTimer);
  resetVoteTimer = setTimeout(() => {
    resetVoteTimer = null;
    gameActionQueue
      .enqueue('game:reset_vote_expire', async () => {
        const curr = memoryStore.room?.resetVote;
        if (curr && curr.id === voteId) {
          clearResetVoteState();
          await onExpired?.();
        }
      })
      .catch((err) => {
        console.warn('⚠️  [ResetVoteTimer]:', err?.message || err);
      });
  }, 20000);

  return {
    approvedAll: false,
    cancelled: false,
    resetVote: getPublicResetVoteState(),
    toastText: `${requesterSeat.name} ขอเริ่มรอบใหม่! รอทุกคนยืนยัน (1/${occupiedPlayers.length})`
  };
}

export function submitResetLobbyVote(playerId, approve = true) {
  const room = memoryStore.room;
  const rv = room.resetVote;
  if (!rv) {
    throw new Error('ไม่มีคำขอเริ่มรอบใหม่ที่กำลังรอการยืนยัน');
  }
  const seat = room.seats.find((s) => s.occupied && s.playerId === playerId);
  if (!seat || !rv.requiredPlayerIds.includes(playerId)) {
    throw new Error('คุณไม่ได้อยู่ในรายชื่อผู้มีสิทธิ์ยืนยันรอบนี้');
  }

  if (!approve) {
    clearResetVoteState();
    return {
      approvedAll: false,
      cancelled: true,
      toastText: `${seat.name} ปฏิเสธการเริ่มรอบใหม่ — เล่นรอบปัจจุบันต่อ!`
    };
  }

  rv.votes[playerId] = true;
  const approvedCount = rv.requiredPlayerIds.filter((pid) => rv.votes[pid] === true).length;

  if (approvedCount >= rv.requiredPlayerIds.length) {
    clearResetVoteState();
    return {
      approvedAll: true,
      cancelled: false,
      toastText: 'ทุกคนยืนยันครบแล้ว! กำลังเริ่มรอบใหม่...'
    };
  }

  return {
    approvedAll: false,
    cancelled: false,
    resetVote: getPublicResetVoteState(),
    toastText: `${seat.name} ยืนยันเริ่มรอบใหม่แล้ว (${approvedCount}/${rv.requiredPlayerIds.length})`
  };
}


// =============================================================================
// ระบบฉายทูทอเรียลไกด์นางฟ้าสีทองแบบซิงก์พร้อมกันทั้งโต๊ะ (Watch Together)
// =============================================================================
const TUTORIAL_TOTAL_STEPS = 7;

export function getPublicTutorialShowState() {
  const show = memoryStore.room.tutorialShow;
  if (!show || !show.active) return null;
  return {
    id: show.id,
    active: true,
    hostPlayerId: show.hostPlayerId,
    hostName: show.hostName,
    hostAvatar: show.hostAvatar || '✨',
    stepIndex: show.stepIndex,
    totalSteps: show.totalSteps || TUTORIAL_TOTAL_STEPS,
    isPlayingAuto: Boolean(show.isPlayingAuto),
    updatedAt: show.updatedAt
  };
}

export function openTutorialShow({ playerId, playerName, playerAvatar } = {}) {
  const room = memoryStore.room;
  if (!playerId) {
    throw new Error('เข้ามานั่งที่โต๊ะก่อนค่อยเปิดฉายไกด์นะ');
  }
  if (room.status !== 'waiting') {
    throw new Error('โหมดฉายพร้อมกันทั้งโต๊ะใช้ได้เฉพาะตอนรอเริ่มรอบ (กดดูแบบส่วนตัวได้ตลอดเวลา)');
  }
  const seat = room.seats.find((s) => s.occupied && s.playerId === playerId) || null;
  const hostName = seat?.name || playerName || 'ผู้เล่น';
  const hostAvatar = seat?.avatar || playerAvatar || '✨';

  room.tutorialShow = {
    id: `tut_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    active: true,
    hostPlayerId: playerId,
    hostName,
    hostAvatar,
    stepIndex: 0,
    totalSteps: TUTORIAL_TOTAL_STEPS,
    isPlayingAuto: true,
    updatedAt: Date.now()
  };

  return {
    tutorialShow: getPublicTutorialShowState(),
    toastText: `✨ ${hostName} เปิดทูทอเรียลนางฟ้าสีทองให้ดูพร้อมกันทั้งโต๊ะ!`
  };
}

function isTutorialHostOnline(room, hostPlayerId) {
  if (!hostPlayerId) return false;
  return (
    playerSockets.has(hostPlayerId) ||
    room.seats.some((s) => s.occupied && s.online && s.playerId === hostPlayerId)
  );
}

export function syncTutorialShowStep({ playerId, stepIndex, isPlayingAuto } = {}) {
  const room = memoryStore.room;
  const show = room.tutorialShow;
  if (!show || !show.active) {
    throw new Error('ยังไม่ได้เปิดโหมดฉายทูทอเรียลพร้อมกันทั้งโต๊ะ');
  }
  if (!playerId) {
    throw new Error('เข้ามานั่งที่โต๊ะก่อนค่อยกดเปลี่ยนหน้าไกด์นะ');
  }

  // Host คุมสไลด์ได้เสมอ หรือหาก Host ออกจากห้องไปแล้วให้คนอื่นคุมต่อได้
  const hostStillOnline = isTutorialHostOnline(room, show.hostPlayerId);
  if (hostStillOnline && playerId !== show.hostPlayerId) {
    throw new Error(`ตอนนี้ ${show.hostName} กำลังคุมหน้าไกด์ของโต๊ะอยู่`);
  }

  const maxIdx = (show.totalSteps || TUTORIAL_TOTAL_STEPS) - 1;
  if (typeof stepIndex === 'number' && Number.isFinite(stepIndex)) {
    show.stepIndex = Math.max(0, Math.min(maxIdx, Math.floor(stepIndex)));
  }
  if (typeof isPlayingAuto === 'boolean') {
    show.isPlayingAuto = isPlayingAuto;
  }
  show.updatedAt = Date.now();

  return { tutorialShow: getPublicTutorialShowState() };
}

export function closeTutorialShow({ playerId } = {}) {
  const room = memoryStore.room;
  const show = room.tutorialShow;
  if (!show || !show.active) {
    return { closed: false, tutorialShow: null };
  }
  if (!playerId) {
    throw new Error('เข้ามานั่งที่โต๊ะก่อนค่อยกดปิดไกด์นะ');
  }

  const hostStillOnline = isTutorialHostOnline(room, show.hostPlayerId);
  if (hostStillOnline && playerId !== show.hostPlayerId) {
    throw new Error(`เฉพาะ ${show.hostName} เท่านั้นที่ปิดของทั้งโต๊ะได้ (กด "ซ่อนเฉพาะจอฉัน" แทนได้เลย)`);
  }

  const hostName = show.hostName;
  room.tutorialShow = null;
  return {
    closed: true,
    tutorialShow: null,
    toastText: `✨ ${hostName} ปิดทูทอเรียลไกด์ของโต๊ะแล้ว`
  };
}
