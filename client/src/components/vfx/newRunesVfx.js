import { drawGlowSprite, drawMistSprite, drawStarSprite } from './vfxSprites';

const SUIT_HEX = {
  hearts: { a: '#E55362', b: '#FDE047' },
  diamonds: { a: '#D9548B', b: '#FDE047' },
  clubs: { a: '#3B7FB8', b: '#FDE047' },
  spades: { a: '#6A4FA3', b: '#FDE047' }
};

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

export function createNewRuneFxEffect(payload = {}) {
  const {
    type = 'sticky_honey_place',
    fromX = window.innerWidth * 0.5,
    fromY = window.innerHeight * 0.5,
    toX = window.innerWidth * 0.5,
    toY = window.innerHeight * 0.45,
    suit = 'hearts',
    mobile = false
  } = payload;

  const isProjectile =
    type === 'sticky_honey_place' ||
    type === 'acidic_brew_place' ||
    type === 'inferno_chili_cast' ||
    type === 'phantom_bloom_cast' ||
    type === 'mischief_tea_cast' ||
    type === 'news_owl_peek' ||
    type === 'sticky_honey_cluster_discard';

  const duration =
    type === 'news_owl_peek'
      ? 1650
      : type === 'mischief_tea_trigger' || type === 'inferno_chili_explode'
        ? 1450
        : isProjectile
          ? 1200
          : 1150;

  let colorA = '#F59E0B';
  let colorB = '#FEF08A';
  if (type.startsWith('sticky_honey')) {
    const s = SUIT_HEX[suit] || SUIT_HEX.hearts;
    colorA = s.a;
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
    colorA = '#F59E0B';
    colorB = '#38BDF8';
  }

  const pCount = mobile ? 18 : 30;
  const particles = Array.from({ length: pCount }, (_, i) => {
    const ang = (Math.PI * 2 * i) / pCount + (Math.random() - 0.5) * 0.4;
    const dist = 30 + Math.random() * 78;
    return {
      ang,
      dist,
      size: 3 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.8 + Math.random() * 0.9,
      spin: (Math.random() - 0.5) * 6,
      tint: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
    };
  });

  const ctrlX = (fromX + toX) / 2 + (fromX <= toX ? -40 : 40);
  const ctrlY = Math.min(fromY, toY) - (type === 'news_owl_peek' ? 135 : 85);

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
    isProjectile,
    colorA,
    colorB,
    particles
  };
}

