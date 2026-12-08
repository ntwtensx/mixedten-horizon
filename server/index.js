import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';

import { initDatabase, getDbStatus } from './models/db.js';
import { gameActionQueue } from './engine/actionQueue.js';
import { getLeaderboard } from './engine/playerService.js';
import {
  registerTableBroadcaster,
  getPublicTableSnapshot,
  getOnlinePlayerIds,
  joinTableAutoSeat,
  leaveTableExplicit,
  handleSocketDisconnect,
  syncPlayerTheme,
  toggleAtmosphere,
  togglePlayerReady,
  startRoundNow,
  resetRoundToLobby
} from './engine/tableSessionEngine.js';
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

// API Routes
app.use('/', healthRoutes);
app.use('/', authRoutes);

let onlineSockets = 0;

function broadcastTableState(snapshot, leaderboard, toast = null) {
  io.emit('table:snapshot', {
    ...snapshot,
    onlineCount: onlineSockets,
    db: getDbStatus(),
    leaderboard
  });
  if (toast?.text) {
    io.emit('toast:announce', toast);
  }
}

// ลงทะเบียนตัวส่งสัญญาณจาก Countdown Timer ใน Engine
registerTableBroadcaster(({ snapshot, leaderboard, toast }) => {
  broadcastTableState(snapshot, leaderboard, toast);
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

  // จัดที่นั่งอัตโนมัติเมื่อผู้เล่นเข้าระบบ
  socket.on('player:join_table', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:join_table', async () => {
        return joinTableAutoSeat({ socketId: socket.id, playerId });
      });

      broadcastTableState(
        result.snapshot,
        result.leaderboard,
        result.log ? { text: result.log.message, accent: result.log.accent } : null
      );

      if (typeof ack === 'function') {
        ack({
          ok: true,
          player: result.player,
          seatIndex: result.seatIndex,
          spectator: result.spectator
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

      broadcastTableState(result.snapshot, result.leaderboard, {
        text: result.toastMsg,
        accent: result.seat.ready ? '#2A9D8F' : '#8C7A6B'
      });

      if (typeof ack === 'function') ack({ ok: true, seat: result.seat });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // กดเริ่มรอบทันทีเมื่อทุกคนพร้อม
  socket.on('game:start_round', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:start_round', async () => {
        const seat = getPublicTableSnapshot().seats.find((s) => s.playerId === playerId);
        return startRoundNow({ triggeredByName: seat?.name || 'ผู้เล่นบนโต๊ะ' });
      });

      broadcastTableState(result.snapshot, result.leaderboard, {
        text: result.log.message,
        accent: '#2A9D8F'
      });

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // รีเซ็ตกลับสถานะรอกดพร้อม (สำหรับทดสอบเริ่มรอบใหม่ก่อนเข้าสู่ Phase 3)
  socket.on('game:reset_lobby', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('game:reset_lobby', async () => {
        return resetRoundToLobby({ playerId });
      });

      broadcastTableState(result.snapshot, result.leaderboard, {
        text: result.log.message,
        accent: '#D98A4E'
      });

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

      broadcastTableState(result.snapshot, result.leaderboard);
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
        result.log ? { text: result.log.message, accent: result.log.accent } : null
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
      broadcastTableState(snapshot, leaderboard);
    });

    if (res) {
      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      broadcastTableState(res.snapshot, leaderboard);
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