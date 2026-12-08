import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { initDatabase, getDbStatus, memoryStore } from './models/db.js';
import { gameActionQueue } from './engine/actionQueue.js';
import { getLeaderboard } from './engine/playerService.js';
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
} from './engine/tableSessionEngine.js';
import {
  getPrivateHandPayload,
  performDrawFromDeck,
  performTakeLatestDiscard,
  performDiscardCard,
  performDeclareKnock
} from './engine/mixedTenEngine.js';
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
app.use(express.json());

app.use('/', healthRoutes);
app.use('/', authRoutes);

let onlineSockets = 0;

function syncAllPrivateHands() {
  for (const seat of memoryStore.room.seats) {
    if (!seat.occupied || !seat.playerId) continue;
    const payload = getPrivateHandPayload(seat.playerId);
    const socketIds = getSocketsForPlayer(seat.playerId);
    for (const sid of socketIds) {
      io.to(sid).emit('hand:private', payload);
    }
  }
}

function broadcastTableState(snapshot, leaderboard, toast = null, syncHands = false) {
  io.emit('table:snapshot', {
    ...snapshot,
    onlineCount: onlineSockets,
    db: getDbStatus(),
    leaderboard
  });
  if (syncHands) {
    syncAllPrivateHands();
  }
  if (toast?.text) {
    io.emit('toast:announce', toast);
  }
}

registerTableBroadcaster(({ snapshot, leaderboard, toast, syncHands }) => {
  broadcastTableState(snapshot, leaderboard, toast, Boolean(syncHands));
});

io.on('connection', async (socket) => {
  onlineSockets += 1;

  const initialLeaderboard = await getLeaderboard(getOnlinePlayerIds());
  socket.emit('table:snapshot', {
    ...getPublicTableSnapshot(),
    onlineCount: onlineSockets,
    db: getDbStatus(),
    leaderboard: initialLeaderboard
  });

  io.emit('server:online_count', { onlineCount: onlineSockets });

  // จัดที่นั่งอัตโนมัติเมื่อผู้เล่นเข้าระบบ (และส่งไพ่ในมือถ้าเกมกำลังเล่นอยู่)
  socket.on('player:join_table', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:join_table', async () => {
        return joinTableAutoSeat({ socketId: socket.id, playerId });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        result.log ? { text: result.log.message, accent: result.log.accent } : null,
        false
      );

      socket.emit('hand:private', result.privateHand);

      if (typeof ack === 'function') {
        ack({
          ok: true,
          player: result.player,
          seatIndex: result.seatIndex,
          spectator: result.spectator,
          privateHand: result.privateHand
        });
      }
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // กดพร้อม / ยกเลิกพร้อม
  socket.on('player:toggle_ready', async ({ playerId, ready } = {}, ack) => {
    try {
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

  // เริ่มรอบเกมและแจกไพ่ทันที
  socket.on('game:start_round', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:start_round', async () => {
        const seat = getPublicTableSnapshot().seats.find((s) => s.playerId === playerId);
        return startRoundNow({ triggeredByName: seat?.name || 'ผู้เล่นบนโต๊ะ' });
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

  // จั่วไพ่ 1 ใบจากกองกลาง
  socket.on('game:draw_deck', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:draw_deck', async () => {
        return performDrawFromDeck(playerId);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#D98A4E' },
        true
      );

      if (typeof ack === 'function') ack({ ok: true, card: result.drawnCard });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // เก็บไพ่ใบล่าสุดที่คนก่อนหน้าเพิ่งทิ้ง
  socket.on('game:take_discard', async ({ playerId } = {}, ack) => {
    try {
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

      if (typeof ack === 'function') ack({ ok: true, card: result.takenCard });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ทิ้งไพ่ 1 ใบให้คนถัดไป (จากการกดหรือปัดขึ้น)
  socket.on('game:discard_card', async ({ playerId, cardId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:discard_card', async () => {
        return performDiscardCard(playerId, cardId);
      });

      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(
        getPublicTableSnapshot(),
        leaderboard,
        { text: result.toastText, accent: '#3B9AB2' },
        true
      );

      if (typeof ack === 'function') ack({ ok: true, discarded: result.discarded });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ประกาศน็อกเมื่อครบ 3 คู่ (6 ใบ)
  socket.on('game:declare_knock', async ({ playerId } = {}, ack) => {
    try {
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

      // แจ้งอัปเดตเหรียญ/สถิติให้ผู้เล่นทุกคนที่เกี่ยวข้อง
      for (const updatedPlayer of result.updatedPlayers.values()) {
        io.emit('player:profile_synced', { player: updatedPlayer });
      }

      io.emit('round:finished', result.roundResult);

      if (typeof ack === 'function') ack({ ok: true, roundResult: result.roundResult });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // รีเซ็ตกลับสถานะรอกดพร้อมรอบถัดไป
  socket.on('game:reset_lobby', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:reset_lobby', async () => {
        return resetRoundToLobby({ playerId });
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

  // ออกจากโต๊ะ / สลับบัญชี
  socket.on('player:leave_table', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:leave_table', async () => {
        return leaveTableExplicit({ socketId: socket.id, playerId });
      });

      broadcastTableState(result.snapshot, result.leaderboard, null, true);
      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ปรับเฉดไล่สีอิสระ + อวตาร Real-time
  socket.on('player:update_theme', async ({ playerId, theme, avatar } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:update_theme', async () => {
        return syncPlayerTheme({ playerId, theme, avatar });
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

  // เปลี่ยนบรรยากาศโต๊ะ
  socket.on('world:set_atmosphere', async ({ mode } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('world:set_atmosphere', async () => {
        return toggleAtmosphere(mode);
      });
      io.emit('world:atmosphere_changed', result);
      if (typeof ack === 'function') ack({ ok: true, ...result });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  socket.on('disconnect', async () => {
    onlineSockets = Math.max(0, onlineSockets - 1);
    io.emit('server:online_count', { onlineCount: onlineSockets });

    const res = handleSocketDisconnect(socket.id, ({ snapshot, leaderboard }) => {
      broadcastTableState(snapshot, leaderboard, null, true);
    });

    if (res) {
      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(res.snapshot, leaderboard, null, false);
    }
  });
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
  server.listen(PORT, () => {
    console.log(`🎴 เซิร์ฟเวอร์ "จับคู่ผสมสิบ" พร้อมใช้งานที่ http://localhost:${PORT}`);
  });
}

bootstrap();