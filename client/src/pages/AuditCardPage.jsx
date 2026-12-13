import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { RefreshCw, Layers, Trash2, Sparkles, ArrowLeft, Filter } from 'lucide-react';
import BerryIcon from '../components/utils/BerryIcon';
import { SUIT_META } from '../components/utils/cardHelpers';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_SERVER_URL ||
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.port === '5173'
    ? `${window.location.protocol}//${window.location.hostname}:3001`
    : typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:3001');

function getSpecialMeta(card) {
  if (!card) return null;
  if (card.type === 'rainbow_burn') {
    return { emoji: '🌈', label: 'เผาสายรุ้ง', badgeBg: 'bg-gradient-to-r from-[#EC4899] via-[#F59E0B] to-[#3B82F6] text-white', rowBg: 'bg-[#3B1836]/75 border-[#F472B6]/70' };
  }
  if (card.type === 'berry_witch') {
    return { emoji: '🧙‍♀️', label: 'แม่มดเบอร์รี', badgeBg: 'bg-[#7E22CE] text-[#FAF5FF]', rowBg: 'bg-[#2B1545]/80 border-[#C084FC]/70' };
  }
  if (card.type === 'berry_fairy') {
    return { emoji: '🧚‍♀️', label: 'นางฟ้าเบอร์รี', badgeBg: 'bg-[#0284C7] text-[#E0F2FE]', rowBg: 'bg-[#0F2A44]/80 border-[#7DD3FC]/70' };
  }
  if (card.type === 'black_cat' || card.rank === 'CAT' || card.suit === 'black_cat') {
    return { emoji: '🐈‍⬛', label: 'แมวดำตามติด', badgeBg: 'bg-[#1F1233] text-[#FEF08A] border border-[#C084FC]', rowBg: 'bg-[#1D122E]/90 border-[#A855F7]/75' };
  }
  if (card.type === 'fox_market' || card.rank === 'FOX' || card.suit === 'fox_market') {
    return { emoji: '🦊', label: 'พ่อค้าจิ้งจอก', badgeBg: 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white', rowBg: 'bg-[#3D220A]/80 border-[#FBBF24]/75' };
  }
  if (card.type === 'golden_wild' || card.rank === 'WILD' || card.suit === 'golden') {
    return { emoji: '⭐', label: 'เบอร์รีทองคำ (Wild)', badgeBg: 'bg-gradient-to-r from-[#D97706] to-[#FACC15] text-[#422006]', rowBg: 'bg-[#3D2A0D]/80 border-[#FDE047]/80' };
  }
  return null;
}

function CardVisualPill({ card }) {
  const sp = getSpecialMeta(card);
  const suitMeta = card?.suit && SUIT_META[card.suit] ? SUIT_META[card.suit] : null;

  if (sp) {
    return (
      <div className="w-10 h-12 sm:w-11 sm:h-14 rounded-xl border border-white/30 bg-black/35 flex flex-col items-center justify-center shrink-0 relative overflow-hidden">
        <span className="text-lg sm:text-xl leading-none">{sp.emoji}</span>
        {suitMeta && (
          <div className="mt-0.5">
            <BerryIcon suit={card.suit} size={13} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="w-10 h-12 sm:w-11 sm:h-14 rounded-xl border-2 flex flex-col items-center justify-between py-1 px-1 shrink-0 shadow-sm"
      style={{
        background: suitMeta?.cardBg || '#FFFDF9',
        borderColor: suitMeta?.borderColor || '#DFD2BE'
      }}
    >
      <span
        className="text-xs sm:text-sm font-black leading-none"
        style={{ color: suitMeta?.color || '#3B312B' }}
      >
        {card?.rank || '?'}
      </span>
      {suitMeta ? (
        <BerryIcon suit={card.suit} size={18} />
      ) : (
        <span className="text-xs font-bold text-[#7D6C5E]">?</span>
      )}
    </div>
  );
}

export default function AuditCardPage() {
  const [connected, setConnected] = useState(false);
  const [data, setData] = useState(null);
  const [onlySpecialDraw, setOnlySpecialDraw] = useState(false);
  const [showRawIndex, setShowRawIndex] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    document.title = 'Audit Card — กองจั่ว & กองทิ้งสด';
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    const subscribe = () => {
      setConnected(true);
      socket.emit('audit:subscribe', (ack) => {
        if (ack?.ok) setData(ack);
      });
    };

    socket.on('connect', subscribe);
    socket.on('disconnect', () => setConnected(false));
    socket.on('audit:deck_state', (payload) => {
      if (payload) setData(payload);
    });

    return () => {
      socket.emit('audit:unsubscribe');
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const handleManualRefresh = () => {
    socketRef.current?.emit('audit:refresh', (ack) => {
      if (ack?.ok) setData(ack);
    });
  };

  const filteredDrawQueue = useMemo(() => {
    const list = data?.drawQueue || [];
    if (!onlySpecialDraw) return list;
    return list.filter((c) => c.isSpecial || Boolean(c.runeType));
  }, [data?.drawQueue, onlySpecialDraw]);

  const discardStack = data?.discardStack || [];
  const traps = data?.tableTraps || {};
  const stats = data?.specialStats || {};
  const updatedStr = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleTimeString('th-TH', { hour12: false })
    : '--:--:--';

  return (
    <div className="fixed inset-0 h-[100dvh] bg-[#161110] text-[#FAF3EB] flex flex-col overflow-hidden select-text">
      {/* แถบหัวด้านบน */}
      <header className="shrink-0 border-b border-white/10 bg-[#221A17]/95 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <a
            href="/"
            className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-[#FDECD8] inline-flex items-center gap-1 transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">กลับโต๊ะเกม</span>
          </a>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-base font-black text-[#FEF08A] tracking-tight truncate">
                /auditcard — ตรวจคิวกองการ์ดสด
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  connected
                    ? 'bg-[#064E3B]/80 border-[#34D399]/60 text-[#A7F3D0]'
                    : 'bg-[#7F1D1D]/80 border-[#F87171]/60 text-[#FECACA]'
                }`}
              >
                {connected ? '● LIVE' : '○ OFFLINE'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 border border-white/15 text-[#F5E6D3]">
                {data?.status || 'waiting'} • รอบ {data?.roundNumber || 0} • {data?.turnDirection === -1 ? '↺ ทวนเข็ม' : '↻ ตามเข็ม'}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap mt-0.5 text-[10.5px] text-[#D6C4B3]">
              <span>อัปเดต {updatedStr}</span>
              <span>•</span>
              <span>
                การ์ดพิเศษในกอง: <strong className="text-[#FDE047]">{stats.totalSpecialInDeck ?? 0}</strong> ใบ
              </span>
              {stats.minGap !== null && stats.minGap !== undefined && (
                <>
                  <span>•</span>
                  <span>
                    ระยะห่างใบพิเศษ: <strong className="text-[#7DD3FC]">Min {stats.minGap}</strong> /{' '}
                    <strong className="text-[#C4B5FD]">Max {stats.maxGap}</strong> /{' '}
                    <strong className="text-[#A7F3D0]">Avg {stats.avgGap}</strong> ใบ
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setOnlySpecialDraw((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center gap-1 cursor-pointer transition ${
              onlySpecialDraw
                ? 'bg-[#7C3AED] border-[#DDD6FE] text-white'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-[#F5E6D3]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{onlySpecialDraw ? 'เฉพาะพิเศษ' : 'ทั้งหมด'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRawIndex((v) => !v)}
            className={`hidden sm:inline-flex px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
              showRawIndex
                ? 'bg-[#0F766E] border-[#99F6E4] text-white'
                : 'bg-white/10 hover:bg-white/15 border-white/15 text-[#D6C4B3]'
            }`}
          >
            rawIdx
          </button>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="px-2.5 py-1.5 rounded-xl bg-[#D97706] hover:bg-[#F59E0B] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition shadow"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>รีเฟรช</span>
          </button>
        </div>
      </header>

      {/* พื้นที่หลักแบ่ง 2 ฝั่งชัดเจน: ซ้าย = กองจั่ว (บนสุดคือใบถัดไป) | ขวา = กองทิ้ง (บนสุดคือทิ้งล่าสุด) */}
      <main className="flex-1 min-h-0 grid grid-cols-2 gap-2 sm:gap-4 p-2 sm:p-4 overflow-hidden">
        {/* ================= ฝั่งซ้าย: กองจั่ว (Draw Deck) ================= */}
        <section className="min-h-0 flex flex-col rounded-2xl border border-[#F59E0B]/35 bg-[#1F1815] overflow-hidden shadow-xl">
          <div className="shrink-0 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-[#451A03]/90 to-[#291C16] border-b border-[#F59E0B]/30 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Layers className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black text-[#FEF08A] truncate">
                  กองจั่ว (คิวที่จะออกจริง)
                </h2>
                <p className="text-[10px] text-[#FDE68A]/80 truncate">
                  ช่อง #1 บนสุด = ใบถัดไปที่จะถูกจั่วออก
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {traps.stickyHoney && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#B45309] border border-[#FEF08A]/70 text-[9.5px] font-black text-white">
                  🍯 {SUIT_META[traps.stickyHoney.suit]?.name || 'น้ำผึ้ง'}
                </span>
              )}
              {traps.acidDeck && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#15803D] border border-[#BEF264] text-[9.5px] font-black text-[#ECFCCB]">
                  🧪 กรด!
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full bg-black/45 border border-[#FDE047]/50 text-xs font-black text-[#FEF08A] tabular-nums">
                {data?.deckCount ?? 0} ใบ
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3 space-y-1.5 sm:space-y-2">
            {filteredDrawQueue.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#A89686] py-12">
                <Sparkles className="w-6 h-6 mb-2 text-[#D97706]/70" />
                <span>{data?.deckCount ? 'ไม่พบการ์ดพิเศษในกองจั่ว' : 'ยังไม่มีการ์ดในกองจั่ว (รอเริ่มรอบเกม)'}</span>
              </div>
            ) : (
              filteredDrawQueue.map((card) => {
                const isNext = card.drawOrder === 1;
                const sp = getSpecialMeta(card);
                const suitMeta = card.suit && SUIT_META[card.suit] ? SUIT_META[card.suit] : null;
                return (
                  <div
                    key={`${card.id}-${card.drawOrder}`}
                    className={`rounded-xl border px-2 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3 transition-colors ${
                      isNext
                        ? 'bg-gradient-to-r from-[#064E3B]/85 via-[#0F3D34]/85 to-[#1F2937]/75 border-[#34D399] ring-1 ring-[#6EE7B7]/60 shadow-[0_0_18px_rgba(16,185,129,0.28)]'
                        : sp
                          ? sp.rowBg
                          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="w-8 sm:w-10 shrink-0 text-center">
                      <div
                        className={`text-xs sm:text-sm font-black tabular-nums ${
                          isNext ? 'text-[#6EE7B7]' : sp ? 'text-[#FEF08A]' : 'text-[#D6C4B3]'
                        }`}
                      >
                        #{card.drawOrder}
                      </div>
                      {showRawIndex && (
                        <div className="text-[9px] text-white/45 tabular-nums">[{card.rawIndex}]</div>
                      )}
                    </div>

                    <CardVisualPill card={card} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isNext && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#10B981] text-[#022C22] text-[9px] font-black tracking-wide">
                            NEXT • ออกถัดไป
                          </span>
                        )}
                        {sp ? (
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${sp.badgeBg}`}>
                            {sp.label}
                          </span>
                        ) : (
                          <span className="text-xs sm:text-sm font-black text-[#FFFDF9] truncate">
                            {card.rank} {suitMeta?.name || card.suit || ''}
                          </span>
                        )}
                        {card.runeType && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#6D28D9] border border-[#DDD6FE]/60 text-[9.5px] font-black text-white">
                            🔮 รูน: {card.runeType}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px] text-[#C9B7A6]">
                        {sp && suitMeta && <span>สาย: {suitMeta.name}</span>}
                        {card.gapFromPrevSpecial !== null && (
                          <span className="px-1.5 py-0.2 rounded bg-black/35 border border-white/15 text-[#7DD3FC] font-bold">
                            ห่างพิเศษก่อนหน้า +{card.gapFromPrevSpecial} ใบ
                          </span>
                        )}
                        {!sp && (
                          <span className="text-white/40 truncate font-mono text-[9px] hidden sm:inline">
                            {card.id}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* ================= ฝั่งขวา: กองทิ้ง (Discard Pile) ================= */}
        <section className="min-h-0 flex flex-col rounded-2xl border border-[#38BDF8]/35 bg-[#191B22] overflow-hidden shadow-xl">
          <div className="shrink-0 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-[#1E293B]/95 to-[#1F1A29] border-b border-[#38BDF8]/30 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Trash2 className="w-4 h-4 text-[#7DD3FC] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black text-[#E0F2FE] truncate">
                  กองทิ้ง (ทิ้งล่าสุดอยู่บนสุด)
                </h2>
                <p className="text-[10px] text-[#BAE6FD]/80 truncate">
                  ช่อง #1 บนสุด = ไพ่ใบที่เพิ่งถูกทิ้งล่าสุด
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {traps.sporeVeil && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#6B21A8] border border-[#F5D0FE] text-[9.5px] font-black text-white">
                  🍄 หมอก ({traps.sporeVeil.remainingTurns})
                </span>
              )}
              {traps.frostSeal && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#0369A1] border border-[#BAE6FD] text-[9.5px] font-black text-white">
                  ❄️ แช่แข็ง
                </span>
              )}
              {traps.acidDiscard && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#15803D] border border-[#BEF264] text-[9.5px] font-black text-[#ECFCCB]">
                  🧪 กรด!
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full bg-black/45 border border-[#7DD3FC]/50 text-xs font-black text-[#BAE6FD] tabular-nums">
                {data?.discardCount ?? 0} ใบ
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3 space-y-1.5 sm:space-y-2">
            {discardStack.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#94A3B8] py-12">
                <Trash2 className="w-6 h-6 mb-2 text-[#38BDF8]/60" />
                <span>ยังไม่มีการ์ดในกองทิ้ง</span>
              </div>
            ) : (
              discardStack.map((card) => {
                const isLatest = card.stackOrder === 1;
                const sp = getSpecialMeta(card);
                const suitMeta = card.suit && SUIT_META[card.suit] ? SUIT_META[card.suit] : null;
                return (
                  <div
                    key={`${card.id}-${card.stackOrder}`}
                    className={`rounded-xl border px-2 sm:px-3 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3 transition-colors ${
                      isLatest
                        ? 'bg-gradient-to-r from-[#7C2D12]/80 via-[#431407]/80 to-[#1E293B]/80 border-[#FB923C] ring-1 ring-[#FDBA74]/60 shadow-[0_0_18px_rgba(249,115,22,0.28)]'
                        : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="w-8 sm:w-10 shrink-0 text-center">
                      <div
                        className={`text-xs sm:text-sm font-black tabular-nums ${
                          isLatest ? 'text-[#FDBA74]' : 'text-[#CBD5E1]'
                        }`}
                      >
                        #{card.stackOrder}
                      </div>
                      {showRawIndex && (
                        <div className="text-[9px] text-white/45 tabular-nums">[{card.rawIndex}]</div>
                      )}
                    </div>

                    <CardVisualPill card={card} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isLatest && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#F97316] text-white text-[9px] font-black tracking-wide">
                            LATEST • ทิ้งล่าสุด
                          </span>
                        )}
                        {sp ? (
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${sp.badgeBg}`}>
                            {sp.label}
                          </span>
                        ) : (
                          <span className="text-xs sm:text-sm font-black text-[#FFFDF9] truncate">
                            {card.rank} {suitMeta?.name || card.suit || ''}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5 text-[10px] text-[#94A3B8]">
                        {card.discardedByName ? (
                          <span>
                            ทิ้งโดย: <strong className="text-[#E2E8F0]">{card.discardedByAvatar} {card.discardedByName}</strong>
                          </span>
                        ) : (
                          <span>เปิดจากกอง / ระบบ</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}