import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Play, RotateCcw, Users, Sparkles, BookOpen } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';
import { playCeramicTap } from '../utils/soundEngine';

export default function RoundControlBar({
  snapshot,
  player,
  mySeat,
  onToggleReady,
  onStartRound,
  onResetLobby,
  onOpenRoomTutorial,
  onOpenSoloTutorial,
  busy
}) {
  const [guideMenuOpen, setGuideMenuOpen] = useState(false);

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
  const canRoomWatch = status === 'waiting';

  return (
    <div className="fixed inset-x-0 z-40 px-3 flex justify-center pointer-events-none bottom-[calc(70px_+_env(safe-area-inset-bottom,0px))] sm:bottom-5">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-auto relative w-full max-w-[430px] sm:w-auto sm:max-w-[94vw]"
      >
        {/* เมนูเลือกโหมดทูทอเรียลนางฟ้าสีทอง */}
        <AnimatePresence>
          {guideMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.94 }}
              className="absolute bottom-[calc(100%+10px)] right-0 sm:right-2 w-[250px] cozy-glass rounded-2xl p-2 shadow-2xl border-2 border-[#FEF08A] flex flex-col gap-1.5 z-50"
            >
              <p className="px-2 pt-0.5 text-[10.5px] font-black text-[#B45309] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>ทูทอเรียลนางฟ้าสีทอง</span>
              </p>

              {canRoomWatch && (
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    setGuideMenuOpen(false);
                    onOpenRoomTutorial?.();
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:brightness-105 text-white text-left shadow cursor-pointer transition-transform active:scale-95"
                >
                  <div className="flex items-center gap-1.5 text-xs font-black">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>ฉายพร้อมกันทั้งโต๊ะ</span>
                  </div>
                  <p className="text-[9.5px] text-white/90 font-semibold mt-0.5">
                    ทุกคนในห้องเห็นฉากล็อกผลเดียวกัน
                  </p>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  setGuideMenuOpen(false);
                  onOpenSoloTutorial?.();
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF4EB] hover:bg-[#F3E7D7] text-[#3B312B] border border-[#E6DAC8] text-left cursor-pointer transition-transform active:scale-95"
              >
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <BookOpen className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span>ดูเฉพาะหน้าจอฉัน</span>
                </div>
                <p className="text-[9.5px] text-[#7D6C5E] font-semibold mt-0.5">
                  เปิดดูแบบส่วนตัว ไม่รบกวนเพื่อน
                </p>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="cozy-glass rounded-[22px] sm:rounded-[26px] p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-2.5 shadow-xl">
          {/* แถวสถานะรอบเกม */}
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

          {/* แถวปุ่มโต้ตอบหลัก + ปุ่มพิเศษวิธีเล่น */}
          {status !== 'playing' ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isSeated ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onToggleReady}
                    className={`flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-60 cursor-pointer ${
                      isReady
                        ? 'bg-[#DCF5F0] text-[#2A9D8F] border border-[#2A9D8F]/40 hover:bg-[#c9efe7]'
                        : 'text-white border border-white/60 hover:brightness-105'
                    }`}
                    style={isReady ? undefined : { background: myGradient }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isReady ? 'พร้อมแล้ว ✓' : 'กดพร้อม (Ready)'}</span>
                  </button>

                  {summary.canStart && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartRound}
                      className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold text-white bg-[#2A9D8F] hover:bg-[#23867a] shadow-md flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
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

              {/* ปุ่มพิเศษสีทองเปิดไกด์นางฟ้าสีทอง */}
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  setGuideMenuOpen((v) => !v);
                }}
                title="เปิดทูทอเรียลไกด์นางฟ้าสีทอง (สอนวิธีเล่นแบบแอนิเมชัน)"
                className="justify-center px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-[#D49A2A] via-[#F59E0B] to-[#D97706] border border-[#FEF08A] shadow-[0_0_16px_rgba(245,158,11,0.45)] flex items-center gap-1.5 hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>วิธีเล่น</span>
              </button>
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
