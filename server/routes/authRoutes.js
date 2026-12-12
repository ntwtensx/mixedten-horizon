import { Router } from 'express';
import {
  listAccounts,
  registerAccount,
  loginWithPin,
  getPlayerById,
  updatePlayerAppearance,
  getLeaderboard
} from '../engine/playerService.js';
import { getOnlinePlayerIds } from '../engine/tableSessionEngine.js';

const router = Router();

router.get('/api/auth/accounts', async (req, res) => {
  try {
    const accounts = await listAccounts();
    res.json({ ok: true, accounts });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/api/auth/register', async (req, res) => {
  try {
    const player = await registerAccount(req.body || {});
    res.status(201).json({ ok: true, player });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.post('/api/auth/login', async (req, res) => {
  try {
    const player = await loginWithPin(req.body || {});
    res.json({ ok: true, player });
  } catch (err) {
    res.status(401).json({ ok: false, error: err.message });
  }
});

router.post('/api/auth/session', async (req, res) => {
  try {
    const { playerId } = req.body || {};
    if (typeof playerId !== 'string' || !playerId.trim()) {
      return res.status(400).json({ ok: false, error: 'รหัสเซสชันไม่ถูกต้อง' });
    }
    const player = await getPlayerById(playerId);
    if (!player) {
      return res.status(404).json({ ok: false, error: 'ไม่พบเซสชันเดิม' });
    }
    res.json({ ok: true, player });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.put('/api/auth/theme', async (req, res) => {
  try {
    const player = await updatePlayerAppearance(req.body || {});
    res.json({ ok: true, player });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

router.get('/api/leaderboard', async (req, res) => {
  try {
    const leaderboard = await getLeaderboard(getOnlinePlayerIds());
    res.json({ ok: true, leaderboard });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;