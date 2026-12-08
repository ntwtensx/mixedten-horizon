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
import { getPublicTableSnapshot, toggleAtmosphere } from './engine/tablePreviewEngine.js';
import healthRoutes from './routes/healthRoutes.js';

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

// Routes
app.use('/', healthRoutes);

// Socket.io Real-time Layer
let onlineSockets = 0;

io.on('connection', (socket) => {
  onlineSockets += 1;

  socket.emit('table:snapshot', {
    ...getPublicTableSnapshot(),
    onlineCount: onlineSockets,
    db: getDbStatus()
  });

  io.emit('server:online_count', { onlineCount: onlineSockets });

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

  socket.on('disconnect', () => {
    onlineSockets = Math.max(0, onlineSockets - 1);
    io.emit('server:online_count', { onlineCount: onlineSockets });
  });
});

// เสิร์ฟ Frontend Static จาก client/dist สำหรับ Production (Render)
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'MixedTen-Horizon Server is running (client/dist not built yet)',
      health: '/health'
    });
  });
}

async function bootstrap() {
  await initDatabase();
  server.listen(PORT, () => {
    console.log(`🎴 MixedTen-Horizon Server running on http://localhost:${PORT}`);
  });
}

bootstrap();