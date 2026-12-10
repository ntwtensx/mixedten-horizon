import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Sparkles, Volume2, Volume1, VolumeX, RotateCcw } from 'lucide-react';
import { playCeramicTap } from '../utils/soundEngine';

export default function AmbienceControlHud({
  vfxEnabled,
  soundEnabled,
  soundVolume = 0.75,
  onToggleVfx,
  onToggleSound,
  onChangeSoundVolume,
  showResetButton = false,
  onResetLobby,
  resetBusy = false
}) {
  const [open, setOpen] = useState(false);

  const effectivePct = soundEnabled ? Math.round(Math.max(0, Math.min(1, soundVolume)) * 100) : 0;
  const VolumeIcon = !soundEnabled || effectivePct === 0 ? VolumeX : effectivePct < 45 ? Volume1 : Volume2;

  return (
    <div
      className="fixed right-2.5 sm:right-4 z-50 flex flex-col items-end gap-2"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      {/* ลิ้นชักตั้งค่า: VFX, ปรับระดับเสียง 0-100%, และปุ่มเริ่มรอบใหม่ */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="liquid-glass rounded-[22px] p-2.5 sm:p-3 flex flex-col gap-2 shadow-2xl w-[224px] sm:w-[244px] max-w-[calc(100vw-20px)] border border-white/80"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] sm:text-xs font-black text-[#3B312B] tracking-tight">
                ตั้งค่าโต๊ะเกม
              </span>
              <span className="text-[9.5px] font-bold text-[#7D6C5E]">SFX / VFX</span>
            </div>

            {/* ปุ่มสลับเอฟเฟกต์ VFX */}
            <button
              type="button"
              onClick={onToggleVfx}
              title={vfxEnabled ? 'ปิดละอองแสง VFX' : 'เปิดละอองแสง VFX'}
              className={`w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                vfxEnabled
                  ? 'bg-[#DCF5F0] text-[#0F766E] border border-[#2A9D8F]/30'
                  : 'bg-white/70 text-[#7D6C5E] border border-[#E5D8C8]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>ละอองแสง VFX</span>
              </span>
              <span className="text-[10.5px] font-black">{vfxEnabled ? 'เปิด' : 'ปิด'}</span>
            </button>

            {/* กล่องควบคุมเสียง + สไลเดอร์ปรับลดระดับเสียง 0-100% */}
            <div className="rounded-xl bg-white/75 border border-[#E8DDD0] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    soundEnabled && effectivePct > 0
                      ? 'bg-[#FDECD8] text-[#B86424]'
                      : 'bg-[#F1ECE6] text-[#7D6C5E]'
                  }`}
                >
                  <VolumeIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{soundEnabled && effectivePct > 0 ? 'เสียงเปิด' : 'ปิดเสียง'}</span>
                </button>
                <span className="text-[11px] font-black text-[#5B4D42] tabular-nums">
                  {effectivePct}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={effectivePct}
                aria-label="ปรับระดับเสียงเอฟเฟกต์"
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  onChangeSoundVolume?.(pct / 100);
                }}
                onPointerUp={() => {
                  if (effectivePct > 0) playCeramicTap();
                }}
                className="cozy-volume-slider w-full cursor-pointer"
              />
            </div>

            {/* ปุ่มเริ่มรอบใหม่ (ซ่อนอยู่ภายในตั้งค่าเมื่อกำลังเล่น) */}
            {showResetButton && onResetLobby && (
              <div className="pt-1 border-t border-[#E6D9C9]">
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={() => {
                    playCeramicTap();
                    setOpen(false);
                    onResetLobby();
                  }}
                  title="ขอเริ่มรอบใหม่ (ต้องยืนยันครบทุกคนบนโต๊ะ)"
                  className="w-full px-3 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-extrabold shadow-md inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-55 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>ขอเริ่มรอบใหม่</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ปุ่มฟันเฟืองตั้งค่าเพียงปุ่มเดียวที่มุมขวาล่าง */}
      <button
        type="button"
        onClick={() => {
          playCeramicTap();
          setOpen((v) => !v);
        }}
        title="ตั้งค่าเกม เสียง เอฟเฟกต์ และเริ่มรอบใหม่"
        aria-label="เปิดเมนูตั้งค่า"
        className={`liquid-glass w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#3B312B] shadow-lg transition-transform active:scale-90 cursor-pointer ${
          open ? 'ring-2 ring-[#D98A4E]' : 'hover:scale-105'
        }`}
      >
        <Settings
          className={`w-5 h-5 transition-transform duration-300 ${open ? 'rotate-90 text-[#D98A4E]' : ''}`}
        />
      </button>
    </div>
  );
}
