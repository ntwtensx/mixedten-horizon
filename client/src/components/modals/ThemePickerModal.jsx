import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, X, Check } from 'lucide-react';
import GradientControls from './GradientControls';
import { AVATAR_EMOJIS, buildGradientCss } from '../utils/theme';

export default function ThemePickerModal({ open, player, onClose, onSave }) {
  const [theme, setTheme] = useState(player?.theme);
  const [avatar, setAvatar] = useState(player?.avatar || '🦊');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && player) {
      setTheme(player.theme);
      setAvatar(player.avatar || '🦊');
    }
  }, [open, player]);

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave({ theme, avatar });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3B312B]/30 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[26px] bg-[#FFFDF9]/95 border border-white shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFE7DB] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#D98A4E]" />
                <h3 className="text-sm font-bold text-[#3B312B]">ปรับเฉดสีและอวตารแบบ Real-time</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl bg-[#F7F1E8] hover:bg-[#EFE7DB] text-[#5B4D42]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#5B4D42] mb-1.5">เปลี่ยนอวตาร</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {AVATAR_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setAvatar(emoji)}
                      className={`py-1.5 rounded-xl text-lg border transition-all ${
                        avatar === emoji
                          ? 'bg-[#FDECD8] border-[#D98A4E] scale-105'
                          : 'bg-[#F7F1E8] border-[#EFE7DB] hover:bg-[#FFFDF9]'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <GradientControls theme={theme} onChange={setTheme} avatar={avatar} />

              <button
                type="button"
                disabled={saving}
                onClick={handleConfirm}
                className="w-full py-2.5 rounded-2xl text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                style={{ background: buildGradientCss(theme) }}
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'กำลังซิงค์สีขึ้นโต๊ะ...' : 'บันทึกและอัปเดตทันที'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}