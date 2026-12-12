import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, Sparkles, ChevronDown, ChevronUp, X } from 'lucide-react';

function formatConciseGameFeed(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replaceAll('กองไพ่ทิ้ง', 'กองทิ้ง')
    .replaceAll('กองไพ่', 'กองการ์ด')
    .replaceAll('หน้าไพ่', 'หน้าการ์ด')
    .replaceAll('ไพ่เวท', 'การ์ดเวท')
    .replaceAll('ไพ่เบอร์รี่', 'การ์ดเบอร์รี่')
    .replaceAll('ไพ่', 'การ์ด')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function ActivityLogHud({
  logs = [],
  toast = null,
  eventBannerCount = 0,
  hasResetVote = false
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [tickerEntry, setTickerEntry] = useState(null);
  const lastLogIdRef = useRef(logs[logs.length - 1]?.id || null);
  const hideTimerRef = useRef(null);

  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null;

  useEffect(() => {
    const latestId = latestLog?.id || null;
    if (!latestId || latestId === lastLogIdRef.current) return;
    lastLogIdRef.current = latestId;

    setTickerEntry(latestLog);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setTickerEntry(null);
    }, 4000);
  }, [latestLog?.id]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const toggleHistory = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setTickerEntry(null);
    setHistoryOpen((prev) => !prev);
  };

  const latestText = tickerEntry ? formatConciseGameFeed(tickerEntry.message) : '';
  const toastAccent = toast?.accent || '#D98A4E';
  const mobileToastShiftPx = (hasResetVote ? 156 : 0) + eventBannerCount * 66;
  const tabletToastShiftPx = Math.max(
    0,
    64 + (hasResetVote ? 156 : 0) + eventBannerCount * 70 - 188
  );

  return (
    <div className="fixed left-3 sm:left-4 top-[calc(84px+max(12px,env(safe-area-inset-top,0px)))] sm:top-[calc(146px+max(12px,env(safe-area-inset-top,0px)))] z-[58] flex flex-col items-start gap-2 pointer-events-none">
      {/* แคปซูลฟีดสด (Log) ด้านซ้าย กดเพื่อกางดูประวัติรอบโต๊ะ */}
      <button
        type="button"
        onClick={toggleHistory}
        title={historyOpen ? 'ปิดประวัติรอบโต๊ะ' : 'แตะเพื่อดูประวัติรอบโต๊ะ'}
        className="pointer-events-auto liquid-glass rounded-full px-2.5 py-1.5 shadow-md flex items-center gap-1.5 max-w-[min(86vw,300px)] cursor-pointer hover:brightness-105 active:scale-95 transition-all border border-white/85"
      >
        <Radio className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />

        {!historyOpen && tickerEntry ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={tickerEntry.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              transition={{ duration: 0.16 }}
              className="flex items-center gap-1 min-w-0"
            >
              <span className="text-xs leading-none shrink-0">{tickerEntry.actorAvatar || '✨'}</span>
              <span className="text-[11px] font-bold text-[#3B312B] truncate">
                {latestText}
              </span>
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-[#3B312B] whitespace-nowrap">
              ฟีดสด
            </span>
            {logs.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCF5F0] text-[#1F7F73] text-[9.5px] font-black leading-none">
                {logs.length}
              </span>
            )}
          </div>
        )}

        {historyOpen ? (
          <ChevronUp className="w-3.5 h-3.5 text-[#7D6C5E] shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-[#7D6C5E] shrink-0" />
        )}
      </button>

      {/* โท้สป๊อปอัปเด่นชัดด้านซ้าย (เด้งสปริง + แถบสี + แสงเรือง) */}
      <AnimatePresence mode="wait">
        {toast && !historyOpen && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: -20, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="pointer-events-none bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 flex items-center gap-2.5 max-w-[min(86vw,310px)] border border-white transition-[margin-top] duration-200 max-[639.98px]:mt-[var(--toast-mobile-shift,0px)] min-[640px]:max-[1080px]:mt-[var(--toast-tablet-shift,0px)]"
            style={{
              '--toast-mobile-shift': `${mobileToastShiftPx}px`,
              '--toast-tablet-shift': `${tabletToastShiftPx}px`,
              borderLeftWidth: '5px',
              borderLeftColor: toastAccent,
              boxShadow: `0 10px 26px -6px ${toastAccent}55, 0 4px 12px rgba(45, 36, 30, 0.14)`
            }}
          >
            <span
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${toastAccent}1F` }}
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: toastAccent }} />
            </span>
            <span className="text-xs sm:text-[13.5px] font-black text-[#2D241E] leading-snug tracking-tight">
              {toast.text}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ประวัติรอบโต๊ะ (Log สั้นๆ) กางลงด้านซ้าย */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-auto liquid-glass rounded-[20px] p-2.5 w-[min(88vw,300px)] shadow-2xl border border-white/80"
          >
            <div className="flex items-center justify-between px-1 pb-1.5 mb-1.5 border-b border-[#3B312B]/10">
              <span className="text-[11px] font-extrabold text-[#3B312B]">
                ประวัติรอบโต๊ะ ({logs.length})
              </span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="p-0.5 rounded-full hover:bg-black/5 text-[#7D6C5E] cursor-pointer"
                aria-label="ปิดประวัติ"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-1 max-h-52 overflow-y-auto cozy-scroll pr-1">
              {logs.length === 0 ? (
                <p className="text-[11px] text-[#7D6C5E] text-center py-3 font-medium">
                  ยังไม่มีความเคลื่อนไหว
                </p>
              ) : (
                logs
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-start gap-1.5 text-[11px] bg-white/75 rounded-xl px-2 py-1 border border-white/85"
                    >
                      <span className="text-xs leading-tight shrink-0">{entry.actorAvatar || '✨'}</span>
                      <p className="text-[#4A3D34] leading-snug font-medium">
                        {formatConciseGameFeed(entry.message)}
                      </p>
                    </div>
                  ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
