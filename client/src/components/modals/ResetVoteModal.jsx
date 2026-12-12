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
    <div className="fixed inset-x-0 top-[74px] sm:top-[64px] z-[78] px-3 flex justify-center pointer-events-none">
      <AnimatePresence>
        {resetVote && (
          <motion.div
            key={resetVote.id}
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 330, damping: 25 }}
            className="pointer-events-auto w-full max-w-[380px] rounded-[24px] liquid-glass-dark border border-[#FCA5A5]/70 px-4 py-3 text-white shadow-2xl space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#DC2626] flex items-center justify-center shadow border border-white/40 shrink-0">
                  <RotateCcw className="w-4 h-4 text-white" />
                </div>
                <div className="text-left min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-[#FEE2E2] leading-tight">
                    ขอเริ่มรอบใหม่ (ต้องยืนยันครบทุกคน)
                  </h3>
                  <p className="text-[11px] text-white/85 font-semibold truncate">
                    {resetVote.requesterName} เสนอเริ่มรอบใหม่
                  </p>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-[#DC2626]/35 border border-[#FCA5A5]/60 text-[#FEE2E2] text-[11px] font-black tabular-nums shrink-0">
                {remainSec}s
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] font-bold text-white/90">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#FCA5A5]" />
                ยืนยันแล้ว {resetVote.approvedCount}/{resetVote.totalRequired} คน
              </span>
              <span className="text-[#FDE68A]">
                {hasApproved ? 'คุณยืนยันแล้ว รอเพื่อน...' : 'กรุณาตัดสินใจ'}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B] transition-[width] duration-100 ease-linear"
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
                  className="flex-1 py-2 px-3 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-55 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>ยืนยันเริ่มรอบใหม่</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playCeramicTap();
                    onVote?.(false);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-55 cursor-pointer"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>ไม่ตกลง • เล่นต่อ</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
