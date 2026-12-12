import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import RuneOrbIndicator from './components/hud/RuneOrbIndicator';
import BerryWitchBanner from './components/modals/BerryWitchBanner';
import BerryFairyBanner from './components/modals/BerryFairyBanner';
import FoxMarketBanner from './components/modals/FoxMarketBanner';
import RuneEventBanner from './components/modals/RuneEventBanner';
import BlackCatBanner from './components/modals/BlackCatBanner';
import ResetVoteModal from './components/modals/ResetVoteModal';
import TutorialGuideModal from './components/modals/TutorialGuideModal';
import { buildDemoStageFrame, fireTutorialBeatVfx, getTutorialStepBeatSchedule } from './components/tutorial/liveTableChoreography';
import BanishedWitchesTray from './components/hud/BanishedWitchesTray';
import BanishedFairiesTray from './components/hud/BanishedFairiesTray';
import BerryFairyPickModal from './components/modals/BerryFairyPickModal';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RefreshCw } from 'lucide-react';

import AtmosphereCanvas from './components/vfx/AtmosphereCanvas';
import CardMagicVfxLayer from './components/vfx/CardMagicVfxLayer';
import TableStage3D from './components/stage/TableStage3D';
import ProfileHud from './components/hud/ProfileHud';
import LeaderboardHud from './components/hud/LeaderboardHud';
import ActivityLogHud from './components/hud/ActivityLogHud';
import AmbienceControlHud from './components/hud/AmbienceControlHud';
import RoundControlBar from './components/hud/RoundControlBar';
import CardHandTray from './components/hud/CardHandTray';
import AuthModal from './components/modals/AuthModal';
import ThemePickerModal from './components/modals/ThemePickerModal';
import KnockStoryModal from './components/modals/KnockStoryModal';
import MagicDuelModal from './components/modals/MagicDuelModal';
import RainbowBurnBanner from './components/modals/RainbowBurnBanner';
import BerryStormBanner from './components/modals/BerryStormBanner';
import RuneEventModal from './components/modals/RuneEventModal';
import AstralPeekOverlay from './components/modals/AstralPeekOverlay';
import AstralPresenceBg from './components/vfx/AstralPresenceBg';
import BerryEventPresenceBg from './components/vfx/BerryEventPresenceBg';
import FoxMarketOverlay from './components/modals/FoxMarketOverlay';
import BerryIcon from './components/utils/BerryIcon';
import { SUIT_META, checkDiscardMatchHint } from './components/utils/cardHelpers';
import {
  initAudioUnlock,
  isSoundEnabled,
  getSoundVolume,
  setSoundVolume,
  setSoundEnabled,
  playCeramicTap,
  playReadyToggle,
  playCountdownTick,
  playDealFan,
  playMyTurnChime,
  playMythicPullImpact,
  playFoxMarketOpen,
  playFoxChestClaim,
  playStormWindWarning,
  playDrawWarp,
  playDiscardDissolve,
  playDuelCharge,
  playDuelStart,
  playBeamClash,
  startDuelBeamLoop,
  updateDuelBeamLoop,
  stopDuelBeamLoop,
  playDuelExplosion,
  playShieldDeflect,
  playCardSwap,
  playKnockFanfare,
  playRainbowBurn,
  playBerryStorm,
  playRuneSecretChime,
  playRuneArm,
  playNewRuneFxSound,
  playRuneCarousel,
  playRuneBlackHole,
  playAstralPeekOpen,
  playAstralPeekReveal,
  playBerryWitchAppear,
  playWitchCardPop,
  playBlackCatAppear,
  playBlackCatEscape,
  playBlackCatWarpBurst,
  playBerryFairyAppear,
  playBerryFairyPick
} from './components/utils/soundEngine';

const STORAGE_KEY = 'phasomsib_player_id';
const PERF_LITE_STORAGE_KEY = 'phasomsib_perf_lite';
// ต้องตรงกับ FAIRY_PICK_TIMEOUT_MS ใน server/engine/fairyEngine.js
const FAIRY_PICK_TIMEOUT_MS = 5000;

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // เพิกเฉยเมื่อเบราว์เซอร์บล็อก localStorage (เช่น Private WebView)
  }
}

function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // เพิกเฉยเมื่อเบราว์เซอร์บล็อก localStorage
  }
}

const CLIENT_BUILD_INFO = {
  buildId: typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev-local',
  commit: typeof __APP_COMMIT__ !== 'undefined' ? __APP_COMMIT__ : 'local',
  builtAt: typeof __APP_BUILT_AT__ !== 'undefined' ? __APP_BUILT_AT__ : ''
};

function getAnchorCenter(selector, fallbackX, fallbackY) {
  const el = document.querySelector(selector);
  if (!el) return { x: fallbackX, y: fallbackY };
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return { x: fallbackX, y: fallbackY };
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}

function buildDealVisiblePrivateHand(baseHand, isDemo, snap, processedSet, revealCount) {
  if (!baseHand || isDemo) return baseHand;
  const dealAct = snap?.lastAction?.type === 'deal' ? snap.lastAction : null;
  const dealKey = dealAct?.id || (dealAct?.at ? `ts_${dealAct.at}` : null);
  const pendingFirstFrame = Boolean(
    snap?.status === 'playing' && dealKey && processedSet && !processedSet.has(dealKey)
  );
  const limit = pendingFirstFrame ? 0 : revealCount;
  if (limit === null || limit === undefined) return baseHand;

  const cards = Array.isArray(baseHand.cards) ? baseHand.cards.slice(0, limit) : [];
  return {
    ...baseHand,
    cards,
    canDrawDeck: false,
    canTakeDiscard: false,
    canDiscard: false,
    canKnock: false
  };
}

