import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Play, RotateCcw, Users, Sparkles } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';

export default function RoundControlBar({
  snapshot,
  player,
  mySeat,
  onToggleReady,
  onStartRound,
  onResetLobby,
  busy
}) {
  if (!player) return null;

  const status = snapshot?.status || 'waiting';
  const roundNumber = snapshot?.roundNumber || 1;
  const summary = snapshot?.readySummary || {
    occupiedCount: 0,
    readyCount: 0,
    minPlayers: 2,
    allReady: false,
    canStart: false
  };
  const countdownSec = snapshot?.countdownSec;
  const seats = snapshot?.seats || [];
  const activeSeat = seats.find((s) => s.seatIndex === snapshot?.activeSeatIndex);
  const isSeated = Boolean(mySeat && mySeat.occupied);
  const isReady = Boolean(mySeat?.ready);
  const myGradient = buildGradientCss(player.theme);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-20 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[94vw]"
    >
      <div className="cozy-glass rounded-[26px] px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-2.5 shadow-xl">
        {/* สถานะรอบเกม */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB]">
          {status === 'playing' ? (
            <>
              <Sparkles className="w-4 h-4 text-[#2A9D8F]" />
              <div className="text-xs leading-tight">
                <span className="font-extrabold text-[#3B312B]">รอบที่ {roundNumber} กำลังเล่น</span>
                {activeSeat && (
                  <span className="ml-1.5 text-[#2A9D8F] font-bold">
                    • ถึงตา {activeSeat.avatar} {activeSeat.name} ({activeSeat.cardCount} ใบ)
                  </span>
                )}
              </div>
            </>
          ) : status === 'starting' ? (
            <>
              <Sparkles className="w-4 h-4 text-[#D98A4E] animate-spin" />
              <span className="text-xs font-extrabold text-[#D98A4E]">
                พร้อมครบแล้ว! เริ่มรอบที่ {roundNumber} ใน {countdownSec} วิ...
              </span>
            </>
          ) : (
            <>
              <Users className="w-4 h-4 text-[#D98A4E]" />
              <div className="text-xs font-bold text-[#5B4D42]">
                รอบที่ {roundNumber} • พร้อม{' '}
                <span className="text-[#2A9D8F]">
                  {summary.readyCount}/{summary.occupiedCount}
                </span>
                {summary.occupiedCount < summary.minPlayers && (
                  <span className="ml-1.5 text-[11px] font-medium text-[#8C7A6B]">
                    (รออย่างน้อย {summary.minPlayers} คน)
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* ปุ่มหลักตามสถานะโต๊ะ */}
        {status !== 'playing' ? (
          isSeated ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onToggleReady}
                className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-60 ${
                  isReady
                    ? 'bg-[#DCF5F0] text-[#2A9D8F] border border-[#2A9D8F]/40 hover:bg-[#c9efe7]'
                    : 'text-white border border-white/60 hover:brightness-105'
                }`}
                style={isReady ? undefined : { background: myGradient }}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isReady ? 'พร้อมแล้ว ✓ (กดเพื่อยกเลิก)' : 'กดพร้อม (Ready)'}</span>
              </button>

              {summary.canStart && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onStartRound}
                  className="px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-[#2A9D8F] hover:bg-[#23867a] shadow-md flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>เริ่มรอบทันที</span>
                </button>
              )}
            </div>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-[#FDECD8] text-[#B0642B] text-xs font-bold">
              โหมดผู้ชม (โต๊ะเต็ม 4 ที่นั่ง)
            </span>
          )
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onResetLobby}
            className="px-3.5 py-2 rounded-2xl text-xs font-bold bg-[#F7F1E8] hover:bg-[#FDECD8] text-[#5B4D42] border border-[#EFE7DB] flex items-center gap-1.5 transition-colors"
            title="รีเซ็ตกลับหน้ารอกดพร้อมเพื่อทดสอบการเริ่มรอบใหม่"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#D98A4E]" />
            <span>จบรอบทดสอบ / รอพร้อมใหม่</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}