import { Router } from 'express';
import { getDbStatus } from '../models/db.js';
import { gameActionQueue } from '../engine/actionQueue.js';
import { GAME_CONFIG } from '../config/gameConfig.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    ok: true,
    app: GAME_CONFIG.APP_NAME,
    uptimeSec: Math.floor(process.uptime()),
    db: getDbStatus(),
    queue: gameActionQueue.getStats(),
    timestamp: new Date().toISOString()
  });
});

router.get('/api/config', (req, res) => {
  res.json({
    appName: GAME_CONFIG.APP_NAME,
    subtitle: GAME_CONFIG.SUBTITLE,
    table: GAME_CONFIG.TABLE,
    themePresets: GAME_CONFIG.THEME_PRESETS,
    avatarEmojis: GAME_CONFIG.AVATAR_EMOJIS
  });
});

export default router;