export function renderNewRuneFxEffect(ctx, fx, now = performance.now()) {
  const elapsed = now - fx.startTime;
  const p = Math.max(0, Math.min(1, elapsed / fx.duration));
  if (p >= 1) return false;

  ctx.save();

  if (fx.isProjectile) {
    // เฟส 1 (0 -> 0.62): พุ่งโค้งจากจุดเริ่มไปเป้าหมาย | เฟส 2 (0.58 -> 1): แตกกระจายที่เป้าหมาย
    const travelP = Math.min(1, p / 0.62);
    const easedTravel = easeOutCubic(travelP);
    const curX = quadBezier(fx.fromX, fx.ctrlX, fx.toX, easedTravel);
    const curY = quadBezier(fx.fromY, fx.ctrlY, fx.toY, easedTravel);

    if (p < 0.72) {
      const trailFade = p < 0.58 ? 1 : Math.max(0, 1 - (p - 0.58) / 0.14);
      // หางลำแสง
      for (let t = 0; t < 7; t += 1) {
        const tp = Math.max(0, easedTravel - t * 0.042);
        const tx = quadBezier(fx.fromX, fx.ctrlX, fx.toX, tp);
        const ty = quadBezier(fx.fromY, fx.ctrlY, fx.toY, tp);
        const r = Math.max(4, (22 - t * 2.4) * trailFade);
        drawGlowSprite(ctx, tx, ty, r, t % 2 === 0 ? fx.colorA : fx.colorB, 0.55 * trailFade);
      }

      // หัวโพรเจกไทล์เฉพาะตัว
      if (fx.fxType === 'news_owl_peek') {
        // ปีกนกฮูกแสงทองกระพือขณะโฉบข้ามโต๊ะ
        const wingFlap = Math.sin(p * 28) * 14;
        ctx.save();
        ctx.translate(curX, curY);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.95 * trailFade;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-26, wingFlap);
        ctx.quadraticCurveTo(-12, -14 - wingFlap * 0.4, 0, 0);
        ctx.quadraticCurveTo(12, -14 - wingFlap * 0.4, 26, wingFlap);
        ctx.stroke();
        drawStarSprite(ctx, 0, 0, 26 * trailFade, '#FEF08A', 0.95 * trailFade, p * 4);
        ctx.restore();
      } else {
        drawGlowSprite(ctx, curX, curY, 34 * trailFade, fx.colorA, 0.9 * trailFade, '#FFFFFF');
        drawStarSprite(ctx, curX, curY, 22 * trailFade, '#FFFFFF', 0.92 * trailFade, p * 8);
      }
    }

    // ระเบิด/สาดกระจายที่เป้าหมาย
    if (p >= 0.52) {
      const bp = Math.min(1, (p - 0.52) / 0.48);
      const eb = easeOutCubic(bp);
      const fade = 1 - bp;

      drawGlowSprite(ctx, fx.toX, fx.toY, 32 + eb * 62, fx.colorA, 0.72 * fade, fx.colorB);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85 * fade;
      ctx.strokeStyle = fx.colorB;
      ctx.lineWidth = Math.max(1.5, 4.5 * fade);
      ctx.beginPath();
      ctx.arc(fx.toX, fx.toY, 12 + eb * 68, 0, Math.PI * 2);
      ctx.stroke();

      for (const pt of fx.particles) {
        const px = fx.toX + Math.cos(pt.ang + bp * 0.6) * pt.dist * eb;
        const py =
          fx.toY +
          Math.sin(pt.ang + bp * 0.6) * pt.dist * eb +
          (fx.fxType.startsWith('sticky_honey') ? bp * bp * 26 : -bp * 16);
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = pt.tint;
        ctx.beginPath();
        if (fx.fxType === 'phantom_bloom_cast' || fx.fxType === 'news_owl_peek') {
          ctx.ellipse(px, py, pt.size * 1.45, pt.size * 0.65, pt.ang + bp * pt.spin, 0, Math.PI * 2);
        } else {
          ctx.arc(px, py, Math.max(1.2, pt.size * fade), 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
  } else {
    // เอฟเฟกต์ระเบิด/หมุนวนรอบเป้าหมายโดยตรง (trigger / explode)
    const ep = easeOutCubic(p);
    const fade = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);

    drawMistSprite(ctx, fx.toX, fx.toY, 45 + ep * 75, fx.colorA, 0.58 * fade);
    drawGlowSprite(ctx, fx.toX, fx.toY, 36 + ep * 68, fx.colorB, 0.78 * fade, '#FFFFFF');

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.88 * fade;
    ctx.strokeStyle = fx.colorB;
    ctx.lineWidth = Math.max(1.5, 5 * fade);
    ctx.beginPath();
    ctx.arc(fx.toX, fx.toY, 14 + ep * 84, 0, Math.PI * 2);
    ctx.stroke();

    const isSwirl = fx.fxType === 'mischief_tea_trigger' || fx.fxType === 'phantom_bloom_trigger';
    for (const pt of fx.particles) {
      const radius = isSwirl ? pt.dist * (1 - Math.abs(p - 0.45) * 1.1) : pt.dist * ep * 1.15;
      const angle = isSwirl ? pt.ang + p * 7.5 : pt.ang;
      const px = fx.toX + Math.cos(angle) * Math.max(8, radius);
      const py =
        fx.toY +
        Math.sin(angle) * Math.max(8, radius) +
        (fx.fxType === 'acidic_brew_trigger' ? -p * 34 : 0);

      ctx.globalAlpha = 0.9 * fade;
      ctx.fillStyle = pt.tint;
      ctx.beginPath();
      if (fx.fxType === 'phantom_bloom_trigger') {
        ctx.ellipse(px, py, pt.size * 1.5, pt.size * 0.7, angle, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, Math.max(1.4, pt.size * (0.4 + fade * 0.6)), 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  ctx.restore();
  return true;
}
