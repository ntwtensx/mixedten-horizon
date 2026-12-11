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

export default function ActivityLogHud({ logs = [], toast = null }) {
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
  const showToast = Boolean(toast && !historyOpen);

  return (
    <div className="fixed right-3 sm:right-4 top-[54px] sm:top-[228px] z-[58] flex flex-col items-end gap-1.5 pointer-events-none">
      {/* แคปซูลแจ้งเตือนรวม (Toast ชื่อหลัก + ฟีดสด Log) ฝั่งขวาจุดเดียว */}
      <button
        type="button"
        onClick={toggleHistory}
        title={historyOpen ? 'ปิดประวัติรอบโต๊ะ' : 'แตะเพื่อดูประวัติรอบโต๊ะ'}
        className="pointer-events-auto liquid-glass rounded-full px-3 py-1.5 shadow-lg flex items-center gap-1.5 max-w-[min(86vw,300px)] cursor-pointer hover:brightness-105 active:scale-95 transition-all border border-white/85"
        style={
          showToast && toast.accent
            ? { borderRightWidth: '4px', borderRightColor: toast.accent }
            : undefined
        }
      >
        {showToast ? (
          <Sparkles
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: toast.accent || '#D98A4E' }}
          />
        ) : (
          <Radio className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />
        )}

        {showToast ? (
          <AnimatePresence mode="wait">
            <motion.span
              key={toast.id}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.16 }}
              className="text-[11.5px] sm:text-xs font-extrabold text-[#2D241E] truncate"
            >
              {toast.text}
            </motion.span>
          </AnimatePresence>
        ) : !historyOpen && tickerEntry ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={tickerEntry.id}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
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

      {/* ประวัติรอบโต๊ะ (Log สั้นๆ) กางลงฝั่งขวา */}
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
