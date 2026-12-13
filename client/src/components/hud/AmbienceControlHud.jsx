import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Sparkles,
  Volume2,
  Volume1,
  VolumeX,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  Gauge
} from 'lucide-react';
import { playCeramicTap } from '../utils/soundEngine';

function formatPatchTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function AmbienceControlHud({
  vfxEnabled,
  liteMode = false,
  onToggleLiteMode,
  soundEnabled,
  soundVolume = 0.75,
  onToggleVfx,
  onToggleSound,
  onChangeSoundVolume,
  showResetButton = false,
  onResetLobby,
  resetBusy = false,
  buildInfo = null,
  availableUpdate = null,
  checkingUpdate = false,
  onCheckUpdate,
  onReloadUpdate
}) {
  const [open, setOpen] = useState(false);

  const safeVol = Number.isFinite(Number(soundVolume))
    ? Math.max(0, Math.min(1, Number(soundVolume)))
    : 0.75;
  const effectivePct = soundEnabled ? Math.round(safeVol * 100) : 0;
  const VolumeIcon =
    !soundEnabled || effectivePct === 0 ? VolumeX : effectivePct < 45 ? Volume1 : Volume2;
  const patchTime = formatPatchTime(buildInfo?.builtAt);
  const patchTag = buildInfo?.commit ? `#${buildInfo.commit}` : 'local';

  const handleToggleMuteSafe = () => {
    if (!soundEnabled && safeVol <= 0.01) {
      onChangeSoundVolume?.(0.75);
      return;
    }
    onToggleSound?.();
  };

  return (
    <div
      className={`fixed right-2.5 sm:right-4 z-50 flex flex-col items-end gap-2 ${
        showResetButton
          ? 'bottom-[calc(212px+env(safe-area-inset-bottom,0px))] sm:bottom-4'
          : 'bottom-[max(10px,env(safe-area-inset-bottom,0px))] sm:bottom-4'
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="liquid-glass rounded-[22px] p-2.5 sm:p-3 flex flex-col gap-2 shadow-2xl w-[232px] sm:w-[252px] max-w-[calc(100vw-20px)] border border-white/80"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] sm:text-xs font-black text-[#3B312B] tracking-tight">
                ตั้งค่าโต๊ะเกม
              </span>
              <span className="text-[9.5px] font-bold text-[#7D6C5E]">SFX / VFX</span>
            </div>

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

            {onToggleLiteMode && (
              <button
                type="button"
                onClick={onToggleLiteMode}
                title="ปิดเบลอพื้นหลังและลดเงา 3D เพื่อให้ภาพลื่นขึ้นบนมือถือและเครื่องสเปกเบา"
                className={`w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  liteMode
                    ? 'bg-[#FEF3C7] text-[#B45309] border border-[#F59E0B]/45'
                    : 'bg-white/70 text-[#7D6C5E] border border-[#E5D8C8]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 shrink-0" />
                  <span>โหมดภาพลื่น (ลดแลค)</span>
                </span>
                <span className="text-[10.5px] font-black">{liteMode ? 'เปิด' : 'ปกติ'}</span>
              </button>
            )}

            <div className="rounded-xl bg-white/75 border border-[#E8DDD0] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleMuteSafe}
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

            <div className="rounded-xl bg-white/70 border border-[#E8DDD0] px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-bold text-[#6B5B4E] inline-flex items-center gap-1 truncate">
                  {availableUpdate ? (
                    <span className="inline-block w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 text-[#2A9D8F] shrink-0" />
                  )}
                  <span className="truncate">
                    แพช {patchTag}
                    {patchTime ? ` • ${patchTime}` : ''}
                  </span>
                </span>

                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={() => {
                    playCeramicTap();
                    onCheckUpdate?.(true);
                  }}
                  title="เช็กว่าเซิร์ฟเวอร์มีแพชใหม่หรือยัง"
                  className="px-1.5 py-0.5 rounded-md bg-[#F3ECE2] hover:bg-[#E7DAC9] text-[#5B4D42] text-[9.5px] font-extrabold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <RefreshCw className={`w-2.5 h-2.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  <span>เช็กแพช</span>
                </button>
              </div>

              {availableUpdate && (
                <button
                  type="button"
                  onClick={() => {
                    playCeramicTap();
                    onReloadUpdate?.();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:brightness-105 text-white text-[11px] font-black shadow inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span>มีแพชใหม่ (#{availableUpdate.commit}) • รีเฟรชเลย</span>
                </button>
              )}
            </div>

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

      <button
        type="button"
        onClick={() => {
          playCeramicTap();
          setOpen((v) => !v);
        }}
        title={
          availableUpdate
            ? 'มีแพชใหม่พร้อมอัปเดต! กดเพื่อดูหรือรีเฟรช'
            : 'ตั้งค่าเกม เสียง เอฟเฟกต์ และเริ่มรอบใหม่'
        }
        aria-label="เปิดเมนูตั้งค่า"
        className={`relative liquid-glass w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#3B312B] shadow-lg transition-transform active:scale-90 cursor-pointer ${
          open ? 'ring-2 ring-[#D98A4E]' : availableUpdate ? 'ring-2 ring-[#F59E0B]' : 'hover:scale-105'
        }`}
      >
        {availableUpdate && (
          <>
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#F59E0B] border-2 border-white shadow animate-ping"
            />
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#F59E0B] border-2 border-white shadow"
            />
          </>
        )}
        <Settings
          className={`w-5 h-5 transition-transform duration-300 ${open ? 'rotate-90 text-[#D98A4E]' : ''}`}
        />
      </button>
    </div>
  );
}

export default React.memo(AmbienceControlHud);
