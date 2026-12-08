import React, { useState } from 'react';
import { Radio, ChevronDown, ChevronUp } from 'lucide-react';

export default function ActivityLogHud({ logs = [] }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="fixed bottom-4 left-4 z-40 cozy-glass rounded-[22px] p-3 w-[265px] sm:w-[300px]">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-[#2A9D8F]" />
          <span className="text-xs font-bold text-[#3B312B]">ฟีดสดรอบโต๊ะ</span>
        </div>
        {collapsed ? (
          <ChevronUp className="w-4 h-4 text-[#7D6C5E]" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#7D6C5E]" />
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