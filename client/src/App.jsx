import React, { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Sun, Trees, Wifi, Database, Layers } from 'lucide-react';
import AtmosphereCanvas from './components/vfx/AtmosphereCanvas';
import TableStage3D from './components/stage/TableStage3D';

export default function App() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [atmosphere, setAtmosphere] = useState('warm-cream');
  const [vfxEnabled, setVfxEnabled] = useState(true);
  const [toast, setToast] = useState('ยินดีต้อนรับสู่ MixedTen-Horizon (Phase 1: 3D Ceramic Stage)');

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('table:snapshot', (data) => {
      setSnapshot(data);
      if (data.atmosphere) setAtmosphere(data.atmosphere);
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
              recentLogs: [...(prev.recentLogs || []).slice(-11), log]
            }
          : prev
      );
    });

    return () => socket.disconnect();
  }, []);

  const handleToggleAtmosphere = () => {
    const next = atmosphere === 'warm-cream' ? 'misty-sage' : 'warm-cream';
    if (socketRef.current?.connected) {
      socketRef.current.emit('world:set_atmosphere', { mode: next });
    } else {
      setAtmosphere(next);
    }
  };

  return (
    <div
      className={`ambient-canvas relative w-screen h-screen overflow-hidden ${
        atmosphere === 'warm-cream' ? 'ambient-warm-cream' : 'ambient-misty-sage'
      }`}
    >
      {/* ละอองแสงชั้นหลัง (Back Layer) */}
      <AtmosphereCanvas layer="back" atmosphere={atmosphere} enabled={vfxEnabled} />

      {/* ฉากโต๊ะ Isometric 3D หลัก */}
      <TableStage3D
        snapshot={snapshot}
        onInspectDeck={() => showToast('กองจั่วกลาง (52 ใบ) — พร้อมเชื่อมต่อระบบแจกไพ่ใน Phase 3')}
        onInspectDiscard={() => showToast('แท่นทิ้งไพ่ล่าสุด — เก็บได้เฉพาะใบล่าสุดที่คนก่อนหน้าทิ้ง')}
        onInspectSeat={(seat) => showToast(`${seat.name} — ระบบเข้าสู่ระบบด้วย PIN 4 หลักจะมาใน Phase 2`)}
      />

      {/* ละอองแสงชั้นหน้า (Front Layer - pointer-events-none) */}
      <AtmosphereCanvas layer="front" atmosphere={atmosphere} enabled={vfxEnabled} />

      {/* กึ่งกลางด้านบน: Animated Toast Banner */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
        <AnimatePresence mode="wait">
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: -18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="cozy-glass px-5 py-2.5 rounded-full flex items-center gap-2.5 text-sm font-medium text-[#3B312B]"
            >
              <Sparkles className="w-4 h-4 text-[#D98A4E] shrink-0" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* มุมซ้ายบน: Brand & Status Preview (จะอัปเกรดเป็น Profile Card เต็มรูปแบบใน Phase 2) */}
      <div className="fixed top-5 left-5 z-40 cozy-glass rounded-[24px] px-4 py-3 flex items-center gap-3.5">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm"
          style={{ background: 'linear-gradient(135deg, #D98A4E, #D49A2A)' }}
        >
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-bold text-[#3B312B] leading-tight">MixedTen-Horizon</h1>
          <div className="flex items-center gap-2 mt-1 text-[11px] font-medium text-[#7D6C5E]">
            <span className="inline-flex items-center gap-1">
              <Wifi className={`w-3.5 h-3.5 ${connected ? 'text-[#5A9A6E]' : 'text-[#C95B49]'}`} />
              {connected ? `Online (${snapshot?.onlineCount || 1})` : 'Connecting...'}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-[#3B9AB2]" />
              {snapshot?.db?.mode === 'mongodb' ? 'MongoDB' : 'Memory Fallback'}
            </span>
          </div>
        </div>
      </div>

      {/* มุมขวาล่าง: แถบควบคุมบรรยากาศ & เอฟเฟกต์ละอองแสง */}
      <div className="fixed bottom-5 right-5 z-40 cozy-glass rounded-[22px] p-1.5 flex items-center gap-1.5">
        <button
          onClick={handleToggleAtmosphere}
          className="px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors bg-[#F7F1E8] hover:bg-[#FDECD8] text-[#3B312B]"
        >
          {atmosphere === 'warm-cream' ? (
            <>
              <Sun className="w-4 h-4 text-[#D98A4E]" />
              <span>Warm Cream</span>
            </>
          ) : (
            <>
              <Trees className="w-4 h-4 text-[#5A9A6E]" />
              <span>Misty Sage</span>
            </>
          )}
        </button>

        <button
          onClick={() => setVfxEnabled((v) => !v)}
          className={`px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            vfxEnabled
              ? 'bg-[#DCF5F0] text-[#2A9D8F]'
              : 'bg-[#F7F1E8] text-[#8C7A6B]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{vfxEnabled ? 'VFX On' : 'VFX Off'}</span>
        </button>
      </div>
    </div>
  );
}