import React, { useState } from 'react';
import { Radio, ChevronDown, ChevronUp } from 'lucide-react';

export default function ActivityLogHud({ logs = [] }) {
  // พับไว้เป็นค่าเริ่มต้นบนจอมือถือ (< 640px) เพื่อไม่ให้ทับปุ่มบรรยากาศด้านขวาล่าง
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  return (
    <div
      className={`fixed left-3 sm:left-4 cozy-glass transition-all duration-200 ${
        collapsed
          ? 'z-40 rounded-[18px] sm:rounded-[22px] px-3 py-2 sm:p-3 w-auto sm:w-[300px]'
          : 'z-50 rounded-[22px] p-3 w-[calc(100vw-24px)] max-w-[300px]'
      }`}
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Radio className="w-3.5 h-3.5 text-[#2A9D8F] shrink-0" />
          <span className="text-[11px] sm:text-xs font-bold text-[#3B312B] whitespace-nowrap">
            ฟีดสดรอบโต๊ะ
          </span>
          {collapsed && logs.length > 0 && (
            <span className="sm:hidden px-1.5 py-0.5 rounded-full bg-[#DCF5F0] text-[#2A9D8F] text-[10px] font-extrabold">
              {logs.length}
            </span>
          )}
        </div>
        {collapsed ? (
          <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7D6C5E]" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7D6C5E]" />
        )}
      </button>

      {!collapsed && (
        <div className="mt-2.5 space-y-1.5 max-h-36 overflow-y-auto cozy-scroll pr-1">
          {logs
            .slice()
            .reverse()
            .map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-2 text-[11px] bg-[#F7F1E8]/80 rounded-xl px-2.5 py-1.5 border border-[#EFE7DB]"
              >
                <span className="text-sm leading-tight shrink-0">{entry.actorAvatar || '✨'}</span>
                <p className="text-[#5B4D42] leading-snug">{entry.message}</p>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}