import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, ChevronDown, ChevronUp } from 'lucide-react';

export default function ActivityLogHud({ logs = [] }) {
  const [collapsed, setCollapsed] = useState(true);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const lastLogIdRef = useRef(logs[logs.length - 1]?.id || null);
  const hideTimerRef = useRef(null);

  // Auto-Hide: เมื่อมีข้อความใหม่เข้ามา จะกางขึ้นโชว์ชั่วคราว 4.5 วิ แล้วพับซ่อนอัตโนมัติ (ถ้าไม่ได้กดปักหมุดเปิดไว้)
  useEffect(() => {
    const latestId = logs[logs.length - 1]?.id || null;
    if (!latestId || latestId === lastLogIdRef.current) return;
    lastLogIdRef.current = latestId;

    if (!pinnedOpen) {
      setCollapsed(false);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        setCollapsed(true);
      }, 4500);
    }
  }, [logs, pinnedOpen]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleToggle = () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setCollapsed((prev) => {
      const next = !prev;
      setPinnedOpen(!next);
      return next;
    });
  };

  return (
    <div
      className={`fixed left-3 sm:left-4 liquid-glass transition-all duration-200 ${
        collapsed
          ? 'z-40 rounded-full px-3 py-1.5 w-auto'
          : 'z-50 rounded-[22px] p-3 w-[calc(100vw-24px)] max-w-[300px]'
      }`}
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <button
        type="button"
        onClick={handleToggle}
        className="w-full flex items-center justify-between gap-2 cursor-pointer"
        title={collapsed ? 'เปิดดูฟีดสดรอบโต๊ะ' : 'พับเก็บฟีดสดรอบโต๊ะ'}
      >
        <div className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />
          <span className="text-[11px] sm:text-xs font-extrabold text-[#3B312B] whitespace-nowrap">
            ฟีดสด
          </span>
          {collapsed && logs.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#DCF5F0] text-[#2A9D8F] text-[10px] font-black leading-none">
              {logs.length}
            </span>
          )}
        </div>
        {collapsed ? (
          <ChevronUp className="w-3.5 h-3.5 text-[#7D6C5E]" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-[#7D6C5E]" />
        )}
      </button>

      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 space-y-1.5 max-h-36 overflow-y-auto cozy-scroll pr-1">
              {logs
                .slice()
                .reverse()
                .map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start gap-2 text-[11px] bg-white/65 rounded-xl px-2.5 py-1.5 border border-white/80"
                  >
                    <span className="text-sm leading-tight shrink-0">{entry.actorAvatar || '✨'}</span>
                    <p className="text-[#4A3D34] leading-snug font-medium">{entry.message}</p>
                  </div>
                ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
