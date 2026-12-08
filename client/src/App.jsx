import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

import AtmosphereCanvas from './components/vfx/AtmosphereCanvas';
import TableStage3D from './components/stage/TableStage3D';
import ProfileHud from './components/hud/ProfileHud';
import LeaderboardHud from './components/hud/LeaderboardHud';
import ActivityLogHud from './components/hud/ActivityLogHud';
import AmbienceControlHud from './components/hud/AmbienceControlHud';
import RoundControlBar from './components/hud/RoundControlBar';
import CardHandTray from './components/hud/CardHandTray';
import AuthModal from './components/modals/AuthModal';
import ThemePickerModal from './components/modals/ThemePickerModal';
import KnockStoryModal from './components/modals/KnockStoryModal';
import { checkDiscardMatchHint } from './components/utils/cardHelpers';

const STORAGE_KEY = 'phasomsib_player_id';

export default function App() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [privateHand, setPrivateHand] = useState(null);
  const [roundResult, setRoundResult] = useState(null);

  const [atmosphere, setAtmosphere] = useState('warm-cream');
  const [vfxEnabled, setVfxEnabled] = useState(true);
  const [toast, setToast] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const [player, setPlayer] = useState(null);
  const [mySeatIndex, setMySeatIndex] = useState(-1);
  const [authReady, setAuthReady] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const showToast = useCallback((text) => {
    setToast({ id: Date.now() + Math.random(), text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const joinTableAsPlayer = useCallback(
    (targetPlayer) => {
      const socket = socketRef.current;
      if (!socket || !targetPlayer?.playerId) return;

      socket.emit('player:join_table', { playerId: targetPlayer.playerId }, (res) => {
        if (res?.ok) {
          setPlayer(res.player);
          setMySeatIndex(res.seatIndex);
          if (res.privateHand) setPrivateHand(res.privateHand);
          if (res.spectator) {
            showToast('โต๊ะเต็ม 4 ที่นั่งแล้ว — เข้าสู่โหมดรับชมข้างโต๊ะ');
          } else {
            showToast(`จัดคุณเข้าที่นั่ง #${res.seatIndex + 1} (กลางล่างหน้าจอของคุณ) เรียบร้อย`);
          }
        }
      });
    },
    [showToast]
  );

  useEffect(() => {
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      const savedId = localStorage.getItem(STORAGE_KEY);
      if (savedId) {
        socket.emit('player:join_table', { playerId: savedId }, (res) => {
          if (res?.ok) {
            setPlayer(res.player);
            setMySeatIndex(res.seatIndex);
            if (res.privateHand) setPrivateHand(res.privateHand);
          }
        });
      }
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('table:snapshot', (data) => {
      setSnapshot(data);
      if (data.atmosphere) setAtmosphere(data.atmosphere);
      if (data.status === 'waiting') {
        setRoundResult(null);
      }
    });

    socket.on('hand:private', (handPayload) => {
      setPrivateHand(handPayload);
    });

    socket.on('round:finished', (result) => {
      setRoundResult(result);
    });

    socket.on('server:online_count', ({ onlineCount }) => {
      setSnapshot((prev) => (prev ? { ...prev, onlineCount } : prev));
    });

    socket.on('world:atmosphere_changed', ({ atmosphere: nextAtm, log }) => {
      setAtmosphere(nextAtm);
      if (log?.message) showToast(log.message);
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              atmosphere: nextAtm,
              recentLogs: [...(prev.recentLogs || []).slice(-15), log]
            }
          : prev
      );
    });

    socket.on('player:theme_updated', ({ player: updated }) => {
      setPlayer((curr) => (curr && curr.playerId === updated.playerId ? updated : curr));
    });

    socket.on('player:profile_synced', ({ player: updated }) => {
      setPlayer((curr) => (curr && curr.playerId === updated.playerId ? updated : curr));
    });

    socket.on('toast:announce', ({ text }) => {
      if (text) showToast(text);
    });

    return () => socket.disconnect();
  }, [showToast]);

  useEffect(() => {
    const restoreSession = async () => {
      const savedId = localStorage.getItem(STORAGE_KEY);
      if (!savedId) {
        setAuthReady(true);
        return;
      }

      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: savedId })
        });
        const data = await res.json();
        if (data.ok && data.player) {
          setPlayer(data.player);
          joinTableAsPlayer(data.player);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // fallback ให้ล็อกอินใหม่
      } finally {
        setAuthReady(true);
      }
    };

    restoreSession();
  }, [joinTableAsPlayer]);

  const mySeat = useMemo(() => {
    if (!player || !snapshot?.seats) return null;
    return snapshot.seats.find((s) => s.occupied && s.playerId === player.playerId) || null;
  }, [player, snapshot]);

  useEffect(() => {
    setMySeatIndex(mySeat ? mySeat.seatIndex : -1);
  }, [mySeat]);

  const discardHint = useMemo(
    () => checkDiscardMatchHint(privateHand?.cards || [], snapshot?.discardTop || null),
    [privateHand, snapshot?.discardTop]
  );

  const emitGameAction = useCallback(
    (eventName, payload = {}) => {
      if (!player || !socketRef.current?.connected || actionBusy) return;
      setActionBusy(true);
      socketRef.current.emit(eventName, { playerId: player.playerId, ...payload }, (res) => {
        setActionBusy(false);
        if (res && !res.ok && res.error) {
          showToast(res.error);
        }
      });
    },
    [player, actionBusy, showToast]
  );

  const handleAuthenticated = (loggedPlayer) => {
    localStorage.setItem(STORAGE_KEY, loggedPlayer.playerId);
    setPlayer(loggedPlayer);
    joinTableAsPlayer(loggedPlayer);
  };

  const handleSwitchAccount = () => {
    if (player && socketRef.current?.connected) {
      socketRef.current.emit('player:leave_table', { playerId: player.playerId });
    }
    localStorage.removeItem(STORAGE_KEY);
    setPlayer(null);
    setPrivateHand(null);
    setRoundResult(null);
    setMySeatIndex(-1);
    setPaletteOpen(false);
  };

  const handleDrawDeck = () => {
    if (snapshot?.status !== 'playing') {
      showToast('กดพร้อมครบทุกคน (อย่างน้อย 2 คน) เพื่อเริ่มแจกไพ่');
      return;
    }
    emitGameAction('game:draw_deck');
  };

  const handleTakeDiscard = () => {
    if (snapshot?.status !== 'playing') {
      showToast('กองไพ่ทิ้ง — เมื่อเริ่มเกมสามารถเก็บใบล่าสุดจากจุดนี้ได้');
      return;
    }
    emitGameAction('game:take_discard');
  };

  const handleDiscardCard = (cardId) => {
    emitGameAction('game:discard_card', { cardId });
  };

  const handleDeclareKnock = () => {
    emitGameAction('game:declare_knock');
  };

  const handlePrepareNextRound = () => {
    setRoundResult(null);
    emitGameAction('game:reset_lobby');
  };

  const handleSaveTheme = async ({ theme, avatar }) => {
    if (!player) return;
    return new Promise((resolve) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit(
          'player:update_theme',
          { playerId: player.playerId, theme, avatar },
          (res) => {
            if (res?.ok && res.player) setPlayer(res.player);
            resolve();
          }
        );
      } else {
        resolve();
      }
    });
  };

  const handleToggleAtmosphere = () => {
    const next = atmosphere === 'warm-cream' ? 'misty-sage' : 'warm-cream';
    if (socketRef.current?.connected) {
      socketRef.current.emit('world:set_atmosphere', { mode: next });
    } else {
      setAtmosphere(next);
    }
  };

  const isPlaying = snapshot?.status === 'playing';

  return (
    <div
      className={`ambient-canvas relative w-screen h-[100dvh] overflow-hidden ${
        atmosphere === 'warm-cream' ? 'ambient-warm-cream' : 'ambient-misty-sage'
      }`}
    >
      <AtmosphereCanvas layer="back" atmosphere={atmosphere} enabled={vfxEnabled} />

      <TableStage3D
        snapshot={snapshot}
        myPlayerId={player?.playerId}
        privateHand={privateHand}
        discardHint={discardHint}
        onDrawDeck={handleDrawDeck}
        onTakeDiscard={handleTakeDiscard}
        onInspectSeat={(seat, isMe) => {
          if (isMe) {
            setPaletteOpen(true);
          } else if (seat.occupied) {
            const statusText = isPlaying
              ? `ถือไพ่ ${seat.cardCount} ใบ`
              : seat.ready
                ? 'พร้อมแล้ว ✓'
                : 'รอกดพร้อม';
            showToast(`${seat.name} (${statusText}) • ชนะ ${seat.wins} รอบ`);
          } else {
            showToast('ที่นั่งว่าง — เมื่อผู้เล่นใหม่เข้าระบบจะถูกจัดเข้ามานั่งอัตโนมัติ');
          }
        }}
      />

      <AtmosphereCanvas layer="front" atmosphere={atmosphere} enabled={vfxEnabled} />

      {/* กึ่งกลางด้านบน: Animated Toast Banner */}
      <div className="fixed top-[76px] sm:top-4 left-1/2 -translate-x-1/2 z-40 pointer-events-none w-[calc(100vw-24px)] sm:w-auto max-w-[420px] sm:max-w-[90vw] flex justify-center">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="cozy-glass px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-full flex items-center gap-2 text-[11px] sm:text-sm font-semibold text-[#3B312B]"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D98A4E] shrink-0" />
              <span className="truncate sm:whitespace-normal">{toast.text}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* HUD มุมบน */}
      <ProfileHud
        player={player}
        seatIndex={mySeatIndex}
        connected={connected}
        onlineCount={snapshot?.onlineCount}
        dbMode={snapshot?.db?.mode}
        onOpenPalette={() => setPaletteOpen(true)}
        onSwitchAccount={handleSwitchAccount}
      />

      <LeaderboardHud
        leaderboard={snapshot?.leaderboard || []}
        seats={snapshot?.seats || []}
        myPlayerId={player?.playerId}
      />

      {/* HUD มุมล่าง: ซ่อนบนมือถือเฉพาะตอนกำลังถือไพ่เล่น เพื่อให้ถาดไพ่ 5-6 ใบกว้างเต็มนิ้ว */}
      <div className={isPlaying ? 'hidden sm:block' : 'block'}>
        <ActivityLogHud logs={snapshot?.recentLogs || []} />
        <AmbienceControlHud
          atmosphere={atmosphere}
          vfxEnabled={vfxEnabled}
          onToggleAtmosphere={handleToggleAtmosphere}
          onToggleVfx={() => setVfxEnabled((v) => !v)}
        />
      </div>

      {/* แถบกดพร้อม (แสดงเฉพาะตอนรอรอบ / นับถอยหลัง / จบรอบ) */}
      {!isPlaying && (
        <RoundControlBar
          snapshot={snapshot}
          player={player}
          mySeat={mySeat}
          onToggleReady={() => emitGameAction('player:toggle_ready')}
          onStartRound={() => emitGameAction('game:start_round')}
          onResetLobby={() => emitGameAction('game:reset_lobby')}
          busy={actionBusy}
        />
      )}

      {/* ถาดไพ่ 5-6 ใบ (แสดงตอนกำลังเล่น) */}
      <CardHandTray
        snapshot={snapshot}
        privateHand={privateHand}
        discardHint={discardHint}
        busy={actionBusy}
        onDrawDeck={handleDrawDeck}
        onTakeDiscard={handleTakeDiscard}
        onDiscardCard={handleDiscardCard}
        onDeclareKnock={handleDeclareKnock}
        onResetLobby={() => emitGameAction('game:reset_lobby')}
      />

      {/* หน้าต่างเข้าสู่ระบบ / ปรับสี / เล่าเรื่อง 3 จังหวะตอนน็อก */}
      <AuthModal open={authReady && !player} onAuthenticated={handleAuthenticated} />

      <ThemePickerModal
        open={paletteOpen}
        player={player}
        onClose={() => setPaletteOpen(false)}
        onSave={handleSaveTheme}
      />

      <KnockStoryModal
        result={roundResult}
        busy={actionBusy}
        onClose={() => setRoundResult(null)}
        onPrepareNextRound={handlePrepareNextRound}
      />
    </div>
  );
}