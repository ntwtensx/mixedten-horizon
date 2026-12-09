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

export default function CardHandTray({
  snapshot,
  privateHand,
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
  onResetLobby
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [draggingCardId, setDraggingCardId] = useState(null);
  const [autoSorted, setAutoSorted] = useState(true);
  const lastDragEndAtRef = useRef(0);
  const prevPairCountRef = useRef(0);
  const prevRoundNumberRef = useRef(null);

  const rawCards = privateHand?.cards || [];
  const isMyTurn = Boolean(privateHand?.isMyTurn);
  const canDrawDeck = Boolean(privateHand?.canDrawDeck);
  const canTakeDiscard = Boolean(privateHand?.canTakeDiscard);
  const canDiscard = Boolean(privateHand?.canDiscard);
  const canKnock = Boolean(privateHand?.canKnock);

  const discardTop = snapshot?.discardTop || null;
  const discardSuit = discardTop ? SUIT_META[discardTop.suit] || SUIT_META.hearts : null;
  const activeSeat = (snapshot?.seats || []).find(
    (s) => s.seatIndex === snapshot?.activeSeatIndex
  );

  useEffect(() => {
    if (!canDiscard || !rawCards.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(null);
    }
  }, [canDiscard, rawCards, selectedCardId]);

  const displayCards = useMemo(
    () => (autoSorted ? sortCardsByPairs(rawCards) : rawCards),
    [rawCards, autoSorted]
  );

  const analysis = useMemo(() => analyzeHandPairs(displayCards), [displayCards]);

  useEffect(() => {
    if (snapshot?.status !== 'playing') {
      prevPairCountRef.current = 0;
      prevRoundNumberRef.current = null;
      return;
    }

    if (prevRoundNumberRef.current !== snapshot.roundNumber) {
      prevRoundNumberRef.current = snapshot.roundNumber;
      prevPairCountRef.current = analysis.pairCount;
      if (analysis.isCompleteKnock) {
        setTimeout(() => playPairSparkle(3), 550);
      }
      return;
    }

    if (analysis.pairCount > prevPairCountRef.current) {
      const targetLevel = analysis.pairCount;
      setTimeout(() => playPairSparkle(targetLevel), 500);
    }
    prevPairCountRef.current = analysis.pairCount;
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

  if (snapshot?.status !== 'playing') return null;

  if (rawCards.length === 0) {
    return (
      <div className="fixed inset-x-0 bottom-4 z-40 px-3 flex justify-center pointer-events-none">
        <div className="pointer-events-auto cozy-glass rounded-full px-5 py-2.5 text-sm font-bold text-[#5B4D42]">
          {privateHand?.waitingNextRound
            ? 'คุณนั่งรอเข้าเล่นรอบถัดไป'
            : `กำลังรับชมรอบที่ ${snapshot.roundNumber}`}{' '}
          • ถึงตา {activeSeat?.avatar} {activeSeat?.name}
        </div>
      </div>
    );
  }

  const triggerDiscardWithRect = (card) => {
    const el = document.querySelector(`[data-card-id="${card.id}"]`);
    const rect = el ? el.getBoundingClientRect() : null;
    setSelectedCardId(null);
    onDiscardCard(card, rect);
  };

  const handleCardTap = (card) => {
    if (!canDiscard || busy) return;
    if (Date.now() - lastDragEndAtRef.current < 180) return;
    if (isGoldenWildCard(card)) {
      playCeramicTap();
      onBlockedDiscard?.('✨ ห้ามทิ้งไพ่เบอร์รี่ทองคำ (Wild) ลงกองทิ้ง!');
      return;
    }
    if (selectedCardId === card.id) {
      triggerDiscardWithRect(card);
    } else {
      playCeramicTap();
      setSelectedCardId(card.id);
    }
  };

  // ปรับระยะซ้อนไพ่บนมือถือแคบให้ 6 ใบ + กระเป๋ารูน 3 ช่องพอดีจอไม่ล้นขอบ
  const cardOverlapClass =
    displayCards.length >= 6
      ? '-space-x-2.5 min-[390px]:-space-x-2 sm:space-x-2'
      : '-space-x-1.5 sm:space-x-2.5';


  return (
    <div
      className="fixed inset-x-0 z-40 px-1.5 sm:px-4 pointer-events-none flex flex-col items-center"
      style={{ bottom: 'max(10px, env(safe-area-inset-bottom, 0px))' }}
    >
      {/* ป้ายคำชี้แจงเหนือไพ่ในมือ */}
      <div className="pointer-events-auto mb-2.5 sm:mb-3 w-full max-w-[740px] flex flex-col items-center gap-2">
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
                  onClick={onDrawDeck}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white shadow-lg border border-white/60 flex items-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #D98A4E, #D49A2A)' }}
                >
                  <Layers className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>จั่วจากกองไพ่</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
                    {snapshot.deckCount}
                  </span>
                </button>
              )}

              {canTakeDiscard && discardTop && discardSuit && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onTakeDiscard}
                  className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl text-sm sm:text-base font-extrabold text-white shadow-lg border border-white/60 flex items-center gap-2 hover:brightness-105 active:scale-95 transition-all disabled:opacity-50 ${
                    discardHint?.canKnockWithIt ? 'ring-2 ring-[#FEF5D6] animate-pulse' : ''
                  }`}
                  style={{
                    background: discardHint?.canKnockWithIt
                      ? 'linear-gradient(135deg, #D49A2A, #D98A4E)'
                      : discardSuit.buttonBg
                  }}
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/95 flex items-center justify-center shrink-0">
                    <BerryIcon suit={discardTop.suit} size={16} />
                  </span>
                  <span>หยิบจากไพ่ทิ้ง</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/25 text-xs font-black">
                    {discardTop.rank}
                    {discardHint?.canKnockWithIt ? ' • น็อก!' : ''}
                  </span>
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
              <div className="cozy-glass rounded-[22px] px-4 sm:px-7 py-2 sm:py-3 border-2 border-[#D98A4E]/75 shadow-xl flex items-center gap-2.5">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FDECD8] text-[#D98A4E] flex items-center justify-center shrink-0">
                  <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 animate-bounce" />
                </span>
                <div className="text-left">
                  <p className="text-xs sm:text-base font-extrabold text-[#3B312B] leading-tight">
                    เลือกทิ้งไพ่ในมือ
                  </p>
                  <p className="text-[10px] sm:text-xs font-semibold text-[#7D6C5E] leading-tight mt-0.5">
                    ปัดไพ่ขึ้น หรือ แตะไพ่ 2 ครั้งเพื่อส่งให้คนถัดไป
                  </p>
                </div>
              </div>

              {canKnock && (
                <motion.button
                  type="button"
                  disabled={busy}
                  onClick={onDeclareKnock}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-[22px] text-xs sm:text-base font-extrabold text-white shadow-xl border-2 border-[#FEF5D6] flex items-center gap-2"
                  style={{ background: 'linear-gradient(135deg, #D49A2A, #D98A4E)' }}
                >
                  <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>ประกาศน็อก! (ครบ 3 คู่)</span>
                </motion.button>
              )}

              {canDiscard && selectedCardId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const targetCard = displayCards.find((c) => c.id === selectedCardId);
                    if (targetCard) triggerDiscardWithRect(targetCard);
                  }}
                  className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-[22px] text-xs sm:text-sm font-extrabold text-white bg-[#C95B49] hover:bg-[#b54c3b] shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <ArrowUp className="w-4 h-4" />
                  <span>ทิ้งใบที่เลือก</span>
                </button>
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

      {/* ถาดเรียงไพ่เบอร์รี่ 5-6 ใบ + กระเป๋ารูนแนวตั้ง 3 ช่องวางเคียงข้าง */}
      <div className="pointer-events-auto relative w-full max-w-[780px] flex items-end justify-center gap-1.5 sm:gap-2.5">
        <div
          data-vfx-anchor="hand"
          className="cozy-glass rounded-[24px] sm:rounded-[26px] px-2 pt-3 pb-2 sm:px-5 sm:pt-4 sm:pb-3 shadow-2xl max-w-[calc(100vw-60px)] sm:max-w-full"
        >
          {/* หัวถาด */}
          <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2 px-1 text-[10px] sm:text-[11px] font-bold text-[#7D6C5E]">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#F7F1E8] text-[#5B4D42]">
                มือคุณ {displayCards.length} ใบ
              </span>
              <span
                className={`px-2 py-0.5 rounded-full ${
                  analysis.pairCount === 3
                    ? 'bg-[#FEF5D6] text-[#B07A16]'
                    : 'bg-[#DCF5F0] text-[#2A9D8F]'
                }`}
              >
                จับคู่ได้ {analysis.pairCount}/3 คู่
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  setAutoSorted((v) => !v);
                }}
                className={`px-2 py-0.5 rounded-full border transition-colors inline-flex items-center gap-1 ${
                  autoSorted
                    ? 'bg-[#FDECD8] border-[#D98A4E]/40 text-[#B86424]'
                    : 'bg-[#F7F1E8] border-[#EFE7DB] text-[#7D6C5E]'
                }`}
              >
                <ArrowUpDown className="w-3 h-3" />
                <span className="hidden min-[380px]:inline">
                  {autoSorted ? 'เรียงคู่แล้ว' : 'เรียงตามรับ'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                className={`sm:hidden p-1 rounded-full transition-colors ${
                  soundEnabled
                    ? 'bg-[#FDECD8] text-[#B86424]'
                    : 'bg-[#F7F1E8] text-[#8C7A6B]'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  onResetLobby();
                }}
                title="เริ่มรอบใหม่ / กลับหน้ารอพร้อม"
                className="p-1 rounded-full bg-[#F7F1E8] hover:bg-[#FCE8E4] text-[#7D6C5E] hover:text-[#C95B49] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* แถวไพ่เบอร์รี่ 5-6 ใบ */}
          <div className={`flex items-end justify-center ${cardOverlapClass} pt-2.5 sm:pt-3 pb-1 px-0.5 sm:px-1`}>
            <AnimatePresence mode="popLayout">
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

                // เช็กรูนลับที่แอบแนบมากับการจั่วไพ่ใบนี้ (แสดงเป็นหน้ารูนก่อนแล้วเปลี่ยนเป็นหน้าไพ่ปกติ)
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

                const hidePairAura = isBurningThisCard || isStormLifting || isStormOrbiting;
                const pairInfo = !hidePairAura
                  ? analysis.cardPairDetails[card.id] || null
                  : null;
                const pairTheme =
                  pairInfo !== null ? PAIR_BADGE_THEMES[pairInfo.pairIdx] : null;

                const isGoldenWild = isGoldenWildCard(renderedCard);
                const isSelected = selectedCardId === card.id;
                const isDragging = draggingCardId === card.id;
                const isNewlyWarped =
                  !isBurningThisCard &&
                  !isReformingFromBurn &&
                  !stormOldCard &&
                  newlyDrawnCardId === card.id;
                const needRank = getNeededRankLabel(renderedCard.rank);

                const isLockedByVfx =
                  isBurningThisCard || isStormLifting || isStormOrbiting || isGoldenWild;

                const mid = (displayCards.length - 1) / 2;
                const tiltDeg = (idx - mid) * 2.1;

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
                const showLightAssembly =
                  !isBlackCatWarpedCard &&
                  !isBlackCatFreshEntry &&
                  (isNewlyWarped || isReformingFromBurn || isStormReforming);
                const assemblyDelay = isNewlyWarped ? '0.28s' : '0s';
                const assemblyKey = isStormReforming
                  ? `storm-asm-${activeStormVisual?.id}-${card.id}`
                  : isReformingFromBurn
                    ? `burn-asm-${card.id}`
                    : `draw-asm-${card.id}`;

                return (
                  <motion.div
                    key={card.id}
                    data-card-id={card.id}
                    layout
                    initial={
                      isNewlyWarped
                        ? { opacity: 1, y: 0, scale: 0.96 }
                        : { opacity: 0, y: 34, scale: 0.85 }
                    }
                    animate={{
                      opacity: 1,
                      y: isSelected && !isLockedByVfx ? -16 : isBurningThisCard ? -10 : 0,
                      scale: isSelected && !isLockedByVfx ? 1.07 : isBurningThisCard ? 1.05 : 1,
                      rotate: isSelected || isDragging || isBurningThisCard ? 0 : tiltDeg
                    }}
                    exit={{
                      opacity: 0,
                      scale: 1.15,
                      y: -16,
                      transition: { duration: 0.24 }
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 25 }}
                    drag={canDiscard && !busy && !isLockedByVfx ? 'y' : false}
                    dragConstraints={{ top: -120, bottom: 8 }}
                    dragElastic={0.22}
                    dragSnapToOrigin
                    onDragStart={() => {
                      playCeramicTap();
                      setDraggingCardId(card.id);
                      setSelectedCardId(card.id);
                    }}
                    onDragEnd={(_, info) => {
                      lastDragEndAtRef.current = Date.now();
                      setDraggingCardId(null);
                      if (canDiscard && !busy && (info.offset.y < -60 || info.velocity.y < -320)) {
                        triggerDiscardWithRect(card);
                      }
                    }}
                    whileHover={canDiscard && !isLockedByVfx ? { y: -12, scale: 1.05 } : { y: -4 }}
                    onClick={() => {
                      if (isStormLifting || isStormOrbiting || isBurningThisCard) return;
                      handleCardTap(card);
                    }}
                    style={{ '--witch-color-a': witchColorA, '--witch-color-b': witchColorB }}
                    className={`${isBlackCatWarpedCard || isBlackCatFreshEntry ? 'blackcat-void-warp-card ' : ''}${isBlackCatCard(card) ? 'black-cat-card-curse ' : ''}${card?.veilProtected ? 'fairy-veil-card ' : ''}${isWitchGlimmer ? 'witch-card-glimmer ' : ''}${isWitchFlipping ? 'witch-card-flip-3d ' : ''}${isWitchJustPopped ? 'witch-card-pop-reveal ' : ''}relative w-[50px] h-[82px] min-[390px]:w-[55px] min-[390px]:h-[90px] sm:w-[84px] sm:h-[126px] rounded-[14px] sm:rounded-[20px] select-none shrink-0 ${
                      canDiscard && !isLockedByVfx
                        ? 'cursor-grab active:cursor-grabbing touch-none'
                        : 'cursor-default'
                    } ${
                      isBurningThisCard || isStormLifting || isSecretRuneMorphing
                        ? 'z-40'
                        : isSelected
                          ? 'z-30'
                          : isDragging
                            ? 'z-40'
                            : 'z-10'
                    }`}
                    style={auraVars}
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
                        {/* 1. ม่านเงาสีดำวาร์ปเข้ามาแล้วค่อยๆ จางเผยไพ่เบอร์รีปกติ */}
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

                        {/* 3. ตราประทับอุ้งเท้าแมวดำขอบเรืองแสงสีทอง -> จางหายเผยไพ่เบอร์รีปกติ */}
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
                              size={32}
                              className="w-7 h-7 sm:w-11 sm:h-11 drop-shadow-[0_0_8px_rgba(253,224,71,0.55)]"
                            />
                            <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B]/22 border border-[#FDE047]/65 text-[7px] sm:text-[9px] font-black text-[#FEF08A] leading-none whitespace-nowrap">
                              สลัดทิ้งได้
                            </span>
                          </div>
                          <div className="relative z-10 flex items-center justify-between leading-none">
                            <span className="hidden sm:inline text-[8.5px] font-bold text-[#DDD6FE]">
                              แมวดำ
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-black text-[#FDE047] ml-auto">
                              CURSE
                            </span>
                          </div>
                        </div>
                      </>
                    )}

                    {card?.veilProtected && (
                      <span
                        title="เกราะม่านเงา (นางฟ้าแบล็กเบอร์รี) กันถูกดูด/สลับ/ส่อง 1 รอบเทิร์น"
                        className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full bg-[#4C1D95]/95 border border-[#E9D5FF] text-[#FAF5FF] text-[8px] font-black tracking-tight shadow-md whitespace-nowrap"
                      >
                        ม่านเงา
                      </span>
                    )}
                    {/* ลำแสงประกอบการ์ดตรงองศาจริงของไพ่ใบนี้ */}
                    {showLightAssembly && (
                      <CardLightAssembly
                        key={assemblyKey}
                        colorA={morphRune ? morphRune.colorA : suit.color}
                        colorB={morphRune ? morphRune.colorB : suit.sparkColor}
                        delay={assemblyDelay}
                      />
                    )}

                    {/* แอนิเมชันการ์ดแอบแนบรูน: ปรากฏเป็นหน้ารูนอักขระก่อน แล้ววาบเปลี่ยนเป็นหน้าไพ่ปกติ */}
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

                    {/* ช่องกรอบแสงประขณะไพ่ใบนี้กำลังลอยหมุนวนอยู่ในพายุเบอร์รี่รอบโต๊ะ */}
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
                        {/* เอฟเฟกต์ไฟสีรุ้งและแสงสีรุ้งรอบตัวการ์ดจริงเมื่อโดนไพ่เพลิงสีรุ้งเผา */}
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

                        {/* ออร่าเพลิงเวทมนตร์ไล่เฉดสีของทั้งสองไพ่ที่คู่กัน */}
                        {pairInfo && (
                          <div className="absolute -inset-1.5 sm:-inset-2 pointer-events-none">
                            <div className="magic-flame-halo absolute inset-0 rounded-[20px] sm:rounded-[24px]" />

                            <div
                              className="magic-flame-wisp absolute -top-3 left-[16%] w-4 h-7 sm:w-5 sm:h-9"
                              style={{ animationDelay: '0s' }}
                            />
                            <div
                              className="magic-flame-wisp absolute -top-4 left-1/2 -translate-x-1/2 w-5 h-8 sm:w-7 sm:h-11"
                              style={{ animationDelay: '0.45s' }}
                            />
                            <div
                              className="magic-flame-wisp absolute -top-3 right-[16%] w-4 h-7 sm:w-5 sm:h-9"
                              style={{ animationDelay: '0.9s' }}
                            />

                            <span
                              className="magic-mote absolute top-1 left-[22%] w-1.5 h-1.5"
                              style={{ animationDelay: '0.1s' }}
                            />
                            <span
                              className="magic-mote absolute top-3 right-[20%] w-2 h-2"
                              style={{ animationDelay: '0.8s' }}
                            />
                            <span
                              className="magic-mote absolute top-6 left-[48%] w-1.5 h-1.5"
                              style={{ animationDelay: '1.35s' }}
                            />

                            <div className="magic-flame-rim absolute inset-[3px] sm:inset-[4px] rounded-[17px] sm:rounded-[22px] opacity-90" />
                          </div>
                        )}

                        {/* ตัวการ์ดเซรามิกด้านใน */}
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
                          className={`relative z-10 w-full h-full rounded-[14px] sm:rounded-[20px] p-1 sm:p-2 flex flex-col justify-between overflow-hidden transition-shadow ${
                            isStormLifting
                              ? 'card-storm-lifting ring-2 ring-white'
                              : isBurningThisCard
                                ? 'card-burning-shake ring-2 ring-white'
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

                          {(isDragging || isSelected) && canDiscard && !isLockedByVfx && (
                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#3B312B] text-[#FFFDF9] text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow-md pointer-events-none z-40">
                              {isDragging ? 'ปล่อยเพื่อสลายทิ้ง ↑' : 'ปัดขึ้น / แตะทิ้ง'}
                            </div>
                          )}

                          <div
                            className="absolute inset-1 rounded-[10px] sm:rounded-[14px] border pointer-events-none opacity-65"
                            style={{ borderColor: suit.borderColor }}
                          />

                          <div className="relative z-10 flex items-center justify-between leading-none px-0.5">
                            <span
                              className="text-xs sm:text-lg font-black tracking-tight"
                              style={{ color: suit.color }}
                            >
                              {isGoldenWild ? '★' : renderedCard.rank}
                            </span>
                            <BerryIcon
                              suit={renderedCard.suit}
                              size={14}
                              className="sm:w-[19px] sm:h-[19px] drop-shadow-sm"
                            />
                          </div>

                          <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                            <div
                              className="w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-inner border border-white/90"
                              style={{ background: suit.softBg }}
                            >
                              <BerryIcon
                                suit={renderedCard.suit}
                                size={22}
                                className="min-[390px]:w-[25px] min-[390px]:h-[25px] sm:w-[36px] sm:h-[36px] drop-shadow-sm"
                              />
                            </div>

                            {pairInfo && pairTheme ? (
                              <span
                                className="mt-1 px-1.5 py-0.5 rounded-full text-[7px] sm:text-[10px] font-extrabold leading-none text-white shadow-sm border border-white/80"
                                style={{
                                  background: `linear-gradient(120deg, ${pairInfo.colorA}, ${pairInfo.colorB})`
                                }}
                              >
                                ✨ {pairTheme.label}
                              </span>
                            ) : (
                              <span
                                className="mt-1 px-1.5 py-0.5 rounded-full text-[7px] sm:text-[9px] font-bold leading-none bg-white/80"
                                style={{ color: suit.darkColor }}
                              >
                                คู่ {needRank}
                              </span>
                            )}
                          </div>

                          <div className="relative z-10 flex items-center justify-between leading-none px-0.5">
                            <span
                              className="hidden sm:inline text-[9px] font-bold opacity-80"
                              style={{ color: suit.darkColor }}
                            >
                              {isGoldenWild ? 'ห้ามทิ้ง' : suit.shortName}
                            </span>
                            <span
                              className="text-[10px] sm:text-xs font-black ml-auto opacity-85"
                              style={{ color: suit.color }}
                            >
                              {isGoldenWild ? 'WILD' : renderedCard.rank}
                            </span>
                          </div>
                        </motion.div>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* กระเป๋าเก็บรูน 3 ช่องแนวตั้งข้างๆ ไพ่ (กดใช้รอจบเทิร์นได้ทันที) */}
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
  );
}