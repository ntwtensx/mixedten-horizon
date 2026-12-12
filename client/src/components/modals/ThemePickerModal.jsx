import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, X, Check, Upload, Trash2, Sparkles, Wand2, Shirt } from 'lucide-react';
import GradientControls from './GradientControls';
import ChibiPuppet from '../stage/ChibiPuppet';
import { AVATAR_EMOJIS, buildGradientCss } from '../utils/theme';
import { OUTFIT_OPTIONS, STAFF_OPTIONS, compressProfileImage } from '../utils/avatarTools';

export default function ThemePickerModal({ open, player, onClose, onSave }) {
  const fileInputRef = useRef(null);
  const [theme, setTheme] = useState(player?.theme);
  const [avatar, setAvatar] = useState(player?.avatar || '🦊');
  const [avatarImage, setAvatarImage] = useState(player?.avatarImage || '');
  const [outfit, setOutfit] = useState(player?.outfit || 'mage-robe');
  const [staff, setStaff] = useState(player?.staff || 'crystal-orb');
  const [previewDuelPose, setPreviewDuelPose] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  // เก็บ player ล่าสุดไว้ใน ref เพื่อรีเซ็ตฟอร์มเฉพาะตอน "เปิดหน้าต่าง" (หรือเปลี่ยนบัญชี)
  // ไม่ให้ player อัปเดตกลางคัน (เช่น เหรียญ/สถิติเปลี่ยน) มาทับสิ่งที่กำลังแต่งอยู่
  const playerRef = useRef(player);
  playerRef.current = player;
  const hasPlayer = Boolean(player);
  const playerKey = player?.playerId || null;

  useEffect(() => {
    const p = playerRef.current;
    if (open && p) {
      setTheme(p.theme);
      setAvatar(p.avatar || '🦊');
      setAvatarImage(p.avatarImage || '');
      setOutfit(p.outfit || 'mage-robe');
      setStaff(p.staff || 'crystal-orb');
      setUploadError('');
      setPreviewDuelPose(false);
    }
  }, [open, hasPlayer, playerKey]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    try {
      const compressed = await compressProfileImage(file);
      setAvatarImage(compressed);
    } catch (err) {
      setUploadError(err.message || 'อัปโหลดรูปไม่สำเร็จ');
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave({ theme, avatar, avatarImage, outfit, staff });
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#3B312B]/35 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-[#FFFDF9]/96 border border-white shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#EFE7DB] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#D98A4E]" />
                <h3 className="text-sm font-extrabold text-[#3B312B]">
                  ห้องแต่งตัวโมเดลจอมเวท & เฉดสีประจำตัว
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl bg-[#F7F1E8] hover:bg-[#EFE7DB] text-[#5B4D42]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 max-h-[78vh] overflow-y-auto cozy-scroll">
              {/* พรีวิวโมเดลดินปั้น Chibi 2.5D แบบสด + ปุ่มอัปโหลดรูปโปรไฟล์ใส่หัว */}
              <div className="rounded-3xl bg-gradient-to-br from-[#F7F1E8] via-[#FAF4F7] to-[#EFEBF8] border border-white p-3.5 flex flex-col sm:flex-row items-center gap-4 shadow-inner">
                <div className="relative flex flex-col items-center justify-center w-32 h-36 rounded-2xl bg-[#FFFDF9]/80 border border-white shadow-sm shrink-0">
                  <ChibiPuppet
                    avatar={avatar}
                    avatarImage={avatarImage}
                    theme={theme}
                    outfit={outfit}
                    staff={staff}
                    size={96}
                    isDueling={previewDuelPose}
                    duelAdvantage={previewDuelPose ? 50 : 0}
                    enableTipAnchor={false}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewDuelPose((v) => !v)}
                    className="mt-1 px-2.5 py-0.5 rounded-full bg-[#EDE6FA] hover:bg-[#DFD2F6] text-[#6D4EA8] text-[10px] font-extrabold transition-colors"
                  >
                    {previewDuelPose ? '⚡ ท่าดวลเวท' : '✨ ลองท่าดวล'}
                  </button>
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  <p className="text-xs font-extrabold text-[#3B312B]">รูปโปรไฟล์บนหัวโมเดล</p>
                  <p className="text-[11px] text-[#7D6C5E] leading-snug">
                    อัปโหลดรูปหน้าคุณหรือรูปการ์ตูน ระบบจะครอปและเคลือบเงาลงหัวโมเดลให้อัตโนมัติ
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm flex items-center gap-1.5 active:scale-95 transition-transform"
                      style={{ background: buildGradientCss(theme) }}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{avatarImage ? 'เปลี่ยนรูปโปรไฟล์' : 'อัปโหลดรูปใส่หัว'}</span>
                    </button>

                    {avatarImage && (
                      <button
                        type="button"
                        onClick={() => setAvatarImage('')}
                        className="px-3 py-2 rounded-xl text-xs font-bold bg-[#FCE8E4] hover:bg-[#f7d8d1] text-[#C95B49] flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ใช้อีโมจิแทน</span>
                      </button>
                    )}
                  </div>

                  {uploadError && (
                    <p className="text-[11px] font-bold text-[#C95B49]">{uploadError}</p>
                  )}
                </div>
              </div>

              {/* เลือกชุด 12 สไตล์ */}
              <div>
                <p className="text-xs font-extrabold text-[#5B4D42] mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-[#D98A4E]" />
                    <span>เปลี่ยนชุดโมเดล</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#9A8575]">{OUTFIT_OPTIONS.length} สไตล์</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto cozy-scroll pr-1">
                  {OUTFIT_OPTIONS.map((opt) => {
                    const active = outfit === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOutfit(opt.id)}
                        className={`px-2.5 py-2 rounded-2xl border text-left transition-all flex items-center gap-2 ${
                          active
                            ? 'bg-[#FDECD8]/85 border-[#D98A4E] shadow-sm'
                            : 'bg-[#F7F1E8] border-[#EFE7DB] hover:bg-[#FFFDF9]'
                        }`}
                      >
                        <span className="text-lg leading-none shrink-0">{opt.badge}</span>
                        <div className="min-w-0">
                          <p className="text-[11.5px] font-extrabold text-[#3B312B] truncate">{opt.name}</p>
                          <p className="text-[9.5px] text-[#7D6C5E] truncate">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* เลือกทรงคทา 12 แบบ */}
              <div>
                <p className="text-xs font-extrabold text-[#5B4D42] mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-[#8A6BC1]" />
                    <span>เลือกทรงคทา / อาวุธคู่ใจ</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#9A8575]">{STAFF_OPTIONS.length} แบบ</span>
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-40 overflow-y-auto cozy-scroll pr-1">
                  {STAFF_OPTIONS.map((opt) => {
                    const active = staff === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStaff(opt.id)}
                        className={`py-2 px-1.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-0.5 ${
                          active
                            ? 'bg-[#EDE6FA] border-[#8A6BC1] shadow-sm'
                            : 'bg-[#F7F1E8] border-[#EFE7DB] hover:bg-[#FFFDF9]'
                        }`}
                      >
                        <span className="text-base leading-none">{opt.badge}</span>
                        <span className="text-[10px] font-bold text-[#3B312B] leading-tight line-clamp-1">{opt.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* เลือกอีโมจิสำรอง (เมื่อไม่ได้ใช้รูปโปรไฟล์) */}
              {!avatarImage && (
                <div>
                  <p className="text-xs font-bold text-[#5B4D42] mb-1.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D49A2A]" />
                    <span>หรือเลือกอีโมจิบนหัวโมเดล</span>
                  </p>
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
              )}

              {/* เฉดไล่สีประจำตัว */}
              <GradientControls theme={theme} onChange={setTheme} avatar={avatar} />

              <button
                type="button"
                disabled={saving}
                onClick={handleConfirm}
                className="w-full py-3 rounded-2xl text-sm font-extrabold text-white shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition-transform"
                style={{ background: buildGradientCss(theme) }}
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'กำลังซิงค์โมเดลขึ้นโต๊ะ...' : 'บันทึกและอัปเดตโมเดลทันที'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}