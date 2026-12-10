import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, ChevronDown, ChevronUp, X } from 'lucide-react';

function formatConciseGameFeed(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replaceAll('กองไพ่ทิ้ง', 'กองทิ้ง')
    .replaceAll('กองไพ่', 'กองการ์ด')
    .replaceAll('หน้าไพ่', 'หน้าการ์ด')
    .replaceAll('ไพ่เวท', 'การ์ดเวท')
    .replaceAll('ไพ่เบอร์รี่', 'การ์ดเบอร์รี่')
    .replaceAll('ไพ่', 'การ์ด')
    .replace(/\s*เลือกทิ้งการ์ด 1 ใบเพื่อปิดเทิร์น/g, '')
    .replace(/\s*เพื่อหลอกหลอนต่อ/g, '')
    .replace(/\s*ครบทุกคนแล้ว!/g, '!')
    .replace(/\s*กลับกองจั่ว!/g, ' กลับกอง!')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function ActivityLogHud({ logs = [] }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [tickerEntry, setTickerEntry] = useState(null);
  const lastLogIdRef = useRef(logs[logs.length - 1]?.id || null);
  const hideTimerRef = useRef(null);

  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null;

  // แสดงเฉพาะข้อความอัปเดตล่าสุด 1 บรรทัดชั่วคราว 4.5 วิ (ไม่กางกล่องประวัติบังหน้าจอ)
  useEffect(() => {
    const latestId = latestLog?.id || null;
    if (!latestId || latestId === lastLogIdRef.current) return;
    lastLogIdRef.current = latestId;

    setTickerEntry(latestLog);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setTickerEntry(null);
    }, 4500);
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

  return (
    <div
      className="fixed left-3 sm:left-4 top-[96px] sm:top-[158px] z-[44] flex flex-col items-start gap-1.5 pointer-events-none"
    >
      {/* แถบแคปซูลฟีดสด: ปกติเล็กกะทัดรัด โชว์เฉพาะอัปเดตล่าสุด 1 บรรทัด กดเพื่อดูประวัติ */}
      <button
        type="button"
        onClick={toggleHistory}
        title={historyOpen ? 'ปิดประวัติฟีดสด' : 'แตะเพื่อดูประวัติรอบโต๊ะ'}
        className="pointer-events-auto liquid-glass rounded-full px-2.5 py-1.5 shadow-md flex items-center gap-1.5 max-w-[min(86vw,320px)] cursor-pointer hover:brightness-105 active:scale-95 transition-all"
      >
        <Radio className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />

        {!historyOpen && tickerEntry ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={tickerEntry.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-1.5 min-w-0"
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

      {/* ประวัติฟีดสดทั้งหมด — กางเฉพาะตอนผู้เล่นจิ้มเข้าไปดู */}
      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto liquid-glass rounded-[20px] p-2.5 w-[min(88vw,310px)] shadow-2xl border border-white/80"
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

            <div className="space-y-1.5 max-h-52 overflow-y-auto cozy-scroll pr-1">
              {logs.length === 0 ? (
                <p className="text-[11px] text-[#7D6C5E] text-center py-3 font-medium">
                  ยังไม่มีความเคลื่อนไหวในรอบนี้
                </p>
              ) : (
                logs
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-start gap-1.5 text-[11px] bg-white/70 rounded-xl px-2 py-1.5 border border-white/85"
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
