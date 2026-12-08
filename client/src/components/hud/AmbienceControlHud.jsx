import React from 'react';
import { Sun, Trees, Sparkles } from 'lucide-react';

export default function AmbienceControlHud({ atmosphere, vfxEnabled, onToggleAtmosphere, onToggleVfx }) {
  return (
    <div className="fixed bottom-4 right-4 z-40 cozy-glass rounded-[22px] p-1.5 flex items-center gap-1.5">
      <button
        type="button"
        onClick={onToggleAtmosphere}
        className="px-3.5 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors bg-[#F7F1E8] hover:bg-[#FDECD8] text-[#3B312B]"
      >
        {atmosphere === 'warm-cream' ? (
          <>
            <Sun className="w-4 h-4 text-[#D98A4E]" />
            <span>Warm Cream</span>
          </>
        ) : (
          <>
            <Trees className="w-4 h-4 text-[#5A9A6E]" />
            <span>Misty Sage</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onToggleVfx}
        className={`px-3 py-2 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
          vfxEnabled ? 'bg-[#DCF5F0] text-[#2A9D8F]' : 'bg-[#F7F1E8] text-[#8C7A6B]'
        }`}
      >
        <Sparkles className="w-4 h-4" />
        <span>{vfxEnabled ? 'VFX On' : 'VFX Off'}</span>
      </button>
    </div>
  );
}