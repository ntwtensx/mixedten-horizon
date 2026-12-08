import React from 'react';
import { ArrowLeftRight, Shuffle } from 'lucide-react';
import { WARM_GRADIENT_PRESETS, randomCozyGradient, buildGradientCss } from '../utils/theme';

export default function GradientControls({ theme, onChange, avatar = '🦊' }) {
  const safeTheme = theme || WARM_GRADIENT_PRESETS[0];

  const handleSwap = () => {
    onChange({ ...safeTheme, start: safeTheme.end, end: safeTheme.start });
  };

  const handleRandom = () => {
    onChange(randomCozyGradient());
  };

  return (
    <div className="space-y-3">
      {/* ตัวอย่างไล่สีสด */}
      <div
        className="rounded-2xl p-3.5 border border-white/95 shadow-inner flex items-center justify-between text-white transition-all duration-300"
        style={{ background: buildGradientCss(safeTheme) }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-white/25 backdrop-blur-sm border border-white/50 flex items-center justify-center text-xl">
            {avatar}
          </div>
          <div>
            <p className="text-xs font-bold drop-shadow-sm">ตัวอย่างเฉดสีประจำตัว</p>
            <p className="text-[11px] opacity-90">
              {safeTheme.start.toUpperCase()} → {safeTheme.end.toUpperCase()} ({safeTheme.angle}°)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSwap}
            title="สลับสีเริ่ม-ปลาย"
            className="p-2 rounded-xl bg-white/20 hover:bg-white/35 transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRandom}
            title="สุ่มเฉดสีโทนอุ่น"
            className="p-2 rounded-xl bg-white/20 hover:bg-white/35 transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Color Pickers + Angle Slider */}
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex items-center justify-between bg-[#F7F1E8] rounded-2xl px-3 py-2 border border-[#EFE7DB] cursor-pointer">
          <span className="text-xs font-semibold text-[#5B4D42]">สีเริ่มต้น</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-[#7D6C5E]">{safeTheme.start}</span>
            <input
              type="color"
              value={safeTheme.start}
              onChange={(e) => onChange({ ...safeTheme, start: e.target.value })}
              className="w-7 h-7 rounded-lg border-0 bg-transparent cursor-pointer"
            />
          </div>
        </label>

        <label className="flex items-center justify-between bg-[#F7F1E8] rounded-2xl px-3 py-2 border border-[#EFE7DB] cursor-pointer">
          <span className="text-xs font-semibold text-[#5B4D42]">สีปลายทาง</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-[#7D6C5E]">{safeTheme.end}</span>
            <input
              type="color"
              value={safeTheme.end}
              onChange={(e) => onChange({ ...safeTheme, end: e.target.value })}
              className="w-7 h-7 rounded-lg border-0 bg-transparent cursor-pointer"
            />
          </div>
        </label>
      </div>

      {/* องศาไล่สี 0-360 */}
      <div className="bg-[#F7F1E8] rounded-2xl px-3.5 py-2.5 border border-[#EFE7DB]">
        <div className="flex items-center justify-between text-xs font-semibold text-[#5B4D42] mb-1.5">
          <span>องศาไล่สี</span>
          <span className="text-[#D98A4E]">{safeTheme.angle}°</span>
        </div>
        <input
          type="range"
          min="0"
          max="360"
          value={safeTheme.angle}
          onChange={(e) => onChange({ ...safeTheme, angle: Number(e.target.value) })}
          className="w-full accent-[#D98A4E] cursor-pointer"
        />
      </div>

      {/* พรีเซ็ตโทนอุ่น */}
      <div className="flex flex-wrap gap-1.5">
        {WARM_GRADIENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange({ start: preset.start, end: preset.end, angle: preset.angle })}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FFFDF9] border border-[#EFE7DB] hover:border-[#D98A4E] transition-colors text-[11px] font-medium text-[#5B4D42]"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-white shadow-sm"
              style={{ background: buildGradientCss(preset) }}
            />
            <span>{preset.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}