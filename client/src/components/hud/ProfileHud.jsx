import React from 'react';
import { Palette, LogOut, Wifi, Database, Coins, Trophy } from 'lucide-react';
import { buildGradientCss } from '../utils/theme';

export default function ProfileHud({
  player,
  seatIndex,
  connected,
  onlineCount,
  dbMode,
  onOpenPalette,
  onSwitchAccount
}) {
  const gradient = buildGradientCss(player?.theme);

  return (
    <div className="fixed top-4 left-4 z-40 cozy-glass rounded-[24px] p-3.5 w-[278px] sm:w-[300px]">
      {/* แถบสีประจำตัวด้านบน */}
      <div
        className="h-1.5 w-full rounded-full mb-3 transition-all duration-500"
        style={{ background: gradient }}
      />

      <div className="flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-2xl border-2 border-white shadow-md flex items-center justify-center text-2xl shrink-0 transition-all duration-500"
          style={{ background: gradient }}
        >
          {player?.avatar || '🎴'}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="text-sm font-extrabold text-[#3B312B] truncate">
              {player ? player.name : 'จับคู่ผสมสิบ'}
            </h1>
            {player && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#F7F1E8] text-[10px] font-bold text-[#7D6C5E] shrink-0">
                {seatIndex >= 0 ? `ที่นั่ง #${seatIndex + 1}` : 'ผู้ชม'}
              </span>
            )}
          </div>
          <p className="text-[11px] font-medium text-[#7D6C5E]">จับคู่ผสมสิบ • โต๊ะกลม</p>
        </div>

        {player && (
          <div className="flex items-center gap-1">
            <button
              onClick={onOpenPalette}
              title="ปรับเฉดสีประจำตัว"
              className="p-2 rounded-xl bg-[#F7F1E8] hover:bg-[#FDECD8] text-[#5B4D42] transition-colors"
            >
              <Palette className="w-4 h-4 text-[#D98A4E]" />
            </button>
            <button
              onClick={onSwitchAccount}
              title="สลับบัญชี / ออกจากโต๊ะ"
              className="p-2 rounded-xl bg-[#F7F1E8] hover:bg-[#FCE8E4] text-[#5B4D42] hover:text-[#C95B49] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ค่าทรัพยากร + สถานะระบบ */}
      <div className="mt-3 pt-2.5 border-t border-[#EFE7DB] flex items-center justify-between text-[11px] font-semibold">
        <div className="flex items-center gap-2.5 text-[#5B4D42]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF5D6] text-[#B07A16]">
            <Coins className="w-3 h-3" />
            {player?.coins ?? 500}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCF5F0] text-[#2A9D8F]">
            <Trophy className="w-3 h-3" />
            {player?.wins ?? 0}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[#7D6C5E]">
          <span className="inline-flex items-center gap-1" title="สถานะออนไลน์">
            <Wifi className={`w-3.5 h-3.5 ${connected ? 'text-[#5A9A6E]' : 'text-[#C95B49]'}`} />
            {onlineCount || 1}
          </span>
          <span className="inline-flex items-center gap-1" title="ฐานข้อมูล">
            <Database className="w-3.5 h-3.5 text-[#3B9AB2]" />
            {dbMode === 'mongodb' ? 'DB' : 'Mem'}
          </span>
        </div>
      </div>
    </div>
  );
}