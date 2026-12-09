import { drawGlowSprite, drawStarSprite } from './vfxSprites';

const catSpriteCache = new Map();
const catCardCache = new Map();

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const x = clamp01(t);
  const u = 1 - x;
  return u * u * p0 + 2 * u * x * p1 + x * x * p2;
}

function traceRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function getBlackCatSprite() {
  const hit = catSpriteCache.get('default');
  if (hit) return hit;

  const size = 148;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // ออร่าม่วง-ทองรอบตัวแมวดำ
  const aura = ctx.createRadialGradient(74, 74, 10, 74, 74, 64);
  aura.addColorStop(0, 'rgba(253, 224, 71, 0.52)');
  aura.addColorStop(0.5, 'rgba(124, 58, 237, 0.34)');
  aura.addColorStop(1, 'rgba(15, 10, 28, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(74, 74, 64, 0, Math.PI * 2);
  ctx.fill();

  // หางม้วนโค้ง
  ctx.strokeStyle = '#120B21';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(96, 104);
  ctx.bezierCurveTo(124, 98, 128, 72, 110, 66);
  ctx.stroke();

  // ลำตัว
  ctx.fillStyle = '#140D24';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(72, 98, 28, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // หัว + หูแหลม
  ctx.fillStyle = '#160E28';
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(42, 62);
  ctx.lineTo(39, 32);
  ctx.lineTo(60, 48);
  ctx.lineTo(84, 48);
  ctx.lineTo(105, 32);
  ctx.lineTo(102, 62);
  ctx.quadraticCurveTo(104, 88, 72, 90);
  ctx.quadraticCurveTo(40, 88, 42, 62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ดวงตาเหลืองอำพันคมเรืองแสง
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.ellipse(58, 67, 8.5, 6.2, -0.08, 0, Math.PI * 2);
  ctx.ellipse(86, 67, 8.5, 6.2, 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0D0718';
  ctx.beginPath();
  ctx.ellipse(58, 67, 2.5, 5.4, 0, 0, Math.PI * 2);
  ctx.ellipse(86, 67, 2.5, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(55.5, 64.8, 1.8, 0, Math.PI * 2);
  ctx.arc(83.5, 64.8, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // จมูก + กระดิ่งทอง
  ctx.fillStyle = '#F9A8D4';
  ctx.beginPath();
  ctx.moveTo(72, 78);
  ctx.lineTo(68, 74);
  ctx.lineTo(76, 74);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(72, 93, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  catSpriteCache.set('default', c);
  return c;
}

function getBlackCatCardSprite() {
  const hit = catCardCache.get('default');
  if (hit) return hit;

  const w = 132;
  const h = 188;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#22143B');
  bg.addColorStop(0.55, '#110A1E');
  bg.addColorStop(1, '#2D1446');

  traceRoundedRect(ctx, 5, 5, w - 10, h - 10, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#F59E0B';
  ctx.stroke();

  traceRoundedRect(ctx, 13, 13, w - 26, h - 26, 12);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#C084FC';
  ctx.stroke();

  const catSprite = getBlackCatSprite();
  ctx.drawImage(catSprite, w / 2 - 48, 36, 96, 96);

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ BLACK CAT ✦', w / 2, 26);

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '800 11.5px sans-serif';
  ctx.fillText('แมวดำตามติด', w / 2, 156);

  catCardCache.set('default', c);
  return c;
}

function drawGlowingPawprint(ctx, x, y, size, angleRad, alpha) {
  if (alpha <= 0.01 || size <= 1) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  // อุ้งเท้าหลัก
  ctx.fillStyle = '#FDE047';
  ctx.shadowColor = '#A855F7';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.22, Math.max(0.01, size * 0.42), Math.max(0.01, size * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();

  // นิ้วอุ้งเท้า 4 จุด
  const toes = [
    { x: -0.46, y: -0.18 },
    { x: -0.17, y: -0.44 },
    { x: 0.17, y: -0.44 },
    { x: 0.46, y: -0.18 }
  ];
  for (const t of toes) {
    ctx.beginPath();
    ctx.ellipse(
      t.x * size,
      t.y * size,
      Math.max(0.01, size * 0.16),
      Math.max(0.01, size * 0.21),
      t.x * 0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

export function createBlackCatEffect({
  phase = 'drawn',
  actorSeatIndex = -1,
  mySeatIndex = -1,
  swapSource = 'discard',
  isMobile = false
} = {}) {
  const actorIsMe = actorSeatIndex === mySeatIndex;
  const actorSelector = actorIsMe
    ? '[data-vfx-anchor="hand"]'
    : '[data-seat-orbit="' + actorSeatIndex + '"]';

  const dustCount = isMobile ? 16 : 28;
  const trailDust = Array.from({ length: dustCount }, (_, i) => ({
    lag: 0.018 + (i / dustCount) * 0.24,
    spreadX: (Math.random() - 0.5) * 32,
    spreadY: (Math.random() - 0.5) * 26,
    size: 3.5 + (i % 4) * 2,
    color: i % 3 === 0 ? '#FDE047' : i % 2 === 0 ? '#C084FC' : '#F59E0B'
  }));

  return {
    kind: 'black_cat',
    phase,
    startTime: performance.now(),
    duration: phase === 'discarded' ? 2200 : 2350,
    actorIsMe,
    actorSelector,
    swapSource,
    trailDust,
    isMobile
  };
}

export function renderBlackCatEffect(
  frontCtx,
  backCtx,
  fx,
  elapsed,
  now,
  resolveAnchor,
  drawCrispFlashBlink
) {
  const safeElapsed = Math.max(0, elapsed);
  const tSec = safeElapsed / 1000;
  const { phase, actorIsMe, actorSelector, swapSource, trailDust, isMobile } = fx;

  const deckPos = resolveAnchor(
    '[data-vfx-anchor="deck"]',
    window.innerWidth * 0.45,
    window.innerHeight * 0.44,
    now
  );
  const discardPos = resolveAnchor(
    '[data-vfx-anchor="discard"]',
    window.innerWidth * 0.56,
    window.innerHeight * 0.44,
    now
  );
  const actorPos = resolveAnchor(
    actorSelector,
    window.innerWidth * 0.5,
    actorIsMe ? window.innerHeight * 0.86 : window.innerHeight * 0.34,
    now
  );

  // =========================================================================
  // โหมด 1: จังหวะจั่วเจอแมวดำ (On Draw — การ์ดพลิก -> แมวดำกระโดดเข้ามือ + สลัดไพ่คืนกอง)
  // =========================================================================
  if (phase === 'drawn') {
    const showX = window.innerWidth * 0.5;
    const showY = Math.max(96, deckPos.y - (isMobile ? 48 : 66));

    // 1A) การ์ดแมวดำเด้งพลิกจากกองจั่ว (0 - 780ms)
    if (safeElapsed <= 820) {
      const liftP = Math.max(0.01, easeOutBack(safeElapsed / 320));
      const clampedLift = Math.max(0.01, Math.min(1, liftP));
      const fade = safeElapsed > 540 ? clamp01(1 - (safeElapsed - 540) / 260) : 1;

      const cx = deckPos.x + (showX - deckPos.x) * clampedLift;
      const cy = deckPos.y + (showY - deckPos.y) * clampedLift;
      const flipX =
        safeElapsed < 210
          ? Math.max(0.15, Math.abs(Math.cos(((210 - safeElapsed) / 210) * Math.PI * 0.5)))
          : 1;

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, cx, cy, (isMobile ? 96 : 136) * clampedLift, '#7C3AED', fade * 0.85, '#FDE047');

      const rx = Math.max(0.01, (isMobile ? 52 : 76) * clampedLift);
      const ry = Math.max(0.01, (isMobile ? 20 : 30) * clampedLift);
      frontCtx.strokeStyle = '#FDE047';
      frontCtx.lineWidth = 2.6;
      frontCtx.globalAlpha = fade * 0.9;
      frontCtx.beginPath();
      frontCtx.ellipse(deckPos.x, deckPos.y, rx, ry, 0, 0, Math.PI * 2);
      frontCtx.stroke();
      frontCtx.restore();

      if (fade > 0.02) {
        const cardSprite = getBlackCatCardSprite();
        const cw = (isMobile ? 86 : 114) * Math.min(1.06, 0.55 + clampedLift * 0.5);
        const ch = (isMobile ? 124 : 162) * Math.min(1.06, 0.55 + clampedLift * 0.5);
        frontCtx.save();
        frontCtx.globalAlpha = fade;
        frontCtx.translate(cx, cy);
        frontCtx.scale(flipX, 1);
        frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
        frontCtx.restore();
      }
    }

    // 1B) แมวดำกระโดดโค้งเข้ามือผู้เล่น (520 - 1850ms) + ไพ่เก่าลอยกลับกองจั่ว
    if (safeElapsed >= 500 && safeElapsed <= 2200) {
      const p = easeInOutCubic((safeElapsed - 500) / 1180);
      const ctrlX = (showX + actorPos.x) * 0.5 + (actorPos.x >= showX ? 75 : -75);
      const ctrlY = Math.min(showY, actorPos.y) - (isMobile ? 76 : 115);

      const catX = quadBezier(showX, ctrlX, actorPos.x, p);
      const catY = quadBezier(showY, ctrlY, actorPos.y, p);
      const fadeIn = clamp01((safeElapsed - 500) / 160);
      const fadeOut = safeElapsed > 1680 ? clamp01(1 - (safeElapsed - 1680) / 480) : 1;
      const alpha = fadeIn * fadeOut;

      // รอยเท้าอาถรรพ์เรียงตามเส้นทางกระโดด
      for (let step = 0; step < 5; step += 1) {
        const stepP = 0.14 + step * 0.17;
        if (p < stepP) continue;
        const px = quadBezier(showX, ctrlX, actorPos.x, stepP);
        const py = quadBezier(showY, ctrlY, actorPos.y, stepP);
        const age = p - stepP;
        const pawAlpha = clamp01(1 - age * 1.45) * alpha;
        drawGlowingPawprint(frontCtx, px, py, isMobile ? 10 : 13, step * 0.28 - 0.5, pawAlpha);
      }

      // ละอองดาวหางม่วง-ทอง
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      for (const td of trailDust) {
        const sp = clamp01(p - td.lag);
        const px = quadBezier(showX, ctrlX, actorPos.x, sp) + td.spreadX * Math.sin(tSec * 5 + td.lag * 20);
        const py = quadBezier(showY, ctrlY, actorPos.y, sp) + td.spreadY * Math.cos(tSec * 4 + td.lag * 18);
        const da = Math.max(0, (1 - td.lag / 0.25) * alpha * 0.85);
        drawStarSprite(frontCtx, px, py, td.size * 1.9, td.color, da, tSec * 6);
      }

      // ลำแสงไพ่เก่าที่ถูกแมวดำสลัดคืนเข้ากองจั่ว (สวนทาง)
      const shedP = easeOutCubic((safeElapsed - 680) / 960);
      if (safeElapsed >= 680 && safeElapsed <= 1720) {
        const shedCtrlX = (actorPos.x + deckPos.x) * 0.5 - 88;
        const shedCtrlY = (actorPos.y + deckPos.y) * 0.5 - 64;
        const sx = quadBezier(actorPos.x, shedCtrlX, deckPos.x, shedP);
        const sy = quadBezier(actorPos.y, shedCtrlY, deckPos.y, shedP);
        const sa = Math.sin(shedP * Math.PI);
        drawGlowSprite(frontCtx, sx, sy, isMobile ? 34 : 46, '#C084FC', sa * 0.9, '#FFFFFF');
        drawStarSprite(frontCtx, sx, sy, isMobile ? 20 : 28, '#FDE047', sa, tSec * 10);
      }
      frontCtx.restore();

      // วาดตัวแมวดำกำลังกระโดด
      const sprite = getBlackCatSprite();
      const catSize = (isMobile ? 90 : 124) * (1 - p * 0.16);
      frontCtx.save();
      frontCtx.globalAlpha = alpha;
      frontCtx.translate(catX, catY);
      frontCtx.rotate((p - 0.5) * 0.42);
      frontCtx.drawImage(sprite, -catSize / 2, -catSize / 2, catSize, catSize);
      frontCtx.restore();

      // แฟลชลงจอดที่มือ
      if (safeElapsed >= 1580 && safeElapsed <= 2100) {
        frontCtx.save();
        frontCtx.globalCompositeOperation = 'lighter';
        drawCrispFlashBlink(
          frontCtx,
          actorPos.x,
          actorPos.y,
          (safeElapsed - 1580) / 520,
          isMobile ? 102 : 140,
          '#7C3AED',
          '#FDE047'
        );
        frontCtx.restore();
      }
    }
    return;
  }

  // =========================================================================
  // โหมด 2: จังหวะสลัดแมวดำทิ้ง (On Discard — กระโดดกลับกองจั่ว + รอยเท้าอาถรรพ์สลับไพ่)
  // =========================================================================
  const swapAnchor = swapSource === 'deck' ? deckPos : discardPos;

  // 2A) แมวดำกระโดดโค้งจากมือกลับเข้ากองจั่ว (0 - 1350ms)
  if (safeElapsed <= 1500) {
    const p = easeInOutCubic(safeElapsed / 1180);
    const ctrlX = (actorPos.x + deckPos.x) * 0.5 - (isMobile ? 70 : 118);
    const ctrlY = Math.min(actorPos.y, deckPos.y) - (isMobile ? 84 : 128);
    const cx = quadBezier(actorPos.x, ctrlX, deckPos.x, p);
    const cy = quadBezier(actorPos.y, ctrlY, deckPos.y, p);
    const alpha = safeElapsed > 1120 ? clamp01(1 - (safeElapsed - 1120) / 360) : 1;

    frontCtx.save();
    frontCtx.globalCompositeOperation = 'lighter';
    for (const td of trailDust) {
      const sp = clamp01(p - td.lag);
      const px = quadBezier(actorPos.x, ctrlX, deckPos.x, sp) + td.spreadX * Math.sin(tSec * 5 + td.lag * 22);
      const py = quadBezier(actorPos.y, ctrlY, deckPos.y, sp) + td.spreadY * Math.cos(tSec * 4 + td.lag * 18);
      drawStarSprite(frontCtx, px, py, td.size * 1.85, td.color, Math.max(0, (1 - td.lag / 0.25) * alpha * 0.85), tSec * 7);
    }
    drawGlowSprite(frontCtx, cx, cy, isMobile ? 54 : 76, '#7C3AED', alpha * 0.65, '#FDE047');
    frontCtx.restore();

    const sprite = getBlackCatSprite();
    const drawSize = (isMobile ? 88 : 118) * Math.max(0.32, 1.04 - p * 0.55);
    frontCtx.save();
    frontCtx.globalAlpha = alpha;
    frontCtx.translate(cx, cy);
    frontCtx.rotate(-0.32 + p * 0.68);
    frontCtx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    frontCtx.restore();

    if (safeElapsed >= 1020 && safeElapsed <= 1480) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(
        frontCtx,
        deckPos.x,
        deckPos.y,
        (safeElapsed - 1020) / 460,
        isMobile ? 96 : 132,
        '#7C3AED',
        '#FDE047'
      );
      frontCtx.restore();
    }
  }

  // 2B) รอยเท้าอาถรรพ์ประทับจากมือ <-> กองทิ้ง/กองจั่ว พร้อมแสงสลับไพ่ 2 ทาง (320 - 2150ms)
  if (safeElapsed >= 320 && safeElapsed <= 2180) {
    const local = safeElapsed - 320;
    const p = clamp01(local / 1280);
    const fadeOut = local > 1350 ? clamp01(1 - (local - 1350) / 500) : 1;

    const midX = (actorPos.x + swapAnchor.x) * 0.5;
    const midY = (actorPos.y + swapAnchor.y) * 0.5;
    const angle = Math.atan2(swapAnchor.y - actorPos.y, swapAnchor.x - actorPos.x) + Math.PI * 0.5;

    // ประทับรอยเท้าอาถรรพ์ 6 รอยเรียงตามเส้นสลับไพ่
    for (let i = 0; i < 6; i += 1) {
      const stepT = (i + 0.5) / 6;
      if (p < stepT * 0.82) continue;
      const sideOffset = (i % 2 === 0 ? 1 : -1) * (isMobile ? 9 : 13);
      const px = actorPos.x + (swapAnchor.x - actorPos.x) * stepT + Math.cos(angle) * sideOffset;
      const py = actorPos.y + (swapAnchor.y - actorPos.y) * stepT + Math.sin(angle) * sideOffset;
      const appear = clamp01((p - stepT * 0.82) / 0.16);
      drawGlowingPawprint(frontCtx, px, py, isMobile ? 11 : 14, angle, appear * fadeOut * 0.92);
    }

    // 2 ลำแสงไพ่สลับสวนกัน (มือ -> กองทิ้ง และ กองทิ้ง -> มือ)
    if (local <= 1350) {
      const sp = easeInOutCubic(local / 1180);
      const orbAlpha = Math.sin(sp * Math.PI);

      const x1 = quadBezier(actorPos.x, midX + 54, swapAnchor.x, sp);
      const y1 = quadBezier(actorPos.y, midY - 46, swapAnchor.y, sp);
      const x2 = quadBezier(swapAnchor.x, midX - 54, actorPos.x, sp);
      const y2 = quadBezier(swapAnchor.y, midY + 42, actorPos.y, sp);

      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawGlowSprite(frontCtx, x1, y1, isMobile ? 36 : 48, '#F59E0B', orbAlpha * 0.9, '#FFFFFF');
      drawStarSprite(frontCtx, x1, y1, isMobile ? 22 : 30, '#FEF08A', orbAlpha, tSec * 9);

      drawGlowSprite(frontCtx, x2, y2, isMobile ? 36 : 48, '#A855F7', orbAlpha * 0.9, '#FFFFFF');
      drawStarSprite(frontCtx, x2, y2, isMobile ? 22 : 30, '#E9D5FF', orbAlpha, -tSec * 9);
      frontCtx.restore();
    }
  }
}
