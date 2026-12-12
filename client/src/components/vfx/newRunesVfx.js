import { drawGlowSprite, drawMistSprite, drawStarSprite, drawBerrySprite, traceRoundedRect } from './vfxSprites';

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
function drawOwlFeatherShape(ctx, size, isCream) {
  ctx.fillStyle = isCream ? '#FFF8EB' : '#D99B58';
  ctx.strokeStyle = '#6B4226';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 1.45, size * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // แกนขนนกตรงกลาง
  ctx.strokeStyle = isCream ? '#E6C69C' : '#FFF8EB';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-size * 1.3, 0);
  ctx.lineTo(size * 1.35, 0);
  ctx.stroke();
}

function drawLivingFlyingOwl(ctx, x, y, headingRad, wingPhase, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  const bank = Math.sin(headingRad) * 0.2;
  const facingLeft = Math.cos(headingRad) < 0;
  ctx.rotate(bank);
  ctx.scale((facingLeft ? -1 : 1) * scale, scale);
  ctx.globalAlpha = alpha;

  // จังหวะกระพือปีกแบบปลายขนตามหลังเล็กน้อยให้ดูพริ้วมีน้ำหนัก
  const flap = Math.sin(wingPhase);
  const lagFlap = Math.sin(wingPhase - 0.55);
  const wingMidY = -16 + flap * 20;
  const wingTipY = -30 + lagFlap * 38;

  // รัศมีอบอุ่นนุ่มๆ หลังลำตัว
  drawGlowSprite(ctx, 2, 0, 44, '#F59E0B', alpha * 0.24, '#FEF3C7');

  // หางพัดลายแถบคาราเมล-ครีม
  const tailGrad = ctx.createLinearGradient(-44, 0, -14, 6);
  tailGrad.addColorStop(0, '#FFF6E5');
  tailGrad.addColorStop(0.45, '#D69654');
  tailGrad.addColorStop(1, '#9A5B2C');
  ctx.fillStyle = tailGrad;
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-15, -3);
  ctx.lineTo(-42, -9);
  ctx.quadraticCurveTo(-38, -2, -45, 3);
  ctx.quadraticCurveTo(-39, 8, -41, 14);
  ctx.lineTo(-15, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ปีกหลัง (โทนน้ำผึ้งอบอุ่นมีขลิบครีม)
  const backWingGrad = ctx.createLinearGradient(-48, wingTipY - 6, 8, 2);
  backWingGrad.addColorStop(0, '#FBEAD1');
  backWingGrad.addColorStop(0.5, '#C48144');
  backWingGrad.addColorStop(1, '#8C5027');
  ctx.fillStyle = backWingGrad;
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  ctx.quadraticCurveTo(-20, wingMidY - 14, -47, wingTipY - 7);
  ctx.quadraticCurveTo(-34, wingMidY + 8, -14, wingMidY + 12);
  ctx.quadraticCurveTo(-2, 6, 8, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ซองจดหมายข่าวสารตราครั่งเบอร์รีห้อยใต้กรงเล็บ
  ctx.save();
  ctx.translate(6, 20);
  ctx.rotate(0.08 + flap * 0.05);
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#8C5832';
  ctx.lineWidth = 1.9;
  traceRoundedRect(ctx, -12, -7.5, 24, 15, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#D4A574';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, -5.5);
  ctx.lineTo(0, 2.5);
  ctx.lineTo(11, -5.5);
  ctx.stroke();
  // ตราครั่งแดงเบอร์รี + ประกายทอง
  ctx.fillStyle = '#E11D48';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 2, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // ลำตัวอวบกลมสไตล์เซรามิกเคลือบเงา
  const bodyGrad = ctx.createLinearGradient(-18, -16, 20, 18);
  bodyGrad.addColorStop(0, '#B5713A');
  bodyGrad.addColorStop(0.45, '#DDA163');
  bodyGrad.addColorStop(1, '#FFF5E4');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(2, 1, 24, 15.5, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  // หน้าอกสีครีมนวลพร้อมลายขนนกโค้ง
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.ellipse(10, 6.2, 14.5, 9.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C48A52';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(5 + i * 5.2, 6.5 + (i % 2) * 2.4, 2.2, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // ผ้าพันคอไปรษณีย์สีเขียวมิ้นต์ปลิวรับลม
  ctx.fillStyle = '#2A9D8F';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(22, 1, 26, 6);
  ctx.quadraticCurveTo(18, 9, 8, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // ชายผ้าพันคอปลิวไปด้านหลัง
  ctx.beginPath();
  ctx.moveTo(10, 1);
  ctx.quadraticCurveTo(-4, 6 + flap * 3, -13, 12 + lagFlap * 4);
  ctx.lineTo(-9, 16 + lagFlap * 4);
  ctx.quadraticCurveTo(0, 11 + flap * 2, 12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // หัวกลมน่ารัก + หูขนตั้ง
  const headGrad = ctx.createRadialGradient(18, -12, 3, 21, -7, 15);
  headGrad.addColorStop(0, '#E8B074');
  headGrad.addColorStop(0.65, '#C47F42');
  headGrad.addColorStop(1, '#985A2B');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(21, -7, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // หูขนตั้งสองข้าง
  ctx.fillStyle = '#A86634';
  ctx.beginPath();
  ctx.moveTo(13, -17);
  ctx.lineTo(8.5, -26.5);
  ctx.lineTo(18.5, -19.5);
  ctx.moveTo(23, -18.5);
  ctx.lineTo(27.5, -27);
  ctx.lineTo(30, -16);
  ctx.fill();
  ctx.stroke();

  // แผ่นหน้าครีม + ตากลมโตสีอำพันเปล่งประกาย
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.ellipse(25.2, -6.5, 9.6, 10.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeGrad = ctx.createRadialGradient(26.2, -8.5, 0.8, 27, -7.2, 5.2);
  eyeGrad.addColorStop(0, '#FEF08A');
  eyeGrad.addColorStop(0.6, '#F59E0B');
  eyeGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = eyeGrad;
  ctx.strokeStyle = '#4A2B18';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(27, -7.2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E1B4B';
  ctx.beginPath();
  ctx.arc(27.8, -7.2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(26.2, -9, 1.4, 0, Math.PI * 2);
  ctx.arc(28.9, -5.8, 0.65, 0, Math.PI * 2);
  ctx.fill();

  // แก้มชมพูระเรื่อ
  ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
  ctx.beginPath();
  ctx.ellipse(23.5, -1.8, 2.8, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // จะงอยปากทอง
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(33, -7);
  ctx.lineTo(40.5, -3.5);
  ctx.lineTo(32, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // หมวกเบเร่ต์ไปรษณีย์สีเขียวมิ้นต์ขลิบทองเอียงเก๋ๆ บนหัว
  ctx.save();
  ctx.translate(19.5, -19.5);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#2A9D8F';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-7.5, 3.2);
  ctx.quadraticCurveTo(0, 5.2, 8.5, 2.8);
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, -5, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ปีกหน้ากางสวย 3 ชั้นปลายขนนกโค้งนุ่ม
  const wingGrad = ctx.createLinearGradient(-48, wingTipY, 12, 6);
  wingGrad.addColorStop(0, '#FFF8EB');
  wingGrad.addColorStop(0.32, '#E6AD6B');
  wingGrad.addColorStop(0.7, '#BA763D');
  wingGrad.addColorStop(1, '#8D5128');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.quadraticCurveTo(-12, wingMidY - 19, -48, wingTipY);
  ctx.quadraticCurveTo(-41, wingTipY + 10, -31, wingTipY + 11);
  ctx.quadraticCurveTo(-24, wingMidY + 16, -12, wingMidY + 16);
  ctx.quadraticCurveTo(0, 10, 12, 3);
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  // ลายเส้นขนนกครีมนวลบนปีกหน้า
  ctx.strokeStyle = 'rgba(255, 251, 240, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.quadraticCurveTo(-20, wingMidY, -40, wingTipY + 4);
  ctx.moveTo(1, 3);
  ctx.quadraticCurveTo(-14, wingMidY + 7, -29, wingTipY + 10);
  ctx.stroke();

  ctx.restore();
}

function drawPerchedLivingOwl(ctx, x, y, tSec, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  const breatheY = Math.sin(tSec * 3.1) * 1.6;
  const headTilt = Math.sin(tSec * 1.45) * 0.11;
  const isBlinking = (tSec % 2.8) > 2.66;
  ctx.translate(0, breatheY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // รัศมีทอง-มิ้นต์อบอุ่นด้านหลังนกฮูก
  drawGlowSprite(ctx, 0, -16, 58, '#F59E0B', alpha * 0.32, '#FEF9C3');
  drawGlowSprite(ctx, 0, -24, 34, '#2A9D8F', alpha * 0.2, '#CCFBF1');

  // กรงเล็บสีน้ำผึ้งเกาะหัวเหยื่อ
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  [-11, -7, -3, 3, 7, 11].forEach((tx) => {
    ctx.beginPath();
    ctx.moveTo(tx, 14);
    ctx.lineTo(tx, 21);
    ctx.stroke();
  });

  // ลำตัวอวบกลมสไตล์เซรามิกเคลือบเงา
  const bodyGrad = ctx.createRadialGradient(-6, -12, 4, 0, -2, 27);
  bodyGrad.addColorStop(0, '#E8B176');
  bodyGrad.addColorStop(0.55, '#BD7A42');
  bodyGrad.addColorStop(1, '#8A4F26');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, -4, 24, 23.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2.1;
  ctx.fill();
  ctx.stroke();

  // ปีกหุบซ้าย-ขวา (ขยับนิดๆ ตามลมหายใจ)
  const wingShift = Math.sin(tSec * 2.4) * 1.3;
  ctx.fillStyle = '#A36233';
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-20 - wingShift, -2, 8.8, 19, 0.18, 0, Math.PI * 2);
  ctx.ellipse(20 + wingShift, -2, 8.8, 19, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ท้องสีครีมอบอุ่น + ลายจุดขนนก
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 16, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C48A52';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  [
    [-6, -4], [0, -2], [6, -4],
    [-8, 3], [0, 5], [8, 3],
    [-4, 10], [4, 10]
  ].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.arc(fx, fy, 2.3, 0.2, Math.PI - 0.2);
    ctx.stroke();
  });

  // ผ้าพันคอไปรษณีย์สีเขียวมิ้นต์ + จี้ตราครั่งแดง
  ctx.fillStyle = '#2A9D8F';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-16, -15);
  ctx.quadraticCurveTo(0, -7, 16, -15);
  ctx.lineTo(14, -9);
  ctx.quadraticCurveTo(0, -1, -14, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ซองจดหมายข่าวจิ๋วเหน็บไว้ข้างปีกขวา
  ctx.save();
  ctx.translate(16, 7);
  ctx.rotate(0.24 + Math.sin(tSec * 2.2) * 0.05);
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#8C5832';
  ctx.lineWidth = 1.5;
  traceRoundedRect(ctx, -8, -5.5, 16, 11, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.arc(0, 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // ส่วนหัว (เอียงคอและกระพริบตาได้!)
  ctx.save();
  ctx.translate(0, -24);
  ctx.rotate(headTilt);

  // หูขนตั้ง 2 ข้าง
  ctx.fillStyle = '#A86634';
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(-22, -23);
  ctx.lineTo(-7, -14);
  ctx.moveTo(16, -8);
  ctx.lineTo(22, -23);
  ctx.lineTo(7, -14);
  ctx.fill();
  ctx.stroke();

  // ศีรษะกลมเคลือบเงาเซรามิก
  const headGrad = ctx.createRadialGradient(-5, -8, 3, 0, -2, 22);
  headGrad.addColorStop(0, '#E8B176');
  headGrad.addColorStop(0.65, '#C47F42');
  headGrad.addColorStop(1, '#985A2B');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -2, 20.5, 16.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#5C3A24';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();

  // แผ่นหน้ารูปหัวใจสีครีม
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.ellipse(-7.6, -1, 9.6, 9.6, 0, 0, Math.PI * 2);
  ctx.ellipse(7.6, -1, 9.6, 9.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // ดวงตากลมโตคู่สีอำพัน (กระพริบตาเป็นจังหวะ)
  if (isBlinking) {
    ctx.strokeStyle = '#5C3A24';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12.5, -1.5);
    ctx.quadraticCurveTo(-7.5, 2.5, -2.5, -1.5);
    ctx.moveTo(2.5, -1.5);
    ctx.quadraticCurveTo(7.5, 2.5, 12.5, -1.5);
    ctx.stroke();
  } else {
    [-7.6, 7.6].forEach((ex) => {
      const eyeGrad = ctx.createRadialGradient(ex - 1, -3, 1, ex, -1.5, 6);
      eyeGrad.addColorStop(0, '#FEF08A');
      eyeGrad.addColorStop(0.6, '#F59E0B');
      eyeGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = eyeGrad;
      ctx.strokeStyle = '#4A2B18';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(ex, -1.5, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.arc(ex, -1.5, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 1.8, -3.3, 1.6, 0, Math.PI * 2);
      ctx.arc(ex + 1.5, 0.2, 0.75, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // แก้มชมพูอุ่น
  ctx.fillStyle = 'rgba(251, 113, 133, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-13.2, 3.6, 3.2, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(13.2, 3.6, 3.2, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // จะงอยปากทองตรงกลาง
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-3.8, 2);
  ctx.lineTo(3.8, 2);
  ctx.lineTo(0, 9.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // หมวกเบเร่ต์ไปรษณีย์สีเขียวมิ้นต์ขลิบทองเอียงน่ารัก
  ctx.save();
  ctx.translate(4, -17.5);
  ctx.rotate(0.16);
  ctx.fillStyle = '#2A9D8F';
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 5.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, 3.5);
  ctx.quadraticCurveTo(0, 5.6, 9, 3.5);
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, -5.8, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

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

function drawStickyDraggedCard(ctx, x, y, rot, scale, alpha, accentColor, suit = 'hearts') {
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

  // สัญลักษณ์ผลเบอร์รีตรงกลางการ์ดตรงตามชนิดจริง
  drawBerrySprite(ctx, 0, 7, 22, suit || 'hearts', 1, 0);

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
    direction = -1,
    durationMs = 6000,
    mobile = false,
    liteMode = false
  } = payload;

  const sMeta = SUIT_HEX[suit] || SUIT_HEX.hearts;
  const orbit = type === 'news_owl_peek' ? getTableOrbitMetrics() : null;

  let duration = 1850;
  if (type === 'sticky_honey_place') duration = 3050;
  else if (type === 'sticky_honey_trigger') duration = 2350;
  else if (type === 'sticky_honey_cluster_discard') duration = 2900;
  else if (type === 'spore_veil_place') duration = 2450;
  else if (type === 'frost_seal_place') duration = 2400;
  else if (type === 'frost_seal_shatter') duration = 1480;
  else if (type === 'chrono_sandglass_cast') duration = 2450;
  else if (type === 'news_owl_peek') duration = 3800 + Math.max(4000, Number(durationMs) || 6000); // ~9.8 วิ
  else if (type === 'acidic_brew_place') duration = 2700;
  else if (type === 'acidic_brew_trigger') duration = 2750;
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
  } else if (type.startsWith('spore_veil')) {
    colorA = '#A855F7';
    colorB = '#F5D0FE';
  } else if (type.startsWith('frost_seal')) {
    colorA = '#38BDF8';
    colorB = '#E0F2FE';
  } else if (type.startsWith('chrono_sandglass')) {
    colorA = '#F59E0B';
    colorB = '#38BDF8';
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
    direction: direction >= 0 ? 1 : -1,
    isLite: Boolean(liteMode),
    isMobile: Boolean(mobile),
    orbit,
    discardedCount: Math.max(1, Math.min(6, Number(discardedCount) || 2)),
    suit,
    targetSeatIndex,
    colorA,
    colorB,
    particles,
    feathers,
    mobile,
    liteMode
  };
}

// =============================================================================
// เรนเดอร์แต่ละรูน
// =============================================================================
function renderHoneyJarPour(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const hoverX = fx.toX + 38;
  const hoverY = fx.toY - 84;
  let jarX = hoverX;
  let jarY = hoverY;
  let tilt = 0;
  let scale = 1.06;
  let alpha = 1;
  let fillRatio = 0.84;

  if (p < 0.22) {
    const t = easeOutCubic(p / 0.22);
    jarX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    jarY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 72, hoverY, t);
    scale = 0.6 + t * 0.56;
    tilt = -0.18 * t;
    // เส้นประกายสีทองอำพันนำโถเข้าหาเป้าหมาย
    drawGlowSprite(ctx, jarX, jarY, 26 * t, '#F59E0B', 0.45 * t, '#FEF08A');
  } else if (p < 0.78) {
    const pt = (p - 0.22) / 0.56;
    const tiltEase = pt < 0.16 ? easeOutCubic(pt / 0.16) : pt > 0.86 ? 1 - (pt - 0.86) / 0.14 : 1;
    tilt = -2.06 * tiltEase;
    jarY = hoverY + Math.sin(pt * Math.PI * 3.5) * 2.8;
    scale = 1.16;
    fillRatio = 0.84 - pt * 0.58;

    if (pt > 0.08 && pt < 0.94) {
      const pourP = clamp01((pt - 0.08) / 0.2);
      const endFade = pt > 0.78 ? clamp01(1 - (pt - 0.78) / 0.16) : 1;
      const mouthX = jarX - 22;
      const mouthY = jarY - 12;
      const curEndY = mouthY + (fx.toY - mouthY) * easeOutCubic(pourP);
      const curEndX = mouthX + (fx.toX - mouthX) * easeOutCubic(pourP);
      const sway = Math.sin(pt * 24) * 3.5;

      // สายน้ำผึ้งข้นหนืด 3 ชั้น (ขอบอำพันเข้ม + เนื้อสีทอง + แสงเงาเคลือบแก้ว)
      ctx.save();
      ctx.globalAlpha = 0.95 * endFade;
      ctx.lineCap = 'round';

      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = (14 + Math.sin(pt * 20) * 2.2) * endFade;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(mouthX - 10 + sway, (mouthY + curEndY) * 0.5, curEndX, curEndY);
      ctx.stroke();

      const streamGrad = ctx.createLinearGradient(mouthX, mouthY, fx.toX, fx.toY);
      streamGrad.addColorStop(0, '#FEF08A');
      streamGrad.addColorStop(0.45, '#F59E0B');
      streamGrad.addColorStop(1, fx.colorA);
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = (10.5 + Math.sin(pt * 22) * 1.8) * endFade;
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(mouthX - 10 + sway, (mouthY + curEndY) * 0.5, curEndX, curEndY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 253, 240, 0.88)';
      ctx.lineWidth = 2.8 * endFade;
      ctx.beginPath();
      ctx.moveTo(mouthX - 2, mouthY + 2);
      ctx.quadraticCurveTo(mouthX - 12 + sway * 0.7, (mouthY + curEndY) * 0.5, curEndX - 2, curEndY);
      ctx.stroke();

      // ก้อนหยดน้ำผึ้งข้นไหลตามสาย 2 จังหวะ
      for (let b = 0; b < 2; b += 1) {
        const bp = (pt * 2.4 + b * 0.5) % 1;
        if (bp <= pourP) {
          const bx = quadBezier(mouthX, mouthX - 10 + sway, fx.toX, bp);
          const by = quadBezier(mouthY, (mouthY + fx.toY) * 0.5, fx.toY, bp);
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.ellipse(bx, by, 5.2 * endFade, 7.2 * endFade, 0.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (pourP > 0.68) {
        const splP = clamp01((pt - 0.24) / 0.68);
        drawGlowSprite(ctx, fx.toX, fx.toY, 30 + splP * 54, fx.colorA, 0.62 * endFade, '#FEF08A');

        // แผงรวงผึ้งหกเหลี่ยมขยายตัว (1 กลาง + 6 รอบในโหมดปกติ / 3 ใน Lite Mode)
        drawHoneycombRipple(ctx, fx.toX, fx.toY, 18 + splP * 58, '#FEF08A', 0.9 * (1 - splP));
        const hiveCount = lite ? 3 : 6;
        const hiveRad = 15 + splP * 24;
        for (let h = 0; h < hiveCount; h += 1) {
          const ha = (Math.PI * 2 * h) / hiveCount + 0.52;
          const hx = fx.toX + Math.cos(ha) * hiveRad;
          const hy = fx.toY + Math.sin(ha) * (hiveRad * 0.65);
          drawHoneycombRipple(ctx, hx, hy, 9 + splP * 11, h % 2 === 0 ? '#FBBF24' : fx.colorA, 0.68 * (1 - splP * 0.85) * endFade);
        }

        // แอ่งน้ำผึ้งหนืดเคลือบเงา + เสี้ยวแสงสะท้อน
        const rx = 18 + splP * 28;
        const ry = 11 + splP * 16;
        ctx.save();
        ctx.globalAlpha = 0.88 * endFade;
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY + 2, rx + 2.5, ry + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 253, 240, 0.72)';
        ctx.beginPath();
        ctx.ellipse(fx.toX - rx * 0.34, fx.toY - ry * 0.32, rx * 0.32, ry * 0.22, -0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // หยดน้ำผึ้งทรงหยดน้ำกระเซ็นโค้งออกรอบแอ่ง
        const honeyDropCount = Math.min(lite ? 6 : 14, fx.particles.length);
        for (let i = 0; i < honeyDropCount; i += 1) {
          const ptItem = fx.particles[i];
          const dp = (splP * 1.45 + ptItem.delay) % 1;
          const dx = fx.toX + Math.cos(ptItem.ang) * (16 + dp * 48);
          const dy = fx.toY - Math.sin(dp * Math.PI) * 38 + dp * 14;
          const dropR = Math.max(2, 5.2 * (1 - dp * 0.42));
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(ptItem.ang + Math.PI * 0.5);
          ctx.globalAlpha = (1 - dp) * 0.94 * endFade;
          ctx.fillStyle = i % 2 === 0 ? '#FDE047' : fx.colorA;
          ctx.beginPath();
          ctx.ellipse(0, 0, dropR * 0.78, dropR * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFDF5';
          ctx.beginPath();
          ctx.arc(-dropR * 0.22, -dropR * 0.35, dropR * 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  } else {
    const outP = (p - 0.78) / 0.22;
    jarY = hoverY - outP * 28;
    scale = 1.16 * (1 - outP * 0.3);
    alpha = 1 - outP;
    fillRatio = 0.26;
    // เส้นใยน้ำผึ้งบางๆ ยืดขาดตอนยกโถออก
    if (outP < 0.72) {
      const snapFade = clamp01(1 - outP / 0.72);
      ctx.save();
      ctx.globalAlpha = 0.8 * snapFade;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = Math.max(1, 3.2 * snapFade);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(jarX - 14, jarY + 6);
      ctx.quadraticCurveTo(fx.toX + 6, (jarY + fx.toY) * 0.52, fx.toX, fx.toY);
      ctx.stroke();
      ctx.restore();
    }
    drawStarSprite(ctx, hoverX, jarY, 34 * (1 - outP), '#FEF08A', alpha, outP * 4.5);
  }

  drawHoneyJar(ctx, jarX, jarY, tilt, scale, alpha, fx.colorA, fillRatio);
}

/**
 * 🍯 น้ำผึ้งดึงการ์ดที่ติดเหนียวออกจากมือไปพร้อมกัน (หน่วงช้าลงให้เห็นการ์ดถูกใยน้ำผึ้งยืดดึงชัดเจน)
 */
function renderStickyHoneyClusterPull(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const isDump = fx.fxType === 'sticky_honey_cluster_discard';
  const cardCount = isDump ? Math.max(2, fx.discardedCount) : 1;

  const leadP = easeInOutCubic(clamp01((p - 0.12) / 0.68));
  const leadX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, leadP);
  const leadY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, leadP);
  const globalFade = p > 0.85 ? clamp01((1 - p) / 0.15) : 1;

  // คลื่นรวงผึ้งที่จุดเริ่มตอนใยน้ำผึ้งเกาะแน่น
  if (p < 0.42) {
    const sp = clamp01(p / 0.42);
    drawHoneycombRipple(ctx, fx.fromX, fx.fromY, 14 + sp * 46, '#FDE047', (1 - sp) * 0.85);
  }

  // เส้นใยน้ำผึ้งข้นหนืดพร้อมแสงเงาเคลือบแก้ว + หยดน้ำผึ้งห้อยตามสาย
  const strandCount = lite ? 3 : 5;
  ctx.save();
  ctx.globalAlpha = 0.92 * globalFade;
  ctx.lineCap = 'round';
  for (let s = 0; s < strandCount; s += 1) {
    const norm = strandCount > 1 ? s - (strandCount - 1) / 2 : 0;
    const offset = norm * 14;
    const midSag = (28 + Math.abs(norm) * 7) * Math.sin(p * Math.PI);
    const qx = (fx.fromX + leadX) * 0.5 + offset * 0.85;
    const qy = (fx.fromY + leadY) * 0.5 + midSag;
    const baseW = Math.max(2.2, (7.2 - Math.abs(norm) * 1.1) * (1 - leadP * 0.34));

    ctx.strokeStyle = s % 2 === 0 ? '#F59E0B' : fx.colorA;
    ctx.lineWidth = baseW;
    ctx.beginPath();
    ctx.moveTo(fx.fromX + offset, fx.fromY);
    ctx.quadraticCurveTo(qx, qy, leadX + offset * 0.25, leadY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 253, 240, 0.72)';
    ctx.lineWidth = Math.max(1, baseW * 0.28);
    ctx.beginPath();
    ctx.moveTo(fx.fromX + offset - 1, fx.fromY - 1);
    ctx.quadraticCurveTo(qx - 1, qy - 1.5, leadX + offset * 0.25 - 1, leadY - 1);
    ctx.stroke();

    // หยดน้ำผึ้งห้อยย้อยกลางเส้นใย
    if (!lite || s === 1) {
      const dropT = 0.42 + s * 0.08;
      const dx = quadBezier(fx.fromX + offset, qx, leadX + offset * 0.25, dropT);
      const dy = quadBezier(fx.fromY, qy, leadY, dropT) + 4 + Math.sin(p * 12 + s) * 3;
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 2.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // วาดการ์ดที่ติดเหนียวเป็นพวงพร้อมใยเชื่อมระหว่างใบ
  if (isDump) {
    const cardPositions = [];
    for (let c = cardCount - 1; c >= 0; c -= 1) {
      const lag = c * 0.095;
      const cp = easeInOutCubic(clamp01((p - 0.12 - lag) / 0.66));
      const spreadX = (c - (cardCount - 1) / 2) * 28 * (1 - cp * 0.72);
      const cx = quadBezier(fx.fromX + spreadX, fx.ctrlX + spreadX * 0.5, fx.toX, cp);
      const cy = quadBezier(fx.fromY, fx.ctrlY - c * 10, fx.toY, cp);
      cardPositions.push({ cx, cy, cp, c });
    }

    // ใยเชื่อมระหว่างการ์ดแต่ละใบให้เห็นว่าติดเหนียวเป็นก้อนเดียวกัน
    ctx.save();
    ctx.globalAlpha = 0.85 * globalFade;
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    for (let i = 1; i < cardPositions.length; i += 1) {
      const prevP = cardPositions[i - 1];
      const currP = cardPositions[i];
      ctx.beginPath();
      ctx.moveTo(prevP.cx, prevP.cy);
      ctx.quadraticCurveTo(
        (prevP.cx + currP.cx) * 0.5,
        (prevP.cy + currP.cy) * 0.5 + 14,
        currP.cx,
        currP.cy
      );
      ctx.stroke();
    }
    ctx.restore();

    for (const item of cardPositions) {
      const cAlpha = item.cp >= 0.96 ? clamp01((1 - p) / 0.14) : clamp01(p * 5);
      const rot = (item.c - (cardCount - 1) / 2) * 0.18 * (1 - item.cp) + Math.sin(p * 8 + item.c) * 0.08;
      drawStickyDraggedCard(ctx, item.cx, item.cy, rot, 1.05 - item.cp * 0.14, cAlpha, fx.colorA, fx.suit);
    }
  } else {
    // โหมด sticky_honey_trigger: ลูกน้ำผึ้งสีทองพุ่งไปเคลือบมือผู้เล่นที่จั่วโดน
    drawGlowSprite(ctx, leadX, leadY, 40 * globalFade, fx.colorA, 0.8 * globalFade, '#FEF08A');
    drawHoneycombRipple(ctx, leadX, leadY, 18 + Math.sin(p * 12) * 4, '#FEF08A', 0.88 * globalFade);
  }

  // คลื่นรวงผึ้ง + ละอองน้ำผึ้งแตกกระจายที่จุดหมาย
  if (p > 0.66) {
    const bp = clamp01((p - 0.66) / 0.34);
    drawGlowSprite(ctx, fx.toX, fx.toY, 26 + bp * 54, '#F59E0B', (1 - bp) * 0.68, '#FEF08A');
    drawHoneycombRipple(ctx, fx.toX, fx.toY, 18 + bp * 68, '#FEF08A', (1 - bp) * 0.94);
    drawHoneycombRipple(ctx, fx.toX, fx.toY, 12 + bp * 48, fx.colorA, (1 - bp) * 0.84);
    const popCount = Math.min(lite ? 5 : 10, fx.particles.length);
    for (let i = 0; i < popCount; i += 1) {
      const pt = fx.particles[i];
      const rx = fx.toX + Math.cos(pt.ang) * (16 + easeOutCubic(bp) * 58);
      const ry = fx.toY + Math.sin(pt.ang) * (12 + easeOutCubic(bp) * 40);
      drawStarSprite(ctx, rx, ry, 5 + (1 - bp) * 5, i % 2 === 0 ? '#FEF08A' : fx.colorA, (1 - bp) * 0.9, bp * 4 + i);
    }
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
  const isLite = Boolean(fx.liteMode);
  const isMobile = Boolean(fx.mobile);

  const head = resolveSeatHeadLive(fx.targetSeatIndex, fx.toX, fx.toY - 22);
  const startAngle = Math.PI * 0.55;

  const orbitPointAt = (ratio) => {
    const ang = startAngle - ratio * Math.PI * 2;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry - Math.sin(ratio * Math.PI * 2) * 14;
    const dx = Math.sin(ang) * rx;
    const dy = -Math.cos(ang) * ry;
    return { x, y, heading: Math.atan2(dy, dx), scale: 1.16 + Math.sin(ang) * 0.16 };
  };

  // สุ่มพิกัดตำแหน่งบินของนกฮูก ณ เวลาใดๆ (ใช้ทั้งวาดตัวนกและวาดเทลริบบิ้นลมต่อเนื่อง)
  const sampleFlight = (tMs) => {
    if (tMs < 0) return null;
    if (tMs < tOrbitIn) {
      const u = tMs / tOrbitIn;
      const pos = orbitPointAt(u);
      return {
        x: pos.x,
        y: pos.y,
        heading: pos.heading,
        scale: pos.scale,
        alpha: u < 0.08 ? u / 0.08 : 1
      };
    }
    if (tMs < tLand) {
      const u = easeInOutCubic((tMs - tOrbitIn) / (tLand - tOrbitIn));
      const startPos = orbitPointAt(1);
      const ctrlX = (startPos.x + head.x) * 0.5;
      const ctrlY = Math.min(startPos.y, head.y) - 72;
      const x = quadBezier(startPos.x, ctrlX, head.x, u);
      const y = quadBezier(startPos.y, ctrlY, head.y, u);
      const nx = quadBezier(startPos.x, ctrlX, head.x, Math.min(1, u + 0.04));
      const ny = quadBezier(startPos.y, ctrlY, head.y, Math.min(1, u + 0.04));
      return {
        x,
        y,
        heading: Math.atan2(ny - y, nx - x),
        scale: 1.24 - u * 0.08,
        alpha: 1
      };
    }
    if (tMs < tLeaveStart) {
      return null; // ช่วงเกาะนิ่ง
    }
    const leaveU = clamp01((tMs - tLeaveStart) / (total - tLeaveStart));
    if (leaveU < 0.22) {
      const u = easeInOutCubic(leaveU / 0.22);
      const endOrbitStart = orbitPointAt(0);
      const ctrlX = (head.x + endOrbitStart.x) * 0.5;
      const ctrlY = Math.min(head.y, endOrbitStart.y) - 66;
      const x = quadBezier(head.x, ctrlX, endOrbitStart.x, u);
      const y = quadBezier(head.y, ctrlY, endOrbitStart.y, u);
      const nx = quadBezier(head.x, ctrlX, endOrbitStart.x, Math.min(1, u + 0.05));
      const ny = quadBezier(head.y, ctrlY, endOrbitStart.y, Math.min(1, u + 0.05));
      return {
        x,
        y,
        heading: Math.atan2(ny - y, nx - x),
        scale: 1.16,
        alpha: 1
      };
    }
    const orbU = (leaveU - 0.22) / 0.78;
    const pos = orbitPointAt(orbU);
    const liftY = orbU > 0.78 ? -easeInOutCubic((orbU - 0.78) / 0.22) * 145 : 0;
    const alpha = orbU > 0.8 ? clamp01((1 - orbU) / 0.2) : 1;
    return {
      x: pos.x,
      y: pos.y + liftY,
      heading: pos.heading,
      scale: pos.scale,
      alpha
    };
  };

  // เทลริบบิ้นสายลมสีครีม-มิ้นต์ + ละอองดาวทองตามหลังปีกนกฮูก
  const drawOwlWindRibbon = (curTimeMs, minTimeMs, fadeMul = 1) => {
    const sampleCount = isLite ? 10 : isMobile ? 16 : 22;
    const maxLagMs = isLite ? 300 : 460;
    const pts = [];

    for (let i = 0; i < sampleCount; i += 1) {
      const frac = i / (sampleCount - 1);
      const st = curTimeMs - frac * maxLagMs;
      if (st < minTimeMs) break;
      const sp = sampleFlight(st);
      if (!sp) break;
      const tailOffsetX = (Math.cos(sp.heading) < 0 ? 1 : -1) * 26 * sp.scale;
      pts.push({
        x: sp.x + tailOffsetX,
        y: sp.y + 4 * sp.scale,
        frac,
        scale: sp.scale,
        alpha: sp.alpha * fadeMul
      });
    }

    if (pts.length < 3) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const taper = Math.pow(1 - a.frac, 1.4);
      const segAlpha = taper * a.alpha;
      if (segAlpha <= 0.015) continue;

      // ชั้นที่ 1: สายลมมิ้นต์-ครีมพาสเทล
      ctx.strokeStyle = '#99F6E4';
      ctx.globalAlpha = segAlpha * 0.28;
      ctx.lineWidth = Math.max(1.2, (isMobile ? 18 : 24) * taper * a.scale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // ชั้นที่ 2: ริบบิ้นแสงทองนวล
      ctx.strokeStyle = '#FDE68A';
      ctx.globalAlpha = segAlpha * 0.56;
      ctx.lineWidth = Math.max(1, (isMobile ? 7.5 : 10.5) * taper * a.scale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // ชั้นที่ 3: แกนประกายครีมขาวคมชัด
      ctx.strokeStyle = '#FFFDF5';
      ctx.globalAlpha = segAlpha * 0.78;
      ctx.lineWidth = Math.max(0.7, (isMobile ? 2.6 : 3.4) * taper * a.scale);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // ดาวประกายจิ๋วลอยตามแนวสายลม (ปิดใน Lite Mode)
    if (!isLite) {
      for (let i = 2; i < pts.length; i += 4) {
        const p = pts[i];
        const driftY = Math.sin(tSec * 6 + i) * 6;
        drawStarSprite(
          ctx,
          p.x,
          p.y + driftY,
          (isMobile ? 10 : 13) * (1 - p.frac * 0.5),
          i % 8 === 2 ? '#FEF08A' : '#CCFBF1',
          (1 - p.frac) * p.alpha * 0.85,
          tSec * 4 + i
        );
      }
    }
    ctx.restore();
  };

  // ขนนกคาราเมล/ครีมที่ร่วงพลิ้วระหว่างบินเข้าและบินออก
  for (const f of fx.feathers) {
    const ageMs = elapsed - f.spawnTimeMs;
    if (ageMs < 0 || ageMs > 1250) continue;
    const age = ageMs / 1250;
    const sp = sampleFlight(f.spawnTimeMs);
    if (!sp) continue;
    const sway = Math.sin(age * 8 + f.rot0) * 14;
    ctx.save();
    ctx.translate(sp.x + f.driftX * age + sway, sp.y + f.driftY * age);
    ctx.rotate(f.rot0 + age * f.spin);
    ctx.globalAlpha = (1 - age) * 0.92;
    drawOwlFeatherShape(ctx, f.size, f.cream);
    ctx.restore();
  }

  // เฟส 1 & 2: บินวนรอบโต๊ะ + โฉบลงเกาะบนหัวเหยื่อ
  if (elapsed < tLand) {
    drawOwlWindRibbon(elapsed, 0, 1);
    const cur = sampleFlight(elapsed);
    if (cur) {
      const wingSpeed = elapsed < tOrbitIn ? 14 : 16.5;
      drawLivingFlyingOwl(ctx, cur.x, cur.y, cur.heading, tSec * wingSpeed, cur.scale, cur.alpha);
    }
    return;
  }

  // เฟส 3: เกาะนิ่งบนหัวเหยื่อตลอดเวลาส่องการ์ด 6 วิ
  if (elapsed < tLeaveStart) {
    const perchElapsed = elapsed - tLand;

    // ปล่อยให้หางลมจากเฟสโฉบลงค่อยๆ หดจางเนียนๆ
    if (perchElapsed < 480) {
      const trailFade = 1 - perchElapsed / 480;
      drawOwlWindRibbon(tLand - 16, 0, trailFade * 0.85);
    }

    // วงแหวนร่อนลง + ขนนกฟุ้งเบาๆ ตอนแตะหัวเหยื่อ
    if (perchElapsed < 950) {
      const rp = perchElapsed / 950;
      const easeRp = easeOutCubic(rp);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(0.8, 3.2 * (1 - rp));
      ctx.beginPath();
      ctx.ellipse(head.x, head.y + 18, Math.max(0.01, 14 + easeRp * 58), Math.max(0.01, 8 + easeRp * 24), 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5EEAD4';
      ctx.globalAlpha = (1 - rp) * 0.65;
      ctx.lineWidth = Math.max(0.6, 2.2 * (1 - rp));
      ctx.beginPath();
      ctx.ellipse(head.x, head.y + 18, Math.max(0.01, 10 + easeRp * 42), Math.max(0.01, 6 + easeRp * 17), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (!isLite) {
        const puffCount = isMobile ? 4 : 6;
        for (let k = 0; k < puffCount; k += 1) {
          const ang = (Math.PI * 2 * k) / puffCount + 0.35;
          const dist = 12 + easeRp * 44;
          ctx.save();
          ctx.translate(head.x + Math.cos(ang) * dist, head.y + 12 + Math.sin(ang) * dist * 0.45 - rp * 12);
          ctx.rotate(ang + rp * 2.5);
          ctx.globalAlpha = (1 - rp) * 0.85;
          drawOwlFeatherShape(ctx, 5.2, k % 2 === 0);
          ctx.restore();
        }
      }
    }

    // วงแหวนสแกนส่องไพ่จังหวะนุ่มๆ + ประกายดาวลอยขึ้นขณะนกฮูกเกาะอยู่
    const scanPulse = (tSec * 0.85) % 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#FEF08A';
    ctx.globalAlpha = (1 - scanPulse) * 0.48;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(
      head.x,
      head.y + 18,
      Math.max(0.01, 20 + scanPulse * 38),
      Math.max(0.01, 9 + scanPulse * 16),
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.setLineDash([]);

    if (!isLite) {
      for (let m = 0; m < 3; m += 1) {
        const mp = (tSec * 0.7 + m * 0.33) % 1;
        const mx = head.x + Math.sin(tSec * 2.2 + m * 2.1) * 24;
        const my = head.y - 6 - mp * 34;
        drawStarSprite(ctx, mx, my, 10, m % 2 === 0 ? '#FEF08A' : '#99F6E4', Math.sin(mp * Math.PI) * 0.82, tSec * 3 + m);
      }
    }
    ctx.restore();

    drawPerchedLivingOwl(ctx, head.x, head.y, tSec, 1.18, 1);
    return;
  }

  // เฟส 4: กางปีกบินขึ้นจากหัวเหยื่อ วนรอบโต๊ะอีก 1 รอบพร้อมหางสายลมแล้วบินจากไป
  const takeOffElapsed = elapsed - tLeaveStart;
  if (takeOffElapsed < 550) {
    const tp = takeOffElapsed / 550;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#99F6E4';
    ctx.globalAlpha = (1 - tp) * 0.72;
    ctx.lineWidth = Math.max(0.6, 2.6 * (1 - tp));
    ctx.beginPath();
    ctx.ellipse(head.x, head.y + 16, Math.max(0.01, 14 + easeOutCubic(tp) * 44), Math.max(0.01, 7 + easeOutCubic(tp) * 18), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawOwlWindRibbon(elapsed, tLeaveStart, 1);
  const cur = sampleFlight(elapsed);
  if (cur) {
    const leaveU = clamp01((elapsed - tLeaveStart) / (total - tLeaveStart));
    const wingSpeed = leaveU < 0.25 ? 17.5 : 15;
    drawLivingFlyingOwl(ctx, cur.x, cur.y, cur.heading, tSec * wingSpeed, cur.scale, cur.alpha);
  }
}
function renderAcidFlaskPour(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const hoverX = fx.toX + 36;
  const hoverY = fx.toY - 78;
  let fxX = hoverX;
  let fxY = hoverY;
  let tilt = 0;
  let scale = 1.1;
  let alpha = 1;
  let ratio = 0.84;

  if (p < 0.22) {
    const t = easeOutCubic(p / 0.22);
    fxX = quadBezier(fx.fromX, (fx.fromX + hoverX) * 0.5, hoverX, t);
    fxY = quadBezier(fx.fromY, Math.min(fx.fromY, hoverY) - 68, hoverY, t);
    scale = 0.56 + t * 0.54;
    drawGlowSprite(ctx, fxX, fxY, 24 * t, '#84CC16', 0.45 * t, '#ECFCCB');
  } else if (p < 0.78) {
    const pt = (p - 0.22) / 0.56;
    const tiltEase = pt < 0.16 ? easeOutCubic(pt / 0.16) : pt > 0.86 ? 1 - (pt - 0.86) / 0.14 : 1;
    tilt = -2.06 * tiltEase;
    fxY = hoverY + Math.sin(pt * Math.PI * 5) * 2.2;
    ratio = 0.84 - pt * 0.62;

    if (pt > 0.08 && pt < 0.92) {
      const pourP = clamp01((pt - 0.08) / 0.18);
      const endFade = pt > 0.76 ? clamp01(1 - (pt - 0.76) / 0.16) : 1;
      const mx = fxX - 20;
      const my = fxY - 12;
      const ey = my + (fx.toY - my) * easeOutCubic(pourP);
      const ex = mx + (fx.toX - mx) * easeOutCubic(pourP);
      const fizzWave = Math.sin(pt * 34) * 3.8;

      // ลำน้ำยากรดมรกตสั่นเดือด 3 ชั้น
      ctx.save();
      ctx.globalAlpha = 0.95 * endFade;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 11.5 * endFade;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 8 + fizzWave, (my + ey) * 0.5, ex, ey);
      ctx.stroke();

      ctx.strokeStyle = '#84CC16';
      ctx.lineWidth = 7.4 * endFade;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 8 + fizzWave, (my + ey) * 0.5, ex, ey);
      ctx.stroke();

      ctx.strokeStyle = '#ECFCCB';
      ctx.lineWidth = 2.4 * endFade;
      ctx.beginPath();
      ctx.moveTo(mx - 1.5, my + 2);
      ctx.quadraticCurveTo(mx - 9 + fizzWave * 0.7, (my + ey) * 0.5, ex - 1.5, ey);
      ctx.stroke();
      ctx.restore();

      if (pourP > 0.66) {
        const bp = clamp01((pt - 0.22) / 0.68);
        // ควันพิษมรกตลอยขึ้นเหนือแอ่งกรด
        drawMistSprite(ctx, fx.toX - 10, fx.toY - 12 - bp * 26, 26 + bp * 32, '#10B981', 0.44 * endFade);
        if (!lite) {
          drawMistSprite(ctx, fx.toX + 14, fx.toY - 18 - bp * 34, 22 + bp * 28, '#84CC16', 0.36 * endFade);
        }
        drawGlowSprite(ctx, fx.toX, fx.toY, 26 + bp * 48, '#84CC16', 0.74 * endFade, '#ECFCCB');

        // วงคลื่นซ่ากรดกัดกร่อน 2 ชั้น
        ctx.save();
        ctx.strokeStyle = '#BEF264';
        ctx.lineWidth = 2.2 * (1 - bp * 0.5);
        ctx.globalAlpha = 0.85 * (1 - bp) * endFade;
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, 20 + bp * 44, 11 + bp * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // แอ่งกรดเขียวเดือด 2 ชั้น
        const rx = 18 + bp * 26;
        const ry = 10 + bp * 13;
        ctx.save();
        ctx.globalAlpha = 0.86 * endFade;
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY + 1.5, rx + 3, ry + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.ellipse(fx.toX, fx.toY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ฟองกรดปุดพองแล้วแตกเปาะแปะรอบแอ่ง
        const bubCount = Math.min(lite ? 6 : 12, fx.particles.length);
        for (let i = 0; i < bubCount; i += 1) {
          const ptItem = fx.particles[i];
          const lp = (bp * 1.85 + ptItem.delay) % 1;
          const bx = fx.toX + Math.cos(ptItem.ang) * (rx * 0.72 * (0.35 + (i % 3) * 0.25));
          const by = fx.toY + Math.sin(ptItem.ang) * (ry * 0.55) - lp * 30;
          const br = Math.max(1.8, (3 + (i % 4) * 1.4) * Math.sin(lp * Math.PI));
          ctx.save();
          ctx.globalAlpha = (1 - lp) * 0.9 * endFade;
          ctx.fillStyle = 'rgba(217, 249, 157, 0.55)';
          ctx.strokeStyle = '#ECFCCB';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.8, br * 0.26), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  } else {
    const outP = (p - 0.78) / 0.22;
    fxY = hoverY - outP * 26;
    scale = 1.1 * (1 - outP * 0.32);
    alpha = 1 - outP;
    ratio = 0.22;
    drawStarSprite(ctx, hoverX, fxY, 26 * (1 - outP), '#D9F99D', alpha * 0.85, -outP * 4);
  }

  drawAcidFlask(ctx, fxX, fxY, tilt, scale, alpha, ratio);
}

/**
 * 🧪 ยาพิษกรดราดลงการ์ดที่ตัวเหยื่อแล้วการ์ดละลายย้วยไหลลงไป (ไม่แตกเป็นละออง!)
 */
function renderAcidCardMeltOnSeat(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const cx = Math.max(46, Math.min(vw - 58, fx.toX));
  const cy = Math.max(132, Math.min(vh - 70, fx.toY - 12));
  const flaskX = Math.min(vw - 32, cx + 28);
  const flaskY = Math.max(54, cy - 72);
  const pourP = clamp01(p / 0.42);
  const meltP = clamp01((p - 0.36) / 0.64);
  const fade = p > 0.88 ? clamp01((1 - p) / 0.12) : 1;

  // ขวดน้ำยากรดเอียงเทราดลงมาจากด้านบนขวาของการ์ด (คลัมป์ไม่ให้ล้นจอ 360px หรือทับแบนเนอร์)
  if (p < 0.62) {
    const flaskFade = p < 0.1 ? clamp01(p / 0.1) : p > 0.46 ? clamp01((0.62 - p) / 0.16) : 1;
    const tiltEase = p < 0.14 ? easeOutCubic(p / 0.14) : 1;
    drawAcidFlask(ctx, flaskX, flaskY, -2.02 * tiltEase, 0.88, flaskFade, Math.max(0.18, 0.82 - pourP * 0.6));
  }

  // ลำน้ำยากรดสีเขียวเทลงมาจากปากขวดใส่หน้าการ์ด
  if (p < 0.56) {
    const streamFade = p > 0.4 ? clamp01((0.56 - p) / 0.16) : 1;
    const topX = flaskX - 20;
    const topY = flaskY - 4;
    const curY = topY + (cy - 16 - topY) * easeOutCubic(clamp01(p / 0.2));
    const curX = topX + (cx - topX) * easeOutCubic(clamp01(p / 0.2));
    ctx.save();
    ctx.globalAlpha = 0.94 * streamFade;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 11.5 * streamFade;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(cx + 2, (topY + curY) * 0.5, curX, curY);
    ctx.stroke();

    ctx.strokeStyle = '#84CC16';
    ctx.lineWidth = 7.8 * streamFade;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(cx + 2, (topY + curY) * 0.5, curX, curY);
    ctx.stroke();

    ctx.strokeStyle = '#ECFCCB';
    ctx.lineWidth = 2.4 * streamFade;
    ctx.beginPath();
    ctx.moveTo(topX - 1.5, topY + 2);
    ctx.quadraticCurveTo(cx, (topY + curY) * 0.5, curX - 1.5, curY);
    ctx.stroke();
    ctx.restore();
  }

  // ควันกรดเขียวอ่อนลอยขึ้นระหว่างละลาย
  if (p > 0.22) {
    const smokeP = clamp01((p - 0.22) / 0.78);
    drawMistSprite(ctx, cx - 10, cy - 10 - smokeP * 32, 26 + smokeP * 28, '#10B981', 0.42 * fade);
    if (!lite) {
      drawMistSprite(ctx, cx + 12, cy - 6 - smokeP * 38, 22 + smokeP * 24, '#84CC16', 0.34 * fade);
    }
  }

  // ตัวการ์ดจำลองที่ถูกน้ำยากรดราดแล้วละลายย้วยลงล่าง (ไม่แตกเป็นละออง!)
  ctx.save();
  ctx.translate(cx, cy + meltP * 26);
  ctx.globalAlpha = fade;

  const cardH = 58 * (1 - meltP * 0.76);
  const cardW = 42 * (1 + meltP * 0.28);

  if (cardH > 3) {
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = '#65A30D';
    ctx.lineWidth = 2.4;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 7);
    ctx.fill();
    ctx.stroke();

    // ชั้นน้ำยากรดสีเขียวไหลคลุมหน้าการ์ดพร้อมหยดย้อย 3 แฉก
    const coatH = cardH * clamp01(pourP * 1.18);
    const acidGrad = ctx.createLinearGradient(0, -cardH / 2, 0, -cardH / 2 + coatH);
    acidGrad.addColorStop(0, 'rgba(217, 249, 157, 0.96)');
    acidGrad.addColorStop(0.55, 'rgba(132, 204, 22, 0.94)');
    acidGrad.addColorStop(1, 'rgba(21, 128, 61, 0.9)');
    ctx.fillStyle = acidGrad;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, coatH, [7, 7, 4, 4]);
    ctx.fill();

    // หยดกรดเหนียวย้อยจากขอบล่างของการ์ดลงสู่แอ่ง
    const dripBaseY = -cardH / 2 + coatH;
    const dripXs = [-cardW * 0.32, 0, cardW * 0.3];
    for (let d = 0; d < dripXs.length; d += 1) {
      const dripLen = (6 + Math.sin(p * 14 + d * 2.1) * 4 + meltP * 12) * clamp01(pourP * 1.6);
      ctx.fillStyle = d === 1 ? '#BEF264' : '#84CC16';
      ctx.beginPath();
      ctx.ellipse(dripXs[d], dripBaseY + dripLen * 0.45, 3.6, dripLen * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // แอ่งน้ำยากรดเดือด 2 ชั้นที่การ์ดละลายไหลลงมากองด้านล่าง
  const poolRx = 14 + (pourP * 0.35 + meltP * 0.65) * 32;
  const poolRy = 5.5 + meltP * 8;
  ctx.fillStyle = 'rgba(21, 128, 61, 0.82)';
  ctx.beginPath();
  ctx.ellipse(0, 27, poolRx + 3, poolRy + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(132, 204, 22, 0.92)';
  ctx.beginPath();
  ctx.ellipse(0, 26, poolRx, poolRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // ฟองกรดเดือดปุดบนแอ่ง
  const meltBubbles = Math.min(lite ? 3 : 6, fx.particles.length);
  for (let i = 0; i < meltBubbles; i += 1) {
    const ptItem = fx.particles[i];
    const bp = (p * 2.2 + ptItem.delay) % 1;
    const bx = Math.cos(ptItem.ang) * (poolRx * 0.65);
    const by = 24 - bp * 22;
    const br = Math.max(1.6, 4.4 * Math.sin(bp * Math.PI));
    ctx.fillStyle = 'rgba(236, 252, 203, 0.72)';
    ctx.strokeStyle = '#ECFCCB';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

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

function drawGlowingMushroom(ctx, x, y, scale, rot, alpha, squash = 1) {
  if (alpha <= 0.01 || scale <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale * (2 - squash), scale * squash);
  ctx.globalAlpha = clamp01(alpha);

  // ก้านเห็ดสีครีมเรืองแสง
  ctx.fillStyle = '#F5F0FF';
  ctx.strokeStyle = '#6B21A8';
  ctx.lineWidth = 2;
  traceRoundedRect(ctx, -8, -2, 16, 20, [5, 5, 7, 7]);
  ctx.fill();
  ctx.stroke();

  // ใต้หมวกเห็ดเรืองแสงชมพูม่วง
  ctx.fillStyle = '#E879F9';
  ctx.beginPath();
  ctx.ellipse(0, 1, 21, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // หมวกเห็ดทรงโค้งสไตล์ Cozy Fantasy
  const capGrad = ctx.createRadialGradient(-6, -14, 3, 0, -6, 26);
  capGrad.addColorStop(0, '#F5D0FE');
  capGrad.addColorStop(0.45, '#A855F7');
  capGrad.addColorStop(1, '#581C87');
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = '#3B0764';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-24, 1);
  ctx.bezierCurveTo(-24, -22, 24, -22, 24, 1);
  ctx.quadraticCurveTo(0, 6, -24, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // จุดเรืองแสงบนหมวกเห็ด
  const spots = [
    [-11, -7, 3.8],
    [1, -13, 4.4],
    [12, -6, 3.5],
    [-2, -4, 2.5]
  ];
  ctx.fillStyle = '#FAF5FF';
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function renderSporeVeilPlace(ctx, fx, p) {
  const lite = Boolean(fx.isLite);

  // เฟส 1 (0 -> 0.34): ลูกเห็ดสปอร์หมุนโค้งจากคนร่ายลงกองทิ้งพร้อมกลุ่มหมอกม่วง
  if (p < 0.38) {
    const t = easeOutCubic(clamp01(p / 0.34));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, t);
    const fade = p > 0.32 ? clamp01((0.38 - p) / 0.06) : 1;

    const trailSteps = lite ? 4 : 7;
    for (let i = 1; i <= trailSteps; i += 1) {
      const tp = Math.max(0, t - i * 0.042);
      const tx = quadBezier(fx.fromX, fx.ctrlX, fx.toX, tp);
      const ty = quadBezier(fx.fromY, fx.ctrlY, fx.toY, tp);
      drawMistSprite(ctx, tx, ty, (24 - i * 2) * fade, i % 2 === 0 ? '#A855F7' : '#E879F9', 0.46 * fade);
    }
    drawGlowSprite(ctx, curX, curY, 26 * fade, '#C084FC', 0.72 * fade, '#FAF5FF');
    drawGlowingMushroom(ctx, curX, curY, (0.55 + t * 0.35) * fade, Math.sin(p * 26) * 0.32, fade, 1);
  }

  // เฟส 2 (0.30 -> 0.64): เห็ดเวทผุดกลางกองทิ้ง ยุบตัวแล้วระเบิดสปอร์เป็นคลื่นเกลียว
  if (p >= 0.3 && p < 0.66) {
    const bp = clamp01((p - 0.3) / 0.36);
    const popScale = bp < 0.35 ? easeOutCubic(bp / 0.35) * 1.18 : 1.18 + (bp - 0.35) * 0.35;
    const squash = bp < 0.45 ? 0.85 + (bp / 0.45) * 0.25 : 1.1 + (bp - 0.45) * 0.2;
    const mAlpha = bp > 0.58 ? clamp01((1 - bp) / 0.42) : 1;
    drawGlowSprite(ctx, fx.toX, fx.toY - 6, 36 + bp * 54, '#A855F7', 0.68 * mAlpha, '#FAF5FF');
    drawGlowingMushroom(ctx, fx.toX, fx.toY - 8, popScale, Math.sin(bp * Math.PI * 3) * 0.14, mAlpha, squash);
  }

  // เฟส 3 (0.36 -> 1.0): วงแหวนสปอร์ 2 ชั้น + หมอกวนคลุมกองทิ้ง + หิ่งห้อยสปอร์ลอยฟุ้ง
  if (p >= 0.36) {
    const sp = clamp01((p - 0.36) / 0.64);
    const eb = easeOutCubic(sp);
    const fade = sp > 0.72 ? clamp01((1 - sp) / 0.28) : 1;

    // วงแหวนระเบิดสปอร์ 2 ชั้น
    ctx.save();
    ctx.strokeStyle = '#F5D0FE';
    ctx.lineWidth = 3 * (1 - sp * 0.6);
    ctx.globalAlpha = 0.88 * (1 - sp);
    ctx.beginPath();
    ctx.ellipse(fx.toX, fx.toY, 22 + eb * 86, 14 + eb * 54, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (sp > 0.14) {
      const sp2 = clamp01((sp - 0.14) / 0.86);
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.2 * (1 - sp2 * 0.5);
      ctx.globalAlpha = 0.72 * (1 - sp2);
      ctx.beginPath();
      ctx.ellipse(fx.toX, fx.toY, 16 + easeOutCubic(sp2) * 70, 10 + easeOutCubic(sp2) * 44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // ก้อนหมอกม่วงหมุนเกลียวคลุมกองทิ้ง
    const cloudCount = lite ? 4 : 7;
    for (let c = 0; c < cloudCount; c += 1) {
      const ca = (Math.PI * 2 * c) / cloudCount + sp * 3.4;
      const crad = 14 + Math.sin(sp * Math.PI) * 34;
      const cx = fx.toX + Math.cos(ca) * crad;
      const cy = fx.toY + Math.sin(ca) * (crad * 0.64) - sp * 8;
      drawMistSprite(ctx, cx, cy, 24 + (c % 3) * 8, c % 2 === 0 ? '#9333EA' : '#D946EF', 0.42 * fade);
    }

    // ละอองสปอร์หิ่งห้อยลอยหมุนขึ้นด้านบน
    const moteCount = Math.min(lite ? 8 : 18, fx.particles.length);
    for (let i = 0; i < moteCount; i += 1) {
      const pt = fx.particles[i];
      const ang = pt.ang + sp * 3.8;
      const rad = 12 + eb * (pt.dist * 0.82);
      const px = fx.toX + Math.cos(ang) * rad;
      const py = fx.toY + Math.sin(ang) * (rad * 0.68) - sp * (24 + (i % 4) * 10);
      const twinkle = 0.55 + 0.45 * Math.sin(sp * 16 + i * 1.7);
      if (i % 3 === 0) {
        drawStarSprite(ctx, px, py, 5 + pt.size * 0.7, '#FAF5FF', 0.86 * fade * twinkle, ang);
      } else {
        drawGlowSprite(ctx, px, py, 5 + pt.size * 0.9, i % 2 === 0 ? '#E879F9' : '#A855F7', 0.78 * fade * twinkle, '#FFFFFF');
      }
    }
  }
}

function drawSnowflakeRune(ctx, cx, cy, r, rot, alpha) {
  if (alpha <= 0.01 || r <= 2) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = Math.max(1.4, r * 0.055);
  ctx.lineCap = 'round';

  // วงแหวนหกเหลี่ยมด้านใน
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i;
    const hx = Math.cos(a) * (r * 0.36);
    const hy = Math.sin(a) * (r * 0.36);
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.closePath();
  ctx.stroke();

  // กิ่งเกล็ดหิมะ 6 แฉกพร้อมกิ่งย่อยรูปตัว V
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(cosA * r, sinA * r);
    ctx.stroke();

    const bx = cosA * (r * 0.66);
    const by = sinA * (r * 0.66);
    const branchLen = r * 0.26;
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(a + 0.68) * branchLen, by + Math.sin(a + 0.68) * branchLen);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - 0.68) * branchLen, by + Math.sin(a - 0.68) * branchLen);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIceCrystalSpike(ctx, x, y, len, w, angle, alpha) {
  if (alpha <= 0.01 || len <= 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = clamp01(alpha);

  // ด้านสว่างของผลึกน้ำแข็ง
  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w * 0.5, -len * 0.35);
  ctx.lineTo(0, -len);
  ctx.closePath();
  ctx.fill();

  // ด้านเงาสีฟ้าครามของผลึกน้ำแข็ง
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.5, -len * 0.35);
  ctx.lineTo(0, -len);
  ctx.closePath();
  ctx.fill();

  // ขอบคมและสันสะท้อนแสง
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w * 0.5, -len * 0.35);
  ctx.lineTo(0, -len);
  ctx.lineTo(w * 0.5, -len * 0.35);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function renderFrostSealPlace(ctx, fx, p) {
  const lite = Boolean(fx.isLite);

  // เฟส 1 (0 -> 0.30): หอกผลึกน้ำแข็งพุ่งโค้งจากคนร่ายเข้าปักกองทิ้ง
  if (p < 0.34) {
    const t = easeOutCubic(clamp01(p / 0.3));
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, t);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, t);
    const prevT = Math.max(0, t - 0.03);
    const px = quadBezier(fx.fromX, fx.ctrlX, fx.toX, prevT);
    const py = quadBezier(fx.fromY, fx.ctrlY, fx.toY, prevT);
    const heading = Math.atan2(curY - py, curX - px) + Math.PI * 0.5;
    const fade = p > 0.28 ? clamp01((0.34 - p) / 0.06) : 1;

    const trailSteps = lite ? 4 : 7;
    for (let i = 1; i <= trailSteps; i += 1) {
      const tp = Math.max(0, t - i * 0.038);
      const tx = quadBezier(fx.fromX, fx.ctrlX, fx.toX, tp);
      const ty = quadBezier(fx.fromY, fx.ctrlY, fx.toY, tp);
      drawGlowSprite(ctx, tx, ty, (20 - i * 1.8) * fade, '#38BDF8', 0.56 * fade, '#FFFFFF');
    }
    drawIceCrystalSpike(ctx, curX, curY, 34, 15, heading, fade);
  }

  // เฟส 2 (0.28 -> 1.0): วงเวทเกล็ดหิมะ 6 แฉก + หนามน้ำแข็ง 6 แท่งพุ่งล็อก + ไอน้ำเย็นแผ่คลุม
  if (p >= 0.28) {
    const fp = clamp01((p - 0.28) / 0.72);
    const eb = easeOutCubic(fp);
    const fade = fp > 0.72 ? clamp01((1 - fp) / 0.28) : 1;

    // ไอหมอกเย็นจัดแผ่รอบกองทิ้ง
    drawMistSprite(ctx, fx.toX, fx.toY, 34 + eb * 66, '#7DD3FC', 0.45 * fade);
    drawGlowSprite(ctx, fx.toX, fx.toY, 32 + eb * 56, '#38BDF8', 0.62 * fade, '#FFFFFF');

    // วงเวทเกล็ดหิมะหมุนขยาย
    const flakeR = 24 + easeOutCubic(clamp01(fp * 1.6)) * 44;
    drawSnowflakeRune(ctx, fx.toX, fx.toY, flakeR, fp * 1.4, 0.9 * fade);

    // หนามผลึกน้ำแข็ง 6 แท่งพุ่งล็อกรอบมุมกองทิ้ง
    const spikePop = easeOutCubic(clamp01(fp / 0.32));
    const spikeCount = lite ? 4 : 6;
    for (let s = 0; s < spikeCount; s += 1) {
      const ang = (Math.PI * 2 * s) / spikeCount + 0.35;
      const dist = 34 + (1 - spikePop) * 18;
      const sx = fx.toX + Math.cos(ang) * dist;
      const sy = fx.toY + Math.sin(ang) * (dist * 0.78);
      drawIceCrystalSpike(ctx, sx, sy, (24 + (s % 2) * 8) * spikePop, 11 * spikePop, ang + Math.PI * 0.5, 0.94 * fade);
    }

    // วงคลื่นน้ำแข็งกรอบแข็ง + เกล็ดประกายเพชร
    ctx.save();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2.6 * (1 - fp * 0.5);
    ctx.globalAlpha = 0.85 * (1 - fp);
    ctx.beginPath();
    ctx.ellipse(fx.toX, fx.toY, 20 + eb * 82, 14 + eb * 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const glintCount = Math.min(lite ? 6 : 14, fx.particles.length);
    for (let i = 0; i < glintCount; i += 1) {
      const pt = fx.particles[i];
      const rad = 18 + eb * (pt.dist * 0.78);
      const gx = fx.toX + Math.cos(pt.ang) * rad;
      const gy = fx.toY + Math.sin(pt.ang) * (rad * 0.75) - fp * 14;
      drawStarSprite(ctx, gx, gy, 4.5 + pt.size * 0.8, i % 2 === 0 ? '#FFFFFF' : '#7DD3FC', 0.9 * fade, fp * 3 + i);
    }
  }
}

function renderFrostSealShatter(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const radiusScale = vw < 420 ? 0.72 : vw < 640 ? 0.84 : 1;
  const eb = easeOutCubic(p);
  const fade = clamp01(1 - p);

  // แสงแฟลชตอนน้ำแข็งแตก + คลื่นกระแทก 2 ชั้น
  if (p < 0.45) {
    const fl = 1 - p / 0.45;
    drawGlowSprite(ctx, fx.toX, fx.toY, (44 + (1 - fl) * 52) * radiusScale, '#38BDF8', 0.86 * fl, '#FFFFFF');
    drawSnowflakeRune(ctx, fx.toX, fx.toY, (44 + (1 - fl) * 24) * radiusScale, (1 - fl) * 0.5, fl * 0.75);
  }

  ctx.save();
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 3.2 * fade;
  ctx.globalAlpha = 0.9 * fade;
  ctx.beginPath();
  ctx.arc(fx.toX, fx.toY, (18 + eb * 92) * radiusScale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // เศษผลึกน้ำแข็งทรงเหลี่ยมแตกปลิวหมุนรอบทิศพร้อมแรงโน้มถ่วง (ไม่ล้นขอบจอ 360px)
  const shardCount = Math.min(lite ? 8 : 16, fx.particles.length);
  for (let i = 0; i < shardCount; i += 1) {
    const pt = fx.particles[i];
    const rad = 10 + eb * (pt.dist * 1.12 * radiusScale);
    const sx = Math.max(14, Math.min(vw - 14, fx.toX + Math.cos(pt.ang) * rad));
    const sy = fx.toY + Math.sin(pt.ang) * rad * 0.84 + p * p * 34;
    const sLen = (11 + pt.size * 1.5) * (1 - p * 0.35);
    drawIceCrystalSpike(ctx, sx, sy, sLen, sLen * 0.46, pt.ang + p * pt.spin * 1.4, fade * 0.95);
    if (!lite && i % 2 === 0) {
      drawStarSprite(ctx, sx, sy, 5 * fade, '#FFFFFF', fade * 0.85, p * 5 + i);
    }
  }
}

function drawOrnateHourglass(ctx, x, y, rot, scale, alpha, sandRatio = 0.5) {
  if (alpha <= 0.01 || scale <= 0.05) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(alpha);

  // เสาข้างสีทองเหลือง 2 ข้าง
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -26);
  ctx.lineTo(-18, 26);
  ctx.moveTo(18, -26);
  ctx.lineTo(18, 26);
  ctx.stroke();

  // กระเปาะแก้วบน-ล่าง
  ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-15, -24);
  ctx.lineTo(15, -24);
  ctx.quadraticCurveTo(14, -4, 2.5, 0);
  ctx.quadraticCurveTo(14, 4, 15, 24);
  ctx.lineTo(-15, 24);
  ctx.quadraticCurveTo(-14, 4, -2.5, 0);
  ctx.quadraticCurveTo(-14, -4, -15, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ทรายเวลาสีทองด้านบน + สายทรายไหล + กองทรายด้านล่าง
  const topH = Math.max(2, 16 * (1 - sandRatio));
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.moveTo(-11 * (1 - sandRatio * 0.55), -topH - 3);
  ctx.lineTo(11 * (1 - sandRatio * 0.55), -topH - 3);
  ctx.lineTo(0, -1);
  ctx.closePath();
  ctx.fill();

  const botH = Math.max(3, 18 * sandRatio);
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(-13, 22);
  ctx.lineTo(13, 22);
  ctx.lineTo(0, 22 - botH);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(0, 20);
  ctx.stroke();

  // ฝาครอบทองบน-ล่าง
  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.8;
  traceRoundedRect(ctx, -22, -30, 44, 7, 3.5);
  ctx.fill();
  ctx.stroke();
  traceRoundedRect(ctx, -22, 23, 44, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function renderChronoSandglassCast(ctx, fx, p) {
  const lite = Boolean(fx.isLite);
  const mobile = Boolean(fx.isMobile);
  const dir = fx.direction >= 0 ? 1 : -1;
  const cx = fx.toX;
  const cy = fx.toY;
  const eb = easeOutCubic(p);
  const fade = p < 0.1 ? clamp01(p / 0.1) : p > 0.78 ? clamp01((1 - p) / 0.22) : 1;

  // แสงเรืองทอง-ฟ้ากลางโต๊ะ
  drawGlowSprite(ctx, cx, cy, (mobile ? 56 : 78) + eb * 34, '#F59E0B', 0.45 * fade, '#FEF08A');
  drawGlowSprite(ctx, cx, cy, (mobile ? 38 : 54) + eb * 22, '#38BDF8', 0.35 * fade, '#FFFFFF');

  // 1) หน้าปัดนาฬิกาเวลา 12 ขีด + เข็มนาฬิกากวาดย้อนกระแสตามทิศใหม่
  const dialR = (mobile ? 58 : 82) * easeOutCubic(clamp01(p * 2.4));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.88 * fade;

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, dialR * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  // ขีดชั่วโมง 12 ขีดรอบหน้าปัด
  for (let h = 0; h < 12; h += 1) {
    const ha = (Math.PI * 2 * h) / 12 + p * dir * 0.4;
    const inner = h % 3 === 0 ? dialR * 0.76 : dialR * 0.84;
    ctx.strokeStyle = h % 3 === 0 ? '#FEF08A' : '#BAE6FD';
    ctx.lineWidth = h % 3 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ha) * inner, Math.sin(ha) * inner);
    ctx.lineTo(Math.cos(ha) * (dialR * 0.96), Math.sin(ha) * (dialR * 0.96));
    ctx.stroke();
  }

  // เข็มยาวและเข็มสั้นกวาดหมุนแรงตามทิศทางใหม่
  const sweepAng = -Math.PI * 0.5 + easeInOutCubic(p) * Math.PI * 4.2 * dir;
  const hourAng = -Math.PI * 0.5 + easeInOutCubic(p) * Math.PI * 1.4 * dir;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(sweepAng) * (dialR * 0.74), Math.sin(sweepAng) * (dialR * 0.74));
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hourAng) * (dialR * 0.48), Math.sin(hourAng) * (dialR * 0.48));
  ctx.stroke();
  ctx.restore();

  // 2) ลูกศรริบบิ้นแสงรีไวนด์ 2 เส้นกวาดรอบวงโต๊ะสื่อทิศทางใหม่ชัดเจน
  const rx = Math.min(mobile ? 116 : 210, (typeof window !== 'undefined' ? window.innerWidth : 1000) * 0.34);
  const ry = rx * 0.56;
  const baseAngle = easeInOutCubic(p) * Math.PI * 2.6 * dir;
  ctx.save();
  ctx.globalAlpha = 0.9 * fade;
  ctx.lineCap = 'round';
  for (let a = 0; a < 2; a += 1) {
    const startA = baseAngle + a * Math.PI;
    const arcSpan = 1.25;
    const steps = lite ? 10 : 18;
    ctx.strokeStyle = a === 0 ? '#FBBF24' : '#38BDF8';
    ctx.lineWidth = mobile ? 4.5 : 6;
    ctx.beginPath();
    for (let s = 0; s <= steps; s += 1) {
      const ang = startA - dir * (arcSpan * (1 - s / steps));
      const ax = cx + Math.cos(ang) * rx;
      const ay = cy + Math.sin(ang) * ry;
      if (s === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.stroke();

    // หัวลูกศรชี้ทิศใหม่ตรงปลายริบบิ้น
    const tipX = cx + Math.cos(startA) * rx;
    const tipY = cy + Math.sin(startA) * ry;
    const prevA = startA - dir * 0.08;
    const headAng = Math.atan2(tipY - (cy + Math.sin(prevA) * ry), tipX - (cx + Math.cos(prevA) * rx));
    ctx.fillStyle = a === 0 ? '#FEF08A' : '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(tipX + Math.cos(headAng) * 12, tipY + Math.sin(headAng) * 12);
    ctx.lineTo(tipX + Math.cos(headAng + 2.45) * 11, tipY + Math.sin(headAng + 2.45) * 11);
    ctx.lineTo(tipX + Math.cos(headAng - 2.45) * 11, tipY + Math.sin(headAng - 2.45) * 11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3) นาฬิกาทรายทองพลิกกลับหัว 180 องศากลางโต๊ะ
  const flipP = easeInOutCubic(clamp01((p - 0.16) / 0.56));
  const hgScale = (mobile ? 0.95 : 1.2) * easeOutCubic(clamp01(p * 3.5)) * (p > 0.78 ? clamp01((1 - p) / 0.22) : 1);
  drawOrnateHourglass(ctx, cx, cy, flipP * Math.PI * dir, hgScale, fade, clamp01(0.2 + p * 0.65));

  // 4) ละอองดาวเวลาสีทอง-ฟ้าหมุนตามกระแสใหม่
  const starCount = Math.min(lite ? 7 : 16, fx.particles.length);
  for (let i = 0; i < starCount; i += 1) {
    const pt = fx.particles[i];
    const ang = pt.ang + p * 3.2 * dir;
    const rad = (mobile ? 42 : 64) + eb * (pt.dist * 0.95);
    const sx = cx + Math.cos(ang) * rad;
    const sy = cy + Math.sin(ang) * (rad * 0.6);
    drawStarSprite(ctx, sx, sy, 5 + pt.size * 0.75, i % 2 === 0 ? '#FEF08A' : '#7DD3FC', 0.88 * fade, ang * 2);
  }
}

export function renderNewRuneFxEffect(ctx, fx, now = performance.now()) {
  const elapsed = now - fx.startTime;
  const p = clamp01(elapsed / fx.duration);
  if (p >= 1) return false;

  ctx.save();
  try {
    if (fx.fxType === 'sticky_honey_place') {
      renderHoneyJarPour(ctx, fx, p);
    } else if (fx.fxType === 'sticky_honey_trigger' || fx.fxType === 'sticky_honey_cluster_discard') {
      renderStickyHoneyClusterPull(ctx, fx, p);
    } else if (fx.fxType === 'spore_veil_place') {
      renderSporeVeilPlace(ctx, fx, p);
    } else if (fx.fxType === 'frost_seal_place') {
      renderFrostSealPlace(ctx, fx, p);
    } else if (fx.fxType === 'frost_seal_shatter') {
      renderFrostSealShatter(ctx, fx, p);
    } else if (fx.fxType === 'chrono_sandglass_cast') {
      renderChronoSandglassCast(ctx, fx, p);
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
  } finally {
    ctx.restore();
  }
  return true;
}
