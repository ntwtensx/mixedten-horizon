import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Sparkles, Volume2, VolumeX, RotateCcw, BookOpen } from 'lucide-react';
import { playCeramicTap } from '../utils/soundEngine';

export default function AmbienceControlHud({
  vfxEnabled,
  soundEnabled,
  onToggleVfx,
  onToggleSound,
  showResetButton = false,
  onResetLobby,
  resetBusy = false,
  onOpenGuide
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="fixed right-3 sm:right-4 z-50 flex flex-col items-end gap-2"
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      {/* ลิ้นชักตั้งค่า VFX / SFX กางขึ้นด้านบนเหนือฟันเฟือง (ไม่ชนปุ่มเริ่มรอบใหม่) */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="liquid-glass rounded-2xl p-1.5 flex flex-col gap-1.5 shadow-xl min-w-[112px]"
          >
            <button
              type="button"
              onClick={onToggleVfx}
              title={vfxEnabled ? 'ปิดละอองแสง VFX' : 'เปิดละอองแสง VFX'}
              className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                vfxEnabled
                  ? 'bg-[#DCF5F0] text-[#0F766E]'
                  : 'bg-white/60 text-[#7D6C5E]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{vfxEnabled ? 'VFX On' : 'VFX Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์ SFX' : 'เปิดเสียงเอฟเฟกต์ SFX'}
              className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-[#FDECD8] text-[#B86424]'
                  : 'bg-white/60 text-[#7D6C5E]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{soundEnabled ? 'SFX On' : 'Muted'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* แถวปุ่มมุมขวาล่าง: เริ่มรอบใหม่ (สีแดง) อยู่ข้างฟันเฟือง */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {showResetButton && onResetLobby && (
          <button
            type="button"
            disabled={resetBusy}
            onClick={() => {
              playCeramicTap();
              onResetLobby();
            }}
            title="ขอเริ่มรอบใหม่ (ต้องยืนยันครบทุกคน)"
            className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white border border-white/50 text-[11px] sm:text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-55 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">เริ่มรอบใหม่</span>
          </button>
        )}

        {onOpenGuide && (
          <button
            type="button"
            onClick={() => {
              playCeramicTap();
              onOpenGuide();
            }}
            title="คู่มือวิธีเล่น (นางฟ้าสีทอง)"
            aria-label="เปิดคู่มือวิธีเล่น"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] border border-[#FEF08A] text-white shadow-lg flex items-center justify-center hover:scale-105 active:scale-90 transition-transform cursor-pointer"
          >
            <BookOpen className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            playCeramicTap();
            setOpen((v) => !v);
          }}
          title="ตั้งค่าเสียงและเอฟเฟกต์ (SFX / VFX)"
          aria-label="ตั้งค่า SFX และ VFX"
          className={`liquid-glass w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#3B312B] shadow-lg transition-transform active:scale-90 cursor-pointer ${
            open ? 'ring-2 ring-[#D98A4E]' : 'hover:scale-105'
          }`}
        >
          <Settings
            className={`w-5 h-5 transition-transform duration-300 ${open ? 'rotate-90 text-[#D98A4E]' : ''}`}
          />
        </button>
      </div>
    </div>
  );
}
