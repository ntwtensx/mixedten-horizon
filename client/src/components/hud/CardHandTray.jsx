import { createPortal } from 'react-dom';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  Crown,
  Layers,
  ArrowUpDown,
  RotateCcw,
  Hand,
  Volume2,
  VolumeX
} from 'lucide-react';
import BerryIcon from '../utils/BerryIcon';
import BlackCatIcon from '../utils/BlackCatIcon';
import RuneIcon from '../utils/RuneIcon';
import CardLightAssembly from '../vfx/CardLightAssembly';
import RuneSlotBar from './RuneSlotBar';
import {
  SUIT_META,
  PAIR_BADGE_THEMES,
  analyzeHandPairs,
  sortCardsByPairs,
  getNeededRankLabel,
  isGoldenWildCard,
  isBlackCatCard
} from '../utils/cardHelpers';
import { playCeramicTap, playPairSparkle } from '../utils/soundEngine';
import { useLocalDeadline } from '../utils/serverClock';

function CardHandTray({
  activeTeaVisual = null,
  activeAcidVisual = null,
  snapshot,
  privateHand,
  isDealing = false,
  discardHint,
  newlyDrawnCardId,
  activeBurnVisual,
  activeStormVisual,
  activeWitchVisual,
  activeBlackCatWarp,
  runeState,
  recentRuneId,
  secretRuneCardReveal,
  runeOrb,
  liteMode = false,
  activeBossEvent,
  tier3OrbLocked,
  onArmRune,
  onCancelArmRune,
  soundEnabled,
  onToggleSound,
  busy,
  onDrawDeck,
  onTakeDiscard,
  onDiscardCard,
  onBlockedDiscard,
  onDeclareKnock,
  onResetLobby,
  myPlayerId = null
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [draggingCardId, setDraggingCardId] = useState(null);
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const [autoSorted, setAutoSorted] = useState(true);
  const lastDragEndAtRef = useRef(0);
  const prevPairCountRef = useRef(0);
  const prevRoundNumberRef = useRef(null);
  const sparkleTimersRef = useRef([]);

  const clearSparkleTimers = () => {
    for (const t of sparkleTimersRef.current) clearTimeout(t);
    sparkleTimersRef.current = [];
  };

  useEffect(() => () => clearSparkleTimers(), []);

  const rawCards = useMemo(() => (Array.isArray(privateHand?.cards) ? privateHand.cards : []), [privateHand?.cards]);
  const rawCardIdsKey = useMemo(() => rawCards.map((c) => c?.id || '').join('|'), [rawCards]);
  const isMyTurn = Boolean(privateHand?.isMyTurn);
  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);
  const canDiscard = Boolean(privateHand?.canDiscard);
  const canKnock = Boolean(privateHand?.canKnock);
  // ใช้ remainingMs จาก Server แล้วตรึงกับนาฬิกาเครื่องเรา (กัน Clock Skew)
  const chiliRemainingFromServer = privateHand?.activeChiliRemainingMs;
  const chiliLocalDeadline = useLocalDeadline(chiliRemainingFromServer);
  const activeChiliDeadline =
    typeof chiliRemainingFromServer === 'number' ? chiliLocalDeadline : null;
  const isPhantomBloomActive = Boolean(privateHand?.phantomBloomActive && isMyTurn && canDiscard);
  const hasMischiefTea = Boolean(privateHand?.hasMischiefTea);
  const stickyCount = rawCards.filter((c) => c?.sticky).length;
  const foxTradeCardId = snapshot?.activeFoxMarket ? privateHand?.foxTradeCardId || null : null;

  const [chiliRemainingMs, setChiliRemainingMs] = useState(0);
  const [phantomOrder, setPhantomOrder] = useState([]);

  // นับถอยหลัง 🌶️ พริกปีศาจเผาปาก 2 วินาทีแบบเรียลไทม์
  useEffect(() => {
    if (!activeChiliDeadline || !isMyTurn || !canDiscard) {
      setChiliRemainingMs((prev) => (prev === 0 ? prev : 0));
      return undefined;
    }
    const tick = () => {
      setChiliRemainingMs(Math.max(0, activeChiliDeadline - Date.now()));
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [activeChiliDeadline, isMyTurn, canDiscard]);

  // 🥀 ดอกไม้หลอนประสาท: สุ่มสลับตำแหน่งการ์ดวิ่งไปมาทั้งเทิร์นทุก 620ms จนกว่าจะกดทิ้งโดน 1 ใบ
  useEffect(() => {
    if (!isPhantomBloomActive || rawCards.length < 2) {
      setPhantomOrder((prev) => (prev.length === 0 ? prev : []));
      return undefined;
    }
    const currentIds = rawCards.map((c) => c.id);
    const shuffleIds = (ids) => {
      const next = [...ids];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    };
    setPhantomOrder(shuffleIds(currentIds));
    const id = setInterval(() => {
      setPhantomOrder((prev) => {
        const base = prev.length === currentIds.length ? prev : currentIds;
        return shuffleIds(base);
      });
    }, 620);
    return () => clearInterval(id);
  }, [isPhantomBloomActive, rawCardIdsKey]);

  const discardTop = snapshot?.discardTop || null;
  const isDiscardVeiled = Boolean(snapshot?.tableTraps?.sporeVeil || discardTop?.hidden);
  const isDiscardFrozen = Boolean(snapshot?.tableTraps?.frostSeal);
  const discardSuit = discardTop && !isDiscardVeiled && discardTop.suit ? SUIT_META[discardTop.suit] || SUIT_META.hearts : null;
  const activeSeat = (snapshot?.seats || []).find(
    (s) => s.seatIndex === snapshot?.activeSeatIndex
  );

  useEffect(() => {
    if (selectedCardId && !rawCards.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(null);
    }
  }, [rawCards, selectedCardId]);

  const teaStage = activeTeaVisual?.stage || null;

  const baseDisplayCards = useMemo(() => {
    const sourceCards =
      (teaStage === 'turning_green' || teaStage === 'bouncing_out') &&
      Array.isArray(activeTeaVisual?.oldCards) &&
      activeTeaVisual.oldCards.length > 0
        ? activeTeaVisual.oldCards
        : rawCards;

    const sorted = autoSorted && !teaStage && !isDealing ? sortCardsByPairs(sourceCards) : [...sourceCards];

    if (activeAcidVisual?.dissolvedCard) {
      const alreadyThere = sorted.some((c) => c?.id === activeAcidVisual.dissolvedCard.id);
      if (!alreadyThere) {
        const insIdx = Math.max(
          0,
          Math.min(sorted.length, Number(activeAcidVisual.dissolvedIndex) || 0)
        );
        sorted.splice(insIdx, 0, {
          ...activeAcidVisual.dissolvedCard,
          __acidMelting: true
        });
      }
    }
    return sorted;
  }, [rawCards, autoSorted, teaStage, isDealing, activeTeaVisual, activeAcidVisual]);

  const displayCards = useMemo(() => {
    if (!isPhantomBloomActive || phantomOrder.length === 0) return baseDisplayCards;
    const byId = new Map(baseDisplayCards.map((c) => [c.id, c]));
    const ordered = phantomOrder.map((id) => byId.get(id)).filter(Boolean);
    for (const c of baseDisplayCards) {
      if (!ordered.some((o) => o.id === c.id)) ordered.push(c);
    }
    return ordered;
  }, [baseDisplayCards, isPhantomBloomActive, phantomOrder]);

  const analysis = useMemo(() => analyzeHandPairs(displayCards), [displayCards]);

  const [bouncingPairIds, setBouncingPairIds] = useState([]);
  const prevPairedIdsRef = useRef(new Set());

  const currentPairedIds = useMemo(() => {
    const ids = new Set();
    if (!analysis) return ids;
    const maps = [analysis.byCardId, analysis.pairMap, analysis.cardPairMap, analysis.pairByCardId];
    for (const m of maps) {
      if (m instanceof Map) {
        for (const k of m.keys()) ids.add(k);
      } else if (m && typeof m === 'object') {
        for (const k of Object.keys(m)) ids.add(k);
      }
    }
    if (Array.isArray(analysis.pairs)) {
      for (const p of analysis.pairs) {
        if (Array.isArray(p)) p.forEach((c) => c?.id && ids.add(c.id));
        else if (Array.isArray(p?.cards)) p.cards.forEach((c) => c?.id && ids.add(c.id));
        else if (p?.cardIds && Array.isArray(p.cardIds)) p.cardIds.forEach((id) => ids.add(id));
        else if (p?.a?.id && p?.b?.id) {
          ids.add(p.a.id);
          ids.add(p.b.id);
        }
      }
    }
    return ids;
  }, [analysis]);

  useEffect(() => {
    if (snapshot?.status !== 'playing' || isDealing) {
      prevPairedIdsRef.current = new Set(currentPairedIds);
      setBouncingPairIds([]);
      return undefined;
    }
    const newlyPaired = [];
    for (const id of currentPairedIds) {
      if (!prevPairedIdsRef.current.has(id)) newlyPaired.push(id);
    }
    prevPairedIdsRef.current = new Set(currentPairedIds);
    if (newlyPaired.length > 0) {
      setBouncingPairIds(newlyPaired);
      const t = setTimeout(() => setBouncingPairIds([]), 820);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [currentPairedIds, snapshot?.status, isDealing]);

  useEffect(() => {
    clearSparkleTimers();
    if (snapshot?.status !== 'playing') {
      prevPairCountRef.current = 0;
      prevRoundNumberRef.current = null;
      return undefined;
    }

    if (prevRoundNumberRef.current !== snapshot.roundNumber) {
      prevRoundNumberRef.current = snapshot.roundNumber;
      prevPairCountRef.current = analysis.pairCount;
      if (analysis.isCompleteKnock) {
        const t = setTimeout(() => playPairSparkle(3), 550);
        sparkleTimersRef.current.push(t);
      }
      return () => clearSparkleTimers();
    }

    if (analysis.pairCount > prevPairCountRef.current) {
      const targetLevel = analysis.pairCount;
      const t = setTimeout(() => playPairSparkle(targetLevel), 500);
      sparkleTimersRef.current.push(t);
    }
    prevPairCountRef.current = analysis.pairCount;
    return () => clearSparkleTimers();
  }, [analysis.pairCount, analysis.isCompleteKnock, snapshot?.status, snapshot?.roundNumber]);


  const [witchRevealedCount, setWitchRevealedCount] = useState(0);

  const witchAffectedIdsInOrder = useMemo(() => {
    if (!activeWitchVisual?.cardIds?.length) return [];
    const set = new Set(activeWitchVisual.cardIds);
    const ordered = [];
    for (const c of displayCards || []) {
      if (c && set.has(c.id)) ordered.push(c.id);
    }
    return ordered;
  }, [activeWitchVisual, displayCards]);

  useEffect(() => {
    if (!activeWitchVisual) {
      setWitchRevealedCount(0);
      return undefined;
    }
    if (activeWitchVisual.phase !== 'burst') {
      setWitchRevealedCount(0);
      return undefined;
    }
    const count = witchAffectedIdsInOrder.length;
    if (count === 0) return undefined;

    const staggerMs = count > 1 ? Math.min(200, Math.floor(720 / (count - 1))) : 0;
    const timers = [];
    for (let i = 0; i < count; i += 1) {
      const t = setTimeout(() => {
        setWitchRevealedCount((prev) => Math.max(prev, i + 1));
      }, i * staggerMs);
      timers.push(t);
    }
    return () => timers.forEach(clearTimeout);
  }, [activeWitchVisual?.id, activeWitchVisual?.phase, witchAffectedIdsInOrder.length]);

  useEffect(() => {
    const liveIds = new Set(displayCards.map((c) => c.id));
    setSelectedCardId((curr) => (curr && !liveIds.has(curr) ? null : curr));
    setHoveredCardId((curr) => (curr && !liveIds.has(curr) ? null : curr));
    setDraggingCardId((curr) => (curr && !liveIds.has(curr) ? null : curr));
  }, [displayCards]);

  if (snapshot?.status !== 'playing') return null;

  if (rawCards.length === 0) {
    return (
      <div
        className="fixed inset-x-0 z-40 px-3 flex justify-center pointer-events-none"
        style={{ bottom: 'max(16px, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="pointer-events-auto cozy-glass rounded-full px-5 py-2.5 text-sm font-bold text-[#5B4D42]">
          {privateHand?.waitingNextRound
            ? 'คุณนั่งรอเข้าเล่นรอบถัดไป'
            : `กำลังรับชมรอบที่ ${snapshot.roundNumber}`}{' '}
          • ถึงตา {activeSeat?.avatar} {activeSeat?.name}
        </div>
      </div>
    );
  }

  const isLiteActive =
    liteMode ||
    (typeof document !== 'undefined' &&
      document.documentElement.classList.contains('perf-lite-mode'));

  const handleCardTiltMove = (e, disabledTilt = false) => {
    if (e.pointerType !== 'mouse') return;
    if (isLiteActive || disabledTilt) {
      handleCardTiltReset(e);
      return;
    }
    const target = e.currentTarget.querySelector('[data-tilt-surface="true"]');
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const rx = ((0.5 - py) * 14).toFixed(2);
    const ry = ((px - 0.5) * 16).toFixed(2);
    target.style.setProperty('--tilt-rx', `${rx}deg`);
    target.style.setProperty('--tilt-ry', `${ry}deg`);
    target.style.setProperty('--gloss-x', `${(px * 100).toFixed(1)}%`);
    target.style.setProperty('--gloss-y', `${(py * 100).toFixed(1)}%`);
  };

  const handleCardTiltReset = (e) => {
    const target =
      e.currentTarget?.querySelector?.('[data-tilt-surface="true"]') ||
      e.currentTarget?.querySelector?.('[data-tilt-box="true"]');
    if (!target) return;
    target.style.setProperty('--tilt-rx', '0deg');
    target.style.setProperty('--tilt-ry', '0deg');
    target.style.setProperty('--gloss-x', '50%');
    target.style.setProperty('--gloss-y', '50%');
  };

  const triggerDiscardWithRect = (card) => {
    // Golden Wild ห้ามทิ้งลงกอง (กันทุกทาง: แตะซ้ำ ปัดขึ้น และปุ่ม "ทิ้งใบที่เลือก")
    if (isGoldenWildCard(card)) {
      playCeramicTap();
      onBlockedDiscard?.('ของดีห้ามทิ้ง! เก็บเบอร์รี่ทองคำไว้จับคู่บนมือนะ');
      return;
    }
    const el = document.querySelector(`[data-card-id="${card.id}"]`);
    const rect = el ? el.getBoundingClientRect() : null;
    setSelectedCardId(null);
    onDiscardCard(card, rect);
  };

  const handleCardTap = (card) => {
    if (Date.now() - lastDragEndAtRef.current < 180) return;

    // 🥀 ดอกไม้หลอนประสาท: การ์ดคว่ำและวิ่งสลับไปมา กดโดนใบไหนให้ส่งทิ้งทันทีเพื่อคลายคำสาป
    if (isPhantomBloomActive && canDiscard && !busy) {
      playCeramicTap();
      triggerDiscardWithRect(card);
      return;
    }

    // นอกช่วงทิ้งการ์ด: กดแตะยกการ์ดขึ้นมาดูเหนือใบอื่นได้ตลอด (แตะซ้ำเพื่อวางลง)
    if (!canDiscard || busy) {
      playCeramicTap();
      setSelectedCardId((curr) => (curr === card.id ? null : card.id));
      return;
    }

    if (selectedCardId === card.id) {
      if (isGoldenWildCard(card)) {
        playCeramicTap();
        onBlockedDiscard?.('ของดีห้ามทิ้ง! เก็บเบอร์รี่ทองคำไว้จับคู่บนมือนะ');
        return;
      }
      triggerDiscardWithRect(card);
    } else {
      playCeramicTap();
      setSelectedCardId(card.id);
    }
  };

  const hasBlackCat = rawCards.some((c) => isBlackCatCard(c));
  const canKnockNow = Boolean(
    !hasBlackCat && (canKnock || (canDiscard && analysis?.isCompleteKnock))
  );

  // ปรับระยะซ้อนการ์ดบนมือถือแคบ (360-430px) ให้ 5-6 ใบ + กระเป๋ารูน 3 ช่องพอดีจอไม่ล้นขอบ
  const cardOverlapClass =
    displayCards.length >= 6
      ? '-space-x-10 min-[400px]:-space-x-10 sm:-space-x-8 md:-space-x-9'
      : '-space-x-8 min-[400px]:-space-x-7 sm:-space-x-6 md:-space-x-7';


  return (
    <div
      className="fixed inset-x-0 z-40 px-1.5 sm:px-4 pointer-events-none flex flex-col items-center"
      style={{ bottom: 'max(8px, env(safe-area-inset-bottom, 0px))' }}
    >
      {/* ป้ายคำชี้แจงเหนือการ์ดในมือ */}
      {/* ขอบจอสีเขียวมรกตตลอดตั้งแต่โดนวางยา 🍵 ชาเขียวจนจบแอนิเมชัน */}
      {(hasMischiefTea || Boolean(activeTeaVisual)) && typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className={`tea-screen-vignette fixed inset-0 z-[54] pointer-events-none ${
              activeTeaVisual ? 'tea-screen-vignette-active' : ''
            }`}
          />,
          document.body
        )}

      {/* ขอบจอเรืองแสงสีทองอุ่นๆ นุ่มนวลเมื่อครบ 3 คู่พร้อมประกาศน็อก */}
      {canKnockNow && !isDealing && chiliRemainingMs <= 0 && typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className="knock-ready-screen-vignette fixed inset-0 z-[48] pointer-events-none"
          />,
          document.body
        )}

      {/* ขอบจอลุกไฟสีแดงส้มทั่วหน้าจอเมื่อโดน 🌶️ พริกปีศาจเผาปาก */}
      {chiliRemainingMs > 0 && typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden="true"
            className={`chili-screen-vignette fixed inset-0 z-[55] pointer-events-none ${
              chiliRemainingMs <= 1000 ? 'chili-screen-urgent' : ''
            }`}
          />,
          document.body
        )}

      <div className="pointer-events-auto relative z-20 mb-2.5 w-full max-w-[760px] flex flex-col items-center gap-1">
        {/* แถบนับถอยหลัง 🌶️ พริกปีศาจเผาปาก 2 วิ */}
        {chiliRemainingMs > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DC2626] via-[#EA580C] to-[#DC2626] border-2 border-[#FEF08A] text-white shadow-[0_0_24px_rgba(239,68,68,0.85)] flex items-center gap-2 ${
              chiliRemainingMs <= 1000 ? 'chili-shake-urgent' : ''
            }`}
          >
            <span className="text-base leading-none">🌶️</span>
            <span className="text-xs sm:text-sm font-black tracking-tight whitespace-nowrap">
              พริกเผาปาก! รีบทิ้งใน {(chiliRemainingMs / 1000).toFixed(1)} วิ
            </span>
            <div className="w-16 sm:w-20 h-2 rounded-full bg-black/35 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#FEF08A] to-[#FFFFFF] transition-all duration-75"
                style={{ width: `${Math.min(100, (chiliRemainingMs / 2000) * 100)}%` }}
              />
            </div>
          </motion.div>
        )}

        {/* แถบเตือน 🥀 ดอกไม้หลอนประสาท */}
        {isPhantomBloomActive && (
          <div className="max-w-[min(94vw,520px)] px-3.5 py-1.5 rounded-2xl sm:rounded-full bg-gradient-to-r from-[#4C1D95]/95 via-[#881337]/95 to-[#4C1D95]/95 border border-[#F5D0FE] text-white text-[11px] sm:text-xs font-extrabold shadow-xl flex items-center justify-center gap-1.5 text-center leading-snug">
            <span className="shrink-0">🥀</span>
            <span>ดอกไม้หลอนประสาท! แตะจับการ์ดที่วิ่งอยู่ 1 ใบเพื่อทิ้งและคลายคำสาป</span>
          </div>
        )}

        {/* แถบเตือน 🍵 ชาสมุนไพรปั่นป่วน (พื้นหลังเข้มตัวหนังสือสว่าง อ่านชัด 100%) */}
        {hasMischiefTea && (
          <div className="max-w-[min(94vw,520px)] px-3.5 py-1.5 rounded-2xl sm:rounded-full bg-[#042F2E]/95 border-2 border-[#34D399] text-[#FFFFFF] text-[11px] sm:text-xs font-black shadow-[0_6px_20px_rgba(4,47,46,0.55)] flex items-center justify-center gap-1.5 text-center leading-snug">
            <span className="shrink-0">🍵</span>
            <span>
              ติดชาสมุนไพรปั่นป่วน •{' '}
              <span className="text-[#6EE7B7]">ทันทีที่ทิ้งการ์ด มือทั้ง 5 ใบจะถูกสับจั่วใหม่ยกชุด!</span>
            </span>
          </div>
        )}
        {isMyTurn ? (
          canDrawDeck || canTakeDiscard ? (
            <motion.div
              key="phase-draw-banner"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="cozy-glass rounded-[22px] p-1.5 sm:p-2 shadow-xl flex flex-wrap items-center justify-center gap-2"
            >
              {canDrawDeck && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playCeramicTap();
                    onDrawDeck?.();
                  }}
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-[18px] text-xs sm:text-sm font-extrabold text-white bg-[#D98A4E] hover:bg-[#c6793d] shadow-md flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60 cursor-pointer"
                >
                  <Hand className="w-4 h-4 shrink-0" />
                  <span>จั่วการ์ดจากกองกลาง</span>
                </button>
              )}

              {!canTakeDiscard && isDiscardFrozen && (
                <div className="px-3 py-2 rounded-[18px] bg-[#0C4A6E]/90 border border-[#7DD3FC] text-[#E0F2FE] text-[11px] sm:text-xs font-extrabold flex items-center gap-1 shadow">
                  <span>❄️</span>
                  <span>กองทิ้งถูกผนึกน้ำแข็ง</span>
                </div>
              )}

              {canTakeDiscard && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    playCeramicTap();
                    onTakeDiscard?.();
                  }}
                  style={
                    discardSuit
                      ? {
                          background: `linear-gradient(135deg, ${discardSuit.color} 0%, ${discardSuit.darkColor || discardSuit.color} 100%)`,
                          boxShadow: discardHint?.canKnockWithIt
                            ? `0 0 22px rgba(254, 240, 138, 0.95), 0 6px 16px ${discardSuit.color}75`
                            : `0 6px 16px ${discardSuit.color}66`
                        }
                      : undefined
                  }
                  className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-[18px] text-xs sm:text-sm font-extrabold text-white border border-white/50 shadow-md flex items-center gap-1.5 active:scale-95 hover:brightness-110 transition-all disabled:opacity-60 cursor-pointer ${
                    discardHint?.canKnockWithIt
                      ? 'ring-2 ring-[#FEF08A] animate-pulse'
                      : !discardSuit
                        ? 'bg-[#2A9D8F] hover:bg-[#23867a]'
                        : ''
                  }`}
                >
                  {discardTop && discardSuit ? (
                    <BerryIcon suit={discardTop.suit} size={17} className="shrink-0 drop-shadow-sm" />
                  ) : (
                    <Layers className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isDiscardVeiled
                      ? '🍄 เก็บการ์ดปริศนา (เสี่ยงดวง)'
                      : discardTop && discardSuit
                        ? `เก็บ ${discardTop.rank} ${discardSuit.name}`
                        : 'เก็บการ์ดกองทิ้ง'}
                  </span>
                  {discardHint?.canKnockWithIt ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-black">
                      น็อกเลย!
                    </span>
                  ) : discardHint?.makesPair ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                      เข้าคู่!
                    </span>
                  ) : null}
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="phase-discard-banner"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {canKnockNow && (
                <motion.button
                  type="button"
                  disabled={busy}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    playCeramicTap();
                    onDeclareKnock?.();
                  }}
                  className="knock-ready-orbit-btn relative overflow-hidden px-5 sm:px-6 py-2.5 sm:py-3 rounded-[22px] text-xs sm:text-base font-black text-white bg-gradient-to-r from-[#D49A2A] via-[#F59E0B] to-[#D97706] border-2 border-[#FEF08A] shadow-[0_0_28px_rgba(245,158,11,0.85)] flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Crown className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>ประกาศน็อก! (ครบ 3 คู่)</span>
                </motion.button>
              )}

              {canDiscard && selectedCardId && (() => {
                const selectedIsWild = isGoldenWildCard(
                  displayCards.find((c) => c.id === selectedCardId)
                );
                return (
                <button
                  type="button"
                  disabled={busy || selectedIsWild}
                  title={selectedIsWild ? 'Golden Wild ทิ้งไม่ได้' : undefined}
                  onClick={() => {
                    const targetCard = displayCards.find((c) => c.id === selectedCardId);
                    if (targetCard) triggerDiscardWithRect(targetCard);
                  }}
                  className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-[22px] text-xs sm:text-sm font-extrabold text-white bg-[#C95B49] hover:bg-[#b54c3b] shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 shrink-0" />
                  <span>{selectedIsWild ? 'Wild ทิ้งไม่ได้' : 'ทิ้งใบที่เลือก'}</span>
                </button>
                );
              })()}

              {!canKnockNow && !selectedCardId && (
                <div className="cozy-glass rounded-full px-4 sm:px-5 py-1.5 sm:py-2 shadow-md flex items-center gap-2 text-[11px] sm:text-sm font-bold text-[#5B4D42]">
                  <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C95B49] shrink-0" />
                  <span>
                    {hasBlackCat
                      ? '🐈‍⬛ ติดอาถรรพ์แมวดำ (ห้ามน็อก) • แตะเลือกการ์ด 1 ใบเพื่อทิ้ง'
                      : 'แตะเลือกการ์ด 1 ใบ (หรือปัดขึ้น) เพื่อทิ้ง'}
                  </span>
                </div>
              )}
            </motion.div>
          )
        ) : (
          <div className="cozy-glass rounded-full px-4 sm:px-5 py-1.5 sm:py-2 shadow-md flex items-center gap-2 text-[11px] sm:text-sm font-bold text-[#5B4D42]">
            <Hand className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7D6C5E] shrink-0" />
            <span>
              รอตา {activeSeat?.avatar} {activeSeat?.name} • ในมือคุณจับคู่แล้ว {analysis.pairCount}/3 คู่
            </span>
          </div>
        )}
      </div>

      {/* ถาดเรียงการ์ดเบอร์รี่ 5-6 ใบ + กระเป๋ารูนแนวตั้ง 3 ช่องวางเคียงข้าง */}
      <div className="pointer-events-none relative z-40 w-full max-w-[980px] flex items-end justify-center gap-1.5 min-[400px]:gap-2 sm:gap-5 overflow-visible">
        <div
          data-vfx-anchor="hand"
          className="pointer-events-none relative z-20 px-0.5 pt-1 pb-1 sm:px-2 sm:pt-1 sm:pb-1.5 max-w-[calc(100vw-60px)] sm:max-w-full overflow-visible"
        >
          {/* แถวการ์ดเบอร์รี 5-6 ใบ */}
          <div className={`flex items-end justify-center ${cardOverlapClass} pt-2 sm:pt-3 pb-1.5 px-1 sm:px-6 overflow-visible`}>
            
              {displayCards.map((card, idx) => {
                const witchOrderIdx = witchAffectedIdsInOrder.indexOf(card.id);
                const isWitchTargetCard = witchOrderIdx >= 0;
                const witchPhase = isWitchTargetCard ? activeWitchVisual?.phase : null;
                const isWitchGlimmer = witchPhase === 'glimmer';
                const isWitchFlipping =
                  witchPhase === 'flip' ||
                  (witchPhase === 'burst' && witchOrderIdx >= witchRevealedCount);
                const isWitchJustPopped =
                  witchPhase === 'burst' && witchOrderIdx < witchRevealedCount;
                const witchOldCard =
                  isWitchGlimmer && activeWitchVisual?.oldCardByNewId
                    ? activeWitchVisual.oldCardByNewId[card.id] || null
                    : null;
                const witchOldSuitMeta = witchOldCard
                  ? SUIT_META[witchOldCard.suit] || SUIT_META.hearts
                  : null;
                const witchColorA = activeWitchVisual?.colorA || '#A855F7';
                const witchColorB = activeWitchVisual?.colorB || '#FEF08A';
                // เช็กสถานะพายุหมุนเบอร์รี่สำหรับช่องการ์ดนี้
                const stormOldCard = activeStormVisual?.oldCardByNewId?.[card.id] || null;
                const isStormLifting =
                  Boolean(stormOldCard) && activeStormVisual?.stage === 'lifting';
                const isStormOrbiting =
                  Boolean(stormOldCard) && activeStormVisual?.stage === 'orbiting';
                const isStormReforming =
                  Boolean(stormOldCard) && activeStormVisual?.stage === 'reforming';

                // เช็กสถานะไฟสีรุ้งเผาการ์ด
                const isBurningThisCard =
                  !stormOldCard &&
                  activeBurnVisual?.stage === 'burning' &&
                  activeBurnVisual?.replacementCard?.id === card.id &&
                  Boolean(activeBurnVisual?.burnedCard);
                const isReformingFromBurn =
                  !stormOldCard &&
                  activeBurnVisual?.stage === 'reforming' &&
                  activeBurnVisual?.replacementCard?.id === card.id;

                // เช็กรูนลับที่แอบแนบมากับการจั่วการ์ดใบนี้ (แสดงเป็นหน้ารูนก่อนแล้วเปลี่ยนเป็นหน้าการ์ดปกติ)
                const isSecretRuneMorphing =
                  !stormOldCard &&
                  !isBurningThisCard &&
                  secretRuneCardReveal?.cardId === card.id &&
                  Boolean(secretRuneCardReveal?.rune);
                const morphRune = isSecretRuneMorphing ? secretRuneCardReveal.rune : null;

                const renderedCard = isStormLifting
                  ? stormOldCard
                  : isBurningThisCard
                    ? activeBurnVisual.burnedCard
                    : card;

                const suit = SUIT_META[renderedCard.suit] || SUIT_META.hearts;
                const stormSuitMeta = activeStormVisual?.suit
                  ? SUIT_META[activeStormVisual.suit] || suit
                  : suit;

                const isAcidMeltingCard = Boolean(card?.__acidMelting);
                const acidStage = isAcidMeltingCard ? activeAcidVisual?.stage || 'pouring' : null;
                const isTeaAnimatingCard = Boolean(teaStage);
                const teaCardMotionClass =
                  teaStage === 'bouncing_out'
                    ? 'tea-card-bounce-out'
                    : teaStage === 'returning_green'
                      ? 'tea-card-bounce-in'
                      : '';
                const teaCardDelayStyle =
                  teaStage === 'bouncing_out' || teaStage === 'returning_green'
                    ? { animationDelay: `${idx * 195}ms` }
                    : undefined;
                const hidePairAura =
                  isBurningThisCard ||
                  isStormLifting ||
                  isStormOrbiting ||
                  isPhantomBloomActive ||
                  isAcidMeltingCard ||
                  isTeaAnimatingCard;
                const pairInfo = !hidePairAura
                  ? analysis.cardPairDetails[card.id] || null
                  : null;
                const pairTheme =
                  pairInfo !== null ? PAIR_BADGE_THEMES[pairInfo.pairIdx] : null;

                const isGoldenWild = isGoldenWildCard(renderedCard);
                const isSelected = selectedCardId === card.id;
                const isDiscardWhisperCard = Boolean(
                  canTakeDiscard &&
                    !isDealing &&
                    !isPhantomBloomActive &&
                    !isBurningThisCard &&
                    !stormOldCard &&
                    Array.isArray(discardHint?.matchingCardIds) &&
                    discardHint.matchingCardIds.includes(card.id)
                );
                const isDiscardWhisperKnock = Boolean(isDiscardWhisperCard && discardHint?.canKnockWithIt);
                const isDragging = draggingCardId === card.id;
                const isNewlyWarped =
                  !isBurningThisCard &&
                  !isReformingFromBurn &&
                  !stormOldCard &&
                  newlyDrawnCardId === card.id;
                const needRank = getNeededRankLabel(renderedCard.rank);
                const isDuelTriggerCard = Boolean(
                  canDiscard &&
                    !isDealing &&
                    !isPhantomBloomActive &&
                    !isBurningThisCard &&
                    !stormOldCard &&
                    !isGoldenWild &&
                    !isBlackCatCard(card) &&
                    !isDiscardVeiled &&
                    discardTop?.rank &&
                    renderedCard?.rank === discardTop.rank &&
                    (!discardTop.discardedByPlayerId || discardTop.discardedByPlayerId !== myPlayerId)
                );

                const isTenpaiWaitingCard = Boolean(
                  snapshot?.status === 'playing' &&
                    !isDealing &&
                    !hasBlackCat &&
                    !canKnockNow &&
                    !pairInfo &&
                    !isGoldenWild &&
                    !isBlackCatCard(card) &&
                    !isPhantomBloomActive &&
                    analysis?.pairCount === 2 &&
                    Boolean(needRank)
                );

                const isFoxTradeCard = Boolean(foxTradeCardId && card.id === foxTradeCardId);

                const isLockedByVfx =
                  isBurningThisCard || isStormLifting || isStormOrbiting || isAcidMeltingCard || isTeaAnimatingCard || (isGoldenWild && !isPhantomBloomActive);

                const mid = (displayCards.length - 1) / 2;
                const distFromMid = idx - mid;
                const tiltDeg = distFromMid * 3.5;
                const fanArcY = Math.round(distFromMid * distFromMid * 2.5);
                const raisedCardIdx = displayCards.findIndex(
                  (c) => c.id === selectedCardId || c.id === hoveredCardId
                );
                const partX =
                  raisedCardIdx !== -1 &&
                  !isTeaAnimatingCard &&
                  !isAcidMeltingCard &&
                  !isPhantomBloomActive &&
                  idx !== raisedCardIdx
                    ? idx < raisedCardIdx
                      ? -10
                      : 10
                    : 0;
                const isHovered = hoveredCardId === card.id;
                const isVfxAnimating = isBurningThisCard || isStormLifting || isStormOrbiting;
                const isRaised = (isSelected || isHovered) && !isVfxAnimating;

                const auraVars = pairInfo
                  ? {
                      '--aura-a': pairInfo.colorA,
                      '--aura-b': pairInfo.colorB,
                      '--aura-spark': pairInfo.sparkColor
                    }
                  : undefined;

                const isBlackCatWarpedCard = Boolean(
                  activeBlackCatWarp?.warpedCardId &&
                    card.id === activeBlackCatWarp.warpedCardId
                );
                const isBlackCatFreshEntry = Boolean(
                  activeBlackCatWarp?.catCardId &&
                    card.id === activeBlackCatWarp.catCardId
                );
                const isDealLandingCard = Boolean(isDealing && idx === displayCards.length - 1);
                const showLightAssembly =
                  !isBlackCatWarpedCard &&
                  !isBlackCatFreshEntry &&
                  (isNewlyWarped || isReformingFromBurn || isStormReforming || isDealLandingCard);
                const assemblyDelay = isNewlyWarped ? '0.28s' : '0s';
                const assemblyKey = isDealLandingCard
                  ? `deal-asm-${card.id}`
                  : isStormReforming
                    ? `storm-asm-${activeStormVisual?.id}-${card.id}`
                    : isReformingFromBurn
                      ? `burn-asm-${card.id}`
                      : `draw-asm-${card.id}`;

                const isCardTiltDisabled =
                  isLiteActive ||
                  busy ||
                  isLockedByVfx ||
                  isDragging ||
                  isPhantomBloomActive ||
                  isBurningThisCard ||
                  isStormLifting ||
                  isStormOrbiting ||
                  isDealing;

                return (
                  <motion.div
                    key={card.id}
                    data-card-id={card.id}
                    initial={
                      isNewlyWarped
                        ? { opacity: 1, y: 0, scale: 0.96 }
                        : { opacity: 0, y: 26, scale: 0.9 }
                    }
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setHoveredCardId(card.id);
                    }}
                    onPointerMove={(e) => handleCardTiltMove(e, isCardTiltDisabled)}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') {
                        setHoveredCardId((curr) => (curr === card.id ? null : curr));
                        handleCardTiltReset(e);
                      }
                    }}
                    animate={{
                      opacity: 1,
                      x: partX,
                      y: isRaised
                        ? -34
                        : isFoxTradeCard
                          ? fanArcY - 22
                          : isBurningThisCard
                            ? -14
                            : isDiscardWhisperCard
                              ? fanArcY - 14
                              : fanArcY,
                      scale: isRaised ? 1.12 : isFoxTradeCard ? 1.07 : isBurningThisCard ? 1.05 : 1,
                      rotate: isRaised || isDragging || isBurningThisCard || isFoxTradeCard ? 0 : tiltDeg
                    }}
                    transition={{ type: 'tween', duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    drag={canDiscard && !busy && !isLockedByVfx ? 'y' : false}
                    dragConstraints={{ top: -120, bottom: 8 }}
                    dragElastic={0.18}
                    dragSnapToOrigin
                    onDragStart={() => {
                      setDraggingCardId(card.id);
                      if (selectedCardId !== card.id) {
                        setSelectedCardId(card.id);
                      }
                    }}
                    onDragEnd={(_, info) => {
                      const movedDist = Math.abs(info.offset.y);
                      if (movedDist > 14) {
                        lastDragEndAtRef.current = Date.now();
                      }
                      setDraggingCardId(null);
                      if (canDiscard && !busy && (info.offset.y < -56 || info.velocity.y < -300)) {
                        triggerDiscardWithRect(card);
                      }
                    }}
                    onTap={() => {
                      if (isStormLifting || isStormOrbiting || isBurningThisCard) return;
                      handleCardTap(card);
                    }}
                    style={{
                      ...(auraVars || {}),
                      '--witch-color-a': witchColorA,
                      '--witch-color-b': witchColorB,
                      transformOrigin: '50% 85%',
                      willChange: isDragging || isRaised ? 'transform' : 'auto',
                      zIndex: isDragging
                        ? 90
                        : isRaised
                          ? 80
                          : isFoxTradeCard
                            ? 65
                            : isBurningThisCard || isStormLifting || isSecretRuneMorphing
                              ? 45
                              : idx + 1
                    }}
                    className={`pointer-events-auto touch-none relative w-[82px] h-[116px] min-[400px]:w-[88px] min-[400px]:h-[124px] sm:w-[118px] sm:h-[166px] md:w-[130px] md:h-[184px] rounded-[14px] sm:rounded-[20px] select-none shrink-0 ${
                      canDiscard && !isLockedByVfx
                        ? 'cursor-grab active:cursor-grabbing'
                        : 'cursor-pointer'
                    }`}
                  >
                    {isRaised && (
                      <div
                        data-hitbox-bridge="true"
                        aria-hidden="true"
                        className="absolute -bottom-9 inset-x-0 h-9 bg-transparent"
                      />
                    )}
                    <div
                      style={teaCardDelayStyle}
                      className={`relative w-full h-full rounded-[inherit] ${bouncingPairIds.includes(card.id) ? 'pair-match-bounce-card ' : ''}${teaCardMotionClass} ${isAcidMeltingCard && acidStage === 'melting' ? 'acid-card-melt-away ' : ''}${isBlackCatWarpedCard || isBlackCatFreshEntry ? 'blackcat-void-warp-card ' : ''}${isBlackCatCard(card) ? 'black-cat-card-curse ' : ''}${card?.veilProtected ? 'fairy-veil-card ' : ''}${isWitchGlimmer ? 'witch-card-glimmer ' : ''}${isWitchFlipping ? 'witch-card-flip-3d ' : ''}${isWitchJustPopped ? 'witch-card-pop-reveal ' : ''}`}
                    >
                    {isWitchGlimmer && witchOldCard && witchOldSuitMeta && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px] border-2 p-1.5 sm:p-2 flex flex-col justify-between shadow-lg"
                        style={{
                          background: witchOldSuitMeta.cardBg,
                          borderColor: witchColorB,
                          boxShadow: `inset 0 0 18px ${witchColorA}88`
                        }}
                      >
                        <div className="flex items-center justify-between leading-none">
                          <span className="text-xs sm:text-base font-black" style={{ color: witchOldSuitMeta.color }}>
                            {witchOldCard.rank}
                          </span>
                          <BerryIcon suit={witchOldCard.suit} size={14} />
                        </div>
                        <div className="my-auto flex justify-center">
                          <BerryIcon suit={witchOldCard.suit} size={26} className="sm:w-9 sm:h-9" />
                        </div>
                        <div className="flex items-center justify-end leading-none">
                          <span className="text-[10px] sm:text-xs font-black" style={{ color: witchOldSuitMeta.color }}>
                            {witchOldCard.rank}
                          </span>
                        </div>
                      </div>
                    )}

                    {isWitchFlipping && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px] border-2 border-[#FEF08A] flex items-center justify-center shadow-xl"
                        style={{
                          background: `linear-gradient(145deg, ${witchColorA}, #241242, ${witchColorB})`
                        }}
                      >
                        <span className="text-xl sm:text-2xl font-black text-[#FFFDF5] drop-shadow-[0_0_10px_rgba(255,244,180,0.95)]">
                          ✦
                        </span>
                      </div>
                    )}

                    {isWitchJustPopped && (
                      <span
                        aria-hidden="true"
                        className="witch-pop-shock-ring pointer-events-none absolute -inset-1 z-30 rounded-[18px] sm:rounded-[24px] border-[3px]"
                        style={{ borderColor: witchColorB, boxShadow: `0 0 18px ${witchColorA}` }}
                      />
                    )}

                    {isBlackCatWarpedCard && (
                      <div
                        key={`bc-warp-${activeBlackCatWarp.id}-${card.id}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-30 rounded-[14px] sm:rounded-[20px]"
                      >
                        {/* 1. ม่านเงาสีดำวาร์ปเข้ามาแล้วค่อยๆ จางเผยการ์ดเบอร์รีปกติ */}
                        <div className="blackcat-dark-veil absolute inset-0 rounded-[14px] sm:rounded-[20px] border-2 border-[#FDE047]/80" />

                        {/* 2. แสงระเบิดสีทอง + วงแหวนช็อกเวฟสีทอง */}
                        <div
                          className="blackcat-gold-burst absolute -inset-3 rounded-full"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(255,253,235,0.98) 0%, rgba(253,224,71,0.88) 38%, rgba(245,158,11,0.36) 68%, transparent 100%)'
                          }}
                        />
                        <span
                          className="blackcat-gold-shock-ring absolute -inset-1.5 rounded-[18px] sm:rounded-[24px] border-[3px] border-[#FEF08A]"
                          style={{
                            boxShadow: '0 0 22px rgba(253, 224, 71, 0.95), inset 0 0 12px rgba(245, 158, 11, 0.7)'
                          }}
                        />

                        {/* 3. ตราประทับอุ้งเท้าแมวดำขอบเรืองแสงสีทอง -> จางหายเผยการ์ดเบอร์รีปกติ */}
                        <div className="blackcat-paw-stamp absolute inset-0 flex items-center justify-center">
                          <svg
                            viewBox="0 0 64 64"
                            className="w-10 h-10 sm:w-14 sm:h-14 drop-shadow-[0_0_12px_rgba(253,224,71,0.95)]"
                          >
                            <ellipse
                              cx="32"
                              cy="41"
                              rx="14.5"
                              ry="11.5"
                              fill="#090512"
                              stroke="#FDE047"
                              strokeWidth="2.8"
                            />
                            <ellipse
                              cx="15.5"
                              cy="26.5"
                              rx="5.4"
                              ry="7.4"
                              transform="rotate(-22 15.5 26.5)"
                              fill="#090512"
                              stroke="#FDE047"
                              strokeWidth="2.5"
                            />
                            <ellipse
                              cx="26.2"
                              cy="18.2"
                              rx="5.4"
                              ry="7.6"
                              transform="rotate(-8 26.2 18.2)"
                              fill="#090512"
                              stroke="#FDE047"
                              strokeWidth="2.5"
                            />
                            <ellipse
                              cx="37.8"
                              cy="18.2"
                              rx="5.4"
                              ry="7.6"
                              transform="rotate(8 37.8 18.2)"
                              fill="#090512"
                              stroke="#FDE047"
                              strokeWidth="2.5"
                            />
                            <ellipse
                              cx="48.5"
                              cy="26.5"
                              rx="5.4"
                              ry="7.4"
                              transform="rotate(22 48.5 26.5)"
                              fill="#090512"
                              stroke="#FDE047"
                              strokeWidth="2.5"
                            />
                          </svg>
                        </div>
                      </div>
                    )}

                    {isBlackCatCard(card) && (
                      <>
                        <span
                          title="อาถรรพ์แมวดำตามติด: ปิดผนึกการน็อกจนกว่าจะเลือกสลัดทิ้ง"
                          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-[#180E2B]/95 border border-[#FDE047] text-[#FEF08A] text-[8px] font-black tracking-tight shadow-md whitespace-nowrap"
                        >
                          ห้ามน็อก
                        </span>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px] border-2 border-[#F59E0B] p-1 sm:p-2 flex flex-col justify-between shadow-xl overflow-hidden"
                          style={{
                            background:
                              'linear-gradient(160deg, #24163D 0%, #110A1E 54%, #2E1448 100%)'
                          }}
                        >
                          <div className="absolute inset-1 rounded-[10px] sm:rounded-[14px] border border-[#C084FC]/45 pointer-events-none" />
                          <div
                            aria-hidden="true"
                            className="blackcat-foil-sheen pointer-events-none absolute -inset-y-4 w-8 bg-gradient-to-r from-transparent via-[#FDE047]/45 to-transparent"
                          />
                          <div className="relative z-10 flex items-center justify-between leading-none">
                            <span className="text-[10px] sm:text-xs font-black text-[#FDE047] tracking-tight">
                              CAT
                            </span>
                            <span className="text-[10px] sm:text-xs leading-none">🐾</span>
                          </div>
                          <div className="relative z-10 my-auto flex flex-col items-center justify-center gap-0.5">
                            <BlackCatIcon
                              size={56}
                              className="w-11 h-11 sm:w-16 sm:h-16 drop-shadow-[0_0_12px_rgba(253,224,71,0.65)]"
                            />
                            <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B]/22 border border-[#FDE047]/65 text-[7px] sm:text-[9px] font-black text-[#FEF08A] leading-none whitespace-nowrap">
                              สลัดทิ้งได้
                            </span>
                          </div>
                          <div className="relative z-10 flex items-center justify-between leading-none">
                            <span className="text-[8.5px] sm:text-[10px] font-extrabold text-[#DDD6FE] whitespace-nowrap">
                              แมวดำตามติด
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-black text-[#FDE047] ml-auto">
                              CURSE
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    {/* 🍵 โอเวอร์เลย์การ์ดสีเขียวมรกตสวยงาม + ประกายแสงสีเขียวของชาปั่นป่วน */}
                    {isTeaAnimatingCard && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 z-[36] rounded-[14px] sm:rounded-[20px] overflow-hidden ${
                          teaStage === 'reverting' ? 'tea-card-glaze-revert' : 'tea-card-glaze-emerald'
                        }`}
                      >
                        {(teaStage === 'returning_green' || teaStage === 'turning_green') && (
                          <>
                            <span className="tea-sparkle-dot absolute top-2 left-2.5 w-2.5 h-2.5 rounded-full bg-[#A7F3D0] shadow-[0_0_10px_#6EE7B7]" />
                            <span className="tea-sparkle-dot absolute bottom-3 right-2.5 w-2 h-2 rounded-full bg-[#FEF08A] shadow-[0_0_10px_#34D399]" style={{ animationDelay: '0.25s' }} />
                            <span className="tea-sparkle-dot absolute top-1/2 left-1/2 w-3 h-3 rounded-full bg-white/90 shadow-[0_0_14px_#34D399]" style={{ animationDelay: '0.45s' }} />
                          </>
                        )}
                      </div>
                    )}

                    {/* 🧪 โอเวอร์เลย์น้ำยากรดสีเขียวราดลงหน้าการ์ดใบนั้น (ไม่แตกเป็นละออง) */}
                    {isAcidMeltingCard && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-[38] rounded-[14px] sm:rounded-[20px] overflow-hidden"
                      >
                        <div className="acid-pour-coat absolute inset-0">
                          <svg viewBox="0 0 100 130" preserveAspectRatio="none" className="w-full h-full">
                            <defs>
                              <linearGradient id="acidPourGradCard" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#D9F99D" stopOpacity="0.96" />
                                <stop offset="45%" stopColor="#84CC16" stopOpacity="0.92" />
                                <stop offset="100%" stopColor="#15803D" stopOpacity="0.94" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M0 0 H100 V92 C92 92 90 124 81 124 C72 124 71 96 61 96 C52 96 50 128 40 128 C30 128 29 94 20 94 C11 94 9 116 0 116 Z"
                              fill="url(#acidPourGradCard)"
                            />
                            <circle cx="28" cy="36" r="5" fill="#ECFCCB" opacity="0.85" />
                            <circle cx="66" cy="54" r="4" fill="#ECFCCB" opacity="0.8" />
                            <circle cx="48" cy="82" r="6" fill="#BEF264" opacity="0.82" />
                          </svg>
                        </div>
                        <span className="absolute top-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#14532D]/95 border border-[#BEF264] text-[#ECFCCB] text-[8.5px] font-black whitespace-nowrap shadow">
                          🧪 {acidStage === 'melting' ? 'กำลังละลาย...' : 'โดนกรดราด!'}
                        </span>
                      </div>
                    )}

                    {/* ป้ายคำแนะนำลากทิ้ง (วางนอก overflow-hidden เพื่อไม่ให้โดนขอบการ์ดตัดหาย) */}
                    {(isDragging || isSelected) && canDiscard && !isLockedByVfx && !isPhantomBloomActive && (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FFFDF9] text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow-md pointer-events-none z-[45] border border-white/25">
                        {card?.sticky && stickyCount > 1
                          ? `ทิ้งรวบ ${stickyCount} ใบ • จั่วคืน ${stickyCount - 1} ↑`
                          : isDragging
                            ? 'ปล่อยเพื่อสลายทิ้ง ↑'
                            : 'ปัดขึ้น / แตะทิ้ง'}
                      </div>
                    )}

                    {/* 🍯 คราบน้ำผึ้งสุดเหนียวไหลเยิ้มเกาะการ์ด */}
                    {card?.sticky && !isPhantomBloomActive && (
                      <div
                        aria-hidden="true"
                        className="sticky-honey-card-glaze pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px] overflow-hidden"
                      >
                        <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="w-full h-7 sm:h-9 opacity-90">
                          <path
                            d="M0 0 H100 V11 C92 11 91 25 84 25 C77 25 76 12 68 12 C60 12 58 29 50 29 C42 29 40 13 32 13 C24 13 22 24 15 24 C8 24 7 12 0 12 Z"
                            fill="rgba(245, 158, 11, 0.78)"
                          />
                          <path
                            d="M0 0 H100 V7 C90 8 88 18 84 18 C79 18 77 9 68 9 C59 9 56 21 50 21 C44 21 41 10 32 10 C23 10 20 17 15 17 C10 17 8 9 0 9 Z"
                            fill="rgba(254, 240, 138, 0.52)"
                          />
                        </svg>
                      </div>
                    )}

                    {/* 🥀 หลังการ์ดดอกไม้หลอนประสาท (พลิกคว่ำปิดหน้าการ์ดทั้งหมดขณะวิ่งสลับ) */}
                    {isPhantomBloomActive && (
                      <div
                        aria-hidden="true"
                        className="phantom-bloom-card-back pointer-events-none absolute inset-0 z-[35] rounded-[14px] sm:rounded-[20px] border-2 border-[#F5D0FE] p-2 flex flex-col items-center justify-center gap-1.5 shadow-2xl overflow-hidden"
                      >
                        <div className="absolute inset-1.5 rounded-[10px] sm:rounded-[15px] border border-dashed border-[#E879F9]/55" />
                        <span className="text-2xl sm:text-4xl drop-shadow-[0_0_12px_rgba(244,114,182,0.9)] animate-pulse">
                          🥀
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-black/45 border border-[#F5D0FE]/60 text-[9px] sm:text-[10px] font-black text-[#FDF4FF] whitespace-nowrap">
                          แตะทิ้งทันที
                        </span>
                      </div>
                    )}

                    {/* ป้ายสถานะหัวการ์ดแบบจัดลำดับความสำคัญเดียว (กันทับซ้อนกันเอง) */}
                    {!isPhantomBloomActive && (
                      isFoxTradeCard ? (
                        <span
                          title="ใบนี้จะถูกนำไปแลกกับพ่อค้าจิ้งจอก"
                          className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-[36] px-2 py-0.5 rounded-full bg-gradient-to-r from-[#B45309] via-[#EA580C] to-[#F59E0B] border border-[#FEF08A] text-[#FFFBEB] text-[8.5px] sm:text-[9.5px] font-black tracking-tight shadow-[0_0_14px_rgba(245,158,11,0.92)] whitespace-nowrap"
                        >
                          🦊 ใช้แลก
                        </span>
                      ) : isDuelTriggerCard && !isBlackCatCard(card) ? (
                        <span
                          title={`ทิ้ง ${renderedCard.rank} ใบนี้จะเกิดการดวลพลังเวทกับเจ้าของไพ่กองทิ้งทันที!`}
                          className="duel-trigger-pill pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-[32] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#DC2626] to-[#F59E0B] border border-[#FEF08A] text-white text-[8.5px] font-black tracking-tight shadow-[0_0_12px_rgba(220,38,38,0.85)] whitespace-nowrap"
                        >
                          ⚔️ ดวลเวท!
                        </span>
                      ) : card?.sticky ? (
                        <span
                          title={`การ์ดติดน้ำผึ้งเหนียว (${stickyCount} ใบ) — ทิ้งใบนี้จะรวบทิ้งทั้ง ${stickyCount} ใบแล้วจั่วชดเชย ${Math.max(0, stickyCount - 1)} ใบ`}
                          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] border border-[#FEF3C7] text-[#FFFBEB] text-[8px] font-black tracking-tight shadow-md whitespace-nowrap"
                        >
                          🍯 เหนียว{stickyCount > 1 ? `×${stickyCount}` : ''}
                        </span>
                      ) : card?.veilProtected ? (
                        <span
                          title="เกราะม่านเงา (นางฟ้าแบล็กเบอร์รี) กันถูกดูด/สลับ/ส่อง 1 รอบเทิร์น"
                          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-[#4C1D95]/95 border border-[#E9D5FF] text-[#FAF5FF] text-[8px] font-black tracking-tight shadow-md whitespace-nowrap"
                        >
                          ม่านเงา
                        </span>
                      ) : isDiscardWhisperCard && !isBlackCatCard(card) ? (
                        <span
                          className={`discard-whisper-pill pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full border text-[8px] font-black tracking-tight shadow-md whitespace-nowrap ${
                            isDiscardWhisperKnock
                              ? 'bg-gradient-to-r from-[#D49A2A] to-[#F59E0B] border-[#FEF08A] text-white'
                              : 'bg-gradient-to-r from-[#0F766E] to-[#2A9D8F] border-[#CCFBF1] text-white'
                          }`}
                        >
                          {isDiscardWhisperKnock ? '👑 เก็บน็อก!' : '✨ คู่กองทิ้ง'}
                        </span>
                      ) : isTenpaiWaitingCard ? (
                        <span
                          title={`จ่อรอใบเดียว! หา ${needRank} เพื่อครบ 3 คู่น็อกทันที`}
                          className="tenpai-wait-pill pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] border border-[#FDE68A] text-white text-[8px] font-black tracking-tight shadow-md whitespace-nowrap"
                        >
                          ✦ รอ {needRank}
                        </span>
                      ) : null
                    )}
                    {/* ลำแสงประกอบการ์ดตรงองศาจริงของการ์ดใบนี้ */}
                    {showLightAssembly && (
                      <CardLightAssembly
                        key={assemblyKey}
                        colorA={morphRune ? morphRune.colorA : suit.color}
                        colorB={morphRune ? morphRune.colorB : suit.sparkColor}
                        delay={assemblyDelay}
                      />
                    )}

                    {/* แอนิเมชันการ์ดแอบแนบรูน: ปรากฏเป็นหน้ารูนอักขระก่อน แล้ววาบเปลี่ยนเป็นหน้าการ์ดปกติ */}
                    {morphRune && (
                      <div
                        key={`rune-morph-${morphRune.id}`}
                        className="card-rune-morph-face flex flex-col items-center justify-center border-2 border-white/95 shadow-2xl"
                        style={{
                          '--rune-a': morphRune.colorA || '#6C3CE9',
                          '--rune-b': morphRune.colorB || '#7DD3FC',
                          animationDelay: isNewlyWarped ? '0.28s' : '0s',
                          background: `linear-gradient(150deg, #1E1338 0%, ${morphRune.colorA || '#6C3CE9'} 56%, ${morphRune.colorB || '#38BDF8'} 100%)`
                        }}
                      >
                        <div className="rune-morph-sigil absolute w-[86%] aspect-square rounded-full border-2 border-dashed border-white/55" />
                        <span className="relative z-10 text-xl sm:text-3xl leading-none drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]">
                          <RuneIcon type={morphRune.type} size={32} className="w-6 h-6 sm:w-9 sm:h-9" />
                        </span>
                        <span className="relative z-10 mt-1 px-1.5 py-0.5 rounded-full bg-black/45 text-[#FFFDF9] text-[7px] sm:text-[9px] font-black tracking-wide whitespace-nowrap border border-white/30">
                          รูนลับ!
                        </span>
                        <div
                          className="card-rune-morph-flash"
                          style={{ animationDelay: isNewlyWarped ? '0.28s' : '0s' }}
                        />
                      </div>
                    )}

                    {/* ช่องกรอบแสงประขณะการ์ดใบนี้กำลังลอยหมุนวนอยู่ในพายุเบอร์รี่รอบโต๊ะ */}
                    {isStormOrbiting ? (
                      <div
                        className="card-storm-ghost relative z-10 w-full h-full rounded-[14px] sm:rounded-[20px] border-2 border-dashed flex flex-col items-center justify-center gap-1"
                        style={{
                          borderColor: stormSuitMeta.color,
                          background: `radial-gradient(circle, ${stormSuitMeta.softBg} 0%, rgba(255,253,249,0.55) 100%)`,
                          boxShadow: `0 0 18px ${stormSuitMeta.sparkColor}75`
                        }}
                      >
                        <RuneIcon type="tornado" size={18} className="animate-spin" />
                        <BerryIcon suit={activeStormVisual.suit} size={18} className="opacity-70" />
                        <span
                          className="text-[8px] sm:text-[9px] font-extrabold leading-none"
                          style={{ color: stormSuitMeta.darkColor }}
                        >
                          กำลังยำ!
                        </span>
                      </div>
                    ) : (
                      <>
                        {/* เอฟเฟกต์ไฟสีรุ้งและแสงสีรุ้งรอบตัวการ์ดจริงเมื่อโดนการ์ดเพลิงสีรุ้งเผา */}
                        {isBurningThisCard && (
                          <div className="absolute -inset-2.5 pointer-events-none z-30">
                            <div
                              className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-white text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap shadow-lg border border-white/90"
                              style={{
                                background:
                                  'linear-gradient(120deg, #FF4D79, #FF9E3D, #4DE1B0, #4DA6FF, #A66CFF)'
                              }}
                            >
                              🔥🌈 เปลวเพลิงสีรุ้ง!
                            </div>

                            <div
                              className="absolute inset-0 rounded-[22px] blur-md opacity-95"
                              style={{
                                background:
                                  'conic-gradient(from 0deg, #FF4D79, #FF9E3D, #FFE45E, #4DE1B0, #4DA6FF, #A66CFF, #FF66C4, #FF4D79)'
                              }}
                            />

                            <div
                              className="card-fire-tongue absolute -top-5 left-[8%] w-4 h-9 sm:w-5 sm:h-12"
                              style={{ animationDelay: '0s' }}
                            />
                            <div
                              className="card-fire-tongue absolute -top-7 left-[28%] w-5 h-11 sm:w-6 sm:h-14"
                              style={{ animationDelay: '0.12s' }}
                            />
                            <div
                              className="card-fire-tongue absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-12 sm:w-8 sm:h-16"
                              style={{ animationDelay: '0.06s' }}
                            />
                            <div
                              className="card-fire-tongue absolute -top-7 right-[28%] w-5 h-11 sm:w-6 sm:h-14"
                              style={{ animationDelay: '0.18s' }}
                            />
                            <div
                              className="card-fire-tongue absolute -top-5 right-[8%] w-4 h-9 sm:w-5 sm:h-12"
                              style={{ animationDelay: '0.26s' }}
                            />

                            <span
                              className="card-fire-ember-spark absolute top-2 left-[16%] w-2 h-2"
                              style={{ '--spark-dx': '-12px', '--spark-color': '#FF66C4', animationDelay: '0s' }}
                            />
                            <span
                              className="card-fire-ember-spark absolute top-1 left-[42%] w-2.5 h-2.5"
                              style={{ '--spark-dx': '6px', '--spark-color': '#4DE1B0', animationDelay: '0.18s' }}
                            />
                            <span
                              className="card-fire-ember-spark absolute top-2 left-[64%] w-2 h-2"
                              style={{ '--spark-dx': '-6px', '--spark-color': '#FFE45E', animationDelay: '0.32s' }}
                            />
                            <span
                              className="card-fire-ember-spark absolute top-3 right-[14%] w-2 h-2"
                              style={{ '--spark-dx': '12px', '--spark-color': '#4DA6FF', animationDelay: '0.44s' }}
                            />
                          </div>
                        )}

                        {/* กรอบคู่ผสมสิบแบบเพรียวบางคมชัด + ละอองแสงคู่ */}
                        {pairInfo && (
                          <div className="absolute -inset-[2px] sm:-inset-[3px] pointer-events-none">
                            <div className="magic-flame-halo pair-halo-slim absolute inset-0 rounded-[16px] sm:rounded-[22px]" />

                            <span
                              className="magic-mote absolute top-1 left-[22%] w-1.5 h-1.5"
                              style={{ animationDelay: '0.1s' }}
                            />
                            <span
                              className="magic-mote absolute top-3 right-[20%] w-1.5 h-1.5"
                              style={{ animationDelay: '0.85s' }}
                            />

                            <div className="magic-flame-rim pair-rim-slim absolute inset-[0.5px] sm:inset-[1px] rounded-[15px] sm:rounded-[21px] opacity-90" />
                          </div>
                        )}

                        {/* ตัวการ์ดเซรามิกด้านใน (หุ้มด้วย 3D Foil Tilt Surface แยกจาก Framer Motion transform) */}
                        <div
                          data-tilt-box="true"
                          data-tilt-surface={isCardTiltDisabled ? undefined : 'true'}
                          className={`relative z-10 w-full h-full rounded-[14px] sm:rounded-[20px] ${
                            isCardTiltDisabled ? '' : 'card-3d-tilt-surface'
                          }`}
                        >
                        <motion.div
                          initial={
                            isNewlyWarped
                              ? { opacity: 0, scale: 0.9 }
                              : isStormReforming
                                ? { opacity: 0, scale: 0.92 }
                                : false
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          transition={
                            isNewlyWarped
                              ? { duration: 0.22, delay: 0.36, ease: 'easeOut' }
                              : isStormReforming
                                ? { duration: 0.22, delay: 0.1, ease: 'easeOut' }
                                : { duration: 0.15 }
                          }
                          className={`relative w-full h-full rounded-[14px] sm:rounded-[20px] p-1 sm:p-2 flex flex-col justify-between overflow-hidden transition-shadow ${
                            isStormLifting
                              ? 'card-storm-lifting ring-2 ring-white'
                              : isBurningThisCard
                                ? 'card-burning-shake ring-2 ring-white'
                                : isFoxTradeCard
                                  ? 'fox-trade-target-card ring-[3px] ring-[#FDE047]'
                                  : isGoldenWild
                                    ? 'golden-wild-glow ring-2 ring-[#FFE45E]'
                                    : isSelected
                                    ? 'ring-2 ring-[#D98A4E]'
                                    : isDragging
                                      ? 'ring-2 ring-[#C95B49]'
                                      : ''
                          }`}
                          style={{
                            background: suit.cardBg,
                            border: `2px solid ${
                              isBurningThisCard
                                ? '#FFFFFF'
                                : isSelected
                                  ? '#D98A4E'
                                  : pairInfo
                                    ? 'rgba(255, 253, 249, 0.96)'
                                    : suit.borderColor
                            }`,
                            boxShadow: isBurningThisCard
                              ? '0 0 30px rgba(166, 108, 255, 0.85), 0 0 18px rgba(77, 225, 176, 0.8), inset 0 0 18px rgba(255, 255, 255, 0.85)'
                              : pairInfo
                                ? `0 2px 0 ${suit.shadowRim}, 0 6px 20px ${pairInfo.colorA}45`
                                : `0 2px 0 ${suit.shadowRim}, 0 4px 0 rgba(160, 140, 125, 0.45), 0 10px 22px rgba(59, 49, 43, 0.16)`
                          }}
                        >
                          {isBurningThisCard && (
                            <div className="card-burn-char-overlay absolute inset-0 z-30 pointer-events-none" />
                          )}



                          <div
                            className="absolute inset-1 rounded-[10px] sm:rounded-[14px] border pointer-events-none opacity-65"
                            style={{ borderColor: suit.borderColor }}
                          />

                          {/* สัญลักษณ์และออร่าเตือนดวลเวทเมื่อเลขตรงกับไพ่ทิ้งล่าสุด */}
                          {isDuelTriggerCard && (
                            <div
                              aria-hidden="true"
                              className="duel-trigger-card-aura pointer-events-none absolute inset-0 z-[21] rounded-[14px] sm:rounded-[20px] flex items-center justify-center"
                            >
                              <span className="duel-trigger-swords-watermark text-2xl sm:text-3xl opacity-35 select-none">
                                ⚔️
                              </span>
                            </div>
                          )}

                          {/* กองทิ้งกระซิบเรียกคู่: ขอบแสงหายใจนุ่มๆ บนไพ่ในมือที่เข้าคู่กับกองทิ้ง */}
                          {isDiscardWhisperCard && (
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px] ${
                                isDiscardWhisperKnock ? 'discard-whisper-card-gold' : 'discard-whisper-card-mint'
                              }`}
                            />
                          )}

                          {/* แสงสะท้อนหน้าการ์ดโฮโลแกรมเวลาชี้/ยก/ลากเตรียมทิ้ง */}
                          {(isRaised || isDragging || hoveredCardId === card.id) && !isPhantomBloomActive && (
                            <div
                              aria-hidden="true"
                              className="card-gloss-sweep pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px]"
                            />
                          )}

                          {/* ประกายรุ้งวิบวับตลอดเวลาบนการ์ดเบอร์รี่ทองคำ (Wild) */}
                          {isGoldenWild && (
                            <div
                              aria-hidden="true"
                              className="wild-rainbow-shimmer pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px]"
                            />
                          )}

                          {/* ประกายม่านเงาเคลื่อนไหวตลอดเวลาบนการ์ดติดเกราะนางฟ้าแบล็กเบอร์รี */}
                          {card?.veilProtected && (
                            <div
                              aria-hidden="true"
                              className="veil-phantom-shimmer pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px]"
                            />
                          )}

                          {/* คลื่นแสงทองวิ่งผ่านไพ่ทั้ง 6 ใบทีละใบเมื่อพร้อมประกาศน็อก */}
                          {canKnockNow && !isDealing && (
                            <div
                              aria-hidden="true"
                              className="knock-ready-card-sweep pointer-events-none absolute inset-0 z-20 rounded-[14px] sm:rounded-[20px]"
                              style={{ animationDelay: `${(idx * 0.14).toFixed(2)}s` }}
                            />
                          )}

                          {/* มุมบน: ตัวเลข/ตัวอักษรใหญ่คมชัด + ป้ายเข้าคู่แบบลอยไม่ดันเนื้อหาตกกรอบ */}
                          <div className="relative z-20 flex items-start justify-between leading-none px-1 pt-0.5 shrink-0">
                            <div className="relative flex items-start min-w-0">
                              <span
                                className="text-lg min-[400px]:text-xl sm:text-2xl md:text-[27px] font-black tracking-tighter leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
                                style={{ color: suit.color }}
                              >
                                {isGoldenWild ? '★' : renderedCard.rank}
                              </span>
                              {pairInfo && pairTheme && (
                                <span
                                  className="pointer-events-none absolute top-full left-0 mt-0.5 px-1 sm:px-1.5 py-0.5 rounded-full text-[7.5px] sm:text-[9.5px] font-black leading-none text-white shadow-sm border border-white/80 whitespace-nowrap"
                                  style={{
                                    background: `linear-gradient(120deg, ${pairInfo.colorA}, ${pairInfo.colorB})`
                                  }}
                                >
                                  ✨ {pairTheme.label}
                                </span>
                              )}
                            </div>
                            <BerryIcon
                              suit={renderedCard.suit}
                              size={16}
                              className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-sm opacity-90 shrink-0"
                            />
                          </div>

                          {/* กลางการ์ด: ผลเบอร์รี่ขนาดใหญ่เต็มตาพร้อมรัศมีสีผลไม้นุ่มๆ */}
                          <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute w-14 h-14 sm:w-20 sm:h-20 rounded-full blur-md opacity-70"
                              style={{ background: suit.softBg }}
                            />
                            <BerryIcon
                              suit={renderedCard.suit}
                              size={84}
                              className="relative z-10 w-12 h-12 min-[400px]:w-14 min-[400px]:h-14 sm:w-[76px] sm:h-[76px] md:w-[86px] md:h-[86px] drop-shadow-[0_4px_8px_rgba(59,49,43,0.18)]"
                            />
                            <span
                              className="relative z-10 mt-0.5 sm:mt-1 px-1.5 py-0.5 rounded-full bg-white/75 text-[8.5px] min-[400px]:text-[9.5px] sm:text-[11px] font-extrabold leading-none tracking-tight whitespace-nowrap shadow-sm"
                              style={{ color: suit.darkColor }}
                            >
                              {isGoldenWild ? 'เบอร์รี่ทองคำ' : suit.name}
                            </span>
                          </div>

                          {/* มุมล่าง: สถานะ Wild (ถ้ามี) + ตัวเลข/ตัวอักษรใหญ่คมชัดสมมาตร */}
                          <div className="relative z-10 flex items-end justify-between leading-none px-1 pb-0.5">
                            {isGoldenWild ? (
                              <span
                                className="text-[8px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-full bg-[#FFF4C4] border border-[#E6A817]/50"
                                style={{ color: suit.darkColor }}
                              >
                                ห้ามทิ้ง
                              </span>
                            ) : (
                              <span />
                            )}
                            <span
                              className="text-sm min-[400px]:text-base sm:text-xl font-black tracking-tighter leading-none opacity-90"
                              style={{ color: suit.color }}
                            >
                              {isGoldenWild ? 'WILD' : renderedCard.rank}
                            </span>
                          </div>
                        </motion.div>
                        </div>
                      </>
                    )}
                    </div>
                  </motion.div>
                );
              })}
            
          </div>

          {/* แถบสถานะเล็กกะทัดรัดด้านล่างการ์ดในมือ */}
          <div className="relative z-[95] -mt-2 sm:-mt-2.5 flex items-center justify-center pointer-events-none">
            <div className="liquid-glass rounded-full px-2.5 py-0.5 shadow-md border border-white/90 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-extrabold leading-none">
              <span className="text-[#4A3D34]">มือคุณ {displayCards.length} ใบ</span>
              <span className="text-[#C8B9A6]">•</span>
              <span
                className={`px-1.5 py-0.5 rounded-full ${
                  analysis.pairCount === 3
                    ? 'bg-[#FEF5D6] text-[#B07A16]'
                    : 'bg-[#DCF5F0] text-[#1F7F73]'
                }`}
              >
                {isPhantomBloomActive ? '🥀 หลอนประสาท' : `จับคู่ ${analysis.pairCount}/3`}
              </span>
            </div>
          </div>
        </div>

        {/* กระเป๋าเก็บรูน 3 ช่องแนวตั้งข้างๆ การ์ด (กดใช้รอจบเทิร์นได้ทันที) */}
        <div className="pointer-events-auto relative z-30 shrink-0">
          <RuneSlotBar
            runeState={runeState}
            runeOrb={runeOrb}
            activeBossEvent={activeBossEvent}
            tier3OrbLocked={tier3OrbLocked}
            recentRuneId={recentRuneId}
            disabled={busy}
            onArmRune={onArmRune}
            onCancelArmRune={onCancelArmRune}
          />
        </div>
      </div>
    </div>
  );
}

export default React.memo(CardHandTray);
