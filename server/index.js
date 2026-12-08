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
  getPublicTableSnapshot,
  getOnlinePlayerIds,
  joinTableAutoSeat,
  leaveTableExplicit,
  handleSocketDisconnect,
  syncPlayerTheme,
  toggleAtmosphere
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

// Socket.io Real-time Layer
let onlineSockets = 0;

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

  // จัดที่นั่งให้อัตโนมัติเมื่อผู้เล่นเข้าระบบ
  socket.on('player:join_table', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:join_table', async () => {
        return joinTableAutoSeat({ socketId: socket.id, playerId });
      });

      io.emit('table:snapshot', {
        ...result.snapshot,
        onlineCount: onlineSockets,
        db: getDbStatus(),
        leaderboard: result.leaderboard
      });

      if (result.log) {
        io.emit('toast:announce', { text: result.log.message, accent: result.log.accent });
      }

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

  // ออกจากโต๊ะ / สลับบัญชี
  socket.on('player:leave_table', async ({ playerId } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:leave_table', async () => {
        return leaveTableExplicit({ socketId: socket.id, playerId });
      });

      io.emit('table:snapshot', {
        ...result.snapshot,
        onlineCount: onlineSockets,
        db: getDbStatus(),
        leaderboard: result.leaderboard
      });

      if (typeof ack === 'function') ack({ ok: true });
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, error: err.message });
    }
  });

  // ปรับเฉดไล่สีอิสระ + อวตาร แล้ว Broadcast Real-time
  socket.on('player:update_theme', async ({ playerId, theme, avatar } = {}, ack) => {
    try {
      const result = await gameActionQueue.enqueue('player:update_theme', async () => {
        return syncPlayerTheme({ playerId, theme, avatar });
      });

      io.emit('table:snapshot', {
        ...result.snapshot,
        onlineCount: onlineSockets,
        db: getDbStatus(),
        leaderboard: result.leaderboard
      });

      io.emit('player:theme_updated', { player: result.player });
      if (result.log) {
        io.emit('toast:announce', { text: result.log.message, accent: result.log.accent });
      }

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
      io.emit('table:snapshot', {
        ...snapshot,
        onlineCount: onlineSockets,
        db: getDbStatus(),
        leaderboard
      });
    });

    if (res) {
      const leaderboard = await getLeaderboard(getOnlinePlayerIds());
      io.emit('table:snapshot', {
        ...res.snapshot,
        onlineCount: onlineSockets,
        db: getDbStatus(),
        leaderboard
      });
    }
  });
});

// เสิร์ฟ Frontend Static จาก client/dist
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