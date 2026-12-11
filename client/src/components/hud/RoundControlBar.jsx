import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Play, RotateCcw, Users, Sparkles, Bot, UserMinus } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';

export default function RoundControlBar({
  snapshot,
  player,
  mySeat,
  onToggleReady,
  onStartRound,
  onResetLobby,
  onAddBot,
  onRemoveBot,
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
  const botCount = seats.filter((s) => s.occupied && String(s.playerId || '').startsWith('bot_')).length;
  const canAddBot = summary.occupiedCount < 4;
  const myGradient = buildGradientCss(player.theme);

  return (
    <div className="fixed inset-x-0 z-40 px-2.5 sm:px-3 flex justify-center pointer-events-none bottom-[calc(66px_+_env(safe-area-inset-bottom,0px))] sm:bottom-5">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto relative w-full max-w-[min(94vw,400px)] sm:w-auto sm:max-w-[min(92vw,720px)]"
      >
        <div className="cozy-glass rounded-[20px] sm:rounded-[26px] p-2 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-2.5 shadow-xl">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl sm:rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB]">
            {status === 'playing' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2A9D8F] shrink-0" />
                <div className="text-[11px] sm:text-xs leading-tight text-center">
                  <span className="font-extrabold text-[#3B312B]">รอบ {roundNumber}</span>
                  {activeSeat && (
                    <span className="ml-1.5 text-[#2A9D8F] font-bold">
                      • ถึงตา {activeSeat.avatar} {activeSeat.name} ({activeSeat.cardCount} ใบ)
                    </span>
                  )}
                </div>
              </>
            ) : status === 'starting' ? (
              <>
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D98A4E] animate-spin shrink-0" />
                <span className="text-[11px] sm:text-xs font-extrabold text-[#D98A4E]">
                  พร้อมครบแล้ว! เริ่มรอบ {roundNumber} ใน {countdownSec} วิ...
                </span>
              </>
            ) : (
              <>
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D98A4E] shrink-0" />
                <div className="text-[11px] sm:text-xs font-bold text-[#5B4D42]">
                  รอบ {roundNumber} • พร้อม{' '}
                  <span className="text-[#2A9D8F]">
                    {summary.readyCount}/{summary.occupiedCount}
                  </span>
                  {summary.occupiedCount < summary.minPlayers && (
                    <span className="ml-1 text-[10px] sm:text-[11px] font-medium text-[#8C7A6B]">
                      (รอขั้นต่ำ {summary.minPlayers} คน)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {status !== 'playing' ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isSeated ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onToggleReady}
                    className={`flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-60 cursor-pointer ${
                      isReady
                        ? 'bg-[#DCF5F0] text-[#2A9D8F] border border-[#2A9D8F]/40 hover:bg-[#c9efe7]'
                        : 'text-white border border-white/60 hover:brightness-105'
                    }`}
                    style={isReady ? undefined : { background: myGradient }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isReady ? 'พร้อมแล้ว ✓' : 'กดพร้อม (Ready)'}</span>
                  </button>

                  {canAddBot && onAddBot && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onAddBot}
                      title="เพิ่มบอทลงที่นั่งว่าง"
                      className="px-2.5 sm:px-3 py-2 rounded-xl sm:rounded-2xl text-xs font-extrabold bg-[#F5EFE6] hover:bg-[#EDE3D5] text-[#5B4D42] border border-[#DFD3C3] shadow-sm flex items-center gap-1 transition-all active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      <Bot className="w-3.5 h-3.5 text-[#D98A4E] shrink-0" />
                      <span>+ บอท</span>
                    </button>
                  )}

                  {botCount > 0 && onRemoveBot && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onRemoveBot}
                      title="ลบบอทออกจากโต๊ะ 1 ตัว"
                      className="px-2.5 py-2 rounded-xl sm:rounded-2xl text-xs font-extrabold bg-[#FDECEC] hover:bg-[#FAD6D6] text-[#B91C1C] border border-[#F5B8B8] shadow-sm flex items-center gap-1 transition-all active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      <UserMinus className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}

                  {summary.canStart && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartRound}
                      className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-[#2A9D8F] hover:bg-[#23867a] shadow-md flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      <span>เริ่มรอบทันที</span>
                    </button>
                  )}
                </>
              ) : (
                <span className="text-center px-3 py-1.5 rounded-xl bg-[#FDECD8] text-[#B0642B] text-xs font-bold">
                  โหมดผู้ชม
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onResetLobby}
              className="justify-center px-3.5 py-2 rounded-xl sm:rounded-2xl text-xs font-extrabold bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-white/40 shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-white" />
              <span>เริ่มรอบใหม่</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
