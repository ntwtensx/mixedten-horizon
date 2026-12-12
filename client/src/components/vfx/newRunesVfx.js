import { drawGlowSprite, drawMistSprite, drawStarSprite, traceRoundedRect } from './vfxSprites';

const SUIT_HEX = {
  hearts: { a: '#E55362', b: '#FDE047', deep: '#9F1239' },
  diamonds: { a: '#D9548B', b: '#FDE047', deep: '#831843' },
  clubs: { a: '#3B7FB8', b: '#FDE047', deep: '#1E3A8A' },
  spades: { a: '#6A4FA3', b: '#FDE047', deep: '#3B0764' }
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function getTableOrbitMetrics() {
  const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const h = typeof window !== 'undefined' ? window.innerHeight : 720;
  let cx = w * 0.5;
  let cy = h * 0.43;

  if (typeof document !== 'undefined') {
    const deckEl = document.querySelector('[data-vfx-anchor="deck"]');
    const discEl = document.querySelector('[data-vfx-anchor="discard"]');
    if (deckEl && discEl) {
      const dr = deckEl.getBoundingClientRect();
      const cr = discEl.getBoundingClientRect();
      if (dr.width > 0 && cr.width > 0) {
        cx = (dr.left + dr.width / 2 + cr.left + cr.width / 2) / 2;
        cy = (dr.top + dr.height / 2 + cr.top + cr.height / 2) / 2;
      }
    }
  }

  const rx = Math.min(w * 0.36, 290);
  const ry = Math.min(h * 0.22, 162);
  return { cx, cy, rx, ry };
}

const _seatHeadCache = new Map();

function resolveSeatHeadLive(seatIndex, fallbackX, fallbackY) {
  if (typeof document === 'undefined' || seatIndex === undefined || seatIndex === null) {
    return { x: fallbackX, y: fallbackY };
  }
  const now = performance.now();
  const hit = _seatHeadCache.get(seatIndex);
  if (hit && now - hit.at < 250) {
    return hit.pos;
  }
  const el = document.querySelector(`[data-seat-index="${seatIndex}"]`);
  if (!el) return { x: fallbackX, y: fallbackY };
  const r = el.getBoundingClientRect();
  if (!r || (r.width === 0 && r.height === 0)) return { x: fallbackX, y: fallbackY };
  const pos = { x: r.left + r.width / 2, y: r.top - 22 };
  _seatHeadCache.set(seatIndex, { at: now, pos });
  return pos;
}

// =============================================================================
// 🦉 นกฮูกตัวเป็นๆ ใหญ่ คมชัด (โหมดบิน & โหมดเกาะหัวเหยื่อ) — ไม่ใช่เงาผี!
// =============================================================================
function drawLivingFlyingOwl(ctx, x, y, headingRad, wingPhase, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  const bank = Math.sin(headingRad) * 0.22;
  const facingLeft = Math.cos(headingRad) < 0;
  ctx.rotate(bank);
  ctx.scale((facingLeft ? -1 : 1) * scale, scale);
  ctx.globalAlpha = alpha;

  const flap = Math.sin(wingPhase);
  const wingTipY = -30 + flap * 42;
  const wingMidY = -18 + flap * 22;

  // เงาใต้ลำตัวเบาๆ ให้ดูมีน้ำหนักเป็นตัวเป็นๆ
  ctx.save();
  ctx.globalAlpha = alpha * 0.22;
  ctx.fillStyle = '#1C140E';
  ctx.beginPath();
  ctx.ellipse(0, 26, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // หางขนน้ำตาลลายแถบ
  ctx.fillStyle = '#5C3A21';
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(-42, 14);
  ctx.lineTo(-37, 4);
  ctx.lineTo(-42, -5);
  ctx.lineTo(-16, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ปีกหลัง (สีน้ำตาลเข้มมีลายขนนกชัดเจน)
  ctx.fillStyle = '#6B4226';
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.quadraticCurveTo(-22, wingMidY - 12, -48, wingTipY - 6);
  ctx.quadraticCurveTo(-24, wingMidY + 12, 8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ลำตัวอวบแน่นสีน้ำตาลทอง + ท้องสีครีมอบอุ่นมีลายจุดขนนก
  const bodyGrad = ctx.createLinearGradient(-18, -16, 22, 16);
  bodyGrad.addColorStop(0, '#6B4226');
  bodyGrad.addColorStop(0.5, '#A46936');
  bodyGrad.addColorStop(1, '#F5E6CC');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#3A2212';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(2, 1, 24, 15.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // หน้าอกสีครีมลายขนนก
  ctx.fillStyle = '#FDF4E3';
  ctx.beginPath();
  ctx.ellipse(10, 6, 14, 9.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9A6334';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(6 + i * 5, 6 + (i % 2) * 2.5, 2.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // ซองจดหมายข่าวสารผูกครั่งแดงใต้กรงเล็บ
  ctx.save();
  ctx.translate(6, 20);
  ctx.rotate(0.08);
  ctx.fillStyle = '#FFFDF5';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.8;
  traceRoundedRect(ctx, -11, -7, 22, 14, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11, -5.5);
  ctx.lineTo(0, 2);
  ctx.lineTo(11, -5.5);
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, 1.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // หัวกลมใหญ่ + แผ่นใบหน้านกฮูกสีครีม + หูขนตั้ง
  ctx.fillStyle = '#9C6233';
  ctx.strokeStyle = '#3A2212';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(21, -7, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // หูขนตั้ง 2 ข้าง
  ctx.fillStyle = '#6B4226';
  ctx.beginPath();
  ctx.moveTo(13, -17);
  ctx.lineTo(9, -27);
  ctx.lineTo(19, -19);
  ctx.moveTo(23, -18);
  ctx.lineTo(27, -28);
  ctx.lineTo(30, -16);
  ctx.fill();
  ctx.stroke();

  // แผ่นหน้าสีครีม + ดวงตาเหลืองอำพันคมกริบ
  ctx.fillStyle = '#FFF5E1';
  ctx.beginPath();
  ctx.ellipse(25, -6.5, 9.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(27, -7.5, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(28, -7.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(26.4, -9, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // จะงอยปากสีเหลืองเข้ม
  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(33, -7);
  ctx.lineTo(40, -3.5);
  ctx.lineTo(32, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ปีกหน้า (ใหญ่ กางกว้าง มีปลายขนนก 3 ชั้นชัดเจน)
  const wingGrad = ctx.createLinearGradient(-46, wingTipY, 14, 6);
  wingGrad.addColorStop(0, '#F5E6CC');
  wingGrad.addColorStop(0.35, '#B7793E');
  wingGrad.addColorStop(0.75, '#784724');
  wingGrad.addColorStop(1, '#523018');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(-12, wingMidY - 18, -46, wingTipY);
  ctx.quadraticCurveTo(-38, wingTipY + 11, -28, wingTipY + 12);
  ctx.quadraticCurveTo(-22, wingMidY + 17, -10, wingMidY + 16);
  ctx.quadraticCurveTo(0, 10, 12, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // เส้นลายขนนกบนปีกหน้า
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-20, wingMidY, -38, wingTipY + 4);
  ctx.moveTo(0, 3);
  ctx.quadraticCurveTo(-14, wingMidY + 7, -28, wingTipY + 10);
  ctx.stroke();

  ctx.restore();
}

function drawPerchedLivingOwl(ctx, x, y, tSec, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  const breatheY = Math.sin(tSec * 3.2) * 1.6;
  const headTilt = Math.sin(tSec * 1.45) * 0.11;
  const isBlinking = (tSec % 2.6) > 2.46;
  ctx.translate(0, breatheY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // รัศมีทองอบอุ่นด้านหลังตัวนกฮูก
  drawGlowSprite(ctx, 0, -18, 52, '#F59E0B', alpha * 0.34, '#FEF3C7');

  // กรงเล็บเกาะอยู่บนหัวเหยื่อ
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  [-11, -7, -3, 3, 7, 11].forEach((tx) => {
    ctx.beginPath();
    ctx.moveTo(tx, 14);
    ctx.lineTo(tx, 21);
    ctx.stroke();
  });

  // ลำตัวนั่งหุบปีกทรงอวบน่ารักและคมชัด
  const bodyGrad = ctx.createLinearGradient(0, -20, 0, 20);
  bodyGrad.addColorStop(0, '#8D5524');
  bodyGrad.addColorStop(0.55, '#6B4226');
  bodyGrad.addColorStop(1, '#4A2C18');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -4, 24, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ปีกหุบซ้าย-ขวา (ขยับนิดๆ ตามลมหายใจ)
  const wingShift = Math.sin(tSec * 2.4) * 1.2;
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.ellipse(-20 - wingShift, -2, 8.5, 19, 0.18, 0, Math.PI * 2);
  ctx.ellipse(20 + wingShift, -2, 8.5, 19, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ท้องสีครีมอบอุ่น + ลายจุดขนนก
  ctx.fillStyle = '#FDF4E3';
  ctx.beginPath();
  ctx.ellipse(0, 1, 15.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9A6334';
  ctx.lineWidth = 1.6;
  [
    [-6, -4], [0, -2], [6, -4],
    [-8, 3], [0, 5], [8, 3],
    [-4, 10], [4, 10]
  ].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.arc(fx, fy, 2.3, 0.2, Math.PI - 0.2);
    ctx.stroke();
  });

  // ส่วนหัว (เอียงคอและกระพริบตาได้!)
  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(headTilt);

  // หูขนตั้ง 2 ข้าง
  ctx.fillStyle = '#5C3A21';
  ctx.strokeStyle = '#2B180C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(-22, -23);
  ctx.lineTo(-7, -14);
  ctx.moveTo(16, -8);
  ctx.lineTo(22, -23);
  ctx.lineTo(7, -14);
  ctx.fill();
  ctx.stroke();

  // วงศีรษะกลม
  ctx.fillStyle = '#9C6233';
  ctx.beginPath();
  ctx.ellipse(0, -2, 20.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // แผ่นหน้ารูปหัวใจสีครีม
  ctx.fillStyle = '#FFF5E1';
  ctx.beginPath();
  ctx.ellipse(-7.5, -1, 9.5, 9.5, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, -1, 9.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // ดวงตากลมโตคู่สีเหลืองอำพัน (กระพริบตาเป็นจังหวะ)
  if (isBlinking) {
    ctx.strokeStyle = '#2B180C';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.5, -1.5);
    ctx.quadraticCurveTo(-7.5, 2.5, -2.5, -1.5);
    ctx.moveTo(2.5, -1.5);
    ctx.quadraticCurveTo(7.5, 2.5, 12.5, -1.5);
    ctx.stroke();
  } else {
    [-7.5, 7.5].forEach((ex) => {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#2B180C';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex, -1.5, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, -1.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 1.8, -3.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // จะงอยปากตรงกลาง
  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.8, 2);
  ctx.lineTo(3.8, 2);
  ctx.lineTo(0, 9.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

// =============================================================================
// ตัววาดวัตถุรูนอื่นๆ (โหลน้ำผึ้ง / ขวดกรด / พริกไฟ / กุหลาบหลอน / ถ้วยชา / การ์ดเปื้อนน้ำผึ้ง)
// =============================================================================
function drawHoneyJar(ctx, x, y, tiltRad, scale, alpha, accentColor, honeyFillRatio = 0.72) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 2, 50, '#F59E0B', alpha * 0.45, '#FEF08A');

  ctx.beginPath();
  ctx.moveTo(-14, -19);
  ctx.lineTo(14, -19);
  ctx.quadraticCurveTo(16, -13, 19, -8);
  ctx.bezierCurveTo(25, 2, 24, 19, 16, 25);
  ctx.quadraticCurveTo(0, 29, -16, 25);
  ctx.bezierCurveTo(-24, 19, -25, 2, -19, -8);
  ctx.quadraticCurveTo(-16, -13, -14, -19);
  ctx.closePath();

  const jarGrad = ctx.createLinearGradient(-20, -18, 20, 26);
  jarGrad.addColorStop(0, 'rgba(255, 251, 235, 0.94)');
  jarGrad.addColorStop(0.35, 'rgba(253, 224, 71, 0.78)');
  jarGrad.addColorStop(1, 'rgba(217, 119, 6, 0.88)');
  ctx.fillStyle = jarGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  const liquidTop = 26 - 44 * clamp01(honeyFillRatio);
  const liqGrad = ctx.createLinearGradient(0, liquidTop, 0, 28);
  liqGrad.addColorStop(0, '#FDE047');
  liqGrad.addColorStop(0.45, '#F59E0B');
  liqGrad.addColorStop(1, accentColor || '#B45309');
  ctx.fillStyle = liqGrad;
  ctx.fillRect(-28, liquidTop, 56, 48);
  ctx.restore();

  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.fillStyle = accentColor || '#D94B5A';
  traceRoundedRect(ctx, -15, -16, 30, 6.5, 3);
  ctx.fill();

  ctx.fillStyle = '#FEF3C7';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.9;
  traceRoundedRect(ctx, -15.5, -25, 31, 7.5, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.beginPath();
  ctx.ellipse(-9.5, 3, 3.4, 10, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStickyDraggedCard(ctx, x, y, rot, scale, alpha, accentColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // ตัวการ์ดเล็กสีครีมขอบทอง
  ctx.fillStyle = '#FFFDF6';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  traceRoundedRect(ctx, -18, -26, 36, 52, 7);
  ctx.fill();
  ctx.stroke();

  // คราบน้ำผึ้งข้นเคลือบด้านบนของการ์ด
  ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
  traceRoundedRect(ctx, -17, -25, 34, 14, [6, 6, 3, 3]);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-9, -11, 5, 0, Math.PI);
  ctx.arc(3, -10, 6.5, 0, Math.PI);
  ctx.arc(12, -12, 4, 0, Math.PI);
  ctx.fill();

  // สัญลักษณ์ผลเบอร์รี่ตรงกลาง
  ctx.fillStyle = accentColor || '#D94B5A';
  ctx.beginPath();
  ctx.arc(0, 6, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawAcidFlask(ctx, x, y, tiltRad, scale, alpha, liquidRatio = 0.75) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 6, 48, '#84CC16', alpha * 0.48, '#BEF264');

  ctx.beginPath();
  ctx.moveTo(-7, -23);
  ctx.lineTo(7, -23);
  ctx.lineTo(7, -10);
  ctx.lineTo(22, 16);
  ctx.quadraticCurveTo(24, 23, 16, 24);
  ctx.lineTo(-16, 24);
  ctx.quadraticCurveTo(-24, 23, -22, 16);
  ctx.lineTo(-7, -10);
  ctx.closePath();

  ctx.fillStyle = 'rgba(11, 31, 20, 0.88)';
  ctx.fill();

  ctx.save();
  ctx.clip();
  const topY = 24 - 36 * clamp01(liquidRatio);
  const acidGrad = ctx.createLinearGradient(0, topY, 0, 26);
  acidGrad.addColorStop(0, '#D9F99D');
  acidGrad.addColorStop(0.45, '#84CC16');
  acidGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = acidGrad;
  ctx.fillRect(-26, topY, 52, 42);
  ctx.restore();

  ctx.strokeStyle = '#ECFCCB';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#D9F99D';
  traceRoundedRect(ctx, -10, -26, 20, 4.5, 2);
  ctx.fill();

  ctx.restore();
}

function drawChiliComet(ctx, x, y, rot, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 42, '#EF4444', alpha * 0.65, '#FDE047');

  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -10);
  ctx.quadraticCurveTo(16, -16, 20, -13);
  ctx.stroke();

  const chGrad = ctx.createLinearGradient(12, -10, -16, 16);
  chGrad.addColorStop(0, '#FEF08A');
  chGrad.addColorStop(0.35, '#F97316');
  chGrad.addColorStop(0.78, '#DC2626');
  chGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = chGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(11, -10);
  ctx.bezierCurveTo(18, -2, 16, 12, 4, 18);
  ctx.bezierCurveTo(-6, 23, -18, 19, -20, 12);
  ctx.bezierCurveTo(-12, 11, -6, 7, -1, 0);
  ctx.bezierCurveTo(3, -6, 6, -11, 11, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPhantomRose(ctx, x, y, bloomP, rot, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(0.4 + bloomP * 0.9, 0.4 + bloomP * 0.9);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 56, '#9333EA', alpha * 0.62, '#F43F5E');

  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * i) / 6);
    const pGrad = ctx.createRadialGradient(0, -10, 2, 0, -14, 18);
    pGrad.addColorStop(0, '#F5D0FE');
    pGrad.addColorStop(0.5, '#A855F7');
    pGrad.addColorStop(1, '#4C0519');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#FBCFE8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -14 * bloomP, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4; a += 0.25) {
    const r = a * 1.45;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.restore();
}

function drawTeaCup(ctx, x, y, swayRad, scale, alpha, tSec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swayRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  drawGlowSprite(ctx, 0, 0, 46, '#10B981', alpha * 0.5, '#A7F3D0');

  ctx.strokeStyle = 'rgba(167, 243, 208, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k += 1) {
    ctx.beginPath();
    const ox = k * 8;
    const wave = Math.sin(tSec * 8 + k) * 3.5;
    ctx.moveTo(ox, -10);
    ctx.quadraticCurveTo(ox + wave, -18, ox - wave, -26);
    ctx.stroke();
  }

  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(14, 3, 6.5, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  const cupGrad = ctx.createLinearGradient(-15, -6, 15, 18);
  cupGrad.addColorStop(0, '#6EE7B7');
  cupGrad.addColorStop(0.55, '#10B981');
  cupGrad.addColorStop(1, '#065F46');
  ctx.fillStyle = cupGrad;
  ctx.strokeStyle = '#FFFDF5';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-15, -6);
  ctx.lineTo(15, -6);
  ctx.lineTo(13, 8);
  ctx.quadraticCurveTo(10, 18, 0, 18);
  ctx.quadraticCurveTo(-10, 18, -13, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.ellipse(0, -6, 15, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHoneycombRipple(ctx, cx, cy, r, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, 3.4 * alpha);
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r * 0.62;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

// =============================================================================
// สร้าง Effect Object (หน่วงเวลาให้ผู้เล่นมองทันชัดเจนทุกจังหวะ)
// =============================================================================
export function createNewRuneFxEffect(payload = {}) {
  const {
    type = 'sticky_honey_place',
    fromX = window.innerWidth * 0.5,
    fromY = window.innerHeight * 0.5,
    toX = window.innerWidth * 0.5,
    toY = window.innerHeight * 0.45,
    suit = 'hearts',
    discardedCount = 2,
    targetSeatIndex = null,
    durationMs = 6000,
    mobile = false,
    liteMode = false
  } = payload;

  const sMeta = SUIT_HEX[suit] || SUIT_HEX.hearts;
  const orbit = getTableOrbitMetrics();

  let duration = 1850;
  if (type === 'sticky_honey_place') duration = 2900;
  else if (type === 'sticky_honey_trigger') duration = 2250;
  else if (type === 'sticky_honey_cluster_discard') duration = 2800;
  else if (type === 'news_owl_peek') duration = 3800 + Math.max(4000, Number(durationMs) || 6000); // ~9.8 วิ
  else if (type === 'acidic_brew_place') duration = 2550;
  else if (type === 'acidic_brew_trigger') duration = 2650;
  else if (type === 'mischief_tea_cast') duration = 2000;
  else if (type === 'mischief_tea_trigger') duration = 3800;
  else if (type === 'inferno_chili_explode') duration = 2200;
  else if (type === 'inferno_chili_cast') duration = 1850;
  else if (type === 'phantom_bloom_cast' || type === 'phantom_bloom_trigger') duration = 2150;

  let colorA = '#F59E0B';
  let colorB = '#FEF08A';
  if (type.startsWith('sticky_honey')) {
    colorA = sMeta.a;
    colorB = '#FBBF24';
  } else if (type.startsWith('inferno_chili')) {
    colorA = '#EF4444';
    colorB = '#FDE047';
  } else if (type.startsWith('phantom_bloom')) {
    colorA = '#A855F7';
    colorB = '#F43F5E';
  } else if (type.startsWith('acidic_brew')) {
    colorA = '#84CC16';
    colorB = '#D9F99D';
  } else if (type.startsWith('mischief_tea')) {
    colorA = '#10B981';
    colorB = '#A7F3D0';
  } else if (type === 'news_owl_peek') {
    colorA = '#D97706';
    colorB = '#FEF3C7';
  }

  const pScale = liteMode ? 0.35 : 1;
  const pCount = Math.max(6, Math.round((mobile ? 20 : 32) * pScale));
  const particles = Array.from({ length: pCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.38;
    return {
      ang,
      dist: 28 + Math.random() * 88,
      size: 3 + Math.random() * 5,
      delay: Math.random() * 0.35,
      speed: 0.75 + Math.random() * 0.9,
      spin: (Math.random() - 0.5) * 7,
      ox: (Math.random() - 0.5) * 44,
      oy: (Math.random() - 0.5) * 28,
      tint: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
    };
  });

  const featherCount = Math.max(5, Math.round((mobile ? 14 : 22) * pScale));
  const halfFeathers = Math.ceil(featherCount / 2);
  const feathers = Array.from({ length: featherCount }, (_, i) => ({
    spawnTimeMs: i < halfFeathers ? 200 + i * 160 : duration - 1650 + (i - halfFeathers) * 140,
    driftX: (Math.random() - 0.5) * 52,
    driftY: 26 + Math.random() * 44,
    rot0: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 4.5,
    size: 6 + Math.random() * 4,
    cream: i % 2 === 0
  }));

  const ctrlX = (fromX + toX) / 2 + (fromX <= toX ? -48 : 48);
  const ctrlY = Math.min(fromY, toY) - 96;

  return {
    kind: 'new_rune_fx',
    fxType: type,
    startTime: performance.now(),
    duration,
    fromX,
    fromY,
    toX,
    toY,
    ctrlX,
    ctrlY,
    orbit,
    discardedCount: Math.max(1, Math.min(6, Number(discardedCount) || 2)),
    targetSeatIndex,
    colorA,
    colorB,
    particles,
    feathers
  };
}

// =============================================================================
// เรนเดอร์แต่ละรูน
// =============================================================================
function renderHoneyJarPour(ctx, fx, p) {
  const hoverX = fx.toX + 36;
  const hoverY = fx.toY - 82;
  let jarX = hoverX;
  let jarY = hoverY;
  let tilt = 0;
  let scale = 1.05;
  let alpha = 1;
  let fillRatio = 0.82;

  if (p < 0.22) {
    const t = easeOutCubic(p / 0.22);
    jarX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    jarY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 70, hoverY, t);
    scale = 0.6 + t * 0.55;
    tilt = -0.15 * t;
  } else if (p < 0.78) {
    const pt = (p - 0.22) / 0.56;
    const tiltEase = pt < 0.18 ? easeOutCubic(pt / 0.18) : pt > 0.86 ? 1 - (pt - 0.86) / 0.14 : 1;
    tilt = -2.04 * tiltEase;
    jarY = hoverY + Math.sin(pt * Math.PI * 3) * 2.5;
    scale = 1.15;
    fillRatio = 0.82 - pt * 0.56;

    if (pt > 0.1 && pt < 0.92) {
      const pourP = clamp01((pt - 0.1) / 0.22);
      const endFade = pt > 0.78 ? clamp01(1 - (pt - 0.78) / 0.14) : 1;
      const mouthX = jarX - 22;
      const mouthY = jarY - 12;
      const curEndY = mouthY + (fx.toY - mouthY) * easeOutCubic(pourP);
      const curEndX = mouthX + (fx.toX - mouthX) * easeOutCubic(pourP);

      ctx.save();
      ctx.globalAlpha = 0.94 * endFade;
      const streamGrad = ctx.createLinearGradient(mouthX, mouthY, fx.toX, fx.toY);
      streamGrad.addColorStop(0, '#FEF08A');
      streamGrad.addColorStop(0.5, '#F59E0B');
      streamGrad.addColorStop(1, fx.colorA);
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = (10 + Math.sin(pt * 22) * 2) * endFade;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(mouthX - 10, (mouthY + curEndY) * 0.5, curEndX, curEndY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 253, 240, 0.8)';
      ctx.lineWidth = 2.8 * endFade;
      ctx.beginPath();
      ctx.moveTo(mouthX - 2, mouthY + 2);
      ctx.quadraticCurveTo(mouthX - 11, (mouthY + curEndY) * 0.5, curEndX - 2, curEndY);
      ctx.stroke();
      ctx.restore();

      if (pourP > 0.72) {
        const splP = clamp01((pt - 0.26) / 0.66);
        drawGlowSprite(ctx, fx.toX, fx.toY, 28 + splP * 48, fx.colorA, 0.58 * endFade, '#FEF08A');
        drawHoneycombRipple(ctx, fx.toX, fx.toY, 18 + splP * 56, '#FEF08A', 0.88 * (1 - splP));
        if (splP > 0.3) {
          const spl2 = (splP - 0.3) / 0.7;
          drawHoneycombRipple(ctx, fx.toX, fx.toY, 15 + spl2 * 50, fx.colorA, 0.8 * (1 - spl2));
        }

        ctx.save();
        ctx.globalAlpha = 0.82 * endFade;
        ctx.fillStyle = fx.colorB;
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, 15 + splP * 26, 10 + splP * 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let i = 0; i < 12; i += 1) {
          const ptItem = fx.particles[i];
          const dp = (splP * 1.4 + ptItem.delay) % 1;
          const dx = fx.toX + Math.cos(ptItem.ang) * (18 + dp * 44);
          const dy = fx.toY - Math.sin(dp * Math.PI) * 34 + dp * 14;
          ctx.save();
          ctx.globalAlpha = (1 - dp) * 0.92 * endFade;
          ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : fx.colorA;
          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(1.8, 5 * (1 - dp * 0.45)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  } else {
    const outP = (p - 0.78) / 0.22;
    jarY = hoverY - outP * 26;
    scale = 1.15 * (1 - outP * 0.32);
    alpha = 1 - outP;
    fillRatio = 0.26;
    drawStarSprite(ctx, hoverX, jarY, 32 * (1 - outP), '#FEF08A', alpha, outP * 4);
  }

  drawHoneyJar(ctx, jarX, jarY, tilt, scale, alpha, fx.colorA, fillRatio);
}

/**
 * 🍯 น้ำผึ้งดึงการ์ดที่ติดเหนียวออกจากมือไปพร้อมกัน (หน่วงช้าลงให้เห็นการ์ดถูกใยน้ำผึ้งยืดดึงชัดเจน)
 */
function renderStickyHoneyClusterPull(ctx, fx, p) {
  const isDump = fx.fxType === 'sticky_honey_cluster_discard';
  const cardCount = isDump ? Math.max(2, fx.discardedCount) : 1;

  // เฟส 1 (0 -> 0.28): ใยน้ำผึ้งยึดเกาะการ์ด + ดึงตึง | เฟส 2 (0.28 -> 0.84): ค่อยๆ ดึงการ์ดตามกันเป็นขบวนลงกองทิ้ง | เฟส 3 (0.84 -> 1): ลงกองทิ้งพร้อมคลื่นรวงผึ้ง
  const leadP = easeInOutCubic(clamp01((p - 0.14) / 0.68));
  const leadX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, leadP);
  const leadY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, leadP);
  const globalFade = p > 0.85 ? clamp01((1 - p) / 0.15) : 1;

  // เส้นใยน้ำผึ้งข้น 5 เส้นยืดเชื่อมจากมือไปหาการ์ดที่กำลังถูกดึง
  ctx.save();
  ctx.globalAlpha = 0.9 * globalFade;
  for (let s = 0; s < 5; s += 1) {
    const offset = (s - 2) * 14;
    const midSag = 26 * Math.sin(p * Math.PI);
    ctx.strokeStyle = s % 2 === 0 ? '#FBBF24' : fx.colorA;
    ctx.lineWidth = Math.max(2, (6.5 - Math.abs(s - 2) * 1.1) * (1 - leadP * 0.35));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx.fromX + offset, fx.fromY);
    ctx.quadraticCurveTo(
      (fx.fromX + leadX) * 0.5 + offset * 0.8,
      (fx.fromY + leadY) * 0.5 + midSag,
      leadX + offset * 0.25,
      leadY
    );
    ctx.stroke();
  }
  ctx.restore();

  // วาดการ์ดที่ติดเหนียวถูกดึงตามกันออกไปเป็นขบวน (ชัดเจนว่าดึงการ์ดในมือออกไปด้วย!)
  if (isDump) {
    for (let c = cardCount - 1; c >= 0; c -= 1) {
      const lag = c * 0.095;
      const cp = easeInOutCubic(clamp01((p - 0.12 - lag) / 0.66));
      const spreadX = (c - (cardCount - 1) / 2) * 26 * (1 - cp * 0.72);
      const cx = quadBezier(fx.fromX + spreadX, fx.ctrlX + spreadX * 0.5, fx.toX, cp);
      const cy = quadBezier(fx.fromY, fx.ctrlY - c * 10, fx.toY, cp);
      const cAlpha = cp >= 0.96 ? clamp01((1 - p) / 0.14) : clamp01(p * 5);
      const rot = (c - (cardCount - 1) / 2) * 0.18 * (1 - cp) + Math.sin(p * 8 + c) * 0.08;
      drawStickyDraggedCard(ctx, cx, cy, rot, 1.04 - cp * 0.14, cAlpha, fx.colorA);
    }
  } else {
    drawGlowSprite(ctx, leadX, leadY, 36 * globalFade, fx.colorA, 0.75 * globalFade, '#FEF08A');
  }

  // คลื่นรวงผึ้งที่จุดหมาย
  if (p > 0.68) {
    const bp = clamp01((p - 0.68) / 0.32);
    drawHoneycombRipple(ctx, fx.toX, fx.toY, 16 + bp * 64, '#FEF08A', (1 - bp) * 0.9);
    drawHoneycombRipple(ctx, fx.toX, fx.toY, 10 + bp * 44, fx.colorA, (1 - bp) * 0.8);
  }
}

/**
 * 🦉 นกฮูกตัวเป็นๆ ใหญ่ชัดเจน:
 * 1) บินวนรอบโต๊ะ 1 รอบ (0 -> 1.85s)
 * 2) โฉบลงเกาะบนหัวเหยื่อ (1.85s -> 2.35s)
 * 3) เกาะอยู่บนหัวเหยื่อนานตามเวลาส่องการ์ดเต็ม ~6 วินาที (2.35s -> duration - 1.65s)
 * 4) กางปีกบินขึ้นวนรอบโต๊ะอีก 1 รอบแล้วบินจากไป (duration - 1.65s -> duration)
 */
function renderLivingNewsOwl(ctx, fx, elapsed) {
  const { cx, cy, rx, ry } = fx.orbit;
  const total = fx.duration;
  const tOrbitIn = 1850;
  const tLand = 2350;
  const tLeaveStart = Math.max(tLand + 1500, total - 1650);
  const tSec = elapsed / 1000;

  const head = resolveSeatHeadLive(fx.targetSeatIndex, fx.toX, fx.toY - 22);
  const startAngle = Math.PI * 0.55;

  const orbitPointAt = (ratio) => {
    const ang = startAngle - ratio * Math.PI * 2;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry - Math.sin(ratio * Math.PI * 2) * 14;
    const dx = Math.sin(ang) * rx;
    const dy = -Math.cos(ang) * ry;
    return { x, y, heading: Math.atan2(dy, dx), scale: 1.15 + Math.sin(ang) * 0.18 };
  };

  // ขนนกน้ำตาลทอง/ครีมที่ร่วงพลิ้วระหว่างบินเข้าและบินออก
  for (const f of fx.feathers) {
    const ageMs = elapsed - f.spawnTimeMs;
    if (ageMs < 0 || ageMs > 1250) continue;
    const age = ageMs / 1250;
    let ox = cx;
    let oy = cy;
    if (f.spawnTimeMs < tOrbitIn) {
      const p0 = orbitPointAt(f.spawnTimeMs / tOrbitIn);
      ox = p0.x;
      oy = p0.y;
    } else {
      const leaveRatio = clamp01((f.spawnTimeMs - tLeaveStart) / (total - tLeaveStart));
      const p0 = orbitPointAt(leaveRatio);
      ox = p0.x;
      oy = p0.y;
    }
    const sway = Math.sin(age * 8 + f.rot0) * 14;
    ctx.save();
    ctx.translate(ox + f.driftX * age + sway, oy + f.driftY * age);
    ctx.rotate(f.rot0 + age * f.spin);
    ctx.globalAlpha = (1 - age) * 0.92;
    ctx.fillStyle = f.cream ? '#FDF4E3' : '#B7793E';
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size * 1.45, f.size * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // เฟส 1: บินวนรอบโต๊ะ 1 รอบเต็ม
  if (elapsed < tOrbitIn) {
    const u = elapsed / tOrbitIn;
    const pos = orbitPointAt(u);
    const alpha = u < 0.08 ? u / 0.08 : 1;
    drawLivingFlyingOwl(ctx, pos.x, pos.y, pos.heading, tSec * 14, pos.scale, alpha);
    return;
  }

  // เฟส 2: โฉบจากวงโคจรลงเกาะบนหัวเหยื่อ
  if (elapsed < tLand) {
    const u = easeInOutCubic((elapsed - tOrbitIn) / (tLand - tOrbitIn));
    const startPos = orbitPointAt(1);
    const ctrlX = (startPos.x + head.x) * 0.5;
    const ctrlY = Math.min(startPos.y, head.y) - 70;
    const x = quadBezier(startPos.x, ctrlX, head.x, u);
    const y = quadBezier(startPos.y, ctrlY, head.y, u);
    const nx = quadBezier(startPos.x, ctrlX, head.x, Math.min(1, u + 0.04));
    const ny = quadBezier(startPos.y, ctrlY, head.y, Math.min(1, u + 0.04));
    drawLivingFlyingOwl(ctx, x, y, Math.atan2(ny - y, nx - x), tSec * 16, 1.24 - u * 0.08, 1);
    return;
  }

  // เฟส 3: เกาะนิ่งบนหัวเหยื่อตลอดเวลาส่องการ์ด 6 วิ (กระพริบตา เอียงคอ มีแสงสแกนสีทอง)
  if (elapsed < tLeaveStart) {
    const perchElapsed = elapsed - tLand;
    if (perchElapsed < 900) {
      const rp = perchElapsed / 900;
      ctx.save();
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.2 * (1 - rp);
      ctx.beginPath();
      ctx.arc(head.x, head.y + 18, 14 + easeOutCubic(rp) * 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawPerchedLivingOwl(ctx, head.x, head.y, tSec, 1.18, 1);
    return;
  }

  // เฟส 4: กางปีกบินขึ้นจากหัวเหยื่อ วนรอบโต๊ะอีก 1 รอบแล้วบินจากไป
  const leaveU = clamp01((elapsed - tLeaveStart) / (total - tLeaveStart));
  if (leaveU < 0.22) {
    const u = easeInOutCubic(leaveU / 0.22);
    const endOrbitStart = orbitPointAt(0);
    const ctrlX = (head.x + endOrbitStart.x) * 0.5;
    const ctrlY = Math.min(head.y, endOrbitStart.y) - 64;
    const x = quadBezier(head.x, ctrlX, endOrbitStart.x, u);
    const y = quadBezier(head.y, ctrlY, endOrbitStart.y, u);
    const nx = quadBezier(head.x, ctrlX, endOrbitStart.x, Math.min(1, u + 0.05));
    const ny = quadBezier(head.y, ctrlY, endOrbitStart.y, Math.min(1, u + 0.05));
    drawLivingFlyingOwl(ctx, x, y, Math.atan2(ny - y, nx - x), tSec * 16, 1.15, 1);
  } else {
    const orbU = (leaveU - 0.22) / 0.78;
    const pos = orbitPointAt(orbU);
    const liftY = orbU > 0.78 ? -easeInOutCubic((orbU - 0.78) / 0.22) * 140 : 0;
    const alpha = orbU > 0.8 ? clamp01((1 - orbU) / 0.2) : 1;
    drawLivingFlyingOwl(ctx, pos.x, pos.y + liftY, pos.heading, tSec * 15, pos.scale, alpha);
  }
}

function renderAcidFlaskPour(ctx, fx, p) {
  const hoverX = fx.toX + 34;
  const hoverY = fx.toY - 76;
  let fxX = hoverX;
  let fxY = hoverY;
  let tilt = 0;
  let scale = 1.08;
  let alpha = 1;
  let ratio = 0.8;

  if (p < 0.22) {
    const t = easeOutCubic(p / 0.22);
    fxX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    fxY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 65, hoverY, t);
    scale = 0.55 + t * 0.55;
  } else if (p < 0.78) {
    const pt = (p - 0.22) / 0.56;
    const tiltEase = pt < 0.18 ? easeOutCubic(pt / 0.18) : pt > 0.86 ? 1 - (pt - 0.86) / 0.14 : 1;
    tilt = -2.05 * tiltEase;
    ratio = 0.8 - pt * 0.58;

    if (pt > 0.1 && pt < 0.9) {
      const pourP = clamp01((pt - 0.1) / 0.2);
      const endFade = pt > 0.76 ? clamp01(1 - (pt - 0.76) / 0.14) : 1;
      const mx = fxX - 20;
      const my = fxY - 12;
      const ey = my + (fx.toY - my) * easeOutCubic(pourP);
      const ex = mx + (fx.toX - mx) * easeOutCubic(pourP);

      ctx.save();
      ctx.globalAlpha = 0.94 * endFade;
      ctx.strokeStyle = '#84CC16';
      ctx.lineWidth = 7.5 * endFade;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 8, (my + ey) * 0.5, ex, ey);
      ctx.stroke();
      ctx.restore();

      if (pourP > 0.7) {
        const bp = clamp01((pt - 0.25) / 0.65);
        drawGlowSprite(ctx, fx.toX, fx.toY, 24 + bp * 44, '#84CC16', 0.72 * endFade, '#ECFCCB');
        // แอ่งกรดเขียวเดือด
        ctx.save();
        ctx.globalAlpha = 0.82 * endFade;
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, 16 + bp * 24, 9 + bp * 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else {
    const outP = (p - 0.78) / 0.22;
    fxY = hoverY - outP * 24;
    scale = 1.08 * (1 - outP * 0.3);
    alpha = 1 - outP;
    ratio = 0.22;
  }

  drawAcidFlask(ctx, fxX, fxY, tilt, scale, alpha, ratio);
}

/**
 * 🧪 ยาพิษกรดราดลงการ์ดที่ตัวเหยื่อแล้วการ์ดละลายย้วยไหลลงไป (ไม่แตกเป็นละออง!)
 */
function renderAcidCardMeltOnSeat(ctx, fx, p) {
  const cx = fx.toX;
  const cy = fx.toY - 14;
  const pourP = clamp01(p / 0.42);
  const meltP = clamp01((p - 0.42) / 0.58);
  const fade = p > 0.88 ? clamp01((1 - p) / 0.12) : 1;

  // ลำน้ำยากรดสีเขียวเทลงมาจากด้านบนใส่หน้าการ์ด
  if (p < 0.55) {
    const streamFade = p > 0.4 ? clamp01((0.55 - p) / 0.15) : 1;
    const topY = cy - 86;
    const curY = topY + (cy - 18 - topY) * easeOutCubic(clamp01(p / 0.22));
    ctx.save();
    ctx.globalAlpha = 0.92 * streamFade;
    ctx.strokeStyle = '#84CC16';
    ctx.lineWidth = 9 * streamFade;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, curY);
    ctx.stroke();
    ctx.strokeStyle = '#ECFCCB';
    ctx.lineWidth = 2.6 * streamFade;
    ctx.beginPath();
    ctx.moveTo(cx - 2, topY);
    ctx.lineTo(cx - 2, curY);
    ctx.stroke();
    ctx.restore();
  }

  // ตัวการ์ดจำลองที่ถูกน้ำยากรดราดแล้วละลายย้วยลงล่าง (ไม่แตกเป็นละออง!)
  ctx.save();
  ctx.translate(cx, cy + meltP * 26);
  ctx.globalAlpha = fade;

  const cardH = 56 * (1 - meltP * 0.72);
  const cardW = 40 * (1 + meltP * 0.22);

  if (cardH > 3) {
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = '#65A30D';
    ctx.lineWidth = 2.4;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 7);
    ctx.fill();
    ctx.stroke();

    // ชั้นน้ำยากรดสีเขียวไหลคลุมหน้าการ์ดจากบนลงล่าง
    const coatH = cardH * clamp01(pourP * 1.15);
    const acidGrad = ctx.createLinearGradient(0, -cardH / 2, 0, -cardH / 2 + coatH);
    acidGrad.addColorStop(0, 'rgba(190, 242, 100, 0.95)');
    acidGrad.addColorStop(0.55, 'rgba(132, 204, 22, 0.92)');
    acidGrad.addColorStop(1, 'rgba(21, 128, 61, 0.88)');
    ctx.fillStyle = acidGrad;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, coatH, [7, 7, 4, 4]);
    ctx.fill();
  }

  // แอ่งน้ำยากรดที่การ์ดละลายไหลลงมากองด้านล่าง
  ctx.fillStyle = 'rgba(132, 204, 22, 0.88)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 12 + (pourP * 0.4 + meltP * 0.6) * 28, 5 + meltP * 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderChiliEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'inferno_chili_cast';
  const isExplode = fx.fxType === 'inferno_chili_explode';

  if (isCast) {
    const t = easeOutCubic(clamp01(p / 0.64));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, t);
    if (p < 0.72) {
      const fade = p < 0.6 ? 1 : clamp01(1 - (p - 0.6) / 0.12);
      for (let i = 1; i <= 8; i += 1) {
        const tp = Math.max(0, t - i * 0.036);
        const tx = quadBezier(fx.fromX, fx.ctrlX, fx.toX, tp);
        const ty = quadBezier(fx.fromY, fx.ctrlY, fx.toY, tp);
        drawGlowSprite(ctx, tx, ty, (24 - i * 2.2) * fade, i % 2 === 0 ? '#EF4444' : '#F97316', 0.62 * fade, '#FEF08A');
      }
      drawChiliComet(ctx, curX, curY, p * 16, 1.05 * fade, fade);
    }
  }

  const burstStart = isCast ? 0.56 : 0;
  if (p >= burstStart) {
    const bp = clamp01((p - burstStart) / (1 - burstStart));
    const eb = easeOutCubic(bp);
    const fade = 1 - bp;
    const maxR = isExplode ? 122 : 76;

    drawMistSprite(ctx, fx.toX, fx.toY, 44 + eb * maxR * 0.9, '#991B1B', 0.55 * fade);
    drawGlowSprite(ctx, fx.toX, fx.toY, 34 + eb * maxR, '#F97316', 0.85 * fade, '#FEF08A');

    ctx.save();
    ctx.translate(fx.toX, fx.toY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.9 * fade;
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 8 + bp * 1.4);
      const len = 24 + eb * (isExplode ? 78 : 48);
      ctx.fillStyle = i % 2 === 0 ? '#F97316' : '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(10, -len * 0.5, 0, -len);
      ctx.quadraticCurveTo(-10, -len * 0.5, 0, -10);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    for (const pt of fx.particles) {
      const px = fx.toX + Math.cos(pt.ang) * pt.dist * (isExplode ? 1.45 : 1.0) * eb;
      const py = fx.toY + Math.sin(pt.ang) * pt.dist * (isExplode ? 1.45 : 1.0) * eb - bp * 26;
      ctx.save();
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = pt.tint;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.5, pt.size * fade), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function renderPhantomBloomEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'phantom_bloom_cast';
  const curX = isCast ? quadBezier(fx.fromX, fx.ctrlX, fx.toX, easeOutCubic(clamp01(p / 0.52))) : fx.toX;
  const curY = isCast ? quadBezier(fx.fromY, fx.ctrlY, fx.toY, easeOutCubic(clamp01(p / 0.52))) : fx.toY;

  const bloomP = easeOutCubic(clamp01(p / 0.45));
  const fade = p < 0.65 ? 1 : clamp01((1 - p) / 0.35);

  drawMistSprite(ctx, curX, curY, 42 + bloomP * 68, '#581C87', 0.52 * fade);
  drawPhantomRose(ctx, curX, curY, bloomP, p * 3.4, fade);

  for (const pt of fx.particles) {
    const a = pt.ang + p * 4.2;
    const rad = pt.dist * (0.25 + easeOutCubic(p) * 1.15);
    const px = curX + Math.cos(a) * rad;
    const py = curY + Math.sin(a) * rad * 0.78 + p * 18;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + pt.spin * p);
    ctx.globalAlpha = 0.88 * fade;
    ctx.fillStyle = pt.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size * 1.65, pt.size * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderMischiefTeaEffect(ctx, fx, p) {
  const isCast = fx.fxType === 'mischief_tea_cast';
  if (isCast) {
    const t = easeOutCubic(clamp01(p / 0.72));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY - 20, t);
    const fade = p < 0.75 ? 1 : clamp01((1 - p) / 0.25);
    drawTeaCup(ctx, curX, curY, Math.sin(p * 12) * 0.14, 0.92 + t * 0.25, fade, p * 2.5);
    if (p > 0.62) {
      const rp = clamp01((p - 0.62) / 0.38);
      drawGlowSprite(ctx, fx.toX, fx.toY, 26 + rp * 58, '#10B981', (1 - rp) * 0.75, '#A7F3D0');
    }
    return;
  }

  // mischief_tea_trigger: พายุใบชาเขียวมรกตดูดวนเข้าแล้วปล่อยประกายเขียวคืนมือ (3.8 วิ สัมพันธ์กับอนิเมชั่นมือ)
  const implode = p < 0.48;
  const phaseP = implode ? p / 0.48 : (p - 0.48) / 0.52;
  const fade = implode ? Math.min(1, p * 4) : clamp01((1 - phaseP) * 1.25);

  drawMistSprite(ctx, fx.toX, fx.toY, 55 + phaseP * 72, '#059669', 0.48 * fade);
  drawGlowSprite(ctx, fx.toX, fx.toY, 34 + (implode ? (1 - phaseP) * 56 : phaseP * 88), '#10B981', 0.78 * fade, '#6EE7B7');

  ctx.save();
  ctx.translate(fx.toX, fx.toY);
  ctx.rotate(p * 10);
  ctx.globalAlpha = 0.85 * fade;
  ctx.strokeStyle = '#6EE7B7';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, implode ? 78 * (1 - phaseP * 0.72) : 22 + phaseP * 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const pt of fx.particles) {
    const angle = pt.ang + p * 9;
    const rad = implode
      ? pt.dist * (1.25 - easeInOutCubic(phaseP) * 0.95)
      : pt.dist * (0.2 + easeOutCubic(phaseP) * 1.35);
    const px = fx.toX + Math.cos(angle) * rad;
    const py = fx.toY + Math.sin(angle) * rad * 0.75;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + 0.6);
    ctx.globalAlpha = 0.92 * fade;
    ctx.fillStyle = pt.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size * 1.75, pt.size * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderNewRuneFxEffect(ctx, fx, now = performance.now()) {
  const elapsed = now - fx.startTime;
  const p = clamp01(elapsed / fx.duration);
  if (p >= 1) return false;

  ctx.save();
  if (fx.fxType === 'sticky_honey_place') {
    renderHoneyJarPour(ctx, fx, p);
  } else if (fx.fxType === 'sticky_honey_trigger' || fx.fxType === 'sticky_honey_cluster_discard') {
    renderStickyHoneyClusterPull(ctx, fx, p);
  } else if (fx.fxType === 'news_owl_peek') {
    renderLivingNewsOwl(ctx, fx, elapsed);
  } else if (fx.fxType === 'acidic_brew_place') {
    renderAcidFlaskPour(ctx, fx, p);
  } else if (fx.fxType === 'acidic_brew_trigger') {
    renderAcidCardMeltOnSeat(ctx, fx, p);
  } else if (fx.fxType.startsWith('inferno_chili')) {
    renderChiliEffect(ctx, fx, p);
  } else if (fx.fxType.startsWith('phantom_bloom')) {
    renderPhantomBloomEffect(ctx, fx, p);
  } else if (fx.fxType.startsWith('mischief_tea')) {
    renderMischiefTeaEffect(ctx, fx, p);
  }
  ctx.restore();
  return true;
}
