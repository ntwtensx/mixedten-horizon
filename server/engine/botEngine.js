import { memoryStore, createEmptySeat, pushActivityLog } from '../models/db.js';
import { getLeaderboard } from './playerService.js';
import {
  getPublicTableSnapshot,
  getOnlinePlayerIds,
  cancelRoundCountdown,
  togglePlayerReady,
  submitResetLobbyVote,
  resetRoundToLobby,
  syncResetVoteAfterSeatLeave
} from './tableSessionEngine.js';
import { isTableActionBlocked } from './eventDirector.js';
import {
  performDrawFromDeck,
  performTakeLatestDiscard,
  performDiscardCard,
  performDeclareKnock,
  submitDuelChoice,
  submitDuelSwapCard
} from './mixedTenEngine.js';
import { resolveFairyPick } from './fairyEngine.js';
import { claimFoxMarketChest } from './foxMarketEngine.js';
import { submitRuneCardPick, getPrivateRuneState, armPlayerRune } from './runeEngine.js';
import { gameActionQueue } from './actionQueue.js';

const BOT_PROFILES = [
  {
    playerId: 'bot_fox',
    name: 'บอทจิ้งจอก',
    avatar: '🦊',
    outfit: 'mage-robe',
    staff: 'crystal-orb',
    theme: { start: '#F59E0B', end: '#D97706', angle: 135 }
  },
  {
    playerId: 'bot_cat',
    name: 'บอทแมวส้ม',
    avatar: '🐱',
    outfit: 'cozy-scarf',
    staff: 'berry-wand',
    theme: { start: '#FB7185', end: '#E11D48', angle: 135 }
  },
  {
    playerId: 'bot_rabbit',
    name: 'บอทกระต่าย',
    avatar: '🐰',
    outfit: 'berry-knight',
    staff: 'crescent-moon',
    theme: { start: '#38BDF8', end: '#0284C7', angle: 135 }
  },
  {
    playerId: 'bot_owl',
    name: 'บอทนกฮูก',
    avatar: '🦉',
    outfit: 'alchemist',
    staff: 'star-scepter',
    theme: { start: '#A78BFA', end: '#7C3AED', angle: 135 }
  }
];

export function isBotPlayerId(playerId) {
  return typeof playerId === 'string' && playerId.startsWith('bot_');
}

function getNumericRank(rank) {
  if (rank === 'A') return 1;
  const n = Number(rank);
  return Number.isFinite(n) ? n : 0;
}

function cardsFormPair(a, b) {
  if (!a || !b) return false;
  if (a.type === 'black_cat' || b.type === 'black_cat') return false;
  if (a.suit === 'golden' || a.rank === 'WILD' || b.suit === 'golden' || b.rank === 'WILD') return true;
  if (['10', 'J', 'Q', 'K'].includes(a.rank) && a.rank === b.rank) return true;
  const na = getNumericRank(a.rank);
  const nb = getNumericRank(b.rank);
  return na > 0 && nb > 0 && na + nb === 10;
}

function canHandKnock(hand = []) {
  if (!Array.isArray(hand) || hand.length !== 6) return false;
  if (hand.some((c) => c?.type === 'black_cat')) return false;

  function solve(rem) {
    if (rem.length === 0) return true;
    const [first, ...rest] = rem;
    for (let i = 0; i < rest.length; i += 1) {
      if (cardsFormPair(first, rest[i])) {
        const next = rest.filter((_, idx) => idx !== i);
        if (solve(next)) return true;
      }
    }
    return false;
  }
  return solve(hand);
}

