import React from 'react';
import { Sun, Trees, Sparkles, Volume2, VolumeX } from 'lucide-react';

export default function AmbienceControlHud({
  atmosphere,
  vfxEnabled,
  soundEnabled,
  onToggleAtmosphere,
  onToggleVfx,
  onToggleSound
}) {
  return (
    <div
      className="fixed right-3 sm:right-4 z-40 cozy-glass rounded-[18px] sm:rounded-[22px] p-1 sm:p-1.5 flex items-center gap-1 sm:gap-1.5"
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <button
        type="button"
        onClick={onToggleAtmosphere}
        title={atmosphere === 'warm-cream' ? 'โทน Warm Cream' : 'โทน Misty Sage'}
        className="p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors bg-[#F7F1E8] hover:bg-[#FDECD8] text-[#3B312B]"
      >
        {atmosphere === 'warm-cream' ? (
          <>
            <Sun className="w-4 h-4 text-[#D98A4E]" />
            <span className="hidden sm:inline">Warm Cream</span>
          </>
        ) : (
          <>
            <Trees className="w-4 h-4 text-[#5A9A6E]" />
            <span className="hidden sm:inline">Misty Sage</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onToggleVfx}
        title={vfxEnabled ? 'ปิดละอองแสง' : 'เปิดละอองแสง'}
        className={`p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
          vfxEnabled ? 'bg-[#DCF5F0] text-[#2A9D8F]' : 'bg-[#F7F1E8] text-[#8C7A6B]'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span className="hidden sm:inline">{vfxEnabled ? 'VFX On' : 'VFX Off'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleSound}
        title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
        className={`p-2 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
          soundEnabled ? 'bg-[#FDECD8] text-[#B86424]' : 'bg-[#F7F1E8] text-[#8C7A6B]'
        }`}
      >
        {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        <span className="hidden sm:inline">{soundEnabled ? 'SFX On' : 'Muted'}</span>
      </button>
    </div>
  );
}