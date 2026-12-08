import React, { useState } from 'react';
import { Trophy, ChevronDown, ChevronUp } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';

export default function LeaderboardHud({ leaderboard = [], seats = [], myPlayerId }) {
  const [collapsed, setCollapsed] = useState(false);
  const seatedCount = seats.filter((s) => s.occupied).length;

  return (
    <div className="fixed top-4 right-4 z-40 cozy-glass rounded-[24px] p-3.5 w-[235px] sm:w-[258px]">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-[#FEF5D6] flex items-center justify-center text-[#D49A2A]">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#3B312B] leading-tight">อันดับผู้เล่น</p>
            <p className="text-[10px] font-medium text-[#7D6C5E]">บนโต๊ะ {seatedCount}/4 ที่นั่ง</p>
          </div>
        </div>
        {collapsed ? (
          <ChevronDown className="w-4 h-4 text-[#7D6C5E]" />
        ) : (
          <ChevronUp className="w-4 h-4 text-[#7D6C5E]" />
        )}
      </button>

      {!collapsed && (
        <div className="mt-3 space-y-1.5 max-h-52 overflow-y-auto cozy-scroll pr-0.5">
          {leaderboard.length === 0 ? (
            <p className="text-[11px] text-[#8C7A6B] text-center py-3">ยังไม่มีรายชื่อผู้เล่น</p>
          ) : (
            leaderboard.map((p, i) => {
              const isMe = p.playerId === myPlayerId;
              return (
                <div
                  key={p.playerId}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border transition-colors ${
                    isMe
                      ? 'bg-[#FDECD8]/70 border-[#D98A4E]/50'
                      : 'bg-[#F7F1E8]/75 border-[#EFE7DB]'
                  }`}
                >
                  <span className="w-4 text-center text-[11px] font-extrabold text-[#7D6C5E]">
                    {i + 1}
                  </span>
                  <div
                    className="relative w-7 h-7 rounded-lg border border-white shadow-sm flex items-center justify-center text-sm shrink-0"
                    style={{ background: buildGradientCss(p.theme) }}
                  >
                    {p.avatar}
                    {p.online && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#5A9A6E] border border-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#3B312B] truncate">{p.name}</p>
                    <p className="text-[10px] text-[#7D6C5E]">ชนะ {p.wins} • {p.coins}🪙</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}