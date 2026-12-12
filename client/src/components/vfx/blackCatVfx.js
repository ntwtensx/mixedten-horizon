import { drawGlowSprite, drawStarSprite } from './vfxSprites';

const shadowCatSpriteCache = new Map();
const blackCatCardCache = new Map();
let cursedPawprintSprite = null;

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

/**
 * สไปรต์แมววิญญาณเงา (Phantom Shadow Cat) แบบเท่คมชัด:
 * - เปลวเงาสีดำ-ม่วงรอบตัว + ตราจันทร์เสี้ยวสีทองกลางหน้าผาก + ดวงตาสีเหลืองอำพันเรืองแสง
 */
function getPhantomBlackCatSprite() {
  const hit = shadowCatSpriteCache.get('phantom');
  if (hit) return hit;

  const size = 176;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // เงาออร่ามิติมืด + วงแสงจันทร์สีทองด้านหลัง
  const darkAura = ctx.createRadialGradient(88, 86, 12, 88, 86, 78);
  darkAura.addColorStop(0, 'rgba(10, 5, 22, 0.92)');
  darkAura.addColorStop(0.54, 'rgba(62, 22, 120, 0.42)');
  darkAura.addColorStop(0.78, 'rgba(245, 158, 11, 0.24)');
  darkAura.addColorStop(1, 'rgba(10, 5, 22, 0)');
  ctx.fillStyle = darkAura;
  ctx.beginPath();
  ctx.arc(88, 86, 78, 0, Math.PI * 2);
  ctx.fill();

  // จันทร์เสี้ยวทองลอยข้างหลังแมว
  ctx.save();
  ctx.fillStyle = '#FDE047';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(118, 46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(110, 42, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // หางเปลวเงาม้วนทรงพลัง (สีดำแกนใน + ขอบทองเรือง)
  ctx.save();
  ctx.strokeStyle = '#090512';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(108, 122);
  ctx.bezierCurveTo(148, 118, 154, 80, 126, 74);
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 122);
  ctx.bezierCurveTo(148, 118, 154, 80, 126, 74);
  ctx.stroke();
  ctx.restore();

  // ลำตัวเพรียวปราดเปรียวสีดำสนิท
  const bodyGrad = ctx.createLinearGradient(56, 84, 118, 148);
  bodyGrad.addColorStop(0, '#1C1230');
  bodyGrad.addColorStop(0.5, '#0B0615');
  bodyGrad.addColorStop(1, '#04020A');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(58, 134);
  ctx.quadraticCurveTo(54, 96, 86, 94);
  ctx.quadraticCurveTo(118, 96, 114, 134);
  ctx.quadraticCurveTo(86, 144, 58, 134);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // หัวแมวทรงคม + หูแหลมตั้ง
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(49, 72);
  ctx.lineTo(44, 30);
  ctx.lineTo(71, 52);
  ctx.lineTo(101, 52);
  ctx.lineTo(128, 30);
  ctx.lineTo(123, 72);
  ctx.quadraticCurveTo(126, 102, 86, 106);
  ctx.quadraticCurveTo(46, 102, 49, 72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // หูด้านในสีม่วงเงา
  ctx.fillStyle = 'rgba(139, 92, 246, 0.55)';
  ctx.beginPath();
  ctx.moveTo(52, 62);
  ctx.lineTo(50, 40);
  ctx.lineTo(66, 54);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(120, 62);
  ctx.lineTo(122, 40);
  ctx.lineTo(106, 54);
  ctx.closePath();
  ctx.fill();

  // ตราจันทร์เสี้ยวสีทองกลางหน้าผาก
  ctx.save();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2.6;
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(86, 61, 5.5, 0.25 * Math.PI, 1.35 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // ดวงตาสีเหลืองอำพันคมกริบเรืองแสง
  ctx.save();
  ctx.shadowColor = '#FDE047';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.ellipse(69, 79, 10.5, 6.4, 0.14, 0, Math.PI * 2);
  ctx.ellipse(103, 79, 10.5, 6.4, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ม่านตาแนวตั้งเฉียบคม
  ctx.fillStyle = '#090412';
  ctx.beginPath();
  ctx.ellipse(69, 79, 2.4, 5.8, 0, 0, Math.PI * 2);
  ctx.ellipse(103, 79, 2.4, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(66.2, 76.8, 1.9, 0, Math.PI * 2);
  ctx.arc(100.2, 76.8, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // ผ้าพันคอเงา + กระดิ่งทองเรืองแสง
  ctx.strokeStyle = '#7C3AED';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 104);
  ctx.quadraticCurveTo(86, 114, 108, 104);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = '#FDE047';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(86, 111, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  shadowCatSpriteCache.set('phantom', c);
  return c;
}

function getBlackCatCardSprite() {
  const hit = blackCatCardCache.get('tarot');
  if (hit) return hit;

  const w = 138;
  const h = 196;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1B0E32');
  bg.addColorStop(0.5, '#090512');
  bg.addColorStop(1, '#24103B');

  traceRoundedRect(ctx, 5, 5, w - 10, h - 10, 18);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#F59E0B';
  ctx.stroke();

  traceRoundedRect(ctx, 13, 13, w - 26, h - 26, 12);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#FEF08A';
  ctx.stroke();

  const catSprite = getPhantomBlackCatSprite();
  ctx.drawImage(catSprite, w / 2 - 54, 34, 108, 108);

  ctx.fillStyle = '#FDE047';
  ctx.font = '900 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦ BLACK CAT ✦', w / 2, 26);

  ctx.fillStyle = '#FFFDF5';
  ctx.font = '800 12px sans-serif';
  ctx.fillText('แมวดำตามติด', w / 2, 162);

  blackCatCardCache.set('tarot', c);
  return c;
}

/**
 * วาดหลุมมิติวาร์ปสีดำสนิทขอบเรืองแสงสีทอง (Dark Eclipse Warp Portal)
 */
function drawDarkWarpPortal(ctx, x, y, radius, alpha, rotRad, tiltRatio = 1) {
  const safeR = Math.max(0.01, radius);
  if (alpha <= 0.01 || safeR < 1) return;

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(x, y);
  ctx.scale(1, Math.max(0.2, tiltRatio));

  // แกนกลางหลุมดำสนิท
  const core = ctx.createRadialGradient(0, 0, safeR * 0.1, 0, 0, safeR);
  core.addColorStop(0, 'rgba(3, 1, 8, 0.98)');
  core.addColorStop(0.62, 'rgba(14, 7, 28, 0.94)');
  core.addColorStop(0.84, 'rgba(109, 40, 217, 0.56)');
  core.addColorStop(0.95, 'rgba(253, 224, 71, 0.86)');
  core.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, safeR, 0, Math.PI * 2);
  ctx.fill();

  // วงแหวนอักขระสีทองหมุนรอบหลุมดำ
  ctx.rotate(rotRad);
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.01, safeR * 0.86), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // วงแหวนเงาสีดำหมุนสวนทาง
  ctx.rotate(-rotRad * 1.9);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.01, safeR * 0.64), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

/**
 * วาดดวงตาแมวสีเหลืองอำพันวาบขึ้นกลางความมืด (ใช้ Glow Sprite แทน shadowBlur สดในลูป)
 */
function drawGlowingCatEyesFlash(ctx, x, y, scale, alpha, openRatio = 1) {
  if (alpha <= 0.01) return;
  const s = Math.max(0.1, scale);
  const clampedAlpha = clamp01(alpha);
  const ry = Math.max(0.4, 7.5 * s * clamp01(openRatio));
  const rx = Math.max(0.4, 15 * s);
  const sep = 24 * s;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawGlowSprite(ctx, x - sep, y, rx * 1.9, '#F59E0B', clampedAlpha * 0.72, '#FEF08A');
  drawGlowSprite(ctx, x + sep, y, rx * 1.9, '#F59E0B', clampedAlpha * 0.72, '#FEF08A');
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = clampedAlpha;
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(x - sep, y, rx, ry, 0.16, 0, Math.PI * 2);
  ctx.ellipse(x + sep, y, rx, ry, -0.16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#070310';
  ctx.beginPath();
  ctx.ellipse(x - sep, y, Math.max(0.3, 3.2 * s), Math.max(0.3, ry * 0.88), 0, 0, Math.PI * 2);
  ctx.ellipse(x + sep, y, Math.max(0.3, 3.2 * s), Math.max(0.3, ry * 0.88), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * วาดรอยกรงเล็บแมวดำขอบทอง 3 แฉกเฉียงคมกริบ (ไม่ใช้ shadowBlur สด และไม่มีเงาตกค้างข้ามแฉก)
 */
function drawClawSlashArcs(ctx, x, y, progress, size, alpha) {
  const p = clamp01(progress);
  if (alpha <= 0.01 || p <= 0.01) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.55);
  ctx.globalAlpha = clamp01(alpha);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  ctx.lineCap = 'round';

  const offsets = [-size * 0.24, 0, size * 0.24];
  offsets.forEach((oy, idx) => {
    const startX = -size * 0.65 + idx * 8;
    const endX = startX + size * 1.3 * easeOutCubic(p);
    const ctrlX = (startX + endX) * 0.5;
    const ctrlY = oy - size * 0.16;
    const decay = 1 - p * 0.35;

    // ชั้นแสงออร่าสีอำพันนุ่มรอบรอยกรงเล็บ (แทน shadowBlur สด)
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
    ctx.lineWidth = Math.max(2.2, (12.5 - Math.abs(idx - 1) * 1.8) * decay);
    ctx.beginPath();
    ctx.moveTo(startX, oy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, oy + 6);
    ctx.stroke();

    // แกนดำคมชัดไร้เงาตกค้างทั้งกรงเล็บ #1, #2, #3
    ctx.strokeStyle = '#090412';
    ctx.lineWidth = Math.max(1.2, (8.5 - Math.abs(idx - 1) * 1.6) * decay);
    ctx.beginPath();
    ctx.moveTo(startX, oy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, oy + 6);
    ctx.stroke();

    // ขอบแสงสีทองเฉียบคม
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = Math.max(0.8, 2.5 * decay);
    ctx.beginPath();
    ctx.moveTo(startX, oy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, oy + 6);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Pre-bake สไปรต์อุ้งเท้าแมว "สีดำสนิทขอบทองเรืองแสง" ครั้งเดียวในหน่วยความจำ
 */
function getCursedBlackPawprintSprite() {
  if (cursedPawprintSprite) return cursedPawprintSprite;

  const canvasSize = 96;
  const center = canvasSize / 2;
  const baseSize = 32;
  const c = document.createElement('canvas');
  c.width = canvasSize;
  c.height = canvasSize;
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(center, center);
  ctx.fillStyle = '#0A0514';
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = baseSize * 0.12;
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 12;

  ctx.beginPath();
  ctx.ellipse(0, baseSize * 0.24, baseSize * 0.44, baseSize * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const toes = [
    { x: -0.48, y: -0.18 },
    { x: -0.17, y: -0.46 },
    { x: 0.17, y: -0.46 },
    { x: 0.48, y: -0.18 }
  ];
  for (const t of toes) {
    ctx.beginPath();
    ctx.ellipse(
      t.x * baseSize,
      t.y * baseSize,
      baseSize * 0.17,
      baseSize * 0.22,
      t.x * 0.34,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  cursedPawprintSprite = c;
  return c;
}

/**
 * วาดอุ้งเท้าแมวจาก Pre-baked Sprite (0 shadowBlur สดในลูป)
 */
function drawCursedBlackPawprint(ctx, x, y, size, angleRad, alpha) {
  if (alpha <= 0.01 || size <= 1) return;
  const sprite = getCursedBlackPawprintSprite();
  const drawDim = size * 3; // สัดส่วนตรงกับ canvasSize 96 / baseSize 32

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(x, y);
  if (angleRad !== 0) ctx.rotate(angleRad);
  ctx.drawImage(sprite, -drawDim / 2, -drawDim / 2, drawDim, drawDim);
  ctx.restore();
}

/**
 * เอฟเฟกต์วาร์ปสีดำ + แสงระเบิดสีทอง + ประทับอุ้งเท้าแมวดำลงบนจุดการ์ดเป้าหมาย
 */
function renderCardDarkWarpGoldBurst(ctx, x, y, localElapsed, isMobile, liteMode, drawCrispFlashBlink) {
  if (localElapsed < 0 || localElapsed > 1450) return;
  const tSec = localElapsed / 1000;

  // 1) หลุมวาร์ปสีดำบีบอัดเปิดมิติ (0 - 440ms)
  if (localElapsed <= 460) {
    const p = clamp01(localElapsed / 420);
    const portalR = (isMobile ? 42 : 58) * Math.sin(p * Math.PI);
    drawDarkWarpPortal(ctx, x, y, portalR, 0.96, tSec * 7.5, 1);
  }

  // 2) แสงระเบิดสีทองสว่างวาบ + วงแหวนช็อกเวฟสีทอง + สะเก็ดทองพุ่งออก (260 - 1020ms)
  if (localElapsed >= 250 && localElapsed <= 1040) {
    const bp = clamp01((localElapsed - 250) / 760);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCrispFlashBlink(ctx, x, y, bp, isMobile ? 116 : 158, '#F59E0B', '#FEF08A');

    // วงแหวนช็อกเวฟทอง 2 ชั้น
    const r1 = Math.max(0.01, (isMobile ? 16 : 22) + easeOutCubic(bp) * (isMobile ? 64 : 92));
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = Math.max(0.6, 4.5 * (1 - bp));
    ctx.globalAlpha = Math.max(0, 1 - bp);
    ctx.beginPath();
    ctx.ellipse(x, y, r1, r1, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (!liteMode) {
      const r2 = Math.max(0.01, (isMobile ? 10 : 14) + easeOutCubic(bp) * (isMobile ? 44 : 64));
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = Math.max(0.5, 2.8 * (1 - bp));
      ctx.globalAlpha = Math.max(0, (1 - bp) * 0.85);
      ctx.beginPath();
      ctx.ellipse(x, y, r2, r2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ลำแสงทองพุ่งระเบิด (ลดลงในโหมดลื่น)
    const rays = liteMode ? 4 : 8;
    for (let i = 0; i < rays; i += 1) {
      const ang = (i / rays) * Math.PI * 2 + 0.35;
      const dist = easeOutCubic(bp) * (isMobile ? 54 : 78);
      const px = x + Math.cos(ang) * dist;
      const py = y + Math.sin(ang) * dist;
      drawStarSprite(ctx, px, py, (isMobile ? 14 : 20) * (1 - bp * 0.45), '#FEF08A', Math.max(0, 1 - bp), ang + tSec * 4);
    }
    ctx.restore();
  }

  // 3) ตราประทับอุ้งเท้าแมวดำขอบทองกลางแสงระเบิดแล้วค่อยๆ จางหาย (300 - 1420ms)
  if (localElapsed >= 300 && localElapsed <= 1420) {
    const pp = clamp01((localElapsed - 300) / 1120);
    const stampScale = pp < 0.22 ? 1.55 - easeOutCubic(pp / 0.22) * 0.55 : 1 + pp * 0.12;
    const pawAlpha = pp < 0.16 ? pp / 0.16 : pp > 0.65 ? clamp01(1 - (pp - 0.65) / 0.35) : 1;
    drawCursedBlackPawprint(ctx, x, y, (isMobile ? 22 : 30) * stampScale, -0.14, pawAlpha);
  }
}

export function createBlackCatEffect({
  phase = 'drawn',
  actorSeatIndex = -1,
  mySeatIndex = -1,
  swapSource = 'discard',
  warpedCardId = null,
  isMobile = false,
  liteMode = false
} = {}) {
  const actorIsMe = actorSeatIndex === mySeatIndex;
  const actorSelector = actorIsMe
    ? '[data-vfx-anchor="hand"]'
    : '[data-seat-orbit="' + actorSeatIndex + '"]';

  // เส้นเงาวาร์ปสีดำ-ทองตามหลังแมว (ลดอนุภาค 65% ใน Lite Mode)
  const baseStreaks = isMobile ? 10 : 16;
  const streakCount = liteMode ? Math.max(4, Math.round(baseStreaks * 0.35)) : baseStreaks;
  const shadowStreaks = Array.from({ length: streakCount }, (_, i) => ({
    lag: 0.02 + (i / streakCount) * 0.18,
    offsetY: (i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 5),
    size: 5 + (i % 3) * 3,
    isGold: i % 3 === 0
  }));

  return {
    kind: 'black_cat',
    phase,
    startTime: performance.now(),
    duration: phase === 'discarded' ? 2450 : 2600,
    actorIsMe,
    actorSelector,
    warpedCardSelector: actorIsMe && warpedCardId ? '[data-card-id="' + warpedCardId + '"]' : null,
    swapSource,
    warpedCardId,
    shadowStreaks,
    isMobile,
    liteMode
  };
}

function resolveWarpedCardCenter(fx, fallbackPos, now, resolveAnchor) {
  if (fx.warpedCardSelector) {
    return resolveAnchor(fx.warpedCardSelector, fallbackPos.x, fallbackPos.y, now);
  }
  return fallbackPos;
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
  const { phase, actorIsMe, actorSelector, swapSource, shadowStreaks, isMobile, liteMode } = fx;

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
  const cardBurstPos = resolveWarpedCardCenter(fx, actorPos, now, resolveAnchor);

  // =========================================================================
  // โหมด 1: จังหวะจั่วเจอแมวดำ (On Draw)
  // =========================================================================
  if (phase === 'drawn') {
    const showX = window.innerWidth * 0.5;
    const showY = Math.max(isMobile ? 252 : 210, Math.min(window.innerHeight * 0.46, deckPos.y - (isMobile ? 20 : 32)));

    // 1A) รอยแยกมิติสีดำเปิดเหนือหัวกองจั่ว + ดวงตาเหลืองอำพันวาบในความมืด (0 - 920ms)
    if (safeElapsed <= 940) {
      const openP = easeOutCubic(safeElapsed / 260);
      const closeP = safeElapsed > 620 ? clamp01(1 - (safeElapsed - 620) / 300) : 1;
      const portalAlpha = openP * closeP;
      const portalR = (isMobile ? 64 : 92) * openP * (0.85 + 0.15 * closeP);

      drawDarkWarpPortal(frontCtx, deckPos.x, deckPos.y, portalR, portalAlpha * 0.92, tSec * 4.5, 0.44);
      drawDarkWarpPortal(frontCtx, showX, showY, portalR * 1.15, portalAlpha * 0.88, -tSec * 5.2, 1);

      // ดวงตาแมวสีเหลืองอำพันวาบเปิดขึ้นในหลุมมืด (80 - 540ms)
      if (safeElapsed >= 60 && safeElapsed <= 560) {
        const ep = clamp01((safeElapsed - 60) / 480);
        const eyeAlpha = ep < 0.25 ? ep / 0.25 : clamp01(1 - (ep - 0.25) / 0.75);
        const eyeOpen = ep < 0.3 ? ep / 0.3 : 1;
        drawGlowingCatEyesFlash(frontCtx, showX, showY - 6, isMobile ? 0.95 : 1.25, eyeAlpha, eyeOpen);
      }
    }

    // 1B) การ์ดแมวดำวาร์ปขึ้น + รอยกรงเล็บสีดำขอบทอง 3 แฉกฟันกลางอากาศ (180 - 920ms)
    if (safeElapsed >= 160 && safeElapsed <= 920) {
      const local = safeElapsed - 160;
      const liftP = Math.max(0.01, easeOutBack(local / 280));
      const clampedLift = Math.max(0.01, Math.min(1, liftP));
      const fade = local > 480 ? clamp01(1 - (local - 480) / 260) : 1;

      const cx = deckPos.x + (showX - deckPos.x) * clampedLift;
      const cy = deckPos.y + (showY - deckPos.y) * clampedLift;

      if (fade > 0.02) {
        const cardSprite = getBlackCatCardSprite();
        const cw = (isMobile ? 92 : 122) * Math.min(1.06, 0.45 + clampedLift * 0.62);
        const ch = (isMobile ? 130 : 174) * Math.min(1.06, 0.45 + clampedLift * 0.62);
        frontCtx.save();
        frontCtx.globalAlpha = fade;
        frontCtx.translate(cx, cy);
        frontCtx.drawImage(cardSprite, -cw / 2, -ch / 2, cw, ch);
        frontCtx.restore();
      }

      if (local >= 160 && local <= 640) {
        const slashP = (local - 160) / 460;
        const slashAlpha = slashP > 0.58 ? clamp01(1 - (slashP - 0.58) / 0.42) : 1;
        drawClawSlashArcs(frontCtx, showX, showY, slashP * 1.35, isMobile ? 115 : 165, slashAlpha);
      }
    }

    // 1C) แมววิญญาณเงากระโดดพุ่งเข้ามือพร้อมเงาติดตา 3 ร่าง + การ์ดเก่าโดนดูดวาร์ปกลับกอง (560 - 1880ms)
    if (safeElapsed >= 540 && safeElapsed <= 1920) {
      const p = easeInOutCubic((safeElapsed - 540) / 1060);
      const ctrlX = (showX + actorPos.x) * 0.5 + (actorPos.x >= showX ? 96 : -96);
      const ctrlY = Math.max(isMobile ? 225 : 175, Math.min(showY, actorPos.y) - (isMobile ? 48 : 82));

      const catX = quadBezier(showX, ctrlX, actorPos.x, p);
      const catY = quadBezier(showY, ctrlY, actorPos.y, p);
      const fadeIn = clamp01((safeElapsed - 540) / 140);
      const fadeOut = safeElapsed > 1520 ? clamp01(1 - (safeElapsed - 1520) / 380) : 1;
      const alpha = fadeIn * fadeOut;

      // รอยเท้าแมวดำขอบทองประทับตามทางกระโดด
      for (let step = 0; step < 4; step += 1) {
        const sp = 0.16 + step * 0.2;
        if (p < sp) continue;
        const px = quadBezier(showX, ctrlX, actorPos.x, sp);
        const py = quadBezier(showY, ctrlY, actorPos.y, sp);
        const pawAlpha = clamp01(1 - (p - sp) * 1.55) * alpha;
        drawCursedBlackPawprint(frontCtx, px, py, isMobile ? 11 : 15, step * 0.32 - 0.4, pawAlpha);
      }

      // เงาเส้นวาร์ปสีดำและประกายทอง
      for (const st of shadowStreaks) {
        const sp = clamp01(p - st.lag);
        const sx = quadBezier(showX, ctrlX, actorPos.x, sp);
        const sy = quadBezier(showY, ctrlY, actorPos.y, sp) + st.offsetY;
        const sa = Math.max(0, (1 - st.lag / 0.2) * alpha);
        if (st.isGold) {
          frontCtx.save();
          frontCtx.globalCompositeOperation = 'lighter';
          drawStarSprite(frontCtx, sx, sy, st.size * 2.1, '#FEF08A', sa * 0.9, tSec * 7);
          frontCtx.restore();
        } else {
          frontCtx.save();
          frontCtx.globalAlpha = sa * 0.65;
          frontCtx.fillStyle = '#090412';
          frontCtx.beginPath();
          frontCtx.ellipse(sx, sy, Math.max(0.01, st.size * 1.6), Math.max(0.01, st.size * 0.7), -0.35, 0, Math.PI * 2);
          frontCtx.fill();
          frontCtx.restore();
        }
      }

      // การ์ดเก่าที่ถูกสลัด: วาร์ปเป็นลูกแก้วเงาดำขอบทองพุ่งกลับกองจั่ว (สวนทาง)
      if (safeElapsed >= 680 && safeElapsed <= 1620) {
        const shedP = easeOutCubic((safeElapsed - 680) / 880);
        const shedCtrlX = (actorPos.x + deckPos.x) * 0.5 - 98;
        const shedCtrlY = (actorPos.y + deckPos.y) * 0.5 - 70;
        const sx = quadBezier(actorPos.x, shedCtrlX, deckPos.x, shedP);
        const sy = quadBezier(actorPos.y, shedCtrlY, deckPos.y, shedP);
        const sa = Math.sin(shedP * Math.PI);
        drawDarkWarpPortal(frontCtx, sx, sy, (isMobile ? 16 : 22) * sa, sa * 0.95, tSec * 12, 1);
      }

      // เงาติดตา 3 ร่าง (Phantom Afterimages) + ตัวแมวดำจริง
      const sprite = getPhantomBlackCatSprite();
      const catSize = (isMobile ? 102 : 138) * (1 - p * 0.14);
      const ghostTotal = liteMode ? 1 : 3;
      for (let ghost = ghostTotal; ghost >= 1; ghost -= 1) {
        const gp = clamp01(p - ghost * 0.055);
        const gx = quadBezier(showX, ctrlX, actorPos.x, gp);
        const gy = quadBezier(showY, ctrlY, actorPos.y, gp);
        frontCtx.save();
        frontCtx.globalAlpha = alpha * (0.34 - ghost * 0.08);
        frontCtx.translate(gx, gy);
        frontCtx.rotate((gp - 0.5) * 0.45);
        frontCtx.drawImage(sprite, -catSize / 2, -catSize / 2, catSize, catSize);
        frontCtx.restore();
      }

      frontCtx.save();
      frontCtx.globalAlpha = alpha;
      frontCtx.translate(catX, catY);
      frontCtx.rotate((p - 0.5) * 0.45);
      frontCtx.drawImage(sprite, -catSize / 2, -catSize / 2, catSize, catSize);
      frontCtx.restore();
    }

    // 1D) จุดวาร์ปสีดำ + แสงระเบิดสีทอง + ประทับอุ้งเท้าแมวดำตรงการ์ดใบใหม่ที่แมวสุ่มมาให้! (200 - 1650ms)
    if (safeElapsed >= 180) {
      renderCardDarkWarpGoldBurst(
        frontCtx,
        cardBurstPos.x,
        cardBurstPos.y,
        safeElapsed - 180,
        isMobile,
        liteMode,
        drawCrispFlashBlink
      );
    }
    return;
  }

  // =========================================================================
  // โหมด 2: จังหวะสลัดแมวดำทิ้ง (On Discard — กระโดดกลับหลุมมิติ + วาร์ปดำระเบิดทองสลับการ์ด)
  // =========================================================================
  const swapAnchor = swapSource === 'deck' ? deckPos : discardPos;

  // 2A) แมววิญญาณเงาตีลังกากระโดดโค้งกลับเข้าหลุมมิติดำเหนือหัวกองจั่ว (0 - 1520ms)
  if (safeElapsed <= 1560) {
    const p = easeInOutCubic(safeElapsed / 1120);
    const ctrlX = (actorPos.x + deckPos.x) * 0.5 - (isMobile ? 76 : 126);
    const ctrlY = Math.max(isMobile ? 235 : 175, Math.min(actorPos.y, deckPos.y) - (isMobile ? 52 : 84));
    const cx = quadBezier(actorPos.x, ctrlX, deckPos.x, p);
    const cy = quadBezier(actorPos.y, ctrlY, deckPos.y, p);
    const alpha = safeElapsed > 1060 ? clamp01(1 - (safeElapsed - 1060) / 360) : 1;

    // หลุมมิติดำเปิดรอรับบนกองจั่ว
    if (safeElapsed >= 450 && safeElapsed <= 1540) {
      const lp = (safeElapsed - 450) / 1090;
      const pAlpha = lp < 0.2 ? lp / 0.2 : lp > 0.72 ? clamp01(1 - (lp - 0.72) / 0.28) : 1;
      drawDarkWarpPortal(frontCtx, deckPos.x, deckPos.y, (isMobile ? 54 : 78) * pAlpha, pAlpha * 0.95, -tSec * 6.5, 0.48);
    }

    // เงาติดตา 3 ร่าง + ตัวแมวดำจริงตีลังกากลับเข้ากองจั่ว
    const sprite = getPhantomBlackCatSprite();
    const drawSize = (isMobile ? 98 : 132) * Math.max(0.28, 1.06 - p * 0.58);
    const discardGhosts = liteMode ? 1 : 3;
    for (let ghost = discardGhosts; ghost >= 1; ghost -= 1) {
      const gp = clamp01(p - ghost * 0.055);
      const gx = quadBezier(actorPos.x, ctrlX, deckPos.x, gp);
      const gy = quadBezier(actorPos.y, ctrlY, deckPos.y, gp);
      frontCtx.save();
      frontCtx.globalAlpha = alpha * (0.32 - ghost * 0.08);
      frontCtx.translate(gx, gy);
      frontCtx.rotate(-0.35 + gp * 0.95);
      frontCtx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      frontCtx.restore();
    }

    frontCtx.save();
    frontCtx.globalAlpha = alpha;
    frontCtx.translate(cx, cy);
    frontCtx.rotate(-0.35 + p * 0.95);
    frontCtx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    frontCtx.restore();

    // ดวงตาเหลืองอำพันขยิบวาบเหนือหลุมมิติดำก่อนปิดหายลงกองจั่ว (960 - 1520ms)
    if (safeElapsed >= 960 && safeElapsed <= 1520) {
      const ep = clamp01((safeElapsed - 960) / 560);
      const eyeAlpha = ep < 0.25 ? ep / 0.25 : clamp01(1 - (ep - 0.25) / 0.75);
      drawGlowingCatEyesFlash(frontCtx, deckPos.x, deckPos.y - 26, isMobile ? 0.85 : 1.1, eyeAlpha, 1 - ep * 0.35);
      drawClawSlashArcs(frontCtx, deckPos.x, deckPos.y - 10, ep * 1.4, isMobile ? 84 : 118, eyeAlpha * 0.8);
    }
  }

  // 2B) รอยเท้าแมวดำขอบทองประทับสลับการ์ด 2 ทาง (มือ <-> กองทิ้ง/กองจั่ว) (220 - 2200ms)
  if (safeElapsed >= 220 && safeElapsed <= 2240) {
    const local = safeElapsed - 220;
    const p = clamp01(local / 1180);
    const fadeOut = local > 1420 ? clamp01(1 - (local - 1420) / 560) : 1;
    const angle = Math.atan2(swapAnchor.y - actorPos.y, swapAnchor.x - actorPos.x) + Math.PI * 0.5;

    const pawCount = liteMode ? 3 : 6;
    for (let i = 0; i < pawCount; i += 1) {
      const stepT = (i + 0.5) / pawCount;
      if (p < stepT * 0.76) continue;
      const sideOffset = (i % 2 === 0 ? 1 : -1) * (isMobile ? 10 : 14);
      const px = actorPos.x + (swapAnchor.x - actorPos.x) * stepT + Math.cos(angle) * sideOffset;
      const py = actorPos.y + (swapAnchor.y - actorPos.y) * stepT + Math.sin(angle) * sideOffset;
      const appear = clamp01((p - stepT * 0.76) / 0.16);
      drawCursedBlackPawprint(frontCtx, px, py, isMobile ? 12 : 16, angle, appear * fadeOut * 0.95);
    }

    // หลุมวาร์ปสีดำ 2 ลูกสวนทางกัน (การ์ดเก่าไปกองทิ้ง <-> การ์ดใหม่วาร์ปเข้ามือ)
    if (local <= 1120) {
      const sp = easeInOutCubic(local / 1020);
      const midX = (actorPos.x + swapAnchor.x) * 0.5;
      const midY = (actorPos.y + swapAnchor.y) * 0.5;
      const orbAlpha = Math.sin(sp * Math.PI);

      const x1 = quadBezier(actorPos.x, midX + 62, swapAnchor.x, sp);
      const y1 = quadBezier(actorPos.y, midY - 52, swapAnchor.y, sp);
      const x2 = quadBezier(swapAnchor.x, midX - 62, cardBurstPos.x, sp);
      const y2 = quadBezier(swapAnchor.y, midY + 46, cardBurstPos.y, sp);

      drawDarkWarpPortal(frontCtx, x1, y1, (isMobile ? 18 : 25) * orbAlpha, orbAlpha, tSec * 12, 1);
      drawDarkWarpPortal(frontCtx, x2, y2, (isMobile ? 20 : 28) * orbAlpha, orbAlpha, -tSec * 12, 1);
    }

    // แสงระเบิดสีทองที่กองทิ้ง (ใบที่ถูกสลับออกไป)
    if (local >= 420 && local <= 1220) {
      frontCtx.save();
      frontCtx.globalCompositeOperation = 'lighter';
      drawCrispFlashBlink(
        frontCtx,
        swapAnchor.x,
        swapAnchor.y,
        (local - 420) / 800,
        isMobile ? 96 : 132,
        '#F59E0B',
        '#FEF08A'
      );
      frontCtx.restore();
    }
  }

  // 2C) เอฟเฟกต์วาร์ปสีดำ + แสงระเบิดสีทอง + ประทับอุ้งเท้าแมวดำตรงการ์ดใบใหม่ที่สลับเข้ามาในมือ (160 - 1650ms)
  if (safeElapsed >= 160) {
    renderCardDarkWarpGoldBurst(
      frontCtx,
      cardBurstPos.x,
      cardBurstPos.y,
      safeElapsed - 160,
      isMobile,
      liteMode,
      drawCrispFlashBlink
    );
  }
}