export default function App() {
  const socketRef = useRef(null);
  const vfxRef = useRef(null);
  const processedActionIdsRef = useRef(new Set());
  const joinedSocketKeyRef = useRef(null);
  const busyTimeoutRef = useRef(null);
  const runeBusyTimeoutRef = useRef(null);
  const fairyPickingTimeoutRef = useRef(null);
  const foxClaimingTimeoutRef = useRef(null);
  const mySeatIndexRef = useRef(-1);
  const burnTimersRef = useRef([]);
  const latestBurnCardSelectorRef = useRef(null);
  const stormTimersRef = useRef([]);
  const latestStormPrivateRef = useRef(null);
  const runeTimersRef = useRef([]);
  const latestRuneEventPrivateRef = useRef(null);
  const witchTimersRef = useRef([]);
  const fairyTimersRef = useRef([]);
  const latestWitchPrivateRef = useRef(null);
  const latestWitchPublicRef = useRef(null);
  const witchVisualStartedIdRef = useRef(null);
  const dismissedPeekIdsRef = useRef(new Set());

  const lastCountdownSecRef = useRef(null);
  const lastDuelIdRef = useRef(null);
  const lastDuelFireIdRef = useRef(null);
  const beamLoopDelayRef = useRef(null);
  const lastDuelRevealKeyRef = useRef(null);
  const lastShieldDeflectIdRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [privateHand, setPrivateHand] = useState(null);
  const [roundResult, setRoundResult] = useState(null);
  const [knockShowcase, setKnockShowcase] = useState(null);
  const [activeFairyBg, setActiveFairyBg] = useState(null);
  const [frostShatterBurst, setFrostShatterBurst] = useState(false);
  const [foxClaiming, setFoxClaiming] = useState(false);
  const lastFoxMarketIdRef = useRef(null);
  const lastRuneEventBannerIdRef = useRef(null);
  const claimedFoxChestsRef = useRef(new Set());
  const lastStormWarnKeyRef = useRef(null);
  const lastPublicReactActionIdRef = useRef(null);
  const fairyBgTimerRef = useRef(null);
  const knockShowcaseTimerRef = useRef(null);
  const [mythicFlash, setMythicFlash] = useState(null);
  const mythicFlashTimerRef = useRef(null);
  const flashedWildIdsRef = useRef(new Set());
  const lastFlashRoundRef = useRef(null);
  const [seatEmotes, setSeatEmotes] = useState({});
  const seatEmoteTimersRef = useRef({});
  const seatEmoteLastIdRef = useRef({});
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);

  const triggerMythicImpact = useCallback((colorA = '#F59E0B', colorB = '#FEF08A', title = '') => {
    playMythicPullImpact();
    if (mythicFlashTimerRef.current) clearTimeout(mythicFlashTimerRef.current);
    setMythicFlash({ id: Date.now(), colorA, colorB, title });
    mythicFlashTimerRef.current = setTimeout(() => {
      mythicFlashTimerRef.current = null;
      setMythicFlash(null);
    }, 460);
  }, []);

  const showSeatEmote = useCallback((seatIdx, { id, emoji, label = '', reaction = '' }) => {
    if (typeof seatIdx !== 'number' || seatIdx < 0) return;
    const eid = id || `em_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    // id ซ้ำ (เช่น echo จาก Server ของ emote ที่เราส่งเอง) ไม่ต้องแสดงและรีสตาร์ทอีก
    if (seatEmoteLastIdRef.current[seatIdx] === eid) return;
    seatEmoteLastIdRef.current[seatIdx] = eid;
    setSeatEmotes((prev) => ({
      ...prev,
      [seatIdx]: { id: eid, emoji, label, reaction }
    }));
    if (seatEmoteTimersRef.current[seatIdx]) {
      clearTimeout(seatEmoteTimersRef.current[seatIdx]);
    }
    seatEmoteTimersRef.current[seatIdx] = setTimeout(() => {
      setSeatEmotes((prev) => {
        if (!prev[seatIdx] || prev[seatIdx].id !== eid) return prev;
        const next = { ...prev };
        delete next[seatIdx];
        return next;
      });
    }, 2400);
  }, []);

  const handleSendQuickEmote = useCallback(
    (seatIdx, emoji, label, reaction = 'happy') => {
      if (typeof seatIdx !== 'number' || seatIdx < 0) return;
      playCeramicTap();
      setEmoteMenuOpen(false);
      // ใช้ id เดียวกันทั้งแสดงในเครื่องและส่งไป Server เมื่อ Server ส่งกลับมาจะถูกข้าม (ไม่เด้งเบิ้ล/ไม่ทับ reaction)
      const clientId = `em_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      showSeatEmote(seatIdx, { id: clientId, emoji, label, reaction });
      socketRef.current?.emit('table:emote', {
        seatIndex: seatIdx,
        emoji,
        label,
        reaction,
        clientId
      });
    },
    [showSeatEmote]
  );
  const [newlyDrawnCardId, setNewlyDrawnCardId] = useState(null);
  const [privateSwapInfo, setPrivateSwapInfo] = useState(null);
  const [rainbowBurnInfo, setRainbowBurnInfo] = useState(null);
  const [activeBurnVisual, setActiveBurnVisual] = useState(null);
  const [berryStormBannerInfo, setBerryStormBannerInfo] = useState(null);
  const [activeBerryStorm, setActiveBerryStorm] = useState(null);
  const [activeStormVisual, setActiveStormVisual] = useState(null);
  const [runeState, setRuneState] = useState({
    bag: [],
    armed: [],
    peekSession: null,
    activePickCardId: null,
    maxSlots: 3
  });
  const [recentRuneId, setRecentRuneId] = useState(null);
  const [secretRuneCardReveal, setSecretRuneCardReveal] = useState(null);
  const [peekSession, setPeekSession] = useState(null);
  const [astralPresence, setAstralPresence] = useState(null);
  const [witchBannerInfo, setWitchBannerInfo] = useState(null);
  const [fairyBannerInfo, setFairyBannerInfo] = useState(null);
  const [foxBannerInfo, setFoxBannerInfo] = useState(null);
  const [runeEventBannerInfo, setRuneEventBannerInfo] = useState(null);
  const [recentBanishedWitchId, setRecentBanishedWitchId] = useState(null);
  const [activeWitchVisual, setActiveWitchVisual] = useState(null);
  const [blackCatBannerInfo, setBlackCatBannerInfo] = useState(null);
  const [activeBlackCatWarp, setActiveBlackCatWarp] = useState(null);
  const [activeTeaVisual, setActiveTeaVisual] = useState(null);
  const [activeAcidVisual, setActiveAcidVisual] = useState(null);
  const [activeOwlBackdrop, setActiveOwlBackdrop] = useState(null);
  const blackCatTimersRef = useRef([]);
  const teaTimersRef = useRef([]);
  const acidTimersRef = useRef([]);
  const owlBackdropTimerRef = useRef(null);
  const frostShatterTimerRef = useRef(null);
  const latestBlackCatPrivateRef = useRef(null);
  const [privateFairyPick, setPrivateFairyPick] = useState(null);
  const [fairyPicking, setFairyPicking] = useState(false);
  const [recentBanishedFairyId, setRecentBanishedFairyId] = useState(null);
  const [fairyForesightInfo, setFairyForesightInfo] = useState(null);
  const [privateRuneResult, setPrivateRuneResult] = useState(null);
  const [runeBusy, setRuneBusy] = useState(false);

  const [vfxEnabled, setVfxEnabled] = useState(true);
  const [liteMode, setLiteMode] = useState(() => safeStorageGet(PERF_LITE_STORAGE_KEY) === 'true');
  const [soundEnabled, setSoundEnabledState] = useState(() => isSoundEnabled());
  const [soundVolume, setSoundVolumeState] = useState(() => getSoundVolume());
  const [availableUpdate, setAvailableUpdate] = useState(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [toast, setToast] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const [player, setPlayer] = useState(null);
  const [mySeatIndex, setMySeatIndex] = useState(-1);
  const [dealRevealCount, setDealRevealCount] = useState(null);
  const dealTimersRef = useRef([]);
  const [authReady, setAuthReady] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [soloTutorialOpen, setSoloTutorialOpen] = useState(false);
  const [dismissedTutorialId, setDismissedTutorialId] = useState(null);
  const [soloTutorialStep, setSoloTutorialStep] = useState(0);
  const [soloTutorialAuto, setSoloTutorialAuto] = useState(true);
  const [tutorialBeatIndex, setTutorialBeatIndex] = useState(0);

  useEffect(() => {
    mySeatIndexRef.current = mySeatIndex;
  }, [mySeatIndex]);

  useEffect(() => {
    initAudioUnlock();
  }, []);

  const clearBurnVisualTimers = useCallback(() => {
    for (const t of burnTimersRef.current) clearTimeout(t);
    burnTimersRef.current = [];
  }, []);

  const clearStormVisualTimers = useCallback(() => {
    for (const t of stormTimersRef.current) clearTimeout(t);
    stormTimersRef.current = [];
  }, []);

  const clearRuneVisualTimers = useCallback(() => {
    for (const t of runeTimersRef.current) clearTimeout(t);
    runeTimersRef.current = [];
  }, []);

  const clearWitchVisualTimers = useCallback(() => {
    for (const t of witchTimersRef.current) clearTimeout(t);
    witchTimersRef.current = [];
    setActiveWitchVisual(null);
  }, []);

  const clearFairyVisualTimers = useCallback(() => {
    for (const t of fairyTimersRef.current) clearTimeout(t);
    fairyTimersRef.current = [];
  }, []);

  const clearBlackCatTimers = useCallback(() => {
    for (const t of blackCatTimersRef.current) clearTimeout(t);
    blackCatTimersRef.current = [];
  }, []);

  const clearTeaVisualTimers = useCallback(() => {
    for (const t of teaTimersRef.current) clearTimeout(t);
    teaTimersRef.current = [];
  }, []);

  const clearAcidVisualTimers = useCallback(() => {
    for (const t of acidTimersRef.current) clearTimeout(t);
    acidTimersRef.current = [];
  }, []);

  const clearDealTimers = useCallback(() => {
    for (const id of dealTimersRef.current) clearTimeout(id);
    dealTimersRef.current = [];
  }, []);

  const clearKnockShowcaseTimer = useCallback(() => {
    if (knockShowcaseTimerRef.current) {
      clearTimeout(knockShowcaseTimerRef.current);
      knockShowcaseTimerRef.current = null;
    }
  }, []);

  const clearAllRoomTimers = useCallback(() => {
    clearBurnVisualTimers();
    clearStormVisualTimers();
    clearRuneVisualTimers();
    clearWitchVisualTimers();
    clearFairyVisualTimers();
    clearBlackCatTimers();
    clearTeaVisualTimers();
    clearAcidVisualTimers();
    clearDealTimers();
    clearKnockShowcaseTimer();

    if (beamLoopDelayRef.current) {
      clearTimeout(beamLoopDelayRef.current);
      beamLoopDelayRef.current = null;
    }
    if (fairyBgTimerRef.current) {
      clearTimeout(fairyBgTimerRef.current);
      fairyBgTimerRef.current = null;
    }
    if (mythicFlashTimerRef.current) {
      clearTimeout(mythicFlashTimerRef.current);
      mythicFlashTimerRef.current = null;
    }
    if (myTurnChimeTimerRef.current) {
      clearTimeout(myTurnChimeTimerRef.current);
      myTurnChimeTimerRef.current = null;
    }
    if (owlBackdropTimerRef.current) {
      clearTimeout(owlBackdropTimerRef.current);
      owlBackdropTimerRef.current = null;
    }
    if (frostShatterTimerRef.current) {
      clearTimeout(frostShatterTimerRef.current);
      frostShatterTimerRef.current = null;
    }
    for (const t of Object.values(seatEmoteTimersRef.current)) {
      if (t) clearTimeout(t);
    }
    seatEmoteTimersRef.current = {};
  }, [
    clearBurnVisualTimers,
    clearStormVisualTimers,
    clearRuneVisualTimers,
    clearWitchVisualTimers,
    clearFairyVisualTimers,
    clearBlackCatTimers,
    clearTeaVisualTimers,
    clearAcidVisualTimers,
    clearDealTimers,
    clearKnockShowcaseTimer
  ]);

  const showToast = useCallback((text, accent = '#D98A4E') => {
    if (!text) return;
    const resolvedAccent = typeof accent === 'string' && accent ? accent : '#D98A4E';
    setToast({ id: Date.now() + Math.random(), text, accent: resolvedAccent });
  }, []);

  const clearActionBusy = useCallback(() => {
    if (busyTimeoutRef.current) {
      clearTimeout(busyTimeoutRef.current);
      busyTimeoutRef.current = null;
    }
    setActionBusy(false);
  }, []);

  const startActionBusy = useCallback(() => {
    setActionBusy(true);
    if (busyTimeoutRef.current) clearTimeout(busyTimeoutRef.current);
    busyTimeoutRef.current = setTimeout(() => {
      busyTimeoutRef.current = null;
      setActionBusy(false);
    }, 6000);
  }, []);

  const clearRuneBusy = useCallback(() => {
    if (runeBusyTimeoutRef.current) {
      clearTimeout(runeBusyTimeoutRef.current);
      runeBusyTimeoutRef.current = null;
    }
    setRuneBusy(false);
  }, []);

  const startRuneBusy = useCallback(() => {
    setRuneBusy(true);
    if (runeBusyTimeoutRef.current) clearTimeout(runeBusyTimeoutRef.current);
    runeBusyTimeoutRef.current = setTimeout(() => {
      runeBusyTimeoutRef.current = null;
      setRuneBusy(false);
    }, 6000);
  }, []);

  const clearFairyPicking = useCallback(() => {
    if (fairyPickingTimeoutRef.current) {
      clearTimeout(fairyPickingTimeoutRef.current);
      fairyPickingTimeoutRef.current = null;
    }
    setFairyPicking(false);
  }, []);

  const startFairyPicking = useCallback(() => {
    setFairyPicking(true);
    if (fairyPickingTimeoutRef.current) clearTimeout(fairyPickingTimeoutRef.current);
    fairyPickingTimeoutRef.current = setTimeout(() => {
      fairyPickingTimeoutRef.current = null;
      setFairyPicking(false);
    }, 6000);
  }, []);

  const clearFoxClaiming = useCallback(() => {
    if (foxClaimingTimeoutRef.current) {
      clearTimeout(foxClaimingTimeoutRef.current);
      foxClaimingTimeoutRef.current = null;
    }
    setFoxClaiming(false);
  }, []);

  const startFoxClaiming = useCallback(() => {
    setFoxClaiming(true);
    if (foxClaimingTimeoutRef.current) clearTimeout(foxClaimingTimeoutRef.current);
    foxClaimingTimeoutRef.current = setTimeout(() => {
      foxClaimingTimeoutRef.current = null;
      setFoxClaiming(false);
    }, 6000);
  }, []);

  const resetAllPendingBusyStates = useCallback(() => {
    clearActionBusy();
    clearRuneBusy();
    clearFairyPicking();
    clearFoxClaiming();
  }, [clearActionBusy, clearRuneBusy, clearFairyPicking, clearFoxClaiming]);

  const markActionProcessed = useCallback((actionId) => {
    if (!actionId) return;
    const set = processedActionIdsRef.current;
    set.add(actionId);
    if (set.size > 60) {
      const oldest = set.values().next().value;
      set.delete(oldest);
    }
  }, []);

  const handleChangeSoundVolume = useCallback((vol) => {
    const res = setSoundVolume(vol);
    setSoundVolumeState(res.volume);
    setSoundEnabledState(res.enabled);
  }, []);

  const applyServerBuildInfo = useCallback((info, manualCheck = false) => {
    if (!info?.buildId) return;
    const clientIsDev = !CLIENT_BUILD_INFO.buildId || CLIENT_BUILD_INFO.buildId.startsWith('dev');
    const serverIsDev = info.buildId.startsWith('dev');
    if (clientIsDev || serverIsDev) {
      if (manualCheck) {
        setToast({
          id: Date.now(),
          text: `แพชปัจจุบัน (#${CLIENT_BUILD_INFO.commit}) เป็นโหมดทดสอบแล้ว`,
          accent: '#2A9D8F'
        });
      }
      return;
    }
    if (info.buildId !== CLIENT_BUILD_INFO.buildId) {
      setAvailableUpdate(info);
      if (manualCheck) {
        setToast({
          id: Date.now(),
          text: `✨ พบแพชใหม่ (#${info.commit}) พร้อมรีเฟรชแล้ว!`,
          accent: '#D97706'
        });
      }
    } else if (manualCheck) {
      setToast({
        id: Date.now(),
        text: `✓ หน้าเว็บเป็นแพชล่าสุดแล้ว (#${CLIENT_BUILD_INFO.commit})`,
        accent: '#2A9D8F'
      });
    }
  }, []);

  const checkLatestVersion = useCallback(
    async (manual = false) => {
      if (manual) setCheckingUpdate(true);
      try {
        const res = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const info = await res.json();
        applyServerBuildInfo(info, manual);
      } catch {
        if (manual) {
          setToast({
            id: Date.now(),
            text: 'ไม่สามารถเช็กแพชจากเซิร์ฟเวอร์ได้ในขณะนี้',
            accent: '#C95B49'
          });
        }
      } finally {
        if (manual) setCheckingUpdate(false);
      }
    },
    [applyServerBuildInfo]
  );

  const handleReloadForUpdate = useCallback(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('_patch', availableUpdate?.buildId || String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  }, [availableUpdate?.buildId]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_patch')) {
        url.searchParams.delete('_patch');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {}

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        checkLatestVersion(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    const interval = setInterval(() => checkLatestVersion(false), 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(interval);
    };
  }, [checkLatestVersion]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('perf-lite-mode', liteMode);
    safeStorageSet(PERF_LITE_STORAGE_KEY, String(liteMode));
  }, [liteMode]);

  const handleToggleVfx = useCallback(() => {
    playCeramicTap();
    setVfxEnabled((v) => !v);
  }, []);

  const handleToggleLiteMode = useCallback(() => {
    playCeramicTap();
    setLiteMode((v) => !v);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabledState((prev) => setSoundEnabled(!prev));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!newlyDrawnCardId) return;
    const t = setTimeout(() => setNewlyDrawnCardId(null), 1250);
    return () => clearTimeout(t);
  }, [newlyDrawnCardId]);

  useEffect(() => {
    if (!rainbowBurnInfo) return;
    const t = setTimeout(() => setRainbowBurnInfo(null), 4800);
    return () => clearTimeout(t);
  }, [rainbowBurnInfo]);

  useEffect(() => {
    if (!berryStormBannerInfo) return;
    const delayMs = berryStormBannerInfo.revealed ? 4400 : 9800;
    const t = setTimeout(() => setBerryStormBannerInfo(null), delayMs);
    return () => clearTimeout(t);
  }, [berryStormBannerInfo]);

  useEffect(() => {
    if (!fairyForesightInfo) return;
    const t = setTimeout(() => setFairyForesightInfo(null), 6000);
    return () => clearTimeout(t);
  }, [fairyForesightInfo]);

  useEffect(() => {
    if (!snapshot) return;
    if (snapshot.status !== 'playing') {
      setPrivateFairyPick(null);
      clearFairyPicking();
      return;
    }
    if (!snapshot.activeFairyPick) {
      setPrivateFairyPick((curr) => {
        if (!curr) return null;
        return Date.now() - (curr._receivedAt || 0) > 1400 ? null : curr;
      });
      clearFairyPicking();
    }
  }, [snapshot, snapshot?.activeFairyPick, snapshot?.status, clearFairyPicking]);

  useEffect(() => {
    if (!witchBannerInfo) return;
    const t = setTimeout(() => setWitchBannerInfo(null), 3950);
    return () => clearTimeout(t);
  }, [witchBannerInfo]);

  useEffect(() => {
    if (!blackCatBannerInfo) return undefined;
    const t = setTimeout(() => setBlackCatBannerInfo(null), 3400);
    return () => clearTimeout(t);
  }, [blackCatBannerInfo]);

  useEffect(() => {
    if (!fairyBannerInfo) return undefined;
    const t = setTimeout(() => setFairyBannerInfo(null), 3600);
    return () => clearTimeout(t);
  }, [fairyBannerInfo]);

  useEffect(() => {
    if (!foxBannerInfo) return undefined;
    const t = setTimeout(() => setFoxBannerInfo(null), 3200);
    return () => clearTimeout(t);
  }, [foxBannerInfo]);

  useEffect(() => {
    if (!runeEventBannerInfo) return undefined;
    const t = setTimeout(() => setRuneEventBannerInfo(null), 3600);
    return () => clearTimeout(t);
  }, [runeEventBannerInfo]);

  useEffect(() => {
    if (!snapshot?.duel) {
      setPrivateSwapInfo(null);
    }
  }, [snapshot?.duel]);

  useEffect(() => {
    if (snapshot?.status === 'starting' && snapshot?.countdownSec) {
      if (lastCountdownSecRef.current !== snapshot.countdownSec) {
        lastCountdownSecRef.current = snapshot.countdownSec;
        playCountdownTick(snapshot.countdownSec);
      }
    } else {
      lastCountdownSecRef.current = null;
    }
  }, [snapshot?.status, snapshot?.countdownSec]);

  useEffect(() => {
    const duel = snapshot?.duel;

    if (duel) {
      // จังหวะที่ 1: ชาร์จพลังรวบรวมอนูเวทที่ปลายคทา
      if (duel.phase === 'charging' && lastDuelIdRef.current !== duel.id) {
        lastDuelIdRef.current = duel.id;
        playDuelCharge();
      }

      // จังหวะที่ 2: ยิงลำแสงพุ่งออกจากปลายคทาแล้วชนกันกลางโต๊ะ
      if (
        (duel.phase === 'choosing' || duel.phase === 'round_reveal') &&
        lastDuelFireIdRef.current !== duel.id
      ) {
        lastDuelFireIdRef.current = duel.id;
        lastDuelIdRef.current = duel.id;
        playDuelStart();
        if (beamLoopDelayRef.current) clearTimeout(beamLoopDelayRef.current);
        beamLoopDelayRef.current = setTimeout(() => {
          beamLoopDelayRef.current = null;
          startDuelBeamLoop(duel.beamBalance || 0);
        }, 250);
      }

      if (duel.phase === 'round_reveal' && duel.lastReveal) {
        const revealKey = `${duel.id}_r${duel.lastReveal.round}`;
        if (lastDuelRevealKeyRef.current !== revealKey) {
          lastDuelRevealKeyRef.current = revealKey;
          playBeamClash(duel.lastReveal.outcome);
        }
      }

      if (duel.phase === 'finished' && duel.challengerFailed) {
        if (lastShieldDeflectIdRef.current !== duel.id) {
          lastShieldDeflectIdRef.current = duel.id;
          playShieldDeflect();
        }
      }
    } else {
      lastDuelIdRef.current = null;
      lastDuelFireIdRef.current = null;
    }

    if (duel && duel.phase === 'charging') {
      if (beamLoopDelayRef.current) {
        clearTimeout(beamLoopDelayRef.current);
        beamLoopDelayRef.current = null;
      }
      stopDuelBeamLoop();
      vfxRef.current?.setDuelBeamState({
        duelId: duel.id,
        mode: 'charging',
        challengerSeatIndex: duel.challenger.seatIndex,
        defenderSeatIndex: duel.defender.seatIndex,
        challengerColorA: duel.challenger.theme?.start || '#D98A4E',
        challengerColorB: duel.challenger.theme?.end || '#FEF5D6',
        defenderColorA: duel.defender.theme?.start || '#3B9AB2',
        defenderColorB: duel.defender.theme?.end || '#DCF3F8',
        targetBalance: 0
      });
    } else if (duel && (duel.phase === 'choosing' || duel.phase === 'round_reveal')) {
      updateDuelBeamLoop(duel.beamBalance || 0);
      vfxRef.current?.setDuelBeamState({
        duelId: duel.id,
        mode: 'clashing',
        challengerSeatIndex: duel.challenger.seatIndex,
        defenderSeatIndex: duel.defender.seatIndex,
        challengerColorA: duel.challenger.theme?.start || '#D98A4E',
        challengerColorB: duel.challenger.theme?.end || '#FEF5D6',
        defenderColorA: duel.defender.theme?.start || '#3B9AB2',
        defenderColorB: duel.defender.theme?.end || '#DCF3F8',
        targetBalance: duel.beamBalance || 0
      });
    } else {
      if (beamLoopDelayRef.current) {
        clearTimeout(beamLoopDelayRef.current);
        beamLoopDelayRef.current = null;
      }
      stopDuelBeamLoop();
      vfxRef.current?.setDuelBeamState(null);
    }
  }, [snapshot?.duel]);

  useEffect(() => {
    const socket = io('/', { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      joinedSocketKeyRef.current = null;
      setConnected(true);
    });

    socket.on('disconnect', () => {
      joinedSocketKeyRef.current = null;
      setConnected(false);
      if (beamLoopDelayRef.current) {
        clearTimeout(beamLoopDelayRef.current);
        beamLoopDelayRef.current = null;
      }
      stopDuelBeamLoop();
      vfxRef.current?.setDuelBeamState(null);
      resetAllPendingBusyStates();
    });

    socket.on('table:snapshot', (data) => {
      setSnapshot(data);
      // เริ่มรอบใหม่ (เลขรอบเปลี่ยนหรือกลับล็อบบี้): ล้างรายการ Wild ที่เคยแสดงแฟลชไปแล้ว ไม่ให้สะสมข้ามรอบ
      if (data.status === 'waiting' || data.roundNumber !== lastFlashRoundRef.current) {
        flashedWildIdsRef.current.clear();
        lastFlashRoundRef.current = data.roundNumber;
      }
      if (data.status === 'waiting') {
        clearAllRoomTimers();
        stopDuelBeamLoop();
        vfxRef.current?.setDuelBeamState(null);
        setKnockShowcase(null);
        setRoundResult(null);
        setActiveBurnVisual(null);
        setActiveBerryStorm(null);
        setActiveStormVisual(null);
        setActiveBlackCatWarp(null);
        setBlackCatBannerInfo(null);
        setActiveFairyBg(null);
        setMythicFlash(null);
        setSeatEmotes({});
        setActiveTeaVisual(null);
        setActiveAcidVisual(null);
        setActiveOwlBackdrop(null);
        setFrostShatterBurst(false);
        setRainbowBurnInfo(null);
        setBerryStormBannerInfo(null);
        setWitchBannerInfo(null);
        setFairyBannerInfo(null);
        setFoxBannerInfo(null);
      setRuneEventBannerInfo(null);
        setFairyForesightInfo(null);
        setSecretRuneCardReveal(null);
        setRecentRuneId(null);
        setPeekSession(null);
        setAstralPresence(null);
        setPrivateRuneResult(null);
        setDealRevealCount(null);
        setRuneState({
          bag: [],
          armed: [],
          peekSession: null,
          activePickCardId: null,
          maxSlots: 3
        });
      }
    });

    socket.on('hand:private', (handPayload) => {
      if (handPayload?.lastDrawnCardId) {
        setNewlyDrawnCardId(handPayload.lastDrawnCardId);
        const drawnObj = (handPayload.cards || []).find((c) => c?.id === handPayload.lastDrawnCardId);
        if (
          drawnObj &&
          (drawnObj.type === 'golden_wild' || drawnObj.rank === 'WILD' || drawnObj.suit === 'golden') &&
          !flashedWildIdsRef.current.has(drawnObj.id)
        ) {
          flashedWildIdsRef.current.add(drawnObj.id);
          triggerMythicImpact('#F59E0B', '#FEF08A', '★ เบอร์รี่ทองคำ');
        }
      }
      setPrivateHand(handPayload);
    });

    socket.on('round:finished', (result) => {
      // ล้าง Overlay และ Timer ทั้งหมดเมื่อจบรอบน็อก
      clearBurnVisualTimers();
      clearStormVisualTimers();
      clearRuneVisualTimers();
      clearWitchVisualTimers();
      clearFairyVisualTimers();
      clearBlackCatTimers();
      clearTeaVisualTimers();
      clearAcidVisualTimers();
      clearKnockShowcaseTimer();
      if (fairyBgTimerRef.current) {
        clearTimeout(fairyBgTimerRef.current);
        fairyBgTimerRef.current = null;
      }
      if (myTurnChimeTimerRef.current) {
        clearTimeout(myTurnChimeTimerRef.current);
        myTurnChimeTimerRef.current = null;
      }
      if (owlBackdropTimerRef.current) {
        clearTimeout(owlBackdropTimerRef.current);
        owlBackdropTimerRef.current = null;
      }
      if (frostShatterTimerRef.current) {
        clearTimeout(frostShatterTimerRef.current);
        frostShatterTimerRef.current = null;
      }
      setActiveBurnVisual(null);
      setActiveBerryStorm(null);
      setActiveStormVisual(null);
      setActiveBlackCatWarp(null);
      setBlackCatBannerInfo(null);
      setActiveFairyBg(null);
      setActiveTeaVisual(null);
      setActiveAcidVisual(null);
      setActiveOwlBackdrop(null);
      setFrostShatterBurst(false);
      setPeekSession(null);
      setAstralPresence(null);
      setPrivateRuneResult(null);
      setRainbowBurnInfo(null);
      setBerryStormBannerInfo(null);
      setWitchBannerInfo(null);
      setFairyBannerInfo(null);
      setFoxBannerInfo(null);
      setRuneEventBannerInfo(null);
      playKnockFanfare();
      vfxRef.current?.triggerKnockFireworks?.();
      setKnockShowcase(result);
      knockShowcaseTimerRef.current = setTimeout(() => {
        knockShowcaseTimerRef.current = null;
        setKnockShowcase(null);
        setRoundResult(result);
      }, 1450);
    });

    // อีเวนต์ส่วนตัวแจ้งว่าการ์ดใบไหนในมือเราถูกเผา -> เปิดแอนิเมชันไฟไหม้จริงบนตัวการ์ดนั้นก่อนสลับใบใหม่
    socket.on('rainbow:burn_private', (payload) => {
      clearBurnVisualTimers();

      const cardSel = payload?.replacementCard?.id
        ? `[data-card-id="${payload.replacementCard.id}"]`
        : null;
      latestBurnCardSelectorRef.current = cardSel;

      setBerryStormBannerInfo(null);
      setWitchBannerInfo(null);
      setRainbowBurnInfo({
        id: `rb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ...payload
      });

      if (payload?.burnedCard && payload?.replacementCard) {
        setActiveBurnVisual({
          stage: 'burning',
          burnedCard: payload.burnedCard,
          replacementCard: payload.replacementCard
        });

        // 1.85s: เปลี่ยนจากหน้าการ์ดที่ไหม้เป็นใบใหม่พร้อมแสงวาบพอดีกับจังหวะลำแสงแจกคืน
        const t1 = setTimeout(() => {
          setActiveBurnVisual({
            stage: 'reforming',
            burnedCard: payload.burnedCard,
            replacementCard: payload.replacementCard
          });
        }, 1380);

        // 2.25s: จบฉากเผาการ์ดสมบูรณ์
        const t2 = setTimeout(() => {
          setActiveBurnVisual(null);
        }, 2250);

        burnTimersRef.current = [t1, t2];
      }
    });

    // อีเวนต์สาธารณะเพลิงสีรุ้ง -> เล่นเสียงดัง "ฟุ่ม..!" และยิงเปลวไฟลงพิกัดการ์ดจริง
    socket.on('rainbow:burn', (payload) => {
      playRainbowBurn();
      // หน่วง 1 เฟรมให้ rainbow:burn_private และ DOM อัปเดตพิกัดการ์ดตรงเป๊ะ
      requestAnimationFrame(() => {
        vfxRef.current?.triggerRainbowBurn({
          affectedSeatIndices: payload?.affectedSeatIndices || [],
          mySeatIndex: mySeatIndexRef.current,
          myCardSelector: latestBurnCardSelectorRef.current
        });
      });
    });

    // =========================================================================
    // =========================================================================
    // Socket Listeners อีเวนต์พิเศษ: แม่มดทั้ง 4 เบอร์รี (The 4 Berry Witches)
    // =========================================================================
        // =========================================================================
    // Socket Listeners อีเวนต์พิเศษ: นางฟ้าทั้ง 4 เบอร์รี (The 4 Berry Fairies)
    // =========================================================================
    socket.on('fairy:pick_private', (payload) => {
      if (!payload) return;
      const now = Date.now();
      const rawRem =
        typeof payload.remainingMs === 'number'
          ? payload.remainingMs
          : Math.max(0, (payload.deadlineAt || now + FAIRY_PICK_TIMEOUT_MS) - now);
      // Server ให้เวลาเลือก 5000ms: ถ้าเหลือใกล้เต็ม แปลว่าเพิ่งเกิดใหม่ (ไม่ใช่รีเคนเน็กต์กลางคัน) ให้รอแอนิเมชันนางฟ้าก่อน
      const isFreshTrigger = rawRem >= FAIRY_PICK_TIMEOUT_MS - 600;
      const openDelay = isFreshTrigger ? 850 : 0;

      const applyPick = () => {
        const elapsed = openDelay;
        setPrivateFairyPick({
          ...payload,
          _receivedAt: Date.now(),
          remainingMs: Math.max(1200, rawRem - elapsed)
        });
        clearFairyPicking();
      };

      if (openDelay > 0) {
        const tOpen = setTimeout(applyPick, openDelay);
        fairyTimersRef.current.push(tOpen);
      } else {
        applyPick();
      }
    });

    socket.on('fairy:triggered', (payload) => {
      if (!payload) return;
      playBerryFairyAppear();
      triggerMythicImpact(payload.colorA || '#EC4899', payload.colorB || '#FEF08A');
      setFairyBannerInfo(payload);
      if (fairyBgTimerRef.current) clearTimeout(fairyBgTimerRef.current);
      setActiveFairyBg({
        id: `fairy-bg-${payload.id || Date.now()}`,
        kind: 'fairy',
        suit: payload.suit || 'hearts',
        colorA: payload.colorA,
        colorB: payload.colorB
      });
      fairyBgTimerRef.current = setTimeout(() => {
        fairyBgTimerRef.current = null;
        setActiveFairyBg(null);
      }, 5400);

      if (payload.fairyCardId) {
        const tLand = setTimeout(() => {
          setRecentBanishedFairyId(payload.fairyCardId);
          const tClearLand = setTimeout(() => {
            setRecentBanishedFairyId((curr) => (curr === payload.fairyCardId ? null : curr));
          }, 950);
          fairyTimersRef.current.push(tClearLand);
        }, 2220);
        fairyTimersRef.current.push(tLand);
      }

      requestAnimationFrame(() => {
        vfxRef.current?.triggerBerryFairy({
          suit: payload.suit || 'hearts',
          casterSeatIndex: payload.casterSeatIndex ?? -1,
          mySeatIndex: mySeatIndexRef.current
        });
      });
    });

    socket.on('fairy:resolved_private', (payload) => {
      setPrivateFairyPick(null);
      clearFairyPicking();
      playBerryFairyPick();
      if (payload?.foresightTopCard) {
        setFairyForesightInfo(payload);
      }
    });

    socket.on('fairy:resolved', () => {
      clearFairyPicking();
      if (fairyBgTimerRef.current) {
        clearTimeout(fairyBgTimerRef.current);
        fairyBgTimerRef.current = null;
      }
      setActiveFairyBg(null);
    });

    // =========================================================================
    // Socket Listeners อีเวนต์พิเศษ: การ์ดแมวดำตามติด (The Haunting Black Cat)
    // =========================================================================
    socket.on('blackcat:drawn', (payload) => {
      if (!payload) return;
      playBlackCatAppear();
      triggerMythicImpact('#7C3AED', '#FDE047');
      setBlackCatBannerInfo(payload);

      const priv =
        latestBlackCatPrivateRef.current?.id === payload.id
          ? latestBlackCatPrivateRef.current
          : null;

      requestAnimationFrame(() => {
        vfxRef.current?.triggerBlackCat({
          phase: 'drawn',
          actorSeatIndex: payload.actorSeatIndex ?? -1,
          mySeatIndex: mySeatIndexRef.current,
          warpedCardId: priv?.draggedCard?.id || null
        });
      });
    });

    socket.on('blackcat:drawn_private', (payload) => {
      if (!payload) return;
      latestBlackCatPrivateRef.current = payload;
      clearBlackCatTimers();

      const warpedCardId = payload.draggedCard?.id || null;
      const catCardId = payload.catCardId || null;

      setActiveBlackCatWarp({
        id: payload.id || 'bc-draw-' + Date.now(),
        phase: 'drawn',
        warpedCardId,
        catCardId
      });

      const tBurstSound = setTimeout(() => {
        playBlackCatWarpBurst();
      }, 420);
      const tClear = setTimeout(() => {
        setActiveBlackCatWarp(null);
      }, 2050);
      blackCatTimersRef.current.push(tBurstSound, tClear);
    });

    socket.on('blackcat:discarded', (payload) => {
      if (!payload) return;
      playBlackCatEscape();
      setBlackCatBannerInfo(payload);

      const priv =
        latestBlackCatPrivateRef.current?.id === payload.id
          ? latestBlackCatPrivateRef.current
          : null;

      requestAnimationFrame(() => {
        vfxRef.current?.triggerBlackCat({
          phase: 'discarded',
          actorSeatIndex: payload.actorSeatIndex ?? -1,
          mySeatIndex: mySeatIndexRef.current,
          swapSource: payload.swapSource || 'discard',
          warpedCardId: priv?.receivedCard?.id || null
        });
      });
    });

    socket.on('blackcat:discarded_private', (payload) => {
      if (!payload) return;
      latestBlackCatPrivateRef.current = payload;
      clearBlackCatTimers();

      const warpedCardId = payload.receivedCard?.id || null;
      if (warpedCardId) {
        setActiveBlackCatWarp({
          id: payload.id || 'bc-disc-' + Date.now(),
          phase: 'discarded',
          warpedCardId,
          catCardId: null
        });

        const tBurstSound = setTimeout(() => {
          playBlackCatWarpBurst();
        }, 400);
        const tClear = setTimeout(() => {
          setActiveBlackCatWarp(null);
        }, 2050);
        blackCatTimersRef.current.push(tBurstSound, tClear);
      }
    });

    // เริ่มแอนิเมชันการ์ดในมือผู้ถูกสาป (ใช้ร่วมกันทั้ง witch:triggered และ witch:triggered_private กัน race)
    const startWitchCardVisual = (pub, cardIds, oldCardByNewId) => {
      witchVisualStartedIdRef.current = pub.id;
      setActiveWitchVisual({
        id: pub.id,
        suit: pub.suit || 'hearts',
        colorA: pub.colorA || '#A855F7',
        colorB: pub.colorB || '#FEF08A',
        phase: 'glimmer',
        cardIds,
        oldCardByNewId
      });

      const tFlip = setTimeout(() => {
        setActiveWitchVisual((curr) =>
          curr && curr.id === pub.id ? { ...curr, phase: 'flip' } : curr
        );
      }, 1000);

      const tBurst = setTimeout(() => {
        setActiveWitchVisual((curr) =>
          curr && curr.id === pub.id ? { ...curr, phase: 'burst' } : curr
        );
      }, 2200);

      const tDone = setTimeout(() => {
        setActiveWitchVisual((curr) => (curr && curr.id === pub.id ? null : curr));
      }, 3820);

      witchTimersRef.current.push(tFlip, tBurst, tDone);
    };

    socket.on('witch:triggered_private', (payload) => {
      if (!payload) return;
      latestWitchPrivateRef.current = payload;

      const newCards = Array.isArray(payload.newCards) ? payload.newCards : [];
      const oldCards = Array.isArray(payload.oldCards) ? payload.oldCards : [];
      const cardIds = newCards.map((c) => c?.id).filter(Boolean);
      const oldCardByNewId = {};
      newCards.forEach((nc, idx) => {
        if (nc?.id && oldCards[idx]) oldCardByNewId[nc.id] = oldCards[idx];
      });

      setActiveWitchVisual((curr) => {
        if (curr && curr.id === payload.id) {
          return { ...curr, cardIds, oldCardByNewId };
        }
        return curr;
      });

      // กัน race: ถ้า witch:triggered (สาธารณะ) มาถึงก่อนและยังไม่ได้เริ่มแอนิเมชันการ์ด ให้เริ่มตอนข้อมูลลับมาถึง
      const pub = latestWitchPublicRef.current;
      if (
        cardIds.length > 0 &&
        pub?.id === payload.id &&
        witchVisualStartedIdRef.current !== payload.id
      ) {
        startWitchCardVisual(pub, cardIds, oldCardByNewId);
      }
    });

    socket.on('witch:triggered', (payload) => {
      if (!payload) return;
      clearWitchVisualTimers();
      latestWitchPublicRef.current = payload;
      witchVisualStartedIdRef.current = null;
      playBerryWitchAppear();
      triggerMythicImpact(payload.colorA || '#A855F7', payload.colorB || '#FEF08A');

      const priv =
        latestWitchPrivateRef.current?.id === payload.id
          ? latestWitchPrivateRef.current
          : null;
      const newCards = Array.isArray(priv?.newCards) ? priv.newCards : [];
      const oldCards = Array.isArray(priv?.oldCards) ? priv.oldCards : [];
      const cardIds = newCards.map((c) => c?.id).filter(Boolean);
      const oldCardByNewId = {};
      newCards.forEach((nc, idx) => {
        if (nc?.id && oldCards[idx]) oldCardByNewId[nc.id] = oldCards[idx];
      });

      const count = Math.max(
        1,
        Number(payload.transformedCount) || cardIds.length || 3
      );

      // ป้าย Liquid Glass แสดงเฉพาะชื่อแม่มด (ไม่เฉลยรายละเอียดการ์ด) นาน 3.9 วิ
      setWitchBannerInfo({
        id: payload.id,
        suit: payload.suit || 'hearts',
        witchName: payload.witchName,
        fruitName: payload.fruitName
      });

      // ลำดับแอนิเมชันการ์ดในมือสำหรับผู้ที่ถูกสาป: 0-1.0s เรืองแสง -> 1.0-2.2s พลิก 3D -> 2.2-3.8s ระเบิดปุ้มซ้ายไปขวา
      if (cardIds.length > 0) {
        startWitchCardVisual(payload, cardIds, oldCardByNewId);
      }

      // เสียง "ปุ้ม!" ไล่ซ้ายไปขวาให้ทุกคนได้ยินพร้อมกันในช่วง 2.2 - 3.0 วิ
      const staggerMs = count > 1 ? Math.min(200, Math.floor(720 / (count - 1))) : 0;
      for (let i = 0; i < count; i += 1) {
        const tPop = setTimeout(() => {
          playWitchCardPop(i);
        }, 2200 + i * staggerMs);
        witchTimersRef.current.push(tPop);
      }

      // ยิง Canvas VFX แม่มดขี่ไม้กวาด 3.8 วิ
      requestAnimationFrame(() => {
        vfxRef.current?.triggerBerryWitch({
          suit: payload.suit || 'hearts',
          casterSeatIndex: payload.casterSeatIndex ?? -1,
          mySeatIndex: mySeatIndexRef.current,
          transformedCount: count,
          transformedCardIds: cardIds
        });
      });
    });
    // Socket Listeners ระบบรูนอักขระ (ลับเฉพาะเจ้าของ + VFX สาธารณะ)
    // =========================================================================
    socket.on('rune:private_state', (payload) => {
      if (!payload) return;
      setRuneState({
        bag: payload.bag || [],
        armed: payload.armed || [],
        peekSession: payload.peekSession || null,
        activePickCardId: payload.activePickCardId || null,
        maxSlots: payload.maxSlots || 3
      });

      if (payload.peekSession && !dismissedPeekIdsRef.current.has(payload.peekSession.id)) {
        setPeekSession((prev) =>
          prev?.id === payload.peekSession.id && prev?.stage === payload.peekSession.stage
            ? prev
            : payload.peekSession
        );
      } else if (!payload.peekSession) {
        // ไม่สั่ง setAstralPresence(null) ที่นี่: พื้นหลังดวงตาพิศวงเป็นของทุกคนบนโต๊ะ ให้บินหมดเวลาเอง
        // (rune:private_state ถูกส่งหาเจ้าของบ่อย ไม่ได้หมายความว่าการส่องของทุกคนจบ)
        setPeekSession(null);
      }
    });

    // แอบได้รับรูนลับแนบมากับการจั่วการ์ด (เห็นและได้ยินเฉพาะคนจั่ว)
    socket.on('rune:secret_attached', (payload) => {
      if (!payload?.cardId || !payload?.rune) return;
      playRuneSecretChime();
      const isEpicSecretRune = ['black_hole', 'mischief_tea', 'news_owl'].includes(payload.rune.type);
      if (isEpicSecretRune) {
        triggerMythicImpact(payload.rune.colorA || '#8B5CF6', payload.rune.colorB || '#FDE68A', payload.rune.name || '');
      }
      setSecretRuneCardReveal(payload);
      setRecentRuneId(payload.rune.id);

      showToast(
        `✨ แอบได้รับรูนลับ [${payload.rune.icon} ${payload.rune.name}] เก็บลงกระเป๋าแล้ว!`,
        payload.rune.colorA || '#6C3CE9'
      );

      const tMorph = setTimeout(() => {
        setSecretRuneCardReveal((curr) =>
          curr?.rune?.id === payload.rune.id ? null : curr
        );
      }, 1850);

      const tPop = setTimeout(() => {
        setRecentRuneId((curr) => (curr === payload.rune.id ? null : curr));
      }, 1250);

      runeTimersRef.current.push(tMorph, tPop);
    });

    // พื้นหลังดวงตาพิศวงแบบไม่ระบุตัวตนสำหรับทุกคนบนโต๊ะ (ไม่รู้ว่าใครส่องหรือใครกำลังโดนดู)
    socket.on('rune:astral_presence', (payload) => {
      if (!payload) return;
      const pid = payload.id || `ap_${Date.now()}`;
      const durationMs = Math.max(3000, Number(payload.durationMs) || 6000);
      setAstralPresence({
        id: pid,
        intensity: payload.intensity || 'watching'
      });

      const tAp = setTimeout(() => {
        setAstralPresence((curr) => (curr?.id === pid ? null : curr));
      }, durationMs);
      runeTimersRef.current.push(tAp);
    });
    // เปิดมิติพิศวงเนตรคริสตัลส่องมือ (ลับ 100% ไม่พักจั่ว ไม่มีใครรู้ว่าใครโดนส่อง)
    socket.on('rune:peek_session', (session) => {
      if (!session) {
        setPeekSession(null);
        setAstralPresence(null);
        return;
      }
      dismissedPeekIdsRef.current.delete(session.id);
      if (session.stage === 'choosing_target') {
        playAstralPeekOpen();
      } else if (session.stage === 'peeking') {
        playAstralPeekReveal();
      }
      setPeekSession(session);
    });

    // แจ้งผลส่วนตัวการ์ดที่ส่งออก -> การ์ดใหม่ที่ได้รับจากวงเวียนสลับการ์ด / หลุมดำ
    socket.on('rune:event_private', (payload) => {
      if (!payload) return;
      latestRuneEventPrivateRef.current = payload;
      setPrivateRuneResult(payload);

      const tRes = setTimeout(() => {
        setPrivateRuneResult((curr) => (curr?.id === payload.id ? null : curr));
      }, payload.type === 'black_hole' ? 5600 : 2400);
      runeTimersRef.current.push(tRes);
    });

    // ยิง Canvas VFX วงเวียนสลับการ์ด (ทอง-มรกต) หรือ หลุมดำดูดการ์ด (ม่วงดำ) กลางโต๊ะ
    socket.on('rune:fx', (fx) => {
      if (!fx || !fx.type) return;
      playNewRuneFxSound(fx.type);
      if (fx.type === 'frost_seal_shatter') {
        if (frostShatterTimerRef.current) clearTimeout(frostShatterTimerRef.current);
        setFrostShatterBurst(true);
        frostShatterTimerRef.current = setTimeout(() => {
          frostShatterTimerRef.current = null;
          setFrostShatterBurst(false);
        }, 680);
      }
      if (fx.type === 'inferno_chili_trigger' && typeof fx.seatIndex === 'number') {
        showSeatEmote(fx.seatIndex, { emoji: '🥵', label: 'เผ็ด!', reaction: 'panic' });
      }
      if (fx.type === 'acidic_brew_trigger' && typeof fx.seatIndex === 'number') {
        showSeatEmote(fx.seatIndex, { emoji: '🧪', label: 'กรดกัด!', reaction: 'panic' });
      }
      if (fx.type === 'phantom_bloom_trigger' && typeof fx.seatIndex === 'number') {
        showSeatEmote(fx.seatIndex, { emoji: '😵', label: 'มึนหัว!', reaction: 'panic' });
      }
      if (fx.type === 'spore_veil_place') {
        const cPos = getAnchorCenter(`[data-seat-index="${fx.casterSeatIndex}"]`, window.innerWidth * 0.5, window.innerHeight * 0.45);
        const dPos = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.62, window.innerHeight * 0.44);
        vfxRef.current?.triggerMagicProjectileBurst?.({
          subKind: 'beam',
          fromX: cPos.x,
          fromY: cPos.y,
          toX: dPos.x,
          toY: dPos.y,
          targetSelector: '[data-vfx-anchor="discard"]',
          colorA: '#9333EA',
          colorB: '#F5D0FE'
        });
        if (typeof fx.casterSeatIndex === 'number' && Math.random() < 0.7) {
          showSeatEmote(fx.casterSeatIndex, { emoji: '🍄', label: 'พรางตา!', reaction: 'happy' });
        }
      }
      if (fx.type === 'frost_seal_place') {
        const cPos = getAnchorCenter(`[data-seat-index="${fx.casterSeatIndex}"]`, window.innerWidth * 0.5, window.innerHeight * 0.45);
        const dPos = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.62, window.innerHeight * 0.44);
        vfxRef.current?.triggerMagicProjectileBurst?.({
          subKind: 'beam',
          fromX: cPos.x,
          fromY: cPos.y,
          toX: dPos.x,
          toY: dPos.y,
          targetSelector: '[data-vfx-anchor="discard"]',
          colorA: '#0284C7',
          colorB: '#E0F2FE'
        });
        if (typeof fx.casterSeatIndex === 'number' && Math.random() < 0.7) {
          showSeatEmote(fx.casterSeatIndex, { emoji: '❄️', label: 'แช่แข็ง!', reaction: 'happy' });
        }
      }
      if (fx.type === 'chrono_sandglass_cast') {
        vfxRef.current?.triggerMagicProjectileBurst?.({
          subKind: 'chrono_vortex',
          fromX: window.innerWidth * 0.5,
          fromY: window.innerHeight * 0.44,
          toX: window.innerWidth * 0.5,
          toY: window.innerHeight * 0.44,
          colorA: '#F59E0B',
          colorB: '#FEF08A',
          direction: fx.direction || -1
        });
        if (typeof fx.casterSeatIndex === 'number') {
          showSeatEmote(fx.casterSeatIndex, { emoji: '⏳', label: 'ย้อนกระแส!', reaction: 'happy' });
        }
      }

      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.46;
      const deckPos = getAnchorCenter('[data-vfx-anchor="deck"]', cx - 64, cy);
      const discPos = getAnchorCenter('[data-vfx-anchor="discard"]', cx + 64, cy - 16);
      const seatPos = (seatIdx) => {
        if (seatIdx === undefined || seatIdx === null) return { x: cx, y: cy };
        return getAnchorCenter(`[data-seat-index="${seatIdx}"]`, cx, cy);
      };

      let from = { x: cx, y: cy };
      let to = { x: cx, y: cy };

      if (fx.type === 'sticky_honey_place') {
        from = seatPos(fx.casterSeatIndex);
        to = deckPos;
      } else if (fx.type === 'sticky_honey_trigger') {
        from = deckPos;
        to = seatPos(fx.seatIndex);
      } else if (fx.type === 'sticky_honey_cluster_discard') {
        from = seatPos(fx.seatIndex);
        to = discPos;
      } else if (fx.type === 'acidic_brew_place') {
        from = seatPos(fx.casterSeatIndex);
        to = fx.pile === 'discard' ? discPos : deckPos;
      } else if (fx.type === 'acidic_brew_trigger') {
        from = fx.pile === 'discard' ? discPos : deckPos;
        to = seatPos(fx.seatIndex);
      } else if (
        fx.type === 'inferno_chili_cast' ||
        fx.type === 'phantom_bloom_cast' ||
        fx.type === 'mischief_tea_cast'
      ) {
        from = seatPos(fx.casterSeatIndex);
        to = seatPos(fx.targetSeatIndex);
      } else if (fx.type === 'news_owl_peek') {
        from = { x: cx, y: window.innerHeight * 0.82 };
        to = seatPos(fx.targetSeatIndex);
      } else {
        from = seatPos(fx.seatIndex);
        to = seatPos(fx.seatIndex);
      }

      if (fx.type === 'news_owl_peek') {
        const owlBgId = fx.id || `owl_bg_${Date.now()}`;
        if (owlBackdropTimerRef.current) clearTimeout(owlBackdropTimerRef.current);
        setActiveOwlBackdrop({ id: owlBgId });
        owlBackdropTimerRef.current = setTimeout(() => {
          owlBackdropTimerRef.current = null;
          setActiveOwlBackdrop((curr) => (curr?.id === owlBgId ? null : curr));
        }, 3800 + (Number(fx.durationMs) || 6000));
      }

      vfxRef.current?.triggerNewRuneFx({
        type: fx.type,
        suit: fx.suit,
        discardedCount: fx.discardedCount || 2,
        targetSeatIndex: fx.targetSeatIndex,
        durationMs: fx.durationMs || 6000,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y
      });
    });

    // 🍵 แอนิเมชันชาเขียวเฉพาะมือเหยื่อ: เขียว -> เด้งหายซ้ายไปขวา -> เด้งกลับประกายเขียว -> คืนสภาพปกติ
    socket.on('rune:tea_private', (payload) => {
      if (!payload) return;
      clearTeaVisualTimers();
      const tid = payload.id || `tea_${Date.now()}`;
      setActiveTeaVisual({
        id: tid,
        stage: 'turning_green',
        oldCards: payload.oldCards || [],
        newCards: payload.newCards || []
      });
      const t1 = setTimeout(() => {
        setActiveTeaVisual((curr) => (curr?.id === tid ? { ...curr, stage: 'bouncing_out' } : curr));
      }, 750);
      const t2 = setTimeout(() => {
        setActiveTeaVisual((curr) => (curr?.id === tid ? { ...curr, stage: 'returning_green' } : curr));
      }, 2050);
      const t3 = setTimeout(() => {
        setActiveTeaVisual((curr) => (curr?.id === tid ? { ...curr, stage: 'reverting' } : curr));
      }, 3400);
      const t4 = setTimeout(() => {
        setActiveTeaVisual((curr) => (curr?.id === tid ? null : curr));
      }, 4350);
      teaTimersRef.current = [t1, t2, t3, t4];
    });

    // 🧪 แอนิเมชันน้ำยากรดเฉพาะมือเหยื่อ: น้ำยาเขียวราดหน้าการ์ดใบนั้น -> ย้วยละลายหายลงไป
    socket.on('rune:acid_private', (payload) => {
      if (!payload?.dissolvedCard) return;
      clearAcidVisualTimers();
      const aid = payload.id || `acid_${Date.now()}`;
      setActiveAcidVisual({
        id: aid,
        stage: 'pouring',
        dissolvedCard: payload.dissolvedCard,
        dissolvedIndex: payload.dissolvedIndex ?? 0
      });
      const t1 = setTimeout(() => {
        setActiveAcidVisual((curr) => (curr?.id === aid ? { ...curr, stage: 'melting' } : curr));
      }, 1150);
      const t2 = setTimeout(() => {
        setActiveAcidVisual((curr) => (curr?.id === aid ? null : curr));
      }, 2700);
      acidTimersRef.current = [t1, t2];
    });

    socket.on('rune:vfx', (payload) => {
      if (!payload) return;
      const priv = latestRuneEventPrivateRef.current;
      const myReceivedCardId =
        priv && priv.id === payload.id ? priv.receivedCard?.id || null : null;

      if (payload.type === 'carousel') {
        playRuneCarousel();
        requestAnimationFrame(() => {
          vfxRef.current?.triggerRuneCarousel({
            direction: payload.direction || 'cw',
            transfers: payload.transfers || [],
            mySeatIndex: mySeatIndexRef.current,
            myReceivedCardId
          });
        });
      } else if (payload.type === 'black_hole') {
        playRuneBlackHole();
        requestAnimationFrame(() => {
          vfxRef.current?.triggerRuneBlackHole({
            seatIndices: payload.seatIndices || [],
            mySeatIndex: mySeatIndexRef.current,
            myReceivedCardId
          });
        });
      }
    });
    // อีเวนต์ส่วนตัวแจ้งการ์ดเบอร์รี่เดิม -> ใหม่ของมือเรา (ล็อกไว้ตลอด 5 วิ แล้วค่อยสลับเปิดเฉลยตอนพายุจบ)
    socket.on('berry:storm_private', (payload) => {
      clearStormVisualTimers();
      latestStormPrivateRef.current = payload;

      const stormId = payload?.id || `bs_${Date.now()}`;
      const oldCardByNewId = {};
      const oldList = payload?.oldCards || [];
      const newList = payload?.newCards || [];
      for (let i = 0; i < newList.length; i += 1) {
        if (newList[i]?.id && oldList[i]) {
          oldCardByNewId[newList[i].id] = oldList[i];
        }
      }

      // แสดงป้ายสถานะพายุกำลังโหมกระหน่ำก่อน (ยังไม่เฉลยการ์ดใหม่จนกว่าพายุ 5 วิจะจบ)
      setRainbowBurnInfo(null);
      setBerryStormBannerInfo({
        ...payload,
        id: stormId,
        revealed: false
      });

      if (newList.length > 0) {
        setActiveStormVisual({
          id: stormId,
          suit: payload?.suit || 'hearts',
          stage: 'lifting',
          oldCardByNewId
        });

        // 0.36s: การ์ดลอยออกจากมือเข้าสู่พายุทอนาโด (แสดงช่องกรอบแสงประที่มือ)
        const t1 = setTimeout(() => {
          setActiveStormVisual((curr) => (curr ? { ...curr, stage: 'orbiting' } : null));
        }, 360);

        // 4.82s: พายุสงบ อนูเวทพุ่งลงมือ -> ประกอบตัวเป็นการ์ดใบใหม่พร้อมเปิดเฉลยบนป้าย!
        const t2 = setTimeout(() => {
          setActiveStormVisual((curr) => (curr ? { ...curr, stage: 'reforming' } : null));
          setRainbowBurnInfo(null);
      setBerryStormBannerInfo((curr) =>
            curr && curr.id === stormId ? { ...curr, revealed: true } : curr
          );
        }, 4820);

        // 5.60s: ปิดแอนิเมชันประกอบการ์ดในมือสมบูรณ์
        const t3 = setTimeout(() => {
          setActiveStormVisual(null);
        }, 5600);

        stormTimersRef.current.push(t1, t2, t3);
      }
    });

    // อีเวนต์สาธารณะพายุทอนาโดเบอร์รี่ทั้งโต๊ะ (5 วินาทีเต็ม: ท้องฟ้าหม่น + อ้อมหลังผู้เล่น -> รวมเหนือโต๊ะ -> คืนมือ)
    socket.on('berry:storm', (payload) => {
      playBerryStorm();
      const stormObj = {
        id: payload?.id || `bs_${Date.now()}`,
        suit: payload?.suit || 'hearts',
        fruitName: payload?.fruitName || 'เบอร์รี่',
        triggeredByName: payload?.triggeredByName || '',
        triggeredByAvatar: payload?.triggeredByAvatar || '🌪️',
        discardScrambledCount: payload?.discardScrambledCount || 0,
        totalCardsScrambled: payload?.totalCardsScrambled || 0,
        participants: payload?.participants || []
      };

      setActiveBerryStorm(stormObj);
      const tFloor = setTimeout(() => {
        setActiveBerryStorm((curr) => (curr?.id === stormObj.id ? null : curr));
      }, 5150);
      stormTimersRef.current.push(tFloor);

      const priv = latestStormPrivateRef.current;
      const isMatchingPriv = Boolean(priv && priv.id === stormObj.id);
      const myNewCardIds = isMatchingPriv
        ? (priv.newCards || []).map((c) => c.id)
        : [];

      // สำหรับคนที่ไม่มีการ์ดเบอร์รี่ชนิดนี้ในมือ ให้แสดงป้ายพายุกำลังโหมกระหน่ำแล้วค่อยเปลี่ยนเป็นสงบตอน 4.82 วิ
      if (!isMatchingPriv) {
        setRainbowBurnInfo(null);
      setBerryStormBannerInfo({ ...stormObj, revealed: false });
        const tRev = setTimeout(() => {
          setRainbowBurnInfo(null);
      setBerryStormBannerInfo((curr) =>
            curr && curr.id === stormObj.id ? { ...curr, revealed: true } : curr
          );
        }, 4820);
        stormTimersRef.current.push(tRev);
      }

      requestAnimationFrame(() => {
        vfxRef.current?.triggerBerryStorm({
          suit: stormObj.suit,
          participants: stormObj.participants,
          discardCount: stormObj.discardScrambledCount,
          mySeatIndex: mySeatIndexRef.current,
          myNewCardIds
        });
      });
    });

    socket.on('duel:explosion', (payload) => {
      vfxRef.current?.triggerDuelExplosion(payload);
      playDuelExplosion();
    });

    socket.on('duel:swap_arc', (payload) => {
      vfxRef.current?.triggerDuelExplosion(payload);
      playCardSwap();
      if (typeof payload?.winnerSeatIndex === 'number') {
        showSeatEmote(payload.winnerSeatIndex, { emoji: '😎', label: 'ชนะดวล!', reaction: 'happy' });
      }
      if (typeof payload?.loserSeatIndex === 'number') {
        showSeatEmote(payload.loserSeatIndex, { emoji: '😱', label: 'โดนฉก!', reaction: 'panic' });
      }
    });

    socket.on('duel:swap_private', (swapPayload) => {
      setPrivateSwapInfo(swapPayload);
      if (swapPayload?.receivedCard?.id) {
        setNewlyDrawnCardId(swapPayload.receivedCard.id);
      }
    });

    socket.on('server:version', (info) => {
      if (!info?.buildId) return;
      if (
        !CLIENT_BUILD_INFO.buildId.startsWith('dev') &&
        !info.buildId.startsWith('dev') &&
        info.buildId !== CLIENT_BUILD_INFO.buildId
      ) {
        setAvailableUpdate(info);
      }
    });

    socket.on('server:online_count', ({ onlineCount }) => {
      setSnapshot((prev) => (prev ? { ...prev, onlineCount } : prev));
    });

    socket.on('player:theme_updated', ({ player: updated }) => {
      setPlayer((curr) => (curr && curr.playerId === updated.playerId ? updated : curr));
    });

    socket.on('player:profile_synced', ({ player: updated }) => {
      setPlayer((curr) => (curr && curr.playerId === updated.playerId ? updated : curr));
    });

    socket.on('fox:claimed_private', (payload) => {
      if (!payload?.takenCard) return;
      const tSuit = SUIT_META[payload.takenCard.suit] || SUIT_META.hearts;
      const gTxt = payload.givenCard ? ` (แลก ${payload.givenCard.rank} คืนให้จิ้งจอก)` : '';
      showToast(`🦊 ได้รับ ${payload.takenCard.rank} ${tSuit.name}!${gTxt}`, '#D97706');
      setNewlyDrawnCardId(payload.takenCard.id);
    });

    socket.on('table:emote', (payload) => {
      if (!payload || typeof payload.seatIndex !== 'number') return;
      showSeatEmote(payload.seatIndex, {
        id: payload.id,
        emoji: payload.emoji || '✨',
        label: payload.label || '',
        reaction: payload.reaction === 'panic' ? 'panic' : 'happy'
      });
    });

    socket.on('toast:announce', ({ text, accent } = {}) => {
      if (text) showToast(text, accent);
    });

    return () => {
      stopDuelBeamLoop();
      vfxRef.current?.setDuelBeamState(null);
      resetAllPendingBusyStates();
      clearAllRoomTimers();
      socket.disconnect();
    };
  }, [
    showToast,
    showSeatEmote,
    triggerMythicImpact,
    resetAllPendingBusyStates,
    clearFairyPicking,
    clearBurnVisualTimers,
    clearStormVisualTimers,
    clearRuneVisualTimers,
    clearWitchVisualTimers,
    clearFairyVisualTimers,
    clearBlackCatTimers,
    clearTeaVisualTimers,
    clearAcidVisualTimers,
    clearKnockShowcaseTimer,
    clearAllRoomTimers
  ]);

  useEffect(() => {
    const restoreSession = async () => {
      const savedId = safeStorageGet(STORAGE_KEY);
      if (!savedId) {
        setAuthReady(true);
        return;
      }

      try {
        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: savedId })
        });
        const data = await res.json();
        if (data.ok && data.player) {
          setPlayer(data.player);
        } else {
          safeStorageRemove(STORAGE_KEY);
        }
      } catch {
        // fallback ให้ล็อกอินใหม่
      } finally {
        setAuthReady(true);
      }
    };

    restoreSession();
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    if (!connected || !socket?.id || !player?.playerId) return;

    const joinKey = `${socket.id}:${player.playerId}`;
    if (joinedSocketKeyRef.current === joinKey) return;
    joinedSocketKeyRef.current = joinKey;

    socket.emit('player:join_table', { playerId: player.playerId }, (res) => {
      if (res?.ok) {
        setPlayer(res.player);
        setMySeatIndex(res.seatIndex);
        if (res.privateHand) setPrivateHand(res.privateHand);
        if (res.spectator) {
          showToast('โต๊ะเต็ม 4 ที่นั่งแล้ว — เข้าสู่โหมดรับชมข้างโต๊ะ');
        } else if (res.waitingNextRound) {
          showToast(`จัดคุณเข้าที่นั่ง #${res.seatIndex + 1} (รอเริ่มรอบถัดไป)`);
        } else {
          showToast(`จัดคุณเข้าที่นั่ง #${res.seatIndex + 1} (กลางล่างหน้าจอของคุณ) เรียบร้อย`);
        }
      }
    });
  }, [connected, player?.playerId, showToast]);

  const mySeat = useMemo(() => {
    if (!player || !snapshot?.seats) return null;
    return snapshot.seats.find((s) => s.occupied && s.playerId === player.playerId) || null;
  }, [player, snapshot]);

  useEffect(() => {
    setMySeatIndex(mySeat ? mySeat.seatIndex : -1);
  }, [mySeat]);

  const prevActiveTurnSeatRef = useRef(null);
  const myTurnChimeTimerRef = useRef(null);

  useEffect(() => {
    if (snapshot?.status !== 'playing') {
      prevActiveTurnSeatRef.current = null;
      if (myTurnChimeTimerRef.current) {
        clearTimeout(myTurnChimeTimerRef.current);
        myTurnChimeTimerRef.current = null;
      }
      return;
    }

    const nextIdx = typeof snapshot?.activeSeatIndex === 'number' ? snapshot.activeSeatIndex : -1;
    if (nextIdx < 0) return;

    const prevIdx = prevActiveTurnSeatRef.current;
    if (prevIdx === nextIdx) return;
    prevActiveTurnSeatRef.current = nextIdx;

    // ยิงลูกแก้วแสงส่งต่อเทิร์นจากที่นั่งก่อนหน้าไปยังที่นั่งคนถัดไป
    if (prevIdx !== null && prevIdx >= 0 && prevIdx !== nextIdx) {
      const from = getAnchorCenter(
        `[data-seat-index="${prevIdx}"]`,
        window.innerWidth * 0.5,
        window.innerHeight * 0.3
      );
      const targetSel = `[data-seat-index="${nextIdx}"]`;
      const to = getAnchorCenter(targetSel, window.innerWidth * 0.5, window.innerHeight * 0.35);
      const nextSeatObj = (snapshot?.seats || []).find((s) => s.seatIndex === nextIdx);
      const cA = nextSeatObj?.theme?.start || '#34D399';
      const cB = nextSeatObj?.theme?.end || '#FEF08A';

      vfxRef.current?.triggerTurnRelayOrb?.({
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        targetSelector: targetSel,
        colorA: cA,
        colorB: cB
      });
    }

    // เสียงแจ้งเตือนกระดิ่งใสๆ เมื่อถึงตาเรา (รอให้แอนิเมชันและเสียงทิ้งไพ่ตาก่อนหน้าเล่นจบก่อน ไม่ซ้อนกัน)
    if (mySeatIndex >= 0 && nextIdx === mySeatIndex) {
      if (myTurnChimeTimerRef.current) clearTimeout(myTurnChimeTimerRef.current);
      const lastActType = snapshot?.lastAction?.type;
      const delayMs =
        prevIdx === null
          ? 940
          : lastActType === 'discard'
            ? 760
            : 440;
      myTurnChimeTimerRef.current = setTimeout(() => {
        myTurnChimeTimerRef.current = null;
        playMyTurnChime();
      }, delayMs);
    }
  }, [snapshot?.status, snapshot?.activeSeatIndex, snapshot?.seats, mySeatIndex]);

  useEffect(() => {
    const mid = snapshot?.activeFoxMarket?.id || null;
    if (mid && lastFoxMarketIdRef.current !== mid) {
      lastFoxMarketIdRef.current = mid;
      playFoxMarketOpen();
      setFoxBannerInfo({ id: mid, at: Date.now() });
    } else if (!mid) {
      lastFoxMarketIdRef.current = null;
      clearFoxClaiming();
    }
  }, [snapshot?.activeFoxMarket?.id, clearFoxClaiming]);

  useEffect(() => {
    const ev = snapshot?.activeRuneEvent || null;
    const eid = ev?.id || null;
    if (eid && lastRuneEventBannerIdRef.current !== eid) {
      lastRuneEventBannerIdRef.current = eid;
      setRuneEventBannerInfo({ id: eid, type: ev.type, name: ev.name });
    } else if (!eid) {
      lastRuneEventBannerIdRef.current = null;
    }
  }, [snapshot?.activeRuneEvent]);

  const handleClaimFoxChest = useCallback(
    (chestIndex) => {
      if (!player?.playerId || !socketRef.current?.connected || foxClaiming) return;
      startFoxClaiming();
      playFoxChestClaim();
      socketRef.current.emit(
        'fox:claim_chest',
        { playerId: player.playerId, chestIndex },
        (ack) => {
          clearFoxClaiming();
          if (ack && !ack.ok && ack.error) {
            showToast(ack.error, '#C95B49');
          }
        }
      );
    },
    [player?.playerId, foxClaiming, startFoxClaiming, clearFoxClaiming, showToast]
  );

  // เสียงลมหวิวเบาๆ เตือนเมื่อกองทิ้งสะสมเบอร์รี่ชนิดเดียวกันครบ 2/3
  useEffect(() => {
    const cnt = snapshot?.berryStreak?.count || 0;
    const st = snapshot?.berryStreak?.suit || null;
    if (snapshot?.status !== 'playing' || cnt < 2 || !st) {
      lastStormWarnKeyRef.current = null;
      return;
    }
    const key = `${snapshot?.roundNumber}-${st}-${cnt}-${snapshot?.discardCount}`;
    if (lastStormWarnKeyRef.current !== key) {
      lastStormWarnKeyRef.current = key;
      playStormWindWarning();
    }
  }, [snapshot?.status, snapshot?.berryStreak?.count, snapshot?.berryStreak?.suit, snapshot?.discardCount, snapshot?.roundNumber]);

  // ลำแสงสีทองพุ่งจากกล่องพ่อค้าจิ้งจอกเข้าที่นั่งคนคว้า + ฟองอีโมตดีใจ
  useEffect(() => {
    const market = snapshot?.activeFoxMarket;
    if (!market?.id) {
      claimedFoxChestsRef.current.clear();
      return;
    }
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.46;
    for (const ch of market.chests || []) {
      if (!ch.claimedByPlayerId) continue;
      const key = `${market.id}-${ch.index}`;
      if (claimedFoxChestsRef.current.has(key)) continue;
      claimedFoxChestsRef.current.add(key);

      if (typeof ch.claimedBySeatIndex === 'number') {
        const targetSel = `[data-seat-index="${ch.claimedBySeatIndex}"]`;
        const toPos = getAnchorCenter(targetSel, cx, cy);
        vfxRef.current?.triggerMagicProjectileBurst?.({
          subKind: 'beam',
          fromX: cx,
          fromY: cy,
          toX: toPos.x,
          toY: toPos.y,
          targetSelector: targetSel,
          colorA: '#F59E0B',
          colorB: '#FEF08A'
        });
        if (ch.claimedByPlayerId !== player?.playerId) {
          playFoxChestClaim();
        }
        showSeatEmote(ch.claimedBySeatIndex, {
          emoji: '🦊',
          label: 'คว้าทัน!',
          reaction: 'happy'
        });
      }
    }
  }, [snapshot?.activeFoxMarket, player?.playerId, showSeatEmote]);

  // รีแอ็กชันตัวละคร/บอทอัตโนมัติเฉพาะเหตุการณ์สาธารณะ (เช่น เก็บกองทิ้ง — สุ่ม 50% ดูเป็นธรรมชาติ)
  useEffect(() => {
    const act = snapshot?.lastAction;
    if (!act?.id || act.id === lastPublicReactActionIdRef.current) return;
    lastPublicReactActionIdRef.current = act.id;
    if (act.type === 'take_discard' && typeof act.seatIndex === 'number') {
      if (Math.random() < 0.5) {
        const picks = [
          { emoji: '😏', label: 'เล็งไว้แล้ว!' },
          { emoji: '✨', label: 'เข้ามือ!' },
          { emoji: '👏', label: 'เก็บสวย!' }
        ];
        const chosen = picks[Math.floor(Math.random() * picks.length)];
        showSeatEmote(act.seatIndex, { ...chosen, reaction: 'happy' });
      }
    }
  }, [snapshot?.lastAction?.id, showSeatEmote]);

  const privateHandRef = useRef(null);
  const snapshotRef = useRef(null);
  const playerRef = useRef(null);
  const actionBusyRef = useRef(false);
  const activeBurnVisualRef = useRef(null);
  const activeStormVisualRef = useRef(null);

  useEffect(() => {
    privateHandRef.current = privateHand;
  }, [privateHand]);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    actionBusyRef.current = actionBusy;
  }, [actionBusy]);

  useEffect(() => {
    activeBurnVisualRef.current = activeBurnVisual;
  }, [activeBurnVisual]);

  useEffect(() => {
    activeStormVisualRef.current = activeStormVisual;
  }, [activeStormVisual]);

  useEffect(() => {
    if (snapshot?.status !== 'playing') {
      clearDealTimers();
      setDealRevealCount(null);
    }
  }, [snapshot?.status, clearDealTimers]);

  useEffect(() => {
    return () => clearDealTimers();
  }, [clearDealTimers]);

  useEffect(() => {
    const action = snapshot?.lastAction;
    const actionKey = action?.id || (action?.at ? `ts_${action.at}` : null);
    if (!actionKey || processedActionIdsRef.current.has(actionKey)) return;

    if (action.type === 'deal') {
      markActionProcessed(actionKey);
      clearDealTimers();
      playDealFan();

      const currentMySeatIdx = mySeat ? mySeat.seatIndex : mySeatIndex;
      const playingSeats = (snapshot?.seats || [])
        .filter((s) => s.occupied && !s.waitingNextRound)
        .sort((a, b) => a.seatIndex - b.seatIndex);

      if (playingSeats.length > 0) {
        const startPos = Math.max(
          0,
          playingSeats.findIndex((s) => s.seatIndex === snapshot?.activeSeatIndex)
        );
        const orderedSeats = [
          ...playingSeats.slice(startPos),
          ...playingSeats.slice(0, startPos)
        ];

        const dealQueue = [];
        const maxCards = Math.max(5, ...orderedSeats.map((s) => s.cardCount || 5));
        for (let roundIdx = 0; roundIdx < maxCards; roundIdx += 1) {
          for (const s of orderedSeats) {
            const targetCount = s.cardCount || (s.seatIndex === snapshot?.activeSeatIndex ? 6 : 5);
            if (roundIdx < targetCount) {
              dealQueue.push({ seat: s, cardIdx: roundIdx, totalForSeat: targetCount });
            }
          }
        }

        const iAmPlaying = orderedSeats.some((s) => s.seatIndex === currentMySeatIdx);
        if (iAmPlaying) setDealRevealCount(0);

        const stepMs = dealQueue.length > 14 ? 85 : 105;

        dealQueue.forEach((item, idx) => {
          const tId = setTimeout(() => {
            const from = getAnchorCenter(
              '[data-vfx-anchor="deck"]',
              window.innerWidth * 0.45,
              window.innerHeight * 0.45
            );
            const cA = item.seat.theme?.start || '#D98A4E';
            const cB = item.seat.theme?.end || '#FEF5D6';

            if (item.seat.seatIndex === currentMySeatIdx) {
              const myCardsList = Array.isArray(privateHandRef.current?.cards)
                ? privateHandRef.current.cards
                : [];
              const targetCard = myCardsList[item.cardIdx] || null;
              const spread = window.innerWidth < 640 ? 46 : 58;
              const relPos = item.cardIdx - (item.totalForSeat - 1) / 2;
              const toX = window.innerWidth * 0.5 + relPos * spread;
              const toY = window.innerHeight - (window.innerWidth < 640 ? 84 : 104);
              const endTiltRad = relPos * 0.055;

              if (vfxRef.current?.triggerDealCard) {
                vfxRef.current.triggerDealCard({
                  fromX: from.x,
                  fromY: from.y,
                  toX,
                  toY,
                  faceUp: Boolean(targetCard),
                  card: targetCard,
                  endTiltRad,
                  colorA: cA,
                  colorB: cB
                });
              } else {
                vfxRef.current?.triggerDeckWarp({
                  fromX: from.x,
                  fromY: from.y,
                  toX,
                  toY,
                  skipOriginFlash: idx > 0,
                  colorA: cA,
                  colorB: cB
                });
              }

              const landId = setTimeout(() => {
                playCeramicTap();
                setDealRevealCount((prev) => (prev === null ? null : Math.max(prev, item.cardIdx + 1)));
              }, 215);
              dealTimersRef.current.push(landId);
            } else {
              const targetOrbit = `[data-seat-orbit="${item.seat.seatIndex}"]`;
              const fallbackSeat = getAnchorCenter(
                `[data-seat-index="${item.seat.seatIndex}"]`,
                window.innerWidth * 0.5,
                window.innerHeight * 0.22
              );
              const to = getAnchorCenter(targetOrbit, fallbackSeat.x, fallbackSeat.y);

              if (vfxRef.current?.triggerDealCard) {
                vfxRef.current.triggerDealCard({
                  fromX: from.x,
                  fromY: from.y,
                  toX: to.x,
                  toY: to.y,
                  targetSelector: targetOrbit,
                  faceUp: false,
                  colorA: cA,
                  colorB: cB
                });
              } else {
                vfxRef.current?.triggerDeckWarp({
                  fromX: from.x,
                  fromY: from.y,
                  toX: to.x,
                  toY: to.y,
                  targetSelector: targetOrbit,
                  skipOriginFlash: idx > 0,
                  colorA: cA,
                  colorB: cB
                });
              }
            }
          }, 60 + idx * stepMs);
          dealTimersRef.current.push(tId);
        });

        const finishId = setTimeout(() => {
          setDealRevealCount(null);
        }, 60 + dealQueue.length * stepMs + 480);
        dealTimersRef.current.push(finishId);
      }
      return;
    }

    if (action.type === 'rainbow_burn') {
      markActionProcessed(actionKey);
      return;
    }

    if (action.type === 'draw_deck') {
      const deckPos = getAnchorCenter('[data-vfx-anchor="deck"]', window.innerWidth * 0.45, window.innerHeight * 0.45);
      vfxRef.current?.triggerPileRipple?.({
        x: deckPos.x,
        y: deckPos.y,
        selector: '[data-vfx-anchor="deck"]',
        mode: 'draw',
        colorA: action.playerTheme?.start || '#D98A4E',
        colorB: action.playerTheme?.end || '#FEF5D6'
      });
    } else if (action.type === 'discard' && action.card) {
      const discSuit = SUIT_META[action.card.suit] || SUIT_META.hearts;
      const discPos = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.56, window.innerHeight * 0.42);
      vfxRef.current?.triggerPileRipple?.({
        x: discPos.x,
        y: discPos.y,
        selector: '[data-vfx-anchor="discard"]',
        mode: 'discard',
        colorA: discSuit.color,
        colorB: discSuit.sparkColor
      });
    }

    if (action.seatIndex === mySeatIndex) {
      markActionProcessed(actionKey);
      return;
    }

    markActionProcessed(actionKey);

    const orbitSelector = `[data-seat-orbit="${action.seatIndex}"]`;
    const seatFallback = getAnchorCenter(
      `[data-seat-index="${action.seatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.22
    );

    if (action.type === 'draw_deck') {
      const from = getAnchorCenter('[data-vfx-anchor="deck"]', window.innerWidth * 0.45, window.innerHeight * 0.45);
      const to = getAnchorCenter(orbitSelector, seatFallback.x, seatFallback.y);
      const cA = action.playerTheme?.start || '#D98A4E';
      const cB = action.playerTheme?.end || '#FEF5D6';

      playDrawWarp(true);
      vfxRef.current?.triggerDeckWarp({
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        targetSelector: orbitSelector,
        skipOriginFlash: false,
        colorA: cA,
        colorB: cB
      });
    } else if (action.type === 'take_discard') {
      const suit = action.card ? SUIT_META[action.card.suit] || SUIT_META.hearts : null;
      const from = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.56, window.innerHeight * 0.42);
      const to = getAnchorCenter(orbitSelector, seatFallback.x, seatFallback.y);
      const cA = suit?.color || '#2A9D8F';
      const cB = suit?.sparkColor || '#DCF5F0';

      playDrawWarp(true);
      vfxRef.current?.triggerDeckWarp({
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        targetSelector: orbitSelector,
        skipOriginFlash: false,
        colorA: cA,
        colorB: cB
      });
    } else if (action.type === 'discard' && action.card) {
      const suit = SUIT_META[action.card.suit] || SUIT_META.hearts;
      const orbitEl = document.querySelector(orbitSelector);
      const orbitRect = orbitEl ? orbitEl.getBoundingClientRect() : null;
      const from = getAnchorCenter(orbitSelector, seatFallback.x, seatFallback.y);
      const to = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.55, window.innerHeight * 0.42);

      playDiscardDissolve(true);
      vfxRef.current?.triggerDiscardDissolve({
        rect: orbitRect,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        targetSelector: '[data-vfx-anchor="discard"]',
        color: suit.color,
        sparkColor: suit.sparkColor
      });
    }
  }, [snapshot?.lastAction, mySeatIndex, markActionProcessed]);

  const discardHint = useMemo(
    () => checkDiscardMatchHint(privateHand?.cards || [], snapshot?.discardTop || null),
    [privateHand, snapshot?.discardTop]
  );

  const emitGameAction = useCallback(
    (eventName, payload = {}, onSuccess = null) => {
      const currPlayer = playerRef.current;
      if (!currPlayer || !socketRef.current?.connected || actionBusyRef.current) return;
      startActionBusy();

      socketRef.current.emit(eventName, { playerId: currPlayer.playerId, ...payload }, (res) => {
        clearActionBusy();
        if (res && !res.ok && res.error) {
          showToast(res.error, '#C95B49');
        } else if (res?.ok && typeof onSuccess === 'function') {
          onSuccess(res);
        }
      });
    },
    [showToast, startActionBusy, clearActionBusy]
  );

  const handleAuthenticated = useCallback((loggedPlayer) => {
    playReadyToggle(true);
    safeStorageSet(STORAGE_KEY, loggedPlayer.playerId);
    joinedSocketKeyRef.current = null;
    setPlayer(loggedPlayer);
  }, []);

  const handleSwitchAccount = useCallback(() => {
    playCeramicTap();
    const currPlayer = playerRef.current;
    if (currPlayer && socketRef.current?.connected) {
      socketRef.current.emit('player:leave_table', { playerId: currPlayer.playerId });
    }
    safeStorageRemove(STORAGE_KEY);
    joinedSocketKeyRef.current = null;
    resetAllPendingBusyStates();
    clearAllRoomTimers();
    stopDuelBeamLoop();
    vfxRef.current?.setDuelBeamState(null);
    setPlayer(null);
    setPrivateHand(null);
    setKnockShowcase(null);
    setRoundResult(null);
    setPrivateSwapInfo(null);
    setRainbowBurnInfo(null);
    setBerryStormBannerInfo(null);
    setWitchBannerInfo(null);
    setFairyBannerInfo(null);
    setFoxBannerInfo(null);
      setRuneEventBannerInfo(null);
    setBlackCatBannerInfo(null);
    setActiveBlackCatWarp(null);
    setActiveFairyBg(null);
    setMythicFlash(null);
    setSeatEmotes({});
    setActiveTeaVisual(null);
    setActiveAcidVisual(null);
    setActiveOwlBackdrop(null);
    setFrostShatterBurst(false);
    setFairyForesightInfo(null);
    setActiveBurnVisual(null);
    setActiveBerryStorm(null);
    setActiveStormVisual(null);
    setSecretRuneCardReveal(null);
    setRecentRuneId(null);
    setPeekSession(null);
    setAstralPresence(null);
    setPrivateRuneResult(null);
    setDealRevealCount(null);
    setRuneState({
      bag: [],
      armed: [],
      peekSession: null,
      activePickCardId: null,
      maxSlots: 3
    });
    setMySeatIndex(-1);
    setPaletteOpen(false);
  }, [resetAllPendingBusyStates, clearAllRoomTimers]);

  const handleToggleReady = useCallback(() => {
    emitGameAction('player:toggle_ready', {}, (res) => {
      playReadyToggle(Boolean(res?.seat?.ready));
    });
  }, [emitGameAction]);

  const handleStartRound = useCallback(() => {
    playCeramicTap();
    emitGameAction('game:start_round');
  }, [emitGameAction]);

  const handleDrawDeck = useCallback(() => {
    if (snapshotRef.current?.status !== 'playing') {
      playCeramicTap();
      showToast('กดพร้อมครบทุกคน (อย่างน้อย 2 คน) เพื่อเริ่มแจกการ์ด');
      return;
    }

    // หากผู้เล่นกดจั่วต่อเร็วกว่าแอนิเมชันเผาจบ ให้ปิดสถานะเผาเก่าให้เรียบร้อย
    if (activeBurnVisualRef.current) {
      clearBurnVisualTimers();
      setActiveBurnVisual(null);
    }
    if (activeStormVisualRef.current) {
      clearStormVisualTimers();
      setActiveStormVisual(null);
    }

    const from = getAnchorCenter('[data-vfx-anchor="deck"]', window.innerWidth * 0.44, window.innerHeight * 0.44);
    if (privateHandRef.current?.canDrawDeck) {
      vfxRef.current?.triggerInstantFlash({
        x: from.x,
        y: from.y,
        maxRadius: 114,
        colorA: '#D98A4E',
        colorB: '#FEF5D6'
      });
    }

    emitGameAction('game:draw_deck', {}, (res) => {
      if (res.actionId) markActionProcessed(res.actionId);
      if (res.isRainbowBurn) return;

      playDrawWarp(false);
      const drawn = res.card;
      const suit = drawn ? SUIT_META[drawn.suit] || SUIT_META.hearts : null;
      const fallbackHand = getAnchorCenter('[data-vfx-anchor="hand"]', window.innerWidth * 0.5, window.innerHeight * 0.84);
      const cardSelector = drawn?.id ? `[data-card-id="${drawn.id}"]` : '[data-vfx-anchor="hand"]';

      if (drawn?.id) setNewlyDrawnCardId(drawn.id);

      requestAnimationFrame(() => {
        const target = getAnchorCenter(cardSelector, fallbackHand.x, fallbackHand.y);
        vfxRef.current?.triggerDeckWarp({
          fromX: from.x,
          fromY: from.y,
          toX: target.x,
          toY: target.y,
          targetSelector: cardSelector,
          skipOriginFlash: true,
          colorA: suit?.color || '#D98A4E',
          colorB: suit?.sparkColor || '#FEF5D6'
        });
      });
    });
  }, [showToast, clearBurnVisualTimers, clearStormVisualTimers, emitGameAction, markActionProcessed]);

  const handleTakeDiscard = useCallback(() => {
    const currSnap = snapshotRef.current;
    if (currSnap?.status !== 'playing') {
      playCeramicTap();
      showToast('กองทิ้งการ์ด — เมื่อเริ่มเกมสามารถเก็บใบล่าสุดจากจุดนี้ได้');
      return;
    }

    if (activeBurnVisualRef.current) {
      clearBurnVisualTimers();
      setActiveBurnVisual(null);
    }
    if (activeStormVisualRef.current) {
      clearStormVisualTimers();
      setActiveStormVisual(null);
    }

    const from = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.56, window.innerHeight * 0.42);
    const topSuit = currSnap?.discardTop ? SUIT_META[currSnap.discardTop.suit] : null;
    if (privateHandRef.current?.canTakeDiscard) {
      playDrawWarp(false);
      vfxRef.current?.triggerInstantFlash({
        x: from.x,
        y: from.y,
        maxRadius: 108,
        colorA: topSuit?.color || '#2A9D8F',
        colorB: topSuit?.sparkColor || '#DCF5F0'
      });
    }

    emitGameAction('game:take_discard', {}, (res) => {
      if (res.actionId) markActionProcessed(res.actionId);
      const taken = res.card;
      const suit = taken ? SUIT_META[taken.suit] || SUIT_META.hearts : null;
      const fallbackHand = getAnchorCenter('[data-vfx-anchor="hand"]', window.innerWidth * 0.5, window.innerHeight * 0.84);
      const cardSelector = taken?.id ? `[data-card-id="${taken.id}"]` : '[data-vfx-anchor="hand"]';

      if (taken?.id) setNewlyDrawnCardId(taken.id);

      requestAnimationFrame(() => {
        const target = getAnchorCenter(cardSelector, fallbackHand.x, fallbackHand.y);
        vfxRef.current?.triggerDeckWarp({
          fromX: from.x,
          fromY: from.y,
          toX: target.x,
          toY: target.y,
          targetSelector: cardSelector,
          skipOriginFlash: true,
          colorA: suit?.color || '#2A9D8F',
          colorB: suit?.sparkColor || '#DCF5F0'
        });
      });
    });
  }, [showToast, clearBurnVisualTimers, clearStormVisualTimers, emitGameAction, markActionProcessed]);

  const handleDiscardCard = useCallback(
    (card, sourceRect) => {
      if (!card?.id) return;
      const suit = SUIT_META[card.suit] || SUIT_META.hearts;
      const to = getAnchorCenter('[data-vfx-anchor="discard"]', window.innerWidth * 0.56, window.innerHeight * 0.42);

      playDiscardDissolve(false);
      vfxRef.current?.triggerDiscardDissolve({
        rect: sourceRect,
        fromX: window.innerWidth * 0.5,
        fromY: window.innerHeight * 0.84,
        toX: to.x,
        toY: to.y,
        targetSelector: '[data-vfx-anchor="discard"]',
        color: suit.color,
        sparkColor: suit.sparkColor
      });

      emitGameAction('game:discard_card', { cardId: card.id }, (res) => {
        if (res.actionId) markActionProcessed(res.actionId);
      });
    },
    [emitGameAction, markActionProcessed]
  );

  const handleSubmitDuelChoice = useCallback(
    (choice) => {
      emitGameAction('duel:submit_choice', { choice });
    },
    [emitGameAction]
  );

  const handlePickSwapCard = useCallback(
    (cardId) => {
      emitGameAction('duel:pick_swap_card', { cardId });
    },
    [emitGameAction]
  );

  const handleDeclareKnock = useCallback(() => {
    emitGameAction('game:declare_knock');
  }, [emitGameAction]);

  const handlePrepareNextRound = useCallback(() => {
    playCeramicTap();
    clearKnockShowcaseTimer();
    setKnockShowcase(null);
    setRoundResult(null);
    emitGameAction('game:reset_lobby');
  }, [clearKnockShowcaseTimer, emitGameAction]);

  const handleSaveTheme = useCallback(async ({ theme, avatar, avatarImage, outfit, staff }) => {
    const currPlayer = playerRef.current;
    if (!currPlayer) return;
    playReadyToggle(true);
    return new Promise((resolve) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit(
          'player:update_theme',
          { playerId: currPlayer.playerId, theme, avatar, avatarImage, outfit, staff },
          (res) => {
            if (res?.ok && res.player) setPlayer(res.player);
            resolve();
          }
        );
      } else {
        resolve();
      }
    });
  }, []);

  const isPlaying = snapshot?.status === 'playing';
  const hasActiveDuel = Boolean(snapshot?.duel);

  const activeRuneEvent = snapshot?.activeRuneEvent || null;

  const eventState = snapshot?.eventState || null;
  const runeOrb = eventState?.runeOrb || null;
  const tier3OrbLocked = Boolean(runeOrb?.locked);

  const handleResolveFairyPick = useCallback(
    ({ choiceIndex, exchangeHandCardId } = {}) => {
      const pid = player?.playerId;
      if (!pid || !socketRef.current?.connected || fairyPicking) return;
      startFairyPicking();
      socketRef.current.emit(
        'fairy:resolve_pick',
        { playerId: pid, choiceIndex, exchangeHandCardId },
        (res) => {
          clearFairyPicking();
          if (res && !res.ok && res.error) {
            showToast?.(res.error, '#E55362');
          } else {
            setPrivateFairyPick(null);
          }
        }
      );
    },
    [player?.playerId, fairyPicking, startFairyPicking, clearFairyPicking, showToast]
  );

  const activeBossEvent = useMemo(() => {
    if (snapshot?.status !== 'playing') return null;

    if (activeRuneEvent) {
      const isHole = activeRuneEvent.type === 'black_hole';
      return {
        id: `boss-rune-${activeRuneEvent.id}`,
        iconKind: 'rune',
        iconType: activeRuneEvent.type,
        title: activeRuneEvent.name || (isHole ? 'หลุมดำดูดการ์ด' : 'วงเวียนสลับการ์ด'),
        subtitle: isHole ? 'Arcane Black Hole' : 'Arcane Carousel',
        bg: isHole
          ? 'linear-gradient(90deg, rgba(16,8,34,0.25) 0%, rgba(46,16,101,0.94) 22%, rgba(112,26,117,0.94) 78%, rgba(16,8,34,0.25) 100%)'
          : 'linear-gradient(90deg, rgba(28,22,16,0.25) 0%, rgba(56,42,20,0.94) 22%, rgba(24,62,56,0.94) 78%, rgba(28,22,16,0.25) 100%)',
        border: isHole ? 'rgba(240,171,252,0.85)' : 'rgba(246,224,168,0.85)',
        titleColor: isHole ? '#FAE8FF' : '#FEF5D6',
        subColor: isHole ? '#BAE6FD' : '#A7F3D0'
      };
    }

    if (eventState?.isStormDuel) {
      return {
        id: 'boss-storm-duel',
        iconKind: 'rune',
        iconType: 'tornado',
        title: 'ดวลพลังเวทกลางพายุทอนาโด!',
        subtitle: 'Storm Arcane Duel',
        bg: 'linear-gradient(90deg, rgba(24,12,56,0.25) 0%, rgba(76,29,149,0.94) 24%, rgba(162,28,175,0.94) 76%, rgba(24,12,56,0.25) 100%)',
        border: 'rgba(240,171,252,0.88)',
        titleColor: '#FFFDF5',
        subColor: '#BAE6FD'
      };
    }

    if (snapshot?.activeFairyPick) {
      const fp = snapshot.activeFairyPick;
      return {
        id: `boss-fairy-${fp.id}`,
        iconKind: 'fairy',
        suit: fp.suit || 'hearts',
        title: fp.fairyName || 'นางฟ้าเบอร์รี',
        subtitle: fp.blessingName || fp.fairyTitle || 'The 4 Berry Fairies',
        bg: 'linear-gradient(90deg, rgba(24,18,48,0.25) 0%, rgba(72,28,96,0.94) 22%, rgba(28,68,108,0.94) 78%, rgba(24,18,48,0.25) 100%)',
        border: 'rgba(254,240,138,0.88)',
        titleColor: '#FFFDF5',
        subColor: '#FEF08A'
      };
    }

    if (witchBannerInfo) {
      return {
        id: `boss-witch-${witchBannerInfo.id}`,
        iconKind: 'witch',
        suit: witchBannerInfo.suit || 'hearts',
        title: witchBannerInfo.witchName || 'แม่มดเบอร์รี',
        subtitle: witchBannerInfo.witchTitle || 'The 4 Berry Witches',
        bg: 'linear-gradient(90deg, rgba(32,12,38,0.25) 0%, rgba(78,24,68,0.94) 22%, rgba(44,20,76,0.94) 78%, rgba(32,12,38,0.25) 100%)',
        border: 'rgba(255,228,158,0.86)',
        titleColor: '#FFFDF5',
        subColor: '#FDE68A'
      };
    }

    if (activeBerryStorm) {
      return {
        id: `boss-storm-${activeBerryStorm.id}`,
        iconKind: 'berry',
        suit: activeBerryStorm.suit || 'hearts',
        title: `พายุทอนาโด${activeBerryStorm.fruitName || 'เบอร์รี'}`,
        subtitle: 'Berry Tornado Storm',
        bg: 'linear-gradient(90deg, rgba(22,18,38,0.25) 0%, rgba(56,28,74,0.94) 22%, rgba(36,48,88,0.94) 78%, rgba(22,18,38,0.25) 100%)',
        border: 'rgba(186,230,253,0.85)',
        titleColor: '#FFFDF5',
        subColor: '#BAE6FD'
      };
    }

    if (hasActiveDuel) {
      return {
        id: `boss-duel-${snapshot?.duel?.id || 'active'}`,
        iconKind: 'rune',
        iconType: 'rune_stone',
        title: 'ศึกดวลลำแสงเวท!',
        subtitle: 'Arcane Beam Duel',
        bg: 'linear-gradient(90deg, rgba(20,16,44,0.25) 0%, rgba(55,48,163,0.94) 22%, rgba(126,34,206,0.94) 78%, rgba(20,16,44,0.25) 100%)',
        border: 'rgba(196,181,253,0.88)',
        titleColor: '#FFFDF5',
        subColor: '#FDE68A'
      };
    }

    if (blackCatBannerInfo) {
      const isDisc = blackCatBannerInfo.phase === 'discarded';
      return {
        id: 'boss-blackcat-' + (blackCatBannerInfo.id || 'cat'),
        iconKind: 'rune',
        iconType: 'rune_stone',
        title: isDisc ? 'รอยเท้าอาถรรพ์!' : 'แมวดำตามติด!',
        subtitle: 'The Haunting Black Cat'
      };
    }

    if (rainbowBurnInfo) {
      return {
        id: `boss-rainbow-${rainbowBurnInfo.id || 'burn'}`,
        iconKind: 'rune',
        iconType: 'rune_stone',
        title: 'เปลวเพลิงสีรุ้ง!',
        subtitle: 'Rainbow Flame Burn',
        bg: 'linear-gradient(90deg, rgba(34,14,48,0.25) 0%, rgba(157,23,77,0.92) 25%, rgba(30,64,175,0.92) 75%, rgba(34,14,48,0.25) 100%)',
        border: 'rgba(255,255,255,0.85)',
        titleColor: '#FFFDF5',
        subColor: '#FEF08A'
      };
    }

    return null;
  }, [
    snapshot?.status,
    activeRuneEvent,
    eventState?.isStormDuel,
    snapshot?.activeFairyPick,
    witchBannerInfo,
    activeBerryStorm,
    hasActiveDuel,
    snapshot?.duel?.id,
    blackCatBannerInfo,
    rainbowBurnInfo
  ]);


  const handleAddBot = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected || actionBusy) return;
    playCeramicTap();
    startActionBusy();
    socket.emit('bot:add', {}, (res) => {
      clearActionBusy();
      if (!res?.ok && res?.error) showToast(res.error, '#C95B49');
    });
  }, [actionBusy, startActionBusy, clearActionBusy, showToast]);

  const handleRemoveBot = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected || actionBusy) return;
    playCeramicTap();
    startActionBusy();
    socket.emit('bot:remove', {}, (res) => {
      clearActionBusy();
      if (!res?.ok && res?.error) showToast(res.error, '#C95B49');
    });
  }, [actionBusy, startActionBusy, clearActionBusy, showToast]);

  const handleRequestReset = useCallback(() => {
    if (!player?.playerId || !socketRef.current?.connected || actionBusy) return;
    startActionBusy();
    socketRef.current.emit('game:request_reset', { playerId: player.playerId }, (res) => {
      clearActionBusy();
      if (!res?.ok) {
        showToast(res?.error || 'ไม่สามารถขอเริ่มรอบใหม่ได้', '#C95B49');
      }
    });
  }, [player?.playerId, actionBusy, startActionBusy, clearActionBusy, showToast]);

  const handleVoteReset = useCallback(
    (approve) => {
      if (!player?.playerId || !socketRef.current?.connected || actionBusy) return;
      startActionBusy();
      socketRef.current.emit(
        'game:vote_reset',
        { playerId: player.playerId, approve: Boolean(approve) },
        (res) => {
          clearActionBusy();
          if (!res?.ok) {
            showToast(res?.error || 'ส่งคำยืนยันไม่สำเร็จ', '#C95B49');
          }
        }
      );
    },
    [player?.playerId, actionBusy, startActionBusy, clearActionBusy, showToast]
  );

  const handleArmRune = useCallback(
    (rune, options = {}) => {
      if (!player?.playerId || !rune?.id || !socketRef.current?.connected || runeBusy) return;
      startRuneBusy();
      socketRef.current.emit(
        'rune:arm',
        { playerId: player.playerId, runeId: rune.id, options },
        (res) => {
          clearRuneBusy();
          if (!res?.ok) {
            showToast(res?.error || 'ไม่สามารถตั้งรูนอักขระได้', '#C95B49');
            return;
          }
          if (res.privateRuneState) {
            setRuneState(res.privateRuneState);
          }
          showToast(
            `${rune.icon} ตั้งรูน [${rune.name}] แบบลับแล้ว! จะทำงานทันทีเมื่อจบเทิร์นนี้`,
            rune.colorA || '#8A6BC1'
          );
        }
      );
    },
    [player?.playerId, runeBusy, startRuneBusy, clearRuneBusy, showToast]
  );

  const handleCancelArmRune = useCallback(
    (rune) => {
      if (!player?.playerId || !rune?.id || !socketRef.current?.connected || runeBusy) return;
      startRuneBusy();
      socketRef.current.emit(
        'rune:cancel_arm',
        { playerId: player.playerId, runeId: rune.id },
        (res) => {
          clearRuneBusy();
          if (!res?.ok) {
            showToast(res?.error || 'ไม่สามารถยกเลิกรูนได้', '#C95B49');
            return;
          }
          if (res.privateRuneState) {
            setRuneState(res.privateRuneState);
          }
          showToast(res.toastText || `ยกเลิกการใช้รูน [${rune.name || 'อักขระ'}] แล้ว`);
        }
      );
    },
    [player?.playerId, runeBusy, startRuneBusy, clearRuneBusy, showToast]
  );

  const handlePickRuneCard = useCallback(
    (cardId) => {
      if (!player?.playerId || !cardId || !socketRef.current?.connected || runeBusy) return;
      startRuneBusy();
      socketRef.current.emit(
        'rune:pick_card',
        { playerId: player.playerId, cardId },
        (res) => {
          clearRuneBusy();
          if (!res?.ok) {
            showToast(res?.error || 'เลือกการ์ดสำหรับรูนไม่สำเร็จ', '#C95B49');
          }
        }
      );
    },
    [player?.playerId, runeBusy, startRuneBusy, clearRuneBusy, showToast]
  );

  const handleSelectPeekTarget = useCallback(
    (targetSeatIndex) => {
      if (!player?.playerId || !socketRef.current?.connected || runeBusy) return;
      startRuneBusy();
      socketRef.current.emit(
        'rune:peek_select',
        { playerId: player.playerId, targetSeatIndex },
        (res) => {
          clearRuneBusy();
          if (!res?.ok) {
            showToast(res?.error || 'ไม่สามารถเปิดเนตรส่องเป้าหมายนี้ได้', '#C95B49');
          }
        }
      );
    },
    [player?.playerId, runeBusy, startRuneBusy, clearRuneBusy, showToast]
  );

  const activeRoomTutorial = snapshot?.tutorialShow?.active ? snapshot.tutorialShow : null;
  const isRoomTutorialVisible = Boolean(
    activeRoomTutorial && dismissedTutorialId !== activeRoomTutorial.id
  );
  const tutorialModalOpen = isRoomTutorialVisible || soloTutorialOpen;
  const tutorialModalMode = isRoomTutorialVisible ? 'sync' : 'solo';

  const canControlRoomTutorial = (() => {
    if (!activeRoomTutorial) return true;
    if (activeRoomTutorial.hostPlayerId === player?.playerId) return true;
    const hostOnline = (snapshot?.seats || []).some(
      (s) => s.occupied && s.online && s.playerId === activeRoomTutorial.hostPlayerId
    );
    return !hostOnline;
  })();

  const handleOpenRoomTutorial = useCallback(() => {
    if (!player?.playerId || !socketRef.current?.connected) {
      setSoloTutorialOpen(true);
      return;
    }
    setDismissedTutorialId(null);
    setSoloTutorialOpen(false);
    socketRef.current.emit(
      'tutorial:open',
      {
        playerId: player.playerId,
        playerName: player.name,
        playerAvatar: player.avatar
      },
      (res) => {
        if (res && !res.ok && res.error) {
          showToast(res.error, '#D49A2A');
          setSoloTutorialOpen(true);
        }
      }
    );
  }, [player?.playerId, player?.name, player?.avatar, showToast]);

  const handleSyncTutorialStep = useCallback(
    ({ stepIndex, isPlayingAuto }) => {
      if (!player?.playerId || !socketRef.current?.connected) return;
      socketRef.current.emit(
        'tutorial:sync_step',
        { playerId: player.playerId, stepIndex, isPlayingAuto },
        (res) => {
          if (res && !res.ok && res.error) {
            showToast(res.error, '#D49A2A');
          }
        }
      );
    },
    [player?.playerId, showToast]
  );

  const handleCloseRoomTutorialForAll = useCallback(() => {
    if (!player?.playerId || !socketRef.current?.connected) {
      setSoloTutorialOpen(false);
      return;
    }
    socketRef.current.emit('tutorial:close', { playerId: player.playerId }, (res) => {
      if (res && !res.ok && res.error) {
        showToast(res.error, '#D49A2A');
      }
    });
  }, [player?.playerId, showToast]);

  const handleHideLocalTutorial = useCallback(() => {
    if (activeRoomTutorial) {
      setDismissedTutorialId(activeRoomTutorial.id);
    }
    setSoloTutorialOpen(false);
  }, [activeRoomTutorial]);

  const activeTutorialStep =
    tutorialModalMode === 'sync' ? activeRoomTutorial?.stepIndex || 0 : soloTutorialStep;
  const activeTutorialAuto =
    tutorialModalMode === 'sync' ? Boolean(activeRoomTutorial?.isPlayingAuto) : soloTutorialAuto;

  // รีเซ็ตจังหวะ Beat 0 ทุกครั้งที่เปิดไกด์หรือเปลี่ยนบท และเดินตามตาราง Beat ของบทนั้นๆ
  useEffect(() => {
    if (!tutorialModalOpen) {
      setTutorialBeatIndex(0);
      return undefined;
    }
    const sched = getTutorialStepBeatSchedule(activeTutorialStep);
    setTutorialBeatIndex(0);
    const timers = [];
    for (let i = 1; i < sched.delaysMs.length; i += 1) {
      timers.push(setTimeout(() => setTutorialBeatIndex(i), sched.delaysMs[i]));
    }
    let loopTimer = null;
    if (!activeTutorialAuto) {
      const startLoopDelay = sched.delaysMs[sched.delaysMs.length - 1] + sched.loopIntervalMs;
      const starter = setTimeout(() => {
        setTutorialBeatIndex(0);
        loopTimer = setInterval(() => {
          setTutorialBeatIndex((b) => (b + 1) % sched.count);
        }, sched.loopIntervalMs);
      }, startLoopDelay);
      timers.push(starter);
    }
    return () => {
      timers.forEach(clearTimeout);
      if (loopTimer) clearInterval(loopTimer);
    };
  }, [tutorialModalOpen, activeTutorialStep, activeTutorialAuto]);

  const demoStage = useMemo(() => {
    if (!tutorialModalOpen) return null;
    return buildDemoStageFrame({
      stepIndex: activeTutorialStep,
      beatIndex: tutorialBeatIndex,
      realSnapshot: snapshot,
      player
    });
  }, [tutorialModalOpen, activeTutorialStep, tutorialBeatIndex, snapshot, player]);

  // ยิงแอนิเมชัน Canvas VFX และเสียง SFX จริงบนโต๊ะ 3D เมื่อเข้าแต่ละจังหวะ Beat
  useEffect(() => {
    if (!demoStage?.vfxCue) return undefined;
    const raf = requestAnimationFrame(() => {
      fireTutorialBeatVfx(demoStage.vfxCue, demoStage.meta, vfxRef);
    });
    return () => cancelAnimationFrame(raf);
  }, [tutorialModalOpen, activeTutorialStep, tutorialBeatIndex]);

  const effectiveSnapshot = demoStage ? demoStage.snapshot : snapshot;
  const effectiveMyPlayerId = demoStage ? demoStage.meta.myPlayerId : player?.playerId;
  const effectivePrivateHand = demoStage ? demoStage.privateHand : privateHand;
  const effectiveDiscardHint = useMemo(() => {
    if (!demoStage) return discardHint;
    return checkDiscardMatchHint(
      demoStage.privateHand?.cards || [],
      demoStage.snapshot?.discardTop || null
    );
  }, [demoStage, discardHint]);
  const effectiveRuneState = demoStage ? demoStage.runeState : runeState;
  const effectiveRuneOrb = demoStage ? demoStage.snapshot?.eventState?.runeOrb : runeOrb;
  const effectiveNewlyDrawnCardId = demoStage ? demoStage.newlyDrawnCardId : newlyDrawnCardId;
  const effectiveRecentRuneId = demoStage ? demoStage.recentRuneId : recentRuneId;
  const effectiveSecretRuneCardReveal = demoStage
    ? demoStage.secretRuneCardReveal
    : secretRuneCardReveal;

  const visiblePrivateHand = useMemo(
    () =>
      buildDealVisiblePrivateHand(
        effectivePrivateHand,
        Boolean(demoStage),
        snapshot,
        processedActionIdsRef.current,
        dealRevealCount
      ),
    [effectivePrivateHand, demoStage, snapshot?.status, snapshot?.lastAction?.id, snapshot?.lastAction?.at, dealRevealCount]
  );

  const handleOpenPalette = useCallback(() => {
    playCeramicTap();
    setPaletteOpen(true);
  }, []);

  const handleClosePalette = useCallback(() => {
    setPaletteOpen(false);
  }, []);

  const handleDismissForesight = useCallback(() => {
    setFairyForesightInfo(null);
  }, []);

  const handleBlockedRunePick = useCallback(
    (msg) => showToast(msg, '#D49A2A'),
    [showToast]
  );

  const handleCloseKnockResult = useCallback(() => {
    setRoundResult(null);
  }, []);

  const handleInspectSeat = useCallback(
    (seat, isMe) => {
      playCeramicTap();
      if (isMe) {
        setPaletteOpen(true);
      } else if (seat.occupied) {
        const statusText = isPlaying
          ? seat.waitingNextRound
            ? 'รอรอบถัดไป'
            : `ถือการ์ด ${seat.cardCount} ใบ`
          : seat.ready
            ? 'พร้อมแล้ว ✓'
            : 'รอกดพร้อม';
        showToast(`${seat.name} (${statusText}) • ชนะ ${seat.wins} รอบ`);
      } else {
        showToast('ที่นั่งว่าง — เมื่อเพื่อนเข้าระบบจะจัดสมมาตรบนโต๊ะให้อัตโนมัติ');
      }
    },
    [isPlaying, showToast]
  );

  const handleDemoInteractiveNotice = useCallback(() => {
    playCeramicTap();
    showToast('✨ กำลังเล่นสาธิตอัตโนมัติบนโต๊ะ 3D — กด "จบการสอน" เพื่อลงเล่นจริงได้เลย!', '#D49A2A');
  }, [showToast]);

  const handleTutorialChangeStep = useCallback(
    (nextIdx, nextAuto) => {
      if (tutorialModalMode === 'sync') {
        handleSyncTutorialStep({ stepIndex: nextIdx, isPlayingAuto: nextAuto });
      } else {
        setSoloTutorialStep(nextIdx);
        if (typeof nextAuto === 'boolean') setSoloTutorialAuto(nextAuto);
      }
    },
    [tutorialModalMode, handleSyncTutorialStep]
  );

  const handleTutorialToggleAuto = useCallback(
    (nextAuto) => {
      if (tutorialModalMode === 'sync') {
        handleSyncTutorialStep({ stepIndex: activeTutorialStep, isPlayingAuto: nextAuto });
      } else {
        setSoloTutorialAuto(nextAuto);
      }
    },
    [tutorialModalMode, activeTutorialStep, handleSyncTutorialStep]
  );

  const handleClosePeekSession = useCallback(() => {
    setPeekSession((curr) => {
      if (curr?.id) dismissedPeekIdsRef.current.add(curr.id);
      return null;
    });
  }, []);

  return (
    <div className="ambient-cozy-fancy relative w-screen h-[100dvh] overflow-hidden">
      <AtmosphereCanvas layer="back" enabled={vfxEnabled && !liteMode} paused={hasActiveDuel || Boolean(activeBerryStorm) || Boolean(activeRuneEvent) || Boolean(peekSession)} />

      {/* ฉากท้องฟ้าหม่น เมฆพายุ และแสงฟ้าแลบ (z-[3] หลังทอนาโด z-[5] และโต๊ะ 3D z-10) */}
      <AnimatePresence>
        {activeBerryStorm && activeRuneEvent?.type !== 'black_hole' && (() => {
          const skyMap = {
            hearts: { tint: 'rgba(138, 42, 64, 0.36)', flash: 'rgba(255, 196, 210, 0.45)' },
            diamonds: { tint: 'rgba(128, 38, 92, 0.36)', flash: 'rgba(255, 196, 232, 0.45)' },
            clubs: { tint: 'rgba(34, 78, 126, 0.38)', flash: 'rgba(182, 224, 255, 0.48)' },
            spades: { tint: 'rgba(72, 46, 128, 0.4)', flash: 'rgba(214, 196, 255, 0.48)' }
          };
          const sky = skyMap[activeBerryStorm.suit] || skyMap.hearts;
          return (
            <motion.div
              key={`storm-sky-${activeBerryStorm.id}`}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: 'easeInOut' }}
              className="fixed inset-0 z-[3] pointer-events-none overflow-hidden"
              style={{
                '--storm-sky-tint': sky.tint,
                '--storm-sky-flash': sky.flash
              }}
            >
              <div className="storm-sky-overcast absolute inset-0" />
              <div className="storm-sky-clouds absolute -inset-[8%]" />
              <div className="storm-sky-lightning absolute inset-0" />
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ฉากพื้นหลังหลุมดำมืดสนิทและหมุนวน (z-[3] หลังหลุมดำ 3D และโต๊ะ) */}
      <AnimatePresence>
        {activeRuneEvent?.type === 'black_hole' && (
          <motion.div
            key={`bh-sky-${activeRuneEvent.id}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: activeRuneEvent.phase === 'animating' ? 1 : 0.82 }}
            exit={{ opacity: 0 }}
            transition={{ duration: activeRuneEvent.phase === 'animating' ? 0.45 : 1.15, ease: 'easeInOut' }}
            className="fixed inset-0 z-[3] pointer-events-none overflow-hidden flex items-center justify-center"
          >
            <div className="blackhole-sky-void absolute inset-0" />
            <div className="blackhole-sky-swirl-outer absolute -inset-[35%]" />
            <div className="blackhole-sky-swirl-inner absolute -inset-[25%]" />
            {activeRuneEvent.phase === 'animating' && (
              <div className="blackhole-nebula-flash absolute inset-0" />
            )}
            <div className="blackhole-sky-gravity-ring absolute w-[360px] h-[360px] sm:w-[580px] sm:h-[580px] rounded-full" />
            <div
              className="blackhole-sky-gravity-ring absolute w-[360px] h-[360px] sm:w-[580px] sm:h-[580px] rounded-full"
              style={{ animationDelay: '1.1s' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* พื้นหลังเปลี่ยนสีอ่อนๆ ทั่วโต๊ะขณะเกิดอีเวนต์ 🌀 วงเวียนสลับการ์ด */}
      <AnimatePresence>
        {activeRuneEvent?.type === 'carousel' && (
          <motion.div
            key={`carousel-sky-${activeRuneEvent.id}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="fixed inset-0 z-[3] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(42, 157, 143, 0.22) 0%, rgba(212, 154, 42, 0.18) 48%, rgba(16, 42, 40, 0.36) 100%)'
            }}
          />
        )}
      </AnimatePresence>

      {/* พื้นหลังเปลี่ยนสีสนธยาอบอุ่นทั่วโต๊ะขณะ 🦉 นกฮูกบอกข่าวบินวนและเกาะส่อง */}
      <AnimatePresence>
        {activeOwlBackdrop && (
          <motion.div
            key={`owl-sky-${activeOwlBackdrop.id}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="fixed inset-0 z-[3] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, rgba(245, 158, 11, 0.16) 0%, rgba(30, 41, 82, 0.28) 58%, rgba(15, 23, 42, 0.42) 100%)'
            }}
          />
        )}
      </AnimatePresence>

            {/* พื้นหลังดวงตาพิศวงสำหรับทุกคนบนโต๊ะเมื่อมีคนเปิดเนตรคริสตัล (ไม่ระบุตัวตน) */}
      <AstralPresenceBg
        presence={!hasActiveDuel && !activeBerryStorm && activeRuneEvent?.type !== 'black_hole' && !roundResult ? astralPresence : null}
        liteMode={liteMode}
        vfxEnabled={vfxEnabled}
      />
      {/* พื้นหลังลูกเบอร์รี่ขนาดใหญ่ + สีธีมประจำตัวเมื่อเกิด แม่มด / นางฟ้า / ทอร์นาโด */}
      <BerryEventPresenceBg
        liteMode={liteMode}
        vfxEnabled={vfxEnabled}
        eventTheme={
          !hasActiveDuel && !roundResult && activeRuneEvent?.type !== 'black_hole'
            ? activeBerryStorm
              ? {
                  id: `storm-bg-${activeBerryStorm.id}`,
                  kind: 'storm',
                  suit: activeBerryStorm.suit || 'hearts'
                }
              : witchBannerInfo
                ? {
                    id: `witch-bg-${witchBannerInfo.id}`,
                    kind: 'witch',
                    suit: witchBannerInfo.suit || 'hearts',
                    colorA: witchBannerInfo.colorA,
                    colorB: witchBannerInfo.colorB
                  }
                : activeFairyBg ||
                  (snapshot?.activeFairyPick
                    ? {
                        id: `fairy-snap-${snapshot.activeFairyPick.id || snapshot.activeFairyPick.suit}`,
                        kind: 'fairy',
                        suit: snapshot.activeFairyPick.suit || 'hearts',
                        colorA: snapshot.activeFairyPick.colorA,
                        colorB: snapshot.activeFairyPick.colorB
                      }
                    : null)
            : null
        }
      />
      {/* ย้ายดาวสี่แฉกแจ้งเตือนอีเวนต์ไปไว้เหนือสล็อตรูนแล้ว */}

      {/* พื้นหลังมืดลงตอนดวลเวท (z-[5] อยู่หลังโต๊ะ 3D z-10) เพื่อให้โต๊ะและลำแสงสว่างวาบโดดเด่น */}
      <AnimatePresence>
        {hasActiveDuel && (
          <motion.div
            key="duel-dim-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            aria-hidden="true"
            className="fixed inset-0 z-[5] pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(28, 16, 48, 0.42) 0%, rgba(15, 10, 26, 0.78) 58%, rgba(8, 5, 16, 0.90) 100%)'
            }}
          />
        )}
      </AnimatePresence>

      <TableStage3D
        snapshot={effectiveSnapshot}
        myPlayerId={effectiveMyPlayerId}
        privateHand={effectivePrivateHand}
        discardHint={effectiveDiscardHint}
        activeBerryStorm={demoStage ? null : activeBerryStorm}
        activeRuneEvent={demoStage ? null : activeRuneEvent}
        peekSession={!demoStage && !hasActiveDuel && !activeRuneEvent && !activeBerryStorm && !roundResult ? peekSession : null}
        runeBusy={runeBusy}
        onSelectPeekTarget={demoStage ? handleDemoInteractiveNotice : handleSelectPeekTarget}
        onDrawDeck={demoStage ? handleDemoInteractiveNotice : handleDrawDeck}
        onTakeDiscard={demoStage ? handleDemoInteractiveNotice : handleTakeDiscard}
        onInspectSeat={handleInspectSeat}
        seatEmotes={seatEmotes}
        frostShatterBurst={frostShatterBurst}
      />

      <AtmosphereCanvas layer="front" enabled={vfxEnabled && !liteMode} paused={hasActiveDuel || Boolean(activeBerryStorm) || Boolean(activeRuneEvent) || Boolean(peekSession)} />

      <CardMagicVfxLayer
        ref={vfxRef}
        liteMode={liteMode}
        vfxEnabled={vfxEnabled}
        connected={connected}
      />

      {/* แถบแจ้งเตือนเมื่อมีแพชใหม่อัปเดตลงเว็บแล้ว */}
      <AnimatePresence>
        {availableUpdate && (
          <motion.div
            data-patch-update-banner="true"
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="fixed top-2.5 left-1/2 -translate-x-1/2 z-[95] px-2 w-[min(94vw,480px)] sm:w-auto flex justify-center pointer-events-none"
          >
            <div className="pointer-events-auto cozy-glass rounded-2xl sm:rounded-full px-3.5 py-2 border-2 border-[#F59E0B] bg-[#FFFBEB]/95 shadow-[0_12px_30px_rgba(180,83,9,0.32)] flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 text-center">
              <div className="flex items-center gap-1.5 text-[11.5px] sm:text-xs font-extrabold text-[#78350F]">
                <Sparkles className="w-4 h-4 text-[#D97706] shrink-0 animate-pulse" />
                <span>
                  มีแพชใหม่อัปเดตลงเว็บแล้ว (#{availableUpdate.commit})
                  {isPlaying ? ' • จบตานี้หรือกดรีเฟรชได้เลย' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCeramicTap();
                  handleReloadForUpdate();
                }}
                className="px-3 py-1 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] hover:brightness-105 text-white text-[11px] font-black shadow inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>รีเฟรชรับแพชใหม่</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* คอนเทนเนอร์รวมป้ายแจ้งเตือนอีเวนต์ทั้งหมด (ขนาดเท่ากัน + เรียงแนวตั้งอัตโนมัติไม่ซ้อนทับ) */}
      <div className="fixed inset-x-0 top-[116px] sm:top-[64px] z-[78] px-3 flex flex-col items-center gap-2 pointer-events-none">
        <RainbowBurnBanner burnInfo={rainbowBurnInfo} />
        <BerryStormBanner stormInfo={berryStormBannerInfo} />
        <BerryWitchBanner witchInfo={witchBannerInfo} />
        <BerryFairyBanner fairyInfo={fairyBannerInfo} />
        <FoxMarketBanner foxInfo={foxBannerInfo} />
        <RuneEventBanner runeInfo={runeEventBannerInfo} />
        <BlackCatBanner catInfo={blackCatBannerInfo} />
      </div>

      {/* หน้าต่างโหวตยืนยันเริ่มรอบใหม่ครบทุกคนบนโต๊ะ */}
      <ResetVoteModal
        resetVote={snapshot?.resetVote || null}
        myPlayerId={player?.playerId}
        busy={actionBusy}
        onVote={handleVoteReset}
      />

      {/* ปุ่มลอยกลับเข้าดูทูทอเรียลพร้อมเพื่อน (แสดงเมื่อกดซ่อนไว้ขณะที่โต๊ะยังฉายอยู่) */}
      {activeRoomTutorial && dismissedTutorialId === activeRoomTutorial.id && (
        <div className="fixed top-[106px] sm:top-[64px] left-1/2 -translate-x-1/2 z-[48]">
          <button
            type="button"
            onClick={() => {
              playCeramicTap();
              setDismissedTutorialId(null);
            }}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B] border border-[#FEF08A] text-white text-[11px] sm:text-xs font-black shadow-lg inline-flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>กลับเข้าดูไกด์กับ {activeRoomTutorial.hostName}</span>
          </button>
        </div>
      )}

      {/* หน้าต่างทูทอเรียลไกด์นางฟ้าสีทอง 7 บท (รองรับ Watch Together ซิงก์ทั้งโต๊ะ และ Solo Mode) */}
      <TutorialGuideModal
        open={tutorialModalOpen}
        mode={tutorialModalMode}
        syncState={activeRoomTutorial}
        myPlayerId={player?.playerId}
        canControl={tutorialModalMode === 'sync' ? canControlRoomTutorial : true}
        activeStepIndex={activeTutorialStep}
        beatIndex={tutorialBeatIndex}
        totalBeats={getTutorialStepBeatSchedule(activeTutorialStep).count}
        beatBanner={demoStage?.beatBanner || ''}
        pointerCue={demoStage?.pointerCue || null}
        anticipationCardId={demoStage?.anticipationCardId || null}
        isPlayingAuto={activeTutorialAuto}
        onChangeStep={handleTutorialChangeStep}
        onToggleAuto={handleTutorialToggleAuto}
        onCloseForAll={handleCloseRoomTutorialForAll}
        onHideLocal={handleHideLocalTutorial}
      />

      {/* หน้าต่างลับเลือกพรนางฟ้า 8.5 วิ + ป้ายนิมิตใสบลูเบอร์รี */}
      <BerryFairyPickModal
        pickState={privateFairyPick}
        foresightInfo={fairyForesightInfo}
        submitting={fairyPicking}
        onResolve={handleResolveFairyPick}
        onDismissForesight={handleDismissForesight}
      />

      {/* หน้าต่างเลือกการ์ด 8 วิ & สรุปผลรูนอักขระ (วงเวียนสลับการ์ด / หลุมดำดูดการ์ด) */}
      <RuneEventModal
        runeEvent={activeRuneEvent}
        myPlayerId={player?.playerId}
        myCards={privateHand?.cards || []}
        myPickedCardId={runeState?.activePickCardId || null}
        privateRuneResult={privateRuneResult}
        busy={runeBusy}
        onPickCard={handlePickRuneCard}
        onBlockedPick={handleBlockedRunePick}
      />

      {/* มิติพิศวงเนตรคริสตัลส่องมือ (ลับ 100% เห็นเฉพาะผู้ร่าย ไม่พักจั่ว) */}
      <AstralPeekOverlay
        peekSession={!hasActiveDuel && !activeRuneEvent && !activeBerryStorm && !roundResult ? peekSession : null}
        busy={runeBusy}
        onSelectTarget={handleSelectPeekTarget}
        onClose={handleClosePeekSession}
      />

      {/* HUD มุมบน */}
      <ProfileHud
        player={player}
        seatIndex={mySeatIndex}
        connected={connected}
        onlineCount={snapshot?.onlineCount}
        dbMode={snapshot?.db?.mode}
        onOpenPalette={handleOpenPalette}
        onSwitchAccount={handleSwitchAccount}
      />

      <LeaderboardHud
        leaderboard={snapshot?.leaderboard || []}
        seats={snapshot?.seats || []}
        myPlayerId={player?.playerId}
      />

      {/* HUD มุมล่าง (ล็อกพื้นหลังถาวร เหลือเฉพาะฟีดสด + VFX/SFX) */}
      <div>
        <ActivityLogHud logs={snapshot?.recentLogs || []} toast={toast} />
        <AmbienceControlHud
          vfxEnabled={vfxEnabled}
          liteMode={liteMode}
          onToggleLiteMode={handleToggleLiteMode}
          soundEnabled={soundEnabled}
          onToggleVfx={handleToggleVfx}
          onToggleSound={handleToggleSound}
          soundVolume={soundVolume}
          onChangeSoundVolume={handleChangeSoundVolume}
          showResetButton={isPlaying && Boolean(mySeat?.occupied)}
          onResetLobby={handleRequestReset}
          resetBusy={actionBusy}
          buildInfo={CLIENT_BUILD_INFO}
          availableUpdate={availableUpdate}
          checkingUpdate={checkingUpdate}
          onCheckUpdate={checkLatestVersion}
          onReloadUpdate={handleReloadForUpdate}
        />
      </div>

      {/* แถบกดพร้อม */}
      {!isPlaying && !demoStage && (
        <RoundControlBar
          snapshot={snapshot}
          player={player}
          mySeat={mySeat}
          onToggleReady={handleToggleReady}
          onStartRound={handleStartRound}
          onResetLobby={handleRequestReset}
          onAddBot={handleAddBot}
          onRemoveBot={handleRemoveBot}
          busy={actionBusy}
        />
      )}

      {/* ถาดการ์ด 5-6 ใบ */}
      {(Boolean(demoStage) || (!hasActiveDuel && !activeRuneEvent)) && (
        <CardHandTray
          snapshot={effectiveSnapshot}
          privateHand={visiblePrivateHand}
          isDealing={dealRevealCount !== null}
          discardHint={effectiveDiscardHint}
          newlyDrawnCardId={effectiveNewlyDrawnCardId}
          activeBurnVisual={activeBurnVisual}
          activeStormVisual={activeStormVisual}
          activeWitchVisual={activeWitchVisual}
          activeBlackCatWarp={activeBlackCatWarp}
          activeTeaVisual={demoStage ? null : activeTeaVisual}
          activeAcidVisual={demoStage ? null : activeAcidVisual}
          runeState={effectiveRuneState}
          recentRuneId={effectiveRecentRuneId}
          secretRuneCardReveal={effectiveSecretRuneCardReveal}
          runeOrb={effectiveRuneOrb}
          liteMode={liteMode}
          activeBossEvent={activeBossEvent}
          tier3OrbLocked={demoStage ? Boolean(effectiveRuneOrb?.locked) : tier3OrbLocked}
          onArmRune={demoStage ? handleDemoInteractiveNotice : handleArmRune}
          onCancelArmRune={demoStage ? handleDemoInteractiveNotice : handleCancelArmRune}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          busy={actionBusy}
          onDrawDeck={demoStage ? handleDemoInteractiveNotice : handleDrawDeck}
          onTakeDiscard={demoStage ? handleDemoInteractiveNotice : handleTakeDiscard}
          onDiscardCard={demoStage ? handleDemoInteractiveNotice : handleDiscardCard}
          onBlockedDiscard={showToast}
          onDeclareKnock={demoStage ? handleDemoInteractiveNotice : handleDeclareKnock}
          onResetLobby={demoStage ? handleDemoInteractiveNotice : handleRequestReset}
          myPlayerId={effectiveMyPlayerId}
        />
      )}

      {/* หน้าต่างดวลพลังเวท */}
      <MagicDuelModal
        duel={snapshot?.duel}
        myPlayerId={player?.playerId}
        myCards={privateHand?.cards || []}
        myDuelChoice={privateHand?.myDuelChoice}
        privateSwapInfo={privateSwapInfo}
        busy={actionBusy}
        onSubmitChoice={handleSubmitDuelChoice}
        onPickSwapCard={handlePickSwapCard}
      />

      {/* Modals */}
      <AuthModal open={authReady && !player} onAuthenticated={handleAuthenticated} />

      <ThemePickerModal
        open={paletteOpen}
        player={player}
        onClose={handleClosePalette}
        onSave={handleSaveTheme}
      />

      {/* แสงแฟลช Mythic Pull Impact (ลับเฉพาะเจ้าตัวสำหรับ Wild/Epic Rune) */}
      {mythicFlash && (
        <div
          key={mythicFlash.id}
          aria-hidden="true"
          className="mythic-pull-flash-overlay pointer-events-none fixed inset-0 z-[78] flex items-center justify-center"
          style={{
            '--mythic-a': mythicFlash.colorA,
            '--mythic-b': mythicFlash.colorB
          }}
        >
          <div className="mythic-pull-burst-ring w-56 h-56 rounded-full" />
        </div>
      )}

      {/* ซีนปิดเกมน็อกสโลว์คัต (Knock Finisher Showcase 1.45 วิ) */}
      {knockShowcase && (() => {
        const winnerName = knockShowcase.winnerName || knockShowcase.winner?.name || 'ผู้ชนะ';
        const pairs =
          Array.isArray(knockShowcase.winningPairs) && knockShowcase.winningPairs.length > 0
            ? knockShowcase.winningPairs.filter((p) => Array.isArray(p) && p.length > 0)
            : (() => {
                const winCards = Array.isArray(knockShowcase.winningHand)
                  ? knockShowcase.winningHand
                  : Array.isArray(knockShowcase.winnerCards)
                    ? knockShowcase.winnerCards
                    : [];
                const fallbackPairs = [];
                for (let i = 0; i < winCards.length; i += 2) {
                  fallbackPairs.push(winCards.slice(i, i + 2));
                }
                return fallbackPairs;
              })();
        return (
          <div className="knock-finisher-backdrop fixed inset-0 z-[85] flex flex-col items-center justify-center pointer-events-none px-4">
            <div className="knock-finisher-banner flex flex-col items-center gap-3">
              <div className="px-5 py-1.5 rounded-full bg-gradient-to-r from-[#D49A2A] via-[#F59E0B] to-[#D97706] border-2 border-[#FEF08A] text-white text-sm sm:text-base font-black tracking-wider shadow-[0_0_32px_rgba(245,158,11,0.95)]">
                👑 {winnerName} ประกาศน็อก!
              </div>
              {pairs.length > 0 && (
                <div className="flex items-center justify-center gap-2.5 sm:gap-4 flex-wrap">
                  {pairs.slice(0, 3).map((pair, pIdx) => {
                    const r0 = pair[0]?.rank;
                    const r1 = pair[1]?.rank;
                    const hasWild = pair.some(
                      (c) => c?.type === 'golden_wild' || c?.rank === 'WILD' || c?.suit === 'golden'
                    );
                    const pairLabel = hasWild
                      ? '★ คู่ทองคำ'
                      : r0 && r1
                        ? r0 === r1
                          ? `${r0} + ${r1}`
                          : `${r0} + ${r1} = 10`
                        : '';

                    return (
                      <div
                        key={`kf-pair-${pIdx}`}
                        className="knock-finisher-pair relative flex flex-col items-center gap-1.5 px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-[22px] bg-[#FFFDF9]/20 border border-[#FEF08A]/85 backdrop-blur-md shadow-[0_10px_28px_rgba(92,45,12,0.32),0_0_24px_rgba(254,240,138,0.45)]"
                        style={{ animationDelay: `${pIdx * 0.16}s` }}
                      >
                        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                          {pair.map((c, cIdx) => {
                            const isWild =
                              c?.type === 'golden_wild' || c?.rank === 'WILD' || c?.suit === 'golden';
                            const sMeta = isWild
                              ? SUIT_META.golden
                              : SUIT_META[c?.suit] || SUIT_META.hearts;
                            const tiltClass =
                              pair.length === 2 ? (cIdx === 0 ? '-rotate-3' : 'rotate-3') : '';

                            return (
                              <div
                                key={c?.id || `kfc-${pIdx}-${cIdx}`}
                                className={`w-[54px] h-[76px] sm:w-[66px] sm:h-[92px] rounded-[12px] sm:rounded-[14px] border-2 p-1 sm:p-1.5 flex flex-col justify-between shadow-[0_8px_18px_rgba(59,49,43,0.28)] relative overflow-hidden ${tiltClass}`}
                                style={{
                                  background: isWild
                                    ? 'linear-gradient(145deg, #FFFBEB 0%, #FDE047 45%, #F59E0B 100%)'
                                    : sMeta.cardBg,
                                  borderColor: isWild ? '#FFFBEB' : sMeta.borderColor,
                                  color: isWild ? '#78350F' : sMeta.color
                                }}
                              >
                                <div className="flex items-center justify-between leading-none">
                                  <span className="text-sm sm:text-base font-black">
                                    {isWild ? '★' : c?.rank}
                                  </span>
                                  {!isWild && <BerryIcon suit={c?.suit} size={11} />}
                                </div>

                                <div className="flex flex-col items-center justify-center my-auto">
                                  {isWild ? (
                                    <>
                                      <span className="text-xl sm:text-2xl leading-none drop-shadow-sm">
                                        ★
                                      </span>
                                      <span className="text-[8px] font-black tracking-wider mt-0.5">
                                        WILD
                                      </span>
                                    </>
                                  ) : (
                                    <BerryIcon
                                      suit={c?.suit}
                                      size={28}
                                      className="drop-shadow-sm w-6 h-6 sm:w-7 sm:h-7"
                                    />
                                  )}
                                </div>

                                <div className="h-1" />
                              </div>
                            );
                          })}
                        </div>

                        {pairLabel && (
                          <span className="px-2 py-0.5 rounded-full bg-[#3B2618]/80 border border-[#FEF08A]/70 text-[#FEF08A] text-[9.5px] sm:text-[10.5px] font-black tracking-wide leading-none shadow-sm">
                            {pairLabel}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="knock-finisher-title text-3xl sm:text-5xl font-black tracking-widest text-[#FEF08A] drop-shadow-[0_4px_18px_rgba(217,119,6,0.95)]">
                KNOCK!
              </div>
            </div>
          </div>
        );
      })()}

      {/* ปุ่มอีโมตด่วนรอบโต๊ะ (Quick Emote Picker — บนมือถือ <640px อยู่ bottom-[194px] เหนือปุ่มตั้งค่าไม่ทับกัน) */}
      {snapshot?.status === 'playing' && mySeatIndex >= 0 && !demoStage && !hasActiveDuel && (
        <div className="fixed right-2.5 sm:right-4 bottom-[194px] sm:bottom-[206px] z-[44] flex flex-col items-end gap-1.5">
          {emoteMenuOpen && (
            <div className="cozy-glass rounded-2xl p-1.5 border border-white/80 shadow-xl flex items-center gap-1">
              {[
                { emoji: '😏', label: 'ขิง', reaction: 'happy' },
                { emoji: '😱', label: 'เหวอ', reaction: 'panic' },
                { emoji: '🌶️', label: 'เผ็ด!', reaction: 'panic' },
                { emoji: '👏', label: 'เยี่ยม', reaction: 'happy' },
                { emoji: '💦', label: 'เหงื่อตก', reaction: 'panic' }
              ].map((em) => (
                <button
                  key={em.label}
                  type="button"
                  onClick={() => handleSendQuickEmote(mySeatIndex, em.emoji, em.label, em.reaction)}
                  title={em.label}
                  className="w-9 h-9 rounded-xl bg-white/80 hover:bg-[#FEF3C7] active:scale-90 transition flex items-center justify-center text-lg shadow-sm cursor-pointer"
                >
                  {em.emoji}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              playCeramicTap();
              setEmoteMenuOpen((v) => !v);
            }}
            title="ส่งอีโมตด่วน"
            className="w-10 h-10 rounded-full cozy-glass border-2 border-white/90 shadow-lg hover:scale-105 active:scale-95 transition flex items-center justify-center text-lg cursor-pointer"
          >
            {emoteMenuOpen ? '✕' : '😊'}
          </button>
        </div>
      )}

      {/* อีเวนท์ 🦊 กล่องพ่อค้าจิ้งจอก 3D แย่งแตะการ์ดใน 4 วิ */}
      <FoxMarketOverlay
        market={!demoStage && !hasActiveDuel && !roundResult ? snapshot?.activeFoxMarket || null : null}
        myPlayerId={effectiveMyPlayerId}
        busy={foxClaiming}
        onClaimChest={handleClaimFoxChest}
      />

      <KnockStoryModal
        result={roundResult}
        busy={actionBusy}
        onClose={handleCloseKnockResult}
        onPrepareNextRound={handlePrepareNextRound}
      />
    </div>
  );
}