function pickBestDiscardCard(hand = []) {
  if (!Array.isArray(hand) || hand.length === 0) return null;
  // 1. สลัดแมวดำทิ้งก่อนเสมอ
  const blackCat = hand.find((c) => c?.type === 'black_cat');
  if (blackCat) return blackCat;

  // 2. กรองเอาเฉพาะใบที่ทิ้งได้ (ห้ามทิ้งเบอร์รี่ทองคำ Wild)
  const discardable = hand.filter((c) => c && c.suit !== 'golden' && c.rank !== 'WILD');
  if (discardable.length === 0) return hand[0];

  // 3. หาใบที่ไม่ได้จับคู่กับใบอื่นในมือ
  const unpaired = discardable.filter((card) => {
    const others = hand.filter((o) => o.id !== card.id);
    return !others.some((o) => cardsFormPair(card, o));
  });

  if (unpaired.length > 0) {
    return unpaired[Math.floor(Math.random() * unpaired.length)];
  }
  return discardable[Math.floor(Math.random() * discardable.length)];
}

function pickSafeEventCard(hand = []) {
  const safe = hand.filter(
    (c) =>
      c &&
      c.type !== 'black_cat' &&
      !c.veilProtected &&
      c.suit !== 'golden' &&
      c.rank !== 'WILD'
  );
  if (safe.length > 0) return safe[Math.floor(Math.random() * safe.length)];
  const fallback = hand.filter((c) => c && c.type !== 'black_cat' && !c.veilProtected);
  return fallback[0] || hand[0] || null;
}

export async function addBotToTable() {
  const { room } = memoryStore;
  const emptySeat = room.seats.find((s) => !s.occupied);
  if (!emptySeat) {
    throw new Error('โต๊ะเต็ม 4 ขาแล้ว เพิ่มบอทไม่ได้จ้า');
  }

  const usedIds = new Set(room.seats.filter((s) => s.occupied).map((s) => s.playerId));
  const profile = BOT_PROFILES.find((p) => !usedIds.has(p.playerId)) || {
    ...BOT_PROFILES[0],
    playerId: `bot_${Date.now().toString(36)}`,
    name: `บอท #${emptySeat.seatIndex + 1}`
  };

  const joinedMidRound = room.status === 'playing';
  emptySeat.occupied = true;
  emptySeat.online = true;
  emptySeat.ready = !joinedMidRound;
  emptySeat.isBot = true;
  emptySeat.waitingNextRound = joinedMidRound;
  emptySeat.playerId = profile.playerId;
  emptySeat.name = profile.name;
  emptySeat.avatar = profile.avatar;
  emptySeat.avatarImage = '';
  emptySeat.outfit = profile.outfit;
  emptySeat.staff = profile.staff;
  emptySeat.theme = { ...profile.theme };
  emptySeat.coins = 1000;
  emptySeat.wins = 0;
  emptySeat.cardCount = 0;

  if (room.status === 'starting') {
    cancelRoundCountdown();
  }

  await pushActivityLog({
    type: 'join',
    actorName: profile.name,
    actorAvatar: profile.avatar,
    message: `🤖 เพิ่ม ${profile.name} เข้าโต๊ะ`,
    accent: profile.theme.start
  });

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  return {
    bot: profile,
    seatIndex: emptySeat.seatIndex,
    snapshot: getPublicTableSnapshot(),
    leaderboard,
    toastText: `🤖 เพิ่ม ${profile.name}`
  };
}

export async function removeBotFromTable() {
  const { room } = memoryStore;
  if (room.status === 'playing') {
    throw new Error('กำลังเล่นกันอยู่ เตะบอทออกกลางคันไม่ได้นะ!');
  }

  const botSeats = room.seats.filter((s) => s.occupied && isBotPlayerId(s.playerId));
  if (botSeats.length === 0) {
    throw new Error('ไม่มีบอทบนโต๊ะ');
  }

  const targetSeat = botSeats[botSeats.length - 1];
  const removedId = targetSeat.playerId;
  const removedName = targetSeat.name;
  const removedAvatar = targetSeat.avatar;
  room.seats[targetSeat.seatIndex] = createEmptySeat(targetSeat.seatIndex);

  if (room.status === 'starting') {
    cancelRoundCountdown();
  }
  await syncResetVoteAfterSeatLeave(removedId);

  await pushActivityLog({
    type: 'leave',
    actorName: removedName,
    actorAvatar: removedAvatar,
    message: `🤖 นำ ${removedName} ออกจากโต๊ะ`,
    accent: '#8C7A6B'
  });

  const leaderboard = await getLeaderboard(getOnlinePlayerIds());
  return {
    removedName,
    snapshot: getPublicTableSnapshot(),
    leaderboard,
    toastText: `🤖 ลบ ${removedName}`
  };
}

let botLoopTimer = null;
let botTickBusy = false;

function pickBestFairyOptionIndex(hand = [], options = []) {
  if (!Array.isArray(options) || options.length <= 1) return 0;
  const numVal = (r) => (r === 'A' ? 1 : ['2', '3', '4', '5', '6', '7', '8', '9'].includes(r) ? Number(r) : null);
  const sameRankOnly = new Set(['10', 'J', 'Q', 'K']);

  let bestIdx = 0;
  let bestScore = -1;

  options.forEach((opt, idx) => {
    if (!opt) return;
    let score = 0;
    if (opt.type === 'golden_wild' || opt.rank === 'WILD') score += 10;
    const v = numVal(opt.rank);
    for (const h of hand) {
      if (!h) continue;
      if (sameRankOnly.has(opt.rank) && h.rank === opt.rank) score += 5;
      const hv = numVal(h.rank);
      if (v !== null && hv !== null && v + hv === 10) score += 5;
      if (opt.suit && h.suit === opt.suit) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

function tryArmBotRune(botId) {
  try {
    if (Math.random() > 0.28) return;
    const state = getPrivateRuneState(botId);
    const bag = state?.bag || state?.runes || [];
    if (!Array.isArray(bag) || bag.length === 0) return;

    const usable = bag.find(
      (r) =>
        r &&
        !r.armed &&
        ['sticky_honey', 'acidic_brew', 'spore_veil', 'frost_seal', 'chrono_sandglass', 'inferno_chili', 'phantom_bloom', 'mischief_tea', 'carousel', 'black_hole'].includes(
          r.type
        )
    );
    if (!usable) return;

    const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
    const options =
      usable.type === 'sticky_honey'
        ? { suit: suits[Math.floor(Math.random() * suits.length)] }
        : usable.type === 'acidic_brew'
          ? { pile: Math.random() < 0.6 ? 'deck' : 'discard' }
          : {};

    armPlayerRune(botId, usable.id, options);
  } catch {
    // ข้ามเงียบๆ หากเงื่อนไขรูนยังไม่พร้อม
  }
}

export function startBotLoop({ emitFullSync, emitBotActionResult }) {
  if (botLoopTimer) return;

  botLoopTimer = setInterval(() => {
    if (botTickBusy) return;
    botTickBusy = true;

    gameActionQueue
      .enqueue('bot:tick', async () => {
        const { room } = memoryStore;
        const botSeats = room.seats.filter((s) => s.occupied && isBotPlayerId(s.playerId));
        if (botSeats.length === 0) return;

        // 1. ยืนยันขอเริ่มรอบใหม่ให้อัตโนมัติถ้ามีคำขอค้างอยู่
        if (room.resetVote && Array.isArray(room.resetVote.requiredPlayerIds)) {
          for (const seat of botSeats) {
            const alreadyVoted =
              Boolean(room.resetVote.votes?.[seat.playerId]) ||
              Boolean(room.resetVote.approvedPlayerIds?.includes(seat.playerId));
            if (room.resetVote.requiredPlayerIds.includes(seat.playerId) && !alreadyVoted) {
              const res = submitResetLobbyVote(seat.playerId, true);
              if (res?.approvedAll) {
                await resetRoundToLobby({ playerId: seat.playerId });
              }
              await emitFullSync(
                res?.toastText || null,
                res?.approvedAll ? '#DC2626' : '#2A9D8F',
                Boolean(res?.approvedAll)
              );
              return;
            }
          }
        }

        // 2. ช่วงรอเริ่มรอบ: ให้บอทกดพร้อมอัตโนมัติผ่าน togglePlayerReady เพื่อให้เริ่มนับถอยหลังได้ปกติ
        if (room.status === 'waiting') {
          let lastRes = null;
          for (const seat of botSeats) {
            if (!seat.ready) {
              lastRes = await togglePlayerReady({ playerId: seat.playerId, ready: true });
            }
          }
          if (lastRes) {
            await emitFullSync(lastRes.toastMsg || null, '#2A9D8F', true);
          }
          return;
        }

        if (room.status !== 'playing') return;

        // 2.5 อีเวนต์ 🦊 กล่องพ่อค้าจิ้งจอก — บอทรอเปิดไพ่หลังนับ 3-2-1 แล้วค่อยแย่งแตะใบที่เข้าคู่กับมือ
        if (room.activeFoxMarket) {
          const nowTs = Date.now();
          const revealAt = room.activeFoxMarket.revealAt || 0;
          const isOpen = Boolean(room.activeFoxMarket.revealed || (revealAt > 0 && nowTs >= revealAt));
          const sinceReveal = nowTs - revealAt;
          if (isOpen && sinceReveal >= 850) {
            const pendingBot = botSeats.find(
              (s) =>
                !s.waitingNextRound &&
                !room.activeFoxMarket.claimedPlayerIds.includes(s.playerId)
            );
            const openChests = room.activeFoxMarket.chests.filter((c) => !c.claimedByPlayerId);
            if (pendingBot && openChests.length > 0) {
              const bHand = room.hands?.[pendingBot.playerId] || [];
              let bestChest = openChests[0];
              let bestScore = -1;
              for (const ch of openChests) {
                let sc = 0;
                if (ch.card && bHand.some((h) => cardsFormPair(h, ch.card))) sc += 6;
                if (ch.card && ['10', 'J', 'Q', 'K', '5'].includes(ch.card.rank)) sc += 1;
                if (sc > bestScore) {
                  bestScore = sc;
                  bestChest = ch;
                }
              }
              const res = await claimFoxMarketChest(pendingBot.playerId, bestChest.index);
              await emitBotActionResult('fox_claim', res, res?.toast?.text || null, '#D97706');
              return;
            }
          }
          return;
        }

        // 3. อีเวนต์เลือกพรนางฟ้า
        if (room.activeFairyPick && isBotPlayerId(room.activeFairyPick.playerId)) {
          const fairyBotId = room.activeFairyPick.playerId;
          const choiceIndex = pickBestFairyOptionIndex(
            room.hands?.[fairyBotId] || [],
            room.activeFairyPick.options || []
          );
          const res = await resolveFairyPick(fairyBotId, { choiceIndex });
          await emitBotActionResult('fairy_resolve', res, res?.toast?.text || res?.toastText || null, '#D98A4E');
          return;
        }

        // 4. อีเวนต์ดวลพลังเวท (เป่ายิ้งฉุบ / เลือกการ์ดสลับ)
        if (room.duel) {
          const duel = room.duel;
          if (duel.phase === 'choosing') {
            const choices = ['rock', 'paper', 'scissors'];
            if (isBotPlayerId(duel.challengerId) && !duel.choices?.[duel.challengerId]) {
              const res = await submitDuelChoice({
                playerId: duel.challengerId,
                choice: choices[Math.floor(Math.random() * 3)]
              });
              await emitBotActionResult('duel_choice', res, res?.toastText || null, '#8A6BC1');
              return;
            }
            if (isBotPlayerId(duel.defenderId) && !duel.choices?.[duel.defenderId]) {
              const res = await submitDuelChoice({
                playerId: duel.defenderId,
                choice: choices[Math.floor(Math.random() * 3)]
              });
              await emitBotActionResult('duel_choice', res, res?.toastText || null, '#8A6BC1');
              return;
            }
          } else if (duel.phase === 'picking_swap' && isBotPlayerId(duel.winnerId)) {
            const hand = room.hands?.[duel.winnerId] || [];
            const card = pickBestDiscardCard(hand);
            if (card) {
              const res = await submitDuelSwapCard({
                playerId: duel.winnerId,
                cardId: card.id
              });
              await emitBotActionResult('duel_swap', res, res?.toastText || null, '#2A9D8F');
              return;
            }
          }
          return;
        }

        // 5. อีเวนต์รูน (วงเวียนสลับการ์ด / หลุมดำดูดการ์ด)
        if (room.activeRuneEvent && room.activeRuneEvent.phase === 'picking') {
          const ev = room.activeRuneEvent;
          for (const seat of botSeats) {
            const isParticipant = Array.isArray(ev.participants)
              ? ev.participants.some((p) => p.playerId === seat.playerId)
              : Boolean(ev.participantIds?.includes(seat.playerId));
            const alreadyPicked = Boolean(ev.picks?.[seat.playerId]);
            if (isParticipant && !alreadyPicked) {
              const hand = room.hands?.[seat.playerId] || [];
              const card = pickSafeEventCard(hand);
              if (card) {
                const res = await submitRuneCardPick(seat.playerId, card.id);
                if (!res?.resolved) {
                  await emitFullSync(res?.toastText || null, '#6C3CE9', false);
                }
                return;
              }
            }
          }
          return;
        }

        // 6. รออีเวนต์ใหญ่บนโต๊ะจบก่อน (Single Source of Truth จาก EventDirector)
        if (isTableActionBlocked()) {
          return;
        }

        // 7. เทิร์นปกติของบอท
        const activeSeat = room.seats[room.activeSeatIndex];
        if (!activeSeat || !activeSeat.occupied || !isBotPlayerId(activeSeat.playerId)) return;

        const botId = activeSeat.playerId;
        const hand = room.hands?.[botId] || [];

        // เว้นจังหวะให้อนิเมชันและเสียงของตาก่อนหน้าเล่นจบก่อนบอทลงมือ (ยกเว้นโดนพริกไฟเร่งเวลา)
        const activeChili = Boolean(room.cursesByPlayer?.[botId]?.infernoChili);
        const sinceLastAction = room.lastAction?.at ? Date.now() - Number(room.lastAction.at) : 9999;
        if (!activeChili && sinceLastAction < 900) return;

        if (room.turnPhase === 'draw') {
          const topDiscard = room.discardPile?.[room.discardPile.length - 1] || null;
          const canDrawDeck = room.deck.length > 0 || room.discardPile.length > 1;
          const forceTakeDiscard = !canDrawDeck && Boolean(topDiscard);
          const hasAcidOnDiscard = Boolean(room.tableTraps?.acidDiscard);
          const hasFrostOnDiscard = Boolean(room.tableTraps?.frostSeal);
          const hasSporeOnDiscard = Boolean(room.tableTraps?.sporeVeil);
          const wantsDiscard =
            topDiscard &&
            !hasAcidOnDiscard &&
            !hasFrostOnDiscard &&
            (hasSporeOnDiscard
              ? Math.random() < 0.16
              : canHandKnock([...hand, topDiscard]) || hand.some((c) => cardsFormPair(c, topDiscard)));

          tryArmBotRune(botId);
          if (forceTakeDiscard || wantsDiscard) {
            const res = await performTakeLatestDiscard(botId);
            await emitBotActionResult('take_discard', res, res?.toastText || null, '#2A9D8F');
          } else {
            const res = await performDrawFromDeck(botId);
            await emitBotActionResult('draw_deck', res, res?.toastText || null, '#D98A4E');
          }
          return;
        }

        if (room.turnPhase === 'discard') {
          if (canHandKnock(hand)) {
            const res = await performDeclareKnock(botId);
            await emitBotActionResult('knock', res, res?.toastText || '👑 ประกาศน็อก!', '#D49A2A');
            return;
          }
          const cardToDiscard = pickBestDiscardCard(hand);
          if (cardToDiscard) {
            const res = await performDiscardCard(botId, cardToDiscard.id);
            await emitBotActionResult('discard', res, res?.toastText || null, '#C95B49');
          }
        }
      })
      .catch((err) => {
        console.warn('[BOT] tick skipped:', err?.message || err);
      })
      .finally(() => {
        botTickBusy = false;
      });
  }, 1300);
}
