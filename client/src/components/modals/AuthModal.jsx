import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, UserPlus, Users, Lock, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import GradientControls from './GradientControls';
import { AVATAR_EMOJIS, WARM_GRADIENT_PRESETS, buildGradientCss } from '../utils/theme';

export default function AuthModal({ open, onAuthenticated }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  // Login State
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [loginPin, setLoginPin] = useState('');

  // Register State
  const [regName, setRegName] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regAvatar, setRegAvatar] = useState('🦊');
  const [regTheme, setRegTheme] = useState(WARM_GRADIENT_PRESETS[0]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const res = await fetch('/api/auth/accounts');
      const data = await res.json();
      if (data.ok) {
        setAccounts(data.accounts || []);
        if ((data.accounts || []).length === 0) {
          setTab('register');
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingAccounts(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchAccounts();
      setError('');
      setLoginPin('');
    }
  }, [open]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!selectedAccount) {
      setError('กรุณาคลิกเลือกบัญชีจากรายชื่อด้านบนก่อน');
      return;
    }
    if (!/^\d{4}$/.test(loginPin)) {
      setError('กรุณากรอกรหัส PIN ตัวเลข 4 หลัก');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: selectedAccount.playerId, pin: loginPin })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
      onAuthenticated(data.player);
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          pin: regPin,
          avatar: regAvatar,
          theme: regTheme
        })
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'สร้างบัญชีไม่สำเร็จ');
        return;
      }
      onAuthenticated(data.player);
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSubmitting(false);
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
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="w-full max-w-lg rounded-[28px] bg-[#FFFDF9]/95 backdrop-blur-xl border border-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div
              className="px-6 py-5 text-white flex items-center justify-between"
              style={{
                background:
                  tab === 'register'
                    ? buildGradientCss(regTheme)
                    : selectedAccount
                      ? buildGradientCss(selectedAccount.theme)
                      : 'linear-gradient(135deg, #D98A4E, #D49A2A)'
              }}
            >
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Cozy 3D Tabletop</span>
                </div>
                <h2 className="text-xl font-extrabold tracking-tight">จับคู่ผสมสิบ</h2>
                <p className="text-xs text-white/90">เข้าสู่ระบบแล้วจัดเข้าโต๊ะกลมให้อัตโนมัติทันที</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/50 flex items-center justify-center text-3xl shadow-inner">
                {tab === 'register' ? regAvatar : selectedAccount?.avatar || '🎴'}
              </div>
            </div>

            {/* Tabs */}
            <div className="px-6 pt-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB]">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setError('');
                  }}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    tab === 'login'
                      ? 'bg-[#FFFDF9] text-[#3B312B] shadow-sm'
                      : 'text-[#7D6C5E] hover:text-[#3B312B]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>เข้าเล่นด่วน ({accounts.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError('');
                  }}
                  className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    tab === 'register'
                      ? 'bg-[#FFFDF9] text-[#3B312B] shadow-sm'
                      : 'text-[#7D6C5E] hover:text-[#3B312B]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>สร้างบัญชีใหม่</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 max-h-[70vh] overflow-y-auto cozy-scroll">
              {error && (
                <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-[#FCE8E4] border border-[#C95B49]/30 text-[#C95B49] text-xs font-semibold">
                  {error}
                </div>
              )}

              {tab === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#5B4D42]">เลือกบัญชีของคุณ</span>
                    <button
                      type="button"
                      onClick={fetchAccounts}
                      className="text-[11px] font-semibold text-[#7D6C5E] hover:text-[#D98A4E] inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${loadingAccounts ? 'animate-spin' : ''}`} />
                      รีเฟรช
                    </button>
                  </div>

                  {accounts.length === 0 ? (
                    <div className="rounded-2xl bg-[#F7F1E8] border border-dashed border-[#DFD2BE] p-6 text-center">
                      <p className="text-sm font-semibold text-[#5B4D42]">ยังไม่มีบัญชีในเซิร์ฟเวอร์นี้</p>
                      <p className="text-xs text-[#7D6C5E] mt-1">สลับไปแท็บ "สร้างบัญชีใหม่" เพื่อเริ่มต้นได้เลย</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto cozy-scroll pr-1">
                      {accounts.map((acc) => {
                        const active = selectedAccount?.playerId === acc.playerId;
                        return (
                          <button
                            key={acc.playerId}
                            type="button"
                            onClick={() => {
                              setSelectedAccount(acc);
                              setError('');
                            }}
                            className={`p-2.5 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                              active
                                ? 'bg-[#FDECD8]/70 border-[#D98A4E] shadow-sm scale-[1.02]'
                                : 'bg-[#F7F1E8]/80 border-[#EFE7DB] hover:bg-[#FFFDF9]'
                            }`}
                          >
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-lg border border-white shadow-sm shrink-0"
                              style={{ background: buildGradientCss(acc.theme) }}
                            >
                              {acc.avatar}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#3B312B] truncate">{acc.name}</p>
                              <p className="text-[10px] text-[#7D6C5E]">ชนะ {acc.wins} • {acc.coins}🪙</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {selectedAccount && (
                    <div className="rounded-2xl bg-[#F7F1E8] border border-[#EFE7DB] p-4 space-y-2.5">
                      <label className="text-xs font-bold text-[#5B4D42] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-[#D98A4E]" />
                        กรอก PIN 4 หลักของ "{selectedAccount.name}"
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={loginPin}
                        onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        autoFocus
                        className="w-full text-center tracking-[0.65em] text-xl font-extrabold py-2.5 rounded-xl bg-[#FFFDF9] border border-[#DFD2BE] focus:outline-none focus:border-[#D98A4E] text-[#3B312B]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !selectedAccount}
                    className="w-full py-3 rounded-2xl font-bold text-sm text-white shadow-md flex items-center justify-center gap-2 transition-opacity disabled:opacity-50"
                    style={{
                      background: selectedAccount
                        ? buildGradientCss(selectedAccount.theme)
                        : 'linear-gradient(135deg, #D98A4E, #D49A2A)'
                    }}
                  >
                    <span>{submitting ? 'กำลังเข้าสู่โต๊ะ...' : 'เข้าสู่โต๊ะจับคู่ผสมสิบ'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#5B4D42] mb-1">ชื่อเล่นผู้เล่น</label>
                      <input
                        type="text"
                        maxLength={24}
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="เช่น น้องจิ้งจอก"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F1E8] border border-[#EFE7DB] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#D98A4E] text-sm font-semibold text-[#3B312B]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5B4D42] mb-1 flex items-center gap-1">
                        <Lock className="w-3 h-3 text-[#D98A4E]" />
                        ตั้งรหัส PIN 4 หลัก
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={regPin}
                        onChange={(e) => setRegPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="ตัวเลข 4 หลัก"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F1E8] border border-[#EFE7DB] focus:bg-[#FFFDF9] focus:outline-none focus:border-[#D98A4E] text-sm font-bold tracking-[0.35em] text-[#3B312B]"
                      />
                    </div>
                  </div>

                  {/* เลือกอวตาร */}
                  <div>
                    <label className="block text-xs font-bold text-[#5B4D42] mb-1.5">เลือกอวตารประจำตัว</label>
                    <div className="grid grid-cols-6 gap-1.5">
                      {AVATAR_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setRegAvatar(emoji)}
                          className={`py-2 rounded-xl text-xl border transition-all ${
                            regAvatar === emoji
                              ? 'bg-[#FDECD8] border-[#D98A4E] scale-105 shadow-sm'
                              : 'bg-[#F7F1E8] border-[#EFE7DB] hover:bg-[#FFFDF9]'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* เลือกเฉดไล่สีอิสระ */}
                  <GradientControls theme={regTheme} onChange={setRegTheme} avatar={regAvatar} />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-2xl font-bold text-sm text-white shadow-md flex items-center justify-center gap-2 transition-opacity disabled:opacity-50"
                    style={{ background: buildGradientCss(regTheme) }}
                  >
                    <span>{submitting ? 'กำลังสร้างบัญชี...' : 'สร้างบัญชีและเข้าโต๊ะทันที'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}