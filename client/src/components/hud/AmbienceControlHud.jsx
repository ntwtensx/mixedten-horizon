import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { playCeramicTap } from '../utils/soundEngine';

export default function AmbienceControlHud({
  vfxEnabled,
  soundEnabled,
  onToggleVfx,
  onToggleSound
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="fixed right-3 sm:right-4 z-40 flex items-center gap-1.5"
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 18, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 14, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="liquid-glass rounded-2xl p-1.5 flex items-center gap-1.5 shadow-xl"
          >
            <button
              type="button"
              onClick={onToggleVfx}
              title={vfxEnabled ? 'ปิดละอองแสง VFX' : 'เปิดละอองแสง VFX'}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                vfxEnabled
                  ? 'bg-[#DCF5F0] text-[#0F766E]'
                  : 'bg-white/60 text-[#7D6C5E]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{vfxEnabled ? 'VFX On' : 'VFX Off'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์ SFX' : 'เปิดเสียงเอฟเฟกต์ SFX'}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-[#FDECD8] text-[#B86424]'
                  : 'bg-white/60 text-[#7D6C5E]'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'SFX On' : 'Muted'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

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
  );
}
