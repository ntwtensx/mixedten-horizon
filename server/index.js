import {
  existsSync as _verExistsSync, readFileSync as _verReadFileSync } from 'node:fs';

const _versionFileUrl = new URL('../client/dist/version.json', import.meta.url);
let _cachedServerBuildInfo = null;

function getServerBuildInfo() {
  if (_cachedServerBuildInfo) return _cachedServerBuildInfo;
  try {
    if (_verExistsSync(_versionFileUrl)) {
      const parsed = JSON.parse(_verReadFileSync(_versionFileUrl, 'utf8'));
      if (parsed && parsed.buildId) {
        _cachedServerBuildInfo = parsed;
        return _cachedServerBuildInfo;
      }
    }
  } catch (err) {
    console.warn('⚠️  [Version] Failed to read dist/version.json:', err.message);
  }
  const commit = (process.env.RENDER_GIT_COMMIT || 'dev').slice(0, 7);
  _cachedServerBuildInfo = {
    buildId: process.env.RENDER_GIT_COMMIT ? `${commit}-srv` : 'dev-local',
    commit,
    builtAt: new Date().toISOString()
  };
  return _cachedServerBuildInfo;
}

import http from 'http';
import path from 'path';
import fs from 'fs';
import {
  fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { initDatabase, getDbStatus, memoryStore } from './models/db.js';
import { gameActionQueue } from './engine/actionQueue.js';
import { addBotToTable, removeBotFromTable, startBotLoop } from './engine/botEngine.js';
import { getLeaderboard,
  getPlayerAvatarBinary
} from './engine/playerService.js';
import {
  registerTableBroadcaster,
  getPublicTableSnapshot,
  getOnlinePlayerIds,
  getSocketsForPlayer,
  joinTableAutoSeat,
  leaveTableExplicit,
  handleSocketDisconnect,
  syncPlayerTheme,
  toggleAtmosphere,
  togglePlayerReady,
  startRoundNow,
  resetRoundToLobby
,
  requestResetLobbyVote,
  submitResetLobbyVote,
  openTutorialShow,
  syncTutorialShowStep,
  closeTutorialShow
} from './engine/tableSessionEngine.js';
import {
  registerDuelNotifier,
  getPrivateHandPayload,
  performDrawFromDeck,
  performTakeLatestDiscard,
  performDiscardCard,
  performDeclareKnock,
  submitDuelChoice,
  submitDuelSwapCard
} from './engine/mixedTenEngine.js';
import {
  registerRuneNotifier,
  getPrivateRuneState,
  armPlayerRune,
  submitRuneCardPick,
  selectAstralPeekTarget
,
  cancelArmedRune
} from './engine/runeEngine.js';
import {
  registerFairyNotifier,
  getPrivateFairyPickState,
  resolveFairyPick
} from './engine/fairyEngine.js';
import { registerFoxMarketHandlers, claimFoxMarketChest, getPlayerFoxTradeCardId } from './engine/foxMarketEngine.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3001;
const CLIENT_DIST = path.resolve(__dirname, '../client/dist');

const app = express();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.use('/', healthRoutes);
app.use('/', authRoutes);

let onlineSockets = 0;

function requireSocketPlayerId(socket) {
  const pid = socket?.data?.playerId;
  if (!pid || typeof pid !== 'string') {
    throw new Error('เข้าโต๊ะก่อนค่อยเล่นนะ');
  }
  return pid;
}

function emitPrivateRuneState(playerId) {
  if (!playerId) return;
  const payload = getPrivateRuneState(playerId);
  const sids = getSocketsForPlayer(playerId);
  for (const sid of sids) {
    io.to(sid).emit('rune:private_state', payload);
  }
}

function syncAllPrivateRunes() {
  for (const seat of memoryStore.room.seats) {
    if (!seat.occupied || !seat.playerId) continue;
    emitPrivateRuneState(seat.playerId);
  }
}

function emitSecretRuneAttached(playerId, secretRune) {
  if (!playerId || !secretRune) return;
  const sids = getSocketsForPlayer(playerId);
  for (const sid of sids) {
    io.to(sid).emit('rune:secret_attached', secretRune);
  }
}

function emitActivatedPeeks(activatedPeeks) {
  if (!Array.isArray(activatedPeeks) || activatedPeeks.length === 0) return;
  for (const item of activatedPeeks) {
    const sids = getSocketsForPlayer(item.playerId);
    for (const sid of sids) {
      io.to(sid).emit('rune:peek_session', item.session);
    }
    emitPrivateRuneState(item.playerId);
  }
  // ส่งสัญญาณพื้นหลังดวงตาพิศวงให้ทุกคนบนโต๊ะโดยไม่เปิดเผยผู้ร่ายหรือเป้าหมายใดๆ
  io.emit('rune:astral_presence', {
    id: `ap_open_${Date.now()}`,
    intensity: 'watching',
    durationMs: 7500
  });
}

function syncAllPrivateHands() {
  for (const seat of memoryStore.room.seats) {
    if (!seat.occupied || !seat.playerId) continue;
    const payload = {
      ...getPrivateHandPayload(seat.playerId),
      foxTradeCardId: getPlayerFoxTradeCardId(seat.playerId)
    };
    const socketIds = getSocketsForPlayer(seat.playerId);
    for (const sid of socketIds) {
      io.to(sid).emit('hand:private', payload);
    }
  }
}

function isAuditSpecialCard(card) {
  if (!card) return false;
  return Boolean(
    card.type === 'rainbow_burn' ||
      card.type === 'berry_witch' ||
      card.type === 'berry_fairy' ||
      card.type === 'black_cat' ||
      card.type === 'fox_market' ||
      card.type === 'golden_wild' ||
      card.rank === 'WILD' ||
      card.rank === 'CAT' ||
      card.rank === 'FOX' ||
      card.suit === 'golden' ||
      card.suit === 'black_cat' ||
      card.suit === 'fox_market'
  );
}

function buildAuditDeckSnapshot() {
  const room = memoryStore.room;
  const deck = Array.isArray(room.deck) ? room.deck : [];
  const discardPile = Array.isArray(room.discardPile) ? room.discardPile : [];
  const seatByPlayerId = new Map();
  for (const s of room.seats || []) {
    if (s?.occupied && s.playerId) seatByPlayerId.set(s.playerId, s);
  }

  // room.deck.pop() จั่วจากท้ายอาร์เรย์ -> กลับด้านให้ index 0 คือใบถัดไปที่จะออก (#1)
  let prevSpecialOrder = null;
  const specialGaps = [];
  const drawQueue = [];
  for (let i = deck.length - 1, order = 1; i >= 0; i -= 1, order += 1) {
    const c = deck[i] || {};
    const special = isAuditSpecialCard(c);
    let gapFromPrevSpecial = null;
    if (special) {
      if (prevSpecialOrder !== null) {
        gapFromPrevSpecial = order - prevSpecialOrder - 1;
        specialGaps.push(gapFromPrevSpecial);
      }
      prevSpecialOrder = order;
    }
    drawQueue.push({
      drawOrder: order,
      rawIndex: i,
      id: c.id || `deck_${i}`,
      rank: c.rank ?? null,
      suit: c.suit ?? null,
      type: c.type || 'normal',
      name: c.name || null,
      runeType: c.runeType || c.secretRune?.type || c.attachedRune?.type || null,
      sticky: Boolean(c.sticky),
      stickySuit: c.stickySuit || null,
      isSpecial: special,
      gapFromPrevSpecial
    });
  }

  // room.discardPile.push() ทิ้งต่อท้ายอาร์เรย์ -> กลับด้านให้ index 0 คือใบที่ทิ้งล่าสุด (#1)
  const discardStack = [];
  for (let i = discardPile.length - 1, order = 1; i >= 0; i -= 1, order += 1) {
    const c = discardPile[i] || {};
    const owner = c.discardedByPlayerId ? seatByPlayerId.get(c.discardedByPlayerId) : null;
    discardStack.push({
      stackOrder: order,
      rawIndex: i,
      id: c.id || `disc_${i}`,
      rank: c.rank ?? null,
      suit: c.suit ?? null,
      type: c.type || 'normal',
      name: c.name || null,
      isSpecial: isAuditSpecialCard(c),
      discardedByName: owner?.name || null,
      discardedByAvatar: owner?.avatar || null,
      discardedBySeatIndex: typeof c.discardedBySeatIndex === 'number' ? c.discardedBySeatIndex : owner?.seatIndex ?? null
    });
  }

  const specialCount = drawQueue.filter((c) => c.isSpecial).length;
  const minGap = specialGaps.length > 0 ? Math.min(...specialGaps) : null;
  const maxGap = specialGaps.length > 0 ? Math.max(...specialGaps) : null;
  const avgGap =
    specialGaps.length > 0
      ? Number((specialGaps.reduce((a, b) => a + b, 0) / specialGaps.length).toFixed(1))
      : null;

  return {
    updatedAt: Date.now(),
    status: room.status || 'waiting',
    roundNumber: room.roundNumber || 0,
    activeSeatIndex: room.activeSeatIndex ?? -1,
    turnDirection: room.turnDirection === -1 ? -1 : 1,
    deckCount: deck.length,
    discardCount: discardPile.length,
    specialStats: {
      totalSpecialInDeck: specialCount,
      minGap,
      maxGap,
      avgGap
    },
    tableTraps: {
      stickyHoney: room.tableTraps?.stickyHoney
        ? { suit: room.tableTraps.stickyHoney.suit || null }
        : null,
      acidDeck: Boolean(room.tableTraps?.acidDeck),
      acidDiscard: Boolean(room.tableTraps?.acidDiscard),
      sporeVeil: room.tableTraps?.sporeVeil
        ? { remainingTurns: room.tableTraps.sporeVeil.remainingTurns || 1 }
        : null,
      frostSeal: Boolean(room.tableTraps?.frostSeal)
    },
    seats: (room.seats || [])
      .filter((s) => s?.occupied)
      .map((s) => ({
        seatIndex: s.seatIndex,
        name: s.name,
        avatar: s.avatar,
        cardCount: s.cardCount || 0,
        isActive: s.seatIndex === room.activeSeatIndex
      })),
    drawQueue,
    discardStack
  };
}

function emitAuditDeckState() {
  const auditRoom = io.sockets.adapter.rooms.get('audit:deck');
  if (!auditRoom || auditRoom.size === 0) return;
  io.to('audit:deck').emit('audit:deck_state', buildAuditDeckSnapshot());
}

function broadcastTableState(snapshot, leaderboard, toast = null, syncHands = false) {
  io.emit('table:snapshot', {
    ...snapshot,
    onlineCount: onlineSockets,
    db: getDbStatus(),
    leaderboard
  });
  emitAuditDeckState();
  if (syncHands) {
    syncAllPrivateHands();
    syncAllPrivateRunes();
  }
  if (toast?.text) {
    io.emit('toast:announce', toast);
  }
}

function emitPrivateSwapPayloads(privateSwapPayloads) {
  if (!Array.isArray(privateSwapPayloads)) return;
  for (const swap of privateSwapPayloads) {
    const sids = getSocketsForPlayer(swap.playerId);
    for (const sid of sids) {
      io.to(sid).emit('duel:swap_private', swap);
    }
  }
}

function emitPrivateBerryStormPayloads(privateBerryStormPayloads) {
  if (!Array.isArray(privateBerryStormPayloads)) return;
  for (const item of privateBerryStormPayloads) {
    const sids = getSocketsForPlayer(item.playerId);
    for (const sid of sids) {
      io.to(sid).emit('berry:storm_private', item);
    }
  }
}

registerTableBroadcaster(({ snapshot, leaderboard, toast, syncHands }) => {
  broadcastTableState(snapshot, leaderboard, toast, Boolean(syncHands));
});

registerDuelNotifier(
  async ({
    toast,
    syncHands,
    syncRunes,
    duelExplosion,
    duelSwapArc,
    privateSwapPayloads,
    activatedPeeks,
    runeFxList,
    privateTeaPayload
  } = {}) => {
    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    broadcastTableState(getPublicTableSnapshot(), leaderboard, toast, Boolean(syncHands));

    if (syncRunes && !syncHands) {
      syncAllPrivateRunes();
    }
    if (duelExplosion) {
      io.emit('duel:explosion', duelExplosion);
    }
    if (duelSwapArc) {
      io.emit('duel:swap_arc', duelSwapArc);
    }
    if (Array.isArray(runeFxList) && runeFxList.length > 0) {
      for (const fx of runeFxList) io.emit('rune:fx', fx);
    }
    if (privateTeaPayload?.playerId) {
      const sids = getSocketsForPlayer(privateTeaPayload.playerId);
      for (const sid of sids) io.to(sid).emit('rune:tea_private', privateTeaPayload);
    }
    emitPrivateSwapPayloads(privateSwapPayloads);
    emitActivatedPeeks(activatedPeeks);
  }
);

registerRuneNotifier(
  async ({
    toast,
    syncHands,
    syncRunes,
    runeVfx,
    runeFxList,
    privateTeaPayload,
    privateRuneEventPayloads,
    activatedPeeks
  } = {}) => {
    if (Array.isArray(privateRuneEventPayloads)) {
      for (const item of privateRuneEventPayloads) {
        const sids = getSocketsForPlayer(item.playerId);
        for (const sid of sids) {
          io.to(sid).emit('rune:event_private', item);
        }
      }
    }

    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    broadcastTableState(getPublicTableSnapshot(), leaderboard, toast, Boolean(syncHands));

    if (syncRunes && !syncHands) {
      syncAllPrivateRunes();
    }
    if (runeVfx) {
      io.emit('rune:vfx', runeVfx);
    }
    if (Array.isArray(runeFxList) && runeFxList.length > 0) {
      for (const fx of runeFxList) io.emit('rune:fx', fx);
    }
    if (privateTeaPayload?.playerId) {
      const sids = getSocketsForPlayer(privateTeaPayload.playerId);
      for (const sid of sids) io.to(sid).emit('rune:tea_private', privateTeaPayload);
    }
    emitActivatedPeeks(activatedPeeks);
  }
);

registerFairyNotifier(
  async ({ toast, syncHands, syncRunes, privateResolution, publicResolution } = {}) => {
    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    broadcastTableState(getPublicTableSnapshot(), leaderboard, toast, Boolean(syncHands));
    if (syncRunes && !syncHands) {
      syncAllPrivateRunes();
    }
    if (privateResolution?.playerId) {
      const sids = getSocketsForPlayer(privateResolution.playerId);
      for (const sid of sids) {
        io.to(sid).emit('fairy:resolved_private', privateResolution);
      }
    }
    if (publicResolution) {
      io.emit('fairy:resolved', publicResolution);
    }
  }
);

io.on('connection', async (socket) => {
  socket.emit('server:version', getServerBuildInfo());
  onlineSockets += 1;

  const initialLeaderboard = await getLeaderboard(getOnlinePlayerIds());
  socket.emit('table:snapshot', {
    ...getPublicTableSnapshot(),
    onlineCount: onlineSockets,
    db: getDbStatus(),
    leaderboard: initialLeaderboard
  });

  io.emit('server:online_count', { onlineCount: onlineSockets });

  socket.on('audit:subscribe', (ack) => {
    socket.join('audit:deck');
    const payload = buildAuditDeckSnapshot();
    socket.emit('audit:deck_state', payload);
    if (typeof ack === 'function') ack({ ok: true, ...payload });
  });

  socket.on('audit:unsubscribe', () => {
    socket.leave('audit:deck');
  });

  socket.on('audit:refresh', (ack) => {
    const payload = buildAuditDeckSnapshot();
    socket.emit('audit:deck_state', payload);
    if (typeof ack === 'function') ack({ ok: true, ...payload });
  });

  socket.on('player:join_table', async ({ playerId } = {}, ack) => {
    try {
      const requestedPlayerId = typeof playerId === 'string' ? playerId.trim() : '';
      if (!requestedPlayerId || requestedPlayerId.startsWith('bot_')) {
        throw new Error('รหัสผู้เล่นไม่ถูกต้อง ลองล็อกอินใหม่อีกทีนะ');
      }

      const result = await gameActionQueue.enqueue('player:join_table', async () => {
        if (socket.data.playerId && socket.data.playerId !== requestedPlayerId) {
          await leaveTableExplicit({ socketId: socket.id, playerId: socket.data.playerId });
        }
        const joined = await joinTableAutoSeat({ socketId: socket.id, playerId: requestedPlayerId });
        socket.data.playerId = joined.player.playerId;
        return joined;
      });

      const boundPlayerId = result.player.playerId;

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        result.log ? { text: result.log.message, accent: result.log.accent } : null,
        false
      );

      const privateRuneState = getPrivateRuneState(boundPlayerId);
      socket.emit('hand:private', result.privateHand);
      socket.emit('rune:private_state', privateRuneState);
      const activeFairy = getPrivateFairyPickState(boundPlayerId);
      if (activeFairy) socket.emit('fairy:pick_private', activeFairy);

      if (typeof ack === 'function') {
        ack({
          ok: true,
          player: result.player,
          seatIndex: result.seatIndex,
          waitingNextRound: result.waitingNextRound,
          spectator: result.spectator,
          privateHand: result.privateHand ? { ...result.privateHand, foxTradeCardId: getPlayerFoxTradeCardId(result.player?.playerId) } : result.privateHand,
          privateRuneState
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('player:toggle_ready', async ({ ready } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('player:toggle_ready', async () => {
        return togglePlayerReady({ playerId, ready });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        { text: result.toastMsg, accent: result.seat.ready ? '#2A9D8F' : '#8C7A6B' },
        true
      );

      if (typeof ack === 'function') ack({ ok: true, seat: result.seat });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:start_round', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:start_round', async () => {
        const seat = memoryStore.room.seats.find((s) => s.occupied && s.playerId === playerId);
        if (!seat) {
          throw new Error('เฉพาะผู้เล่นที่นั่งบนโต๊ะเท่านั้นที่เริ่มรอบได้');
        }
        return startRoundNow({ triggeredByName: seat.name || 'ผู้เล่นบนโต๊ะ' });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        { text: result.log.message, accent: '#2A9D8F' },
        true
      );

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:draw_deck', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:draw_deck', async () => {
        return performDrawFromDeck(playerId);
      });

      if (result.secretRune) {
        emitSecretRuneAttached(playerId, result.secretRune);
      }

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      const drawToastAccent = result.isFoxMarket
        ? '#D97706'
        : result.isBlackCatDraw
          ? result.blackCatEventPayload?.colorA || '#F59E0B'
          : result.isBerryFairy
            ? result.fairyEventPayload?.colorA || '#EC4899'
            : result.isBerryWitch
              ? result.witchEventPayload?.colorA || '#8A6BC1'
              : result.isRainbowBurn
                ? '#8A6BC1'
                : '#D98A4E';

      if (result.isBerryWitch) {
        for (const item of result.privateWitchPayloads || []) {
          const sids = getSocketsForPlayer(item.playerId);
          for (const sid of sids) {
            io.to(sid).emit('witch:triggered_private', item);
          }
        }
      }

      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: drawToastAccent },
        true
      );

      if (result.isRainbowBurn) {
        for (const item of result.privateBurnPayloads || []) {
          const sids = getSocketsForPlayer(item.playerId);
          for (const sid of sids) {
            io.to(sid).emit('rainbow:burn_private', item);
          }
        }
        io.emit('rainbow:burn', result.burnEventPayload);
      }

      if (result.isBerryWitch) {
        io.emit('witch:triggered', result.witchEventPayload);
      }

      if (result.isBlackCatDraw) {
        if (result.privateBlackCatPayload) {
          const sids = getSocketsForPlayer(playerId);
          for (const sid of sids) {
            io.to(sid).emit('blackcat:drawn_private', result.privateBlackCatPayload);
          }
        }
        io.emit('blackcat:drawn', result.blackCatEventPayload);
      }

      if (result.isBerryFairy) {
        if (result.privateFairyPick) {
          const sids = getSocketsForPlayer(playerId);
          for (const sid of sids) {
            io.to(sid).emit('fairy:pick_private', result.privateFairyPick);
          }
        }
        io.emit('fairy:triggered', result.fairyEventPayload);
      }

      if (result.runeFxList?.length) {
        for (const fx of result.runeFxList) io.emit('rune:fx', fx);
      }
      if (result.privateAcidPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateAcidPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:acid_private', result.privateAcidPayload);
      }
      if (result.privateTeaPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateTeaPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:tea_private', result.privateTeaPayload);
      }
      if (result.runeTrigger?.activatedPeeks?.length) {
        emitActivatedPeeks(result.runeTrigger.activatedPeeks);
      }

      if (typeof ack === 'function') {
        ack({
          ok: true,
          isRainbowBurn: Boolean(result.isRainbowBurn),
          isBerryWitch: Boolean(result.isBerryWitch),
          isBerryFairy: Boolean(result.isBerryFairy),
          isBlackCatDraw: Boolean(result.isBlackCatDraw),
          blackCatEvent: result.blackCatEventPayload || null,
          fairyEvent: result.fairyEventPayload || null,
          witchEvent: result.witchEventPayload || null,
          card: result.drawnCard || null,
          secretRune: result.secretRune || null,
          actionId: result.actionId
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:take_discard', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:take_discard', async () => {
        return performTakeLatestDiscard(playerId);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#2A9D8F' },
        true
      );

      if (result.runeFxList?.length) {
        for (const fx of result.runeFxList) io.emit('rune:fx', fx);
      }
      if (result.privateAcidPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateAcidPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:acid_private', result.privateAcidPayload);
      }
      if (result.privateTeaPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateTeaPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:tea_private', result.privateTeaPayload);
      }
      if (result.runeTrigger?.activatedPeeks?.length) {
        emitActivatedPeeks(result.runeTrigger.activatedPeeks);
      }

      if (typeof ack === 'function') {
        ack({ ok: true, card: result.takenCard, actionId: result.actionId });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:discard_card', async ({ cardId } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:discard_card', async () => {
        return performDiscardCard(playerId, cardId);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());

      if (result.berryStormEvent) {
        emitPrivateBerryStormPayloads(result.privateBerryStormPayloads);
      }

      const isStormDuel = Boolean(result.triggeredDuel && result.berryStormEvent);
      const primaryToast = isStormDuel
        ? {
            text: `⛈️⚡ ดวลพลังเวทกลางพายุทอนาโด${result.berryStormEvent.fruitName}! การ์ดในมือจะถูกยำสุ่มระหว่างดวล!`,
            accent: '#8A6BC1'
          }
        : result.berryStormEvent
          ? { text: result.toastText, accent: '#D94B5A' }
          : result.runeTrigger?.toast || {
              text: result.toastText,
              accent: result.triggeredDuel ? '#8A6BC1' : '#3B9AB2'
            };

      broadcastTableState(getPublicTableSnapshot(), leaderboard, primaryToast, true);

      if (result.berryStormEvent) {
        io.emit('berry:storm', result.berryStormEvent);
      }

      if (result.isBlackCatDiscard) {
        if (result.privateBlackCatPayload) {
          const sids = getSocketsForPlayer(playerId);
          for (const sid of sids) {
            io.to(sid).emit('blackcat:discarded_private', result.privateBlackCatPayload);
          }
        }
        io.emit('blackcat:discarded', result.blackCatEventPayload);
      }

      if (result.runeFxList?.length) {
        for (const fx of result.runeFxList) io.emit('rune:fx', fx);
      }
      if (result.privateAcidPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateAcidPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:acid_private', result.privateAcidPayload);
      }
      if (result.privateTeaPayload?.playerId) {
        const sids = getSocketsForPlayer(result.privateTeaPayload.playerId);
        for (const sid of sids) io.to(sid).emit('rune:tea_private', result.privateTeaPayload);
      }
      if (result.runeTrigger?.activatedPeeks?.length) {
        emitActivatedPeeks(result.runeTrigger.activatedPeeks);
      }

      if (typeof ack === 'function') {
        ack({
          ok: true,
          discarded: result.discarded,
          actionId: result.actionId,
          triggeredDuel: result.triggeredDuel,
          isStormDuel,
          triggeredBerryStorm: Boolean(result.berryStormEvent),
          triggeredRuneEvent: Boolean(result.runeTrigger?.startedBlockingEvent),
          isBlackCatDiscard: Boolean(result.isBlackCatDiscard)
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // =========================================================================
  // Socket ระบบรูนอักขระ
  // - Tier 3 (พักจั่ว): จองแท่นวงกลมด้านบน -> Broadcast ให้ทุกคนเห็นวงกลมเรืองแสงลับทันที
  // - Tier 4 (เนตรส่อง): เงียบสนิทเฉพาะเจ้าตัว
  // =========================================================================
  socket.on('fox:claim_chest', async ({ chestIndex } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('fox:claim_chest', async () => {
        return claimFoxMarketChest(playerId, chestIndex);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(getPublicTableSnapshot(), leaderboard, result.toast, true);

      const sids = getSocketsForPlayer(playerId);
      for (const sid of sids) {
        io.to(sid).emit('fox:claimed_private', {
          marketId: result.marketId,
          chestIndex: result.chestIndex,
          takenCard: result.takenCard,
          givenCard: result.givenCard
        });
      }

      if (typeof ack === 'function') {
        ack({ ok: true, takenCard: result.takenCard, givenCard: result.givenCard });
      }
    } catch (err) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: err?.message || 'คว้ากล่องไม่ทัน!' });
      }
    }
  });

  socket.on('fairy:resolve_pick', async ({ choiceIndex, exchangeHandCardId } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('fairy:resolve_pick', async () => {
        return resolveFairyPick(playerId, { choiceIndex, exchangeHandCardId });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(getPublicTableSnapshot(), leaderboard, result.toast, true);

      if (result.privateResolution?.playerId) {
        const sids = getSocketsForPlayer(result.privateResolution.playerId);
        for (const sid of sids) {
          io.to(sid).emit('fairy:resolved_private', result.privateResolution);
        }
      }
      if (result.publicResolution) {
        io.emit('fairy:resolved', result.publicResolution);
      }

      if (typeof ack === 'function') {
        ack({ ok: true, resolution: result.privateResolution });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('rune:cancel_arm', async ({ runeId } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('rune:cancel_arm', async () => {
        return cancelArmedRune(playerId, runeId);
      });

      if (result.isTier3OrbUpdate) {
        const leaderboard = await getLeaderboard(getOnlinePlayerIds());
        broadcastTableState(getPublicTableSnapshot(), leaderboard, null, false);
      }
      syncAllPrivateRunes();

      if (typeof ack === 'function') {
        ack({
          ok: true,
          cancelledRune: result.cancelledRune,
          toastText: result.toastText,
          privateRuneState: result.privateRuneState
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('rune:arm', async ({ runeId, options } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('rune:arm', async () => {
        return armPlayerRune(playerId, runeId, options || {});
      });

      emitPrivateRuneState(playerId);

      // หากเป็น Tier 3 ให้ Broadcast snapshot เพื่อให้แท่นวงกลมด้านบนของทุกคนเรืองแสงทันที (ไม่เปิดเผยเจ้าของ/ชนิดรูน)
      if (result.isTier3OrbUpdate) {
        const leaderboard = await getLeaderboard(getOnlinePlayerIds());
        broadcastTableState(getPublicTableSnapshot(), leaderboard, null, false);
      }

      if (typeof ack === 'function') {
        ack({
          ok: true,
          armedRune: result.armedRune,
          isTier3OrbUpdate: Boolean(result.isTier3OrbUpdate),
          privateRuneState: result.privateRuneState
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('rune:pick_card', async ({ cardId } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('rune:pick_card', async () => {
        return submitRuneCardPick(playerId, cardId);
      });

      if (!result.resolved) {
        const leaderboard = await getLeaderboard(getOnlinePlayerIds());
        broadcastTableState(getPublicTableSnapshot(), leaderboard, null, false);
        emitPrivateRuneState(playerId);
      }

      if (typeof ack === 'function') {
        ack({ ok: true, resolved: Boolean(result.resolved) });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('rune:peek_select', async ({ targetSeatIndex } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const session = await gameActionQueue.enqueue('rune:peek_select', async () => {
        return selectAstralPeekTarget(playerId, targetSeatIndex);
      });

      const sids = getSocketsForPlayer(playerId);
      for (const sid of sids) {
        io.to(sid).emit('rune:peek_session', session);
      }
      emitPrivateRuneState(playerId);

      if (session?.mode === 'news_owl') {
        io.emit('rune:fx', {
          id: `owl_fx_${Date.now()}`,
          type: 'news_owl_peek',
          targetSeatIndex: session.targetSeatIndex,
          durationMs: 6000
        });
      } else {
        io.emit('rune:astral_presence', {
          id: `ap_peek_${Date.now()}`,
          intensity: 'intense',
          durationMs: 5600
        });
      }

      if (typeof ack === 'function') {
        ack({ ok: true, session });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('duel:submit_choice', async ({ choice } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('duel:submit_choice', async () => {
        return submitDuelChoice({ playerId, choice });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        result.toastText ? { text: result.toastText, accent: '#8A6BC1' } : null,
        true
      );

      if (typeof ack === 'function') ack({ ok: true, bothChosen: result.bothChosen });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('duel:pick_swap_card', async ({ cardId } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('duel:pick_swap_card', async () => {
        return submitDuelSwapCard({ playerId, cardId });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#D49A2A' },
        true
      );

      if (result.duelSwapArc) {
        io.emit('duel:swap_arc', result.duelSwapArc);
      }
      emitPrivateSwapPayloads(result.privateSwapPayloads);

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:declare_knock', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:declare_knock', async () => {
        return performDeclareKnock(playerId);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#D49A2A' },
        true
      );

      for (const updatedPlayer of result.updatedPlayers.values()) {
        io.emit('player:profile_synced', { player: updatedPlayer });
      }

      io.emit('round:finished', result.roundResult);

      if (typeof ack === 'function') ack({ ok: true, roundResult: result.roundResult });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // =========================================================================
  // Socket ระบบทูทอเรียลไกด์นางฟ้าสีทอง (Watch Together ซิงก์หน้าจอเดียวกัน)
  // =========================================================================
  socket.on('tutorial:open', async ({ playerName, playerAvatar } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('tutorial:open', async () => {
        return openTutorialShow({ playerId, playerName, playerAvatar });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#D49A2A' },
        false
      );

      if (typeof ack === 'function') ack({ ok: true, tutorialShow: result.tutorialShow });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('tutorial:sync_step', async ({ stepIndex, isPlayingAuto } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('tutorial:sync_step', async () => {
        return syncTutorialShowStep({ playerId, stepIndex, isPlayingAuto });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(getPublicTableSnapshot(), leaderboard, null, false);

      if (typeof ack === 'function') ack({ ok: true, tutorialShow: result.tutorialShow });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('tutorial:close', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('tutorial:close', async () => {
        return closeTutorialShow({ playerId });
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        result.toastText ? { text: result.toastText, accent: '#D49A2A' } : null,
        false
      );

      if (typeof ack === 'function') ack({ ok: true, closed: Boolean(result.closed) });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:request_reset', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:request_reset', async () => {
        const res = requestResetLobbyVote(playerId, async () => {
          const lb = await getLeaderboard(getOnlinePlayerIds());
          broadcastTableState(
            getPublicTableSnapshot(),
            lb,
            { text: 'หมดเวลายืนยันเริ่มรอบใหม่ — เล่นรอบปัจจุบันต่อ', accent: '#6B7280' },
            false
          );
        });
        if (res.approvedAll) {
          await resetRoundToLobby({ playerId });
        }
        return res;
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: result.approvedAll ? '#DC2626' : '#D98A4E' },
        Boolean(result.approvedAll)
      );
      if (typeof ack === 'function') ack({ ok: true, ...result });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:vote_reset', async ({ approve = true } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:vote_reset', async () => {
        const res = submitResetLobbyVote(playerId, Boolean(approve));
        if (res.approvedAll) {
          await resetRoundToLobby({ playerId });
        }
        return res;
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        {
          text: result.toastText,
          accent: result.cancelled ? '#6B7280' : result.approvedAll ? '#DC2626' : '#2A9D8F'
        },
        Boolean(result.approvedAll)
      );
      if (typeof ack === 'function') ack({ ok: true, ...result });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('game:reset_lobby', async (_payload, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('game:reset_lobby', async () => {
        if (memoryStore.room.status !== 'round_over') {
          throw new Error('ใช้คำสั่งเตรียมรอบถัดไปได้เฉพาะหลังจบรอบแล้วเท่านั้น');
        }
        const seat = memoryStore.room.seats.find((s) => s.occupied && s.playerId === playerId);
        if (!seat) {
          throw new Error('เฉพาะผู้เล่นที่นั่งบนโต๊ะเท่านั้นที่เตรียมรอบถัดไปได้');
        }
        return await resetRoundToLobby({ playerId });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        { text: result.log.message, accent: '#D98A4E' },
        true
      );

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('bot:add', async (_payload, ack) => {
    try {
      requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('bot:add', () => addBotToTable());
      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        { text: result.toastText, accent: '#2A9D8F' },
        false
      );
      ack?.({ ok: true, seatIndex: result.seatIndex });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on('bot:remove', async (_payload, ack) => {
    try {
      requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('bot:remove', () => removeBotFromTable());
      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        { text: result.toastText, accent: '#8C7A6B' },
        false
      );
      ack?.({ ok: true, removedName: result.removedName });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on('player:leave_table', async (_payload, ack) => {
    try {
      const boundPlayerId = socket.data.playerId || null;
      const result = await gameActionQueue.enqueue('player:leave_table', async () => {
        socket.data.playerId = null;
        return leaveTableExplicit({ socketId: socket.id, playerId: boundPlayerId });
      });

      broadcastTableState(result.snapshot, result.leaderboard, null, true);
      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('player:update_theme', async ({ theme, avatar, avatarImage, outfit, staff } = {}, ack) => {
    try {
      const playerId = requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('player:update_theme', async () => {
        return syncPlayerTheme({ playerId, theme, avatar, avatarImage, outfit, staff });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        result.log ? { text: result.log.message, accent: result.log.accent } : null,
        false
      );
      io.emit('player:theme_updated', { player: result.player });

      if (typeof ack === 'function') ack({ ok: true, player: result.player });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('world:set_atmosphere', async ({ mode } = {}, ack) => {
    try {
      requireSocketPlayerId(socket);
      const result = await gameActionQueue.enqueue('world:set_atmosphere', async () => {
        return toggleAtmosphere(mode);
      });
      io.emit('world:atmosphere_changed', result);
      if (typeof ack === 'function') ack({ ok: true, ...result });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  let lastEmoteAt = 0;
  socket.on('table:emote', (payload = {}) => {
    const pid = socket.data?.playerId;
    if (!pid) return;
    const now = Date.now();
    if (now - lastEmoteAt < 1200) return;
    const mySeat = memoryStore.room.seats.find((s) => s.occupied && s.playerId === pid);
    if (!mySeat) return;
    lastEmoteAt = now;
    const seatIdx = mySeat.seatIndex;
    const emoji = typeof payload.emoji === 'string' ? payload.emoji.slice(0, 8) : '✨';
    const label = typeof payload.label === 'string' ? payload.label.slice(0, 18) : '';
    // reaction รับเฉพาะ happy/panic, clientId ให้ผู้ส่งข้าม echo ของตัวเอง (กันเด้งเบิ้ล)
    const reaction = payload.reaction === 'panic' ? 'panic' : 'happy';
    const clientId =
      typeof payload.clientId === 'string' && /^[\w-]{1,40}$/.test(payload.clientId)
        ? payload.clientId
        : null;
    io.emit('table:emote', {
      id: clientId || `em_${now}_${Math.random().toString(36).slice(2, 6)}`,
      seatIndex: seatIdx,
      emoji,
      label,
      reaction
    });
  });

  socket.on('disconnect', async () => {
    onlineSockets = Math.max(0, onlineSockets - 1);
    io.emit('server:online_count', { onlineCount: onlineSockets });

  socket.on('audit:subscribe', (ack) => {
    socket.join('audit:deck');
    const payload = buildAuditDeckSnapshot();
    socket.emit('audit:deck_state', payload);
    if (typeof ack === 'function') ack({ ok: true, ...payload });
  });

  socket.on('audit:unsubscribe', () => {
    socket.leave('audit:deck');
  });

  socket.on('audit:refresh', (ack) => {
    const payload = buildAuditDeckSnapshot();
    socket.emit('audit:deck_state', payload);
    if (typeof ack === 'function') ack({ ok: true, ...payload });
  });

    try {
      const res = await gameActionQueue.enqueue('player:socket_disconnect', async () => {
        socket.data.playerId = null;
        return handleSocketDisconnect(socket.id, ({ snapshot, leaderboard }) => {
          broadcastTableState(snapshot, leaderboard, null, true);
        });
      });

      if (res) {
        const leaderboard = await getLeaderboard(getOnlinePlayerIds());
        broadcastTableState(res.snapshot, leaderboard, null, false);
      }
    } catch (err) {
      console.warn('⚠️  [Disconnect] Error:', err?.message || err);
    }
  });
});

app.get('/api/players/:playerId/avatar', async (req, res) => {
  try {
    const img = await getPlayerAvatarBinary(req.params.playerId);
    if (!img) return res.status(404).end();
    res.set('Content-Type', img.contentType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(img.buf);
  } catch {
    return res.status(500).end();
  }
});

app.get('/api/version', (_req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.json(getServerBuildInfo());
});

if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'เซิร์ฟเวอร์จับคู่ผสมสิบกำลังทำงาน (ยังไม่ได้ build client/dist)',
      health: '/health'
    });
  });
}

async function bootstrap() {
  await initDatabase();
  registerFoxMarketHandlers({
    onSync: async ({ toast } = {}) => {
      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(getPublicTableSnapshot(), leaderboard, toast || null, true);
    }
  });
  startBotLoop({
  emitFullSync: async (toastText, accent = '#2A9D8F', syncHands = true) => {
    const snapshot = getPublicTableSnapshot();
    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    broadcastTableState(
      snapshot,
      leaderboard,
      toastText ? { text: toastText, accent } : null,
      syncHands
    );
  },
  emitBotActionResult: async (_actionType, result, toastText, accent = '#2A9D8F') => {
    const snapshot = getPublicTableSnapshot();
    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    const finalToast =
      result?.runeTrigger?.toast ||
      (toastText ? { text: toastText, accent } : null);

    if (result?.isBerryWitch && Array.isArray(result.privateWitchPayloads)) {
      for (const item of result.privateWitchPayloads) {
        const sids = getSocketsForPlayer(item.playerId);
        for (const sid of sids) {
          io.to(sid).emit('witch:triggered_private', item);
        }
      }
    }
    if (result?.berryStormEvent) {
      emitPrivateBerryStormPayloads(result.privateBerryStormPayloads);
    }

    broadcastTableState(snapshot, leaderboard, finalToast, true);
    if (!result) return;

    if (result.isRainbowBurn) {
      for (const item of result.privateBurnPayloads || []) {
        const sids = getSocketsForPlayer(item.playerId);
        for (const sid of sids) io.to(sid).emit('rainbow:burn_private', item);
      }
      io.emit('rainbow:burn', result.burnEventPayload);
    }
    if (result.isBerryWitch) io.emit('witch:triggered', result.witchEventPayload);
    if (result.isBlackCatDraw) io.emit('blackcat:drawn', result.blackCatEventPayload);
    if (result.isBlackCatDiscard) io.emit('blackcat:discarded', result.blackCatEventPayload);
    if (result.isBerryFairy) io.emit('fairy:triggered', result.fairyEventPayload);
    if (result.publicResolution) io.emit('fairy:resolved', result.publicResolution);
    if (result.berryStormEvent) io.emit('berry:storm', result.berryStormEvent);
    if (result.duelSwapArc) io.emit('duel:swap_arc', result.duelSwapArc);
    if (Array.isArray(result.privateSwapPayloads)) {
      emitPrivateSwapPayloads(result.privateSwapPayloads);
    }

    if (result.runeFxList?.length) {
      for (const fx of result.runeFxList) io.emit('rune:fx', fx);
    }
    if (result.privateAcidPayload?.playerId) {
      const sids = getSocketsForPlayer(result.privateAcidPayload.playerId);
      for (const sid of sids) io.to(sid).emit('rune:acid_private', result.privateAcidPayload);
    }
    if (result.privateTeaPayload?.playerId) {
      const sids = getSocketsForPlayer(result.privateTeaPayload.playerId);
      for (const sid of sids) io.to(sid).emit('rune:tea_private', result.privateTeaPayload);
    }
    if (result.runeTrigger?.activatedPeeks?.length) {
      emitActivatedPeeks(result.runeTrigger.activatedPeeks);
    }
    if (result.updatedPlayers instanceof Map) {
      for (const updatedPlayer of result.updatedPlayers.values()) {
        io.emit('player:profile_synced', { player: updatedPlayer });
      }
    }
    if (result.roundResult) {
      io.emit('round:finished', result.roundResult);
    }
  }
});

server.listen(PORT, () => {
    console.log(`🎴 เซิร์ฟเวอร์ "จับคู่ผสมสิบ" พร้อมใช้งานที่ http://localhost:${PORT}`);
  });
}

bootstrap();