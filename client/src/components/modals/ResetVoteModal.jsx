import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, CheckCircle2, XCircle, Users } from 'lucide-react';
import { playCeramicTap } from '../utils/soundEngine';
import { useLocalDeadline } from '../utils/serverClock';

export default function ResetVoteModal({
  resetVote = null,
  myPlayerId = null,
  busy = false,
  onVote
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  // ตรึง remainingMs จาก Server กับนาฬิกาเครื่องเรา (กัน Clock Skew)
  const voteLocalDeadline = useLocalDeadline(resetVote?.remainingMs, resetVote?.id);

  useEffect(() => {
    if (voteLocalDeadline === null) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 120);
    return () => clearInterval(id);
  }, [resetVote?.id, voteLocalDeadline]);

  // clamp ไม่ให้เกินเวลาที่ Server บอก (กัน nowMs เก่าค้างจากตอน mount ทำให้เลขวาบเดียว)
  const remainMs =
    voteLocalDeadline !== null
      ? Math.max(0, Math.min(voteLocalDeadline - nowMs, resetVote?.remainingMs ?? 20000))
      : 0;
  const remainSec = Math.ceil(remainMs / 1000);
  const progressPct = Math.max(0, Math.min(100, (remainMs / 20000) * 100));

  const isRequired = Boolean(
    resetVote && myPlayerId && (resetVote.requiredPlayerIds || []).includes(myPlayerId)
  );
  const hasApproved = Boolean(
    resetVote && myPlayerId && (resetVote.approvedPlayerIds || []).includes(myPlayerId)
  );

  return (
    <div className="fixed inset-x-0 top-[calc(134px+max(12px,env(safe-area-inset-top,0px)))] sm:top-[calc(64px+env(safe-area-inset-top,0px))] z-[88] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {resetVote && (
          <motion.div
            key={resetVote.id}
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 330, damping: 25 }}
            className="pointer-events-auto w-full max-w-[380px] rounded-[24px] bg-[#FFFDF9]/97 sm:backdrop-blur-md border-2 border-[#EFE7DB] px-4 py-3 text-[#3B312B] shadow-[0_14px_34px_rgba(59,49,43,0.18)] space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#FDECD8] flex items-center justify-center shadow-sm border border-[#DFD2BE] shrink-0">
                  <RotateCcw className="w-4 h-4 text-[#C95B49]" />
                </div>
                <div className="text-left min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-[#3B312B] leading-tight">
                    โหวตล้างไพ่เริ่มตาใหม่ (ต้องตกลงครบโต๊ะ)
                  </h3>
                  <p className="text-[11px] text-[#7D6C5E] font-bold truncate mt-0.5">
                    {resetVote.requesterName} ชวนเริ่มตาใหม่
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-[#FCE8E4] border border-[#C95B49]/35 text-[#B54B3A] text-[11px] font-black tabular-nums shrink-0">
                {remainSec}s
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#F7F1E8] border border-[#EFE7DB] px-2.5 py-1.5 text-[11px] font-bold text-[#5B4D42]">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#D98A4E]" />
                ตกลงแล้ว {resetVote.approvedCount}/{resetVote.totalRequired} คน
              </span>
              <span className={hasApproved ? 'text-[#2A9D8F] font-extrabold' : 'text-[#C95B49] font-extrabold'}>
                {hasApproved ? 'ตกลงแล้ว รอเพื่อนแป๊บ...' : 'เอาไงดี?'}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-[#EFE7DB] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C95B49] to-[#D98A4E] transition-[width] duration-100 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {isRequired && !hasApproved && (
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playCeramicTap();
                    onVote?.(true);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#C95B49] hover:bg-[#B54B3A] text-white text-xs font-extrabold shadow-sm inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-55 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>เอาเลย เริ่มใหม่</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playCeramicTap();
                    onVote?.(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#F7F1E8] hover:bg-[#EFE7DB] border border-[#DFD2BE] text-[#3B312B] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-55 cursor-pointer"
                >
                  <XCircle className="w-4 h-4 shrink-0 text-[#7D6C5E]" />
                  <span>ไม่เอา เล่นต่อ!</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
