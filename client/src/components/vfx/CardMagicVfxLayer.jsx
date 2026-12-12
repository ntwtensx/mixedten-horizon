import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  drawGlowSprite,
  drawMistSprite,
  drawStarSprite,
  traceRoundedRect,
  getAdaptiveDpr,
  isMobileViewport
} from './vfxSprites';
import { createBerryStormEffect, renderBerryStormEffect } from './berryStormVfx';
import { createBerryWitchEffect, renderBerryWitchEffect } from './berryWitchVfx';
import { createBlackCatEffect, renderBlackCatEffect } from './blackCatVfx';
import { createBerryFairyEffect, renderBerryFairyEffect } from './berryFairyVfx';
import {
  createRuneCarouselEffect,
  renderRuneCarouselEffect,
  createRuneBlackHoleEffect,
  renderRuneBlackHoleEffect
} from './runeVfx';
import { createNewRuneFxEffect, renderNewRuneFxEffect } from './newRunesVfx';

const RAINBOW_SPECTRUM = [
  '#FF4D79',
  '#FF9E3D',
  '#FFE45E',
  '#4DE1B0',
  '#4DA6FF',
  '#A66CFF',
  '#FF66C4'
];

const FRUIT_STORM_COLORS = {
  hearts: { a: '#E55362', b: '#FF9AA8' },
  diamonds: { a: '#D9548B', b: '#FF94C6' },
  clubs: { a: '#4C93CE', b: '#7FD1FF' },
  spades: { a: '#795CB5', b: '#C5A6FF' }
};

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function quadBezier(p0, p1, p2, t) {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

function drawCrispFlashBlink(ctx, x, y, p, maxRadius, colorA, colorB) {
  if (p < 0 || p > 1) return;
  const intensity = p < 0.2 ? p / 0.2 : Math.pow(1 - (p - 0.2) / 0.8, 1.45);
  const eased = easeOutQuart(p);
  const r = 18 + eased * maxRadius;

  drawGlowSprite(ctx, x, y, r, colorA, intensity * 0.72, colorB);
  drawGlowSprite(ctx, x, y, r * 0.72, colorB, intensity * 0.92, '#FFFFFF');

  const flareLen = (26 + eased * maxRadius * 0.92) * intensity;
  ctx.globalAlpha = intensity * 0.9;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(x, y, flareLen, Math.max(1.8, 4.6 * intensity), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.8, 4 * intensity), flareLen * 0.76, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = intensity * 0.86;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, 4.5 * intensity);
  ctx.beginPath();
  ctx.arc(x, y, 10 + eased * maxRadius * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  drawStarSprite(ctx, x, y, 36 * intensity, '#FFFFFF', intensity, p * 0.9);
}

function drawCardLightAssembly(ctx, x, y, w, h, p, colorA, colorB) {
  if (p < 0 || p > 1) return;
  const cardW = Math.max(48, Math.min(92, w || 72));
  const cardH = Math.max(74, Math.min(136, h || 106));
  const left = x - cardW / 2;
  const top = y - cardH / 2;
  const right = x + cardW / 2;
  const bottom = y + cardH / 2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const edgeP = easeOutCubic(Math.min(1, p / 0.52));
  const fadeAlpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;

  ctx.globalAlpha = fadeAlpha * edgeP * 0.36;
  ctx.fillStyle = colorB;
  traceRoundedRect(ctx, left, top, cardW, cardH, 14);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.globalAlpha = fadeAlpha * 0.96;

  ctx.beginPath();
  ctx.moveTo(x - (cardW / 2) * edgeP, top);
  ctx.lineTo(x + (cardW / 2) * edgeP, top);
  ctx.moveTo(x - (cardW / 2) * edgeP, bottom);
  ctx.lineTo(x + (cardW / 2) * edgeP, bottom);
  ctx.moveTo(left, y - (cardH / 2) * edgeP);
  ctx.lineTo(left, y + (cardH / 2) * edgeP);
  ctx.moveTo(right, y - (cardH / 2) * edgeP);
  ctx.lineTo(right, y + (cardH / 2) * edgeP);
  ctx.stroke();

  ctx.lineWidth = 6.2;
  ctx.strokeStyle = colorA;
  ctx.globalAlpha = fadeAlpha * 0.52;
  traceRoundedRect(ctx, left, top, cardW, cardH, 14);
  ctx.stroke();

  if (p >= 0.25 && p <= 0.92) {
    const scanP = (p - 0.25) / 0.67;
    const scanY = top + cardH * easeInOutCubic(scanP);
    ctx.globalAlpha = Math.sin(scanP * Math.PI) * 0.88;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(left - 2, scanY - 4, cardW + 4, 8);
    ctx.globalAlpha = Math.sin(scanP * Math.PI) * 0.45;
    ctx.fillStyle = colorB;
    ctx.fillRect(left - 4, scanY - 10, cardW + 8, 20);
  }

  if (edgeP > 0.82 && fadeAlpha > 0.1) {
    drawStarSprite(ctx, left, top, 11 * fadeAlpha, '#FFFFFF', fadeAlpha * 0.9, p * 4);
    drawStarSprite(ctx, right, top, 11 * fadeAlpha, '#FFFFFF', fadeAlpha * 0.9, p * 4);
    drawStarSprite(ctx, left, bottom, 11 * fadeAlpha, '#FFFFFF', fadeAlpha * 0.9, p * 4);
    drawStarSprite(ctx, right, bottom, 11 * fadeAlpha, '#FFFFFF', fadeAlpha * 0.9, p * 4);
  }

  ctx.restore();
}

function drawElectricClashSparks(ctx, clashX, clashY, colorA, colorB, now, isMobile, isLite = false) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const boltCount = isLite ? 3 : isMobile ? 5 : 6;
  for (let b = 0; b < boltCount; b += 1) {
    const baseAngle =
      (b * Math.PI * 2) / boltCount + Math.sin(now * 0.019 + b * 2.3) * 0.55;
    const boltLen = 44 + ((Math.sin(now * 0.043 + b * 5.1) + 1) * 0.5) * 56;
    const segments = 4;

    let px = clashX;
    let py = clashY;
    const pts = [[px, py]];

    for (let s = 1; s <= segments; s += 1) {
      const jitterAng = (Math.random() - 0.5) * 0.95;
      const stepDist = (boltLen / segments) * (0.8 + Math.random() * 0.45);
      px += Math.cos(baseAngle + jitterAng) * stepDist;
      py += Math.sin(baseAngle + jitterAng) * stepDist;
      pts.push([px, py]);

      if (s === 2) {
        const branchAng = baseAngle + (Math.random() < 0.5 ? -0.75 : 0.75);
        const branchLen = stepDist * 1.1;
        const bx = px + Math.cos(branchAng) * branchLen;
        const by = py + Math.sin(branchAng) * branchLen;

        ctx.strokeStyle = b % 2 === 0 ? colorB : colorA;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = b % 2 === 0 ? colorA : colorB;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.7;
    ctx.globalAlpha = 0.98;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  const sparkCount = isLite ? 4 : isMobile ? 10 : 14;
  for (let i = 0; i < sparkCount; i += 1) {
    const phase = (now * 0.0055 + i * (1 / sparkCount)) % 1;
    const ang = i * 0.55 + Math.floor(now / 120) * 0.35;
    const r1 = 14 + easeOutCubic(phase) * 92;
    const r2 = r1 + (1 - phase) * 18;
    const x1 = clashX + Math.cos(ang) * r1;
    const y1 = clashY + Math.sin(ang) * r1;
    const x2 = clashX + Math.cos(ang) * r2;
    const y2 = clashY + Math.sin(ang) * r2;

    ctx.strokeStyle = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorB : colorA;
    ctx.lineWidth = (1 - phase) * 2.4 + 0.8;
    ctx.globalAlpha = (1 - phase) * 0.95;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRainbowFireTongue(ctx, x, y, width, height, sway, alpha, colorOffset = 0) {
  if (alpha <= 0.02 || height <= 2) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const len = RAINBOW_SPECTRUM.length;
  const c1 = RAINBOW_SPECTRUM[colorOffset % len];
  const c2 = RAINBOW_SPECTRUM[(colorOffset + 2) % len];
  const c3 = RAINBOW_SPECTRUM[(colorOffset + 4) % len];

  const grad = ctx.createLinearGradient(0, height * 0.25, sway, -height);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.24, c1);
  grad.addColorStop(0.56, c2);
  grad.addColorStop(0.84, c3);
  grad.addColorStop(1, 'rgba(166, 108, 255, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.25);
  ctx.bezierCurveTo(-width, height * 0.05, -width * 0.75 + sway * 0.4, -height * 0.55, sway, -height);
  ctx.bezierCurveTo(width * 0.75 + sway * 0.4, -height * 0.55, width, height * 0.05, 0, height * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.16);
  ctx.bezierCurveTo(-width * 0.4, 0, -width * 0.28 + sway * 0.25, -height * 0.28, sway * 0.42, -height * 0.46);
  ctx.bezierCurveTo(width * 0.28 + sway * 0.25, -height * 0.28, width * 0.4, 0, 0, height * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawEnergyBeam(ctx, x1, y1, x2, y2, colorA, colorB, width, now) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;

  const nx = -dy / dist;
  const ny = dx / dist;

  const outerGrad = ctx.createLinearGradient(x1, y1, x2, y2);
  outerGrad.addColorStop(0, colorA);
  outerGrad.addColorStop(0.6, colorB);
  outerGrad.addColorStop(1, '#FFFFFF');

  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = width * 2.3;
  ctx.globalAlpha = 0.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.lineWidth = width;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.6, width * 0.4);
  ctx.globalAlpha = 0.98;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.9;
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  const segs = 12;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const wave =
      i === 0 || i === segs
        ? 0
        : Math.sin(t * 14 - now * 0.02) * (width * 0.85) + (Math.random() - 0.5) * 4.5;
    const px = x1 + dx * t + nx * wave;
    const py = y1 + dy * t + ny * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

const CardMagicVfxLayer = forwardRef(function CardMagicVfxLayer(
  { liteMode = false, vfxEnabled = true, connected = true },
  ref
) {
  const canvasRef = useRef(null);
  const backCanvasRef = useRef(null);
  const effectsRef = useRef([]);
  const duelBeamRef = useRef(null);
  const smoothBalanceRef = useRef(0);
  const rafRef = useRef(null);
  const anchorCacheRef = useRef(new Map());
  const mobileRef = useRef(false);
  const liteModeRef = useRef(Boolean(liteMode));
  const vfxEnabledRef = useRef(Boolean(vfxEnabled));

  const scaleLiteCount = (baseCount, minCount = 3) =>
    liteModeRef.current ? Math.max(minCount, Math.round(baseCount * 0.35)) : baseCount;

  const clearAnchorCache = () => {
    anchorCacheRef.current.clear();
  };

  const clearCanvasesAndStopRaf = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const w = typeof window !== 'undefined' ? window.innerWidth : 0;
    const h = typeof window !== 'undefined' ? window.innerHeight : 0;
    for (const c of [canvasRef.current, backCanvasRef.current]) {
      if (!c) continue;
      const cCtx = c.getContext('2d');
      if (cCtx) cCtx.clearRect(0, 0, w, h);
    }
  };

  /**
   * แคชพิกัด DOM (TTL 110ms) ลดการเรียก getBoundingClientRect ซ้ำทุกเฟรม
   */
  const resolveCachedAnchor = (selector, fallbackX, fallbackY, now) => {
    if (!selector) return { x: fallbackX, y: fallbackY, width: 72, height: 106 };

    const cached = anchorCacheRef.current.get(selector);
    if (cached && now - cached.at < 110) {
      return cached.val;
    }

    const el = document.querySelector(selector);
    if (!el) return cached?.val || { x: fallbackX, y: fallbackY, width: 72, height: 106 };
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      return cached?.val || { x: fallbackX, y: fallbackY, width: 72, height: 106 };
    }

    const val = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width,
      height: rect.height
    };
    anchorCacheRef.current.set(selector, { val, at: now });
    return val;
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    const backCanvas = backCanvasRef.current;
    if (!canvas) return;
    mobileRef.current = isMobileViewport();
    const dpr = getAdaptiveDpr('vfx', liteModeRef.current);
    const w = window.innerWidth;
    const h = window.innerHeight;

    for (const c of [canvas, backCanvas]) {
      if (!c) continue;
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      const cCtx = c.getContext('2d');
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    clearAnchorCache();
  };

  const ensureLoopRunning = () => {
    if (rafRef.current) return;
    if (!vfxEnabledRef.current) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    let lastMobileFrameAt = 0;
    const tick = (now) => {
      try {
        if (!vfxEnabledRef.current || (typeof document !== 'undefined' && document.hidden)) {
          rafRef.current = null;
          return;
        }
        if ((window.innerWidth < 640 || liteModeRef.current) && now - lastMobileFrameAt < 30) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        lastMobileFrameAt = now;
        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = null;
          return;
        }

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        const backCanvas = backCanvasRef.current;
        const backCtx = backCanvas ? backCanvas.getContext('2d') : null;
        if (backCtx) {
          backCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }

        const duelBeam = duelBeamRef.current;
        if (duelBeam) {
          ctx.save();
          try {
            renderContinuousDuelBeam(ctx, duelBeam, now);
          } catch (err) {
            console.warn('[VFX] Duel beam render error:', err);
          } finally {
            ctx.restore();
          }
        }

        const active = [];
        for (const fx of effectsRef.current) {
          const elapsed = Math.max(0, now - fx.startTime);
          const totalLife = fx.duration + (fx.delayMs || 0);
          if (elapsed > totalLife) continue;

          ctx.save();
          if (backCtx) backCtx.save();
          try {
            if (fx.kind === 'instant_flash') {
              renderInstantFlash(ctx, fx, elapsed);
            } else if (fx.kind === 'deck_warp') {
              renderDeckWarp(ctx, fx, elapsed, now);
            } else if (fx.kind === 'deal_card') {
              renderDealCard(ctx, fx, elapsed, now);
            } else if (fx.kind === 'turn_relay_orb') {
              renderTurnRelayOrb(ctx, fx, elapsed, now);
            } else if (fx.kind === 'pile_ripple') {
              renderPileRipple(ctx, fx, elapsed, now);
            } else if (fx.kind === 'magic_projectile_burst') {
              renderMagicProjectileBurst(ctx, fx, elapsed, now);
            } else if (fx.kind === 'knock_fireworks') {
              renderKnockFireworks(ctx, fx, elapsed);
            } else if (fx.kind === 'discard_dissolve') {
              renderDiscardDissolve(ctx, fx, elapsed, now);
            } else if (fx.kind === 'duel_explosion') {
              renderDuelExplosion(ctx, fx, elapsed, now);
            } else if (fx.kind === 'rainbow_burn') {
              renderRainbowBurn(ctx, fx, elapsed, now);
            } else if (fx.kind === 'berry_storm') {
              renderBerryStormEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            } else if (fx.kind === 'new_rune_fx') {
              renderNewRuneFxEffect(ctx, fx, now);
            } else if (fx.kind === 'rune_carousel') {
              renderRuneCarouselEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            } else if (fx.kind === 'rune_black_hole') {
              renderRuneBlackHoleEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            } else if (fx.kind === 'berry_witch') {
              renderBerryWitchEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            } else if (fx.kind === 'black_cat') {
              renderBlackCatEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            } else if (fx.kind === 'berry_fairy') {
              renderBerryFairyEffect(ctx, backCtx, fx, elapsed, now, resolveCachedAnchor, drawCrispFlashBlink);
            }
            active.push(fx);
          } catch (err) {
            console.warn('[VFX] Skipped faulty effect:', fx?.kind, err);
          } finally {
            if (backCtx) backCtx.restore();
            ctx.restore();
          }
        }

        effectsRef.current = active;
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';

        if (active.length > 0 || duelBeamRef.current) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          if (backCtx) backCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          rafRef.current = null;
        }
      } catch (loopErr) {
        console.warn('[VFX] Loop error:', loopErr);
        effectsRef.current = [];
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    resizeCanvas();
    const handleVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      } else {
        const now = performance.now();
        effectsRef.current = effectsRef.current.filter(
          (fx) => now - fx.startTime <= fx.duration + (fx.delayMs || 0)
        );
        clearAnchorCache();
        if (vfxEnabledRef.current && (effectsRef.current.length > 0 || duelBeamRef.current)) {
          ensureLoopRunning();
        } else {
          clearCanvasesAndStopRaf();
        }
      }
    };
    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    liteModeRef.current = Boolean(liteMode);
    resizeCanvas();
    if (vfxEnabledRef.current && (effectsRef.current.length > 0 || duelBeamRef.current)) {
      ensureLoopRunning();
    }
  }, [liteMode]);

  useEffect(() => {
    vfxEnabledRef.current = Boolean(vfxEnabled);
    if (!vfxEnabled) {
      effectsRef.current = [];
      duelBeamRef.current = null;
      smoothBalanceRef.current = 0;
      clearAnchorCache();
      clearCanvasesAndStopRaf();
    }
  }, [vfxEnabled]);

  useEffect(() => {
    if (!connected) {
      duelBeamRef.current = null;
      smoothBalanceRef.current = 0;
      clearAnchorCache();
      if (effectsRef.current.length === 0) {
        clearCanvasesAndStopRaf();
      }
    }
  }, [connected]);

  const drawStaffChargeAura = (ctx, tipX, tipY, colorA, colorB, chargeP, now, seedOffset = 0) => {
    const moteCount = scaleLiteCount(mobileRef.current ? 18 : 26, 6);
    for (let i = 0; i < moteCount; i += 1) {
      const speed = 0.0014 + (i % 4) * 0.00035 + chargeP * 0.0009;
      const cycle = (now * speed + i * (1 / moteCount) + seedOffset) % 1;
      const inv = 1 - easeInOutCubic(cycle);
      const prevInv = 1 - easeInOutCubic(Math.max(0, cycle - 0.14));

      const baseAng = (i * Math.PI * 2) / moteCount + seedOffset;
      const maxR = 66 + (i % 5) * 15;
      const r = inv * maxR;
      const prevR = prevInv * maxR;
      const swirl = (1 - inv) * 2.6;
      const prevSwirl = (1 - prevInv) * 2.6;

      const x = tipX + Math.cos(baseAng + swirl) * r;
      const y = tipY + Math.sin(baseAng + swirl) * r;
      const px = tipX + Math.cos(baseAng + prevSwirl) * prevR;
      const py = tipY + Math.sin(baseAng + prevSwirl) * prevR;

      const col = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB;
      const alpha = Math.sin(cycle * Math.PI) * (0.65 + chargeP * 0.35);

      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6 + (1 - inv) * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();

      drawGlowSprite(ctx, x, y, 6.5, col, alpha);
    }

    for (let ring = 0; ring < 2; ring += 1) {
      const rp = (now * (0.002 + chargeP * 0.0014) + ring * 0.5 + seedOffset) % 1;
      const ringR = (1 - easeOutCubic(rp)) * (56 + chargeP * 24) + 5;
      ctx.globalAlpha = Math.sin(rp * Math.PI) * (0.55 + chargeP * 0.4);
      ctx.strokeStyle = ring === 0 ? colorB : '#FFFFFF';
      ctx.lineWidth = 2.2 + chargeP * 1.4;
      ctx.beginPath();
      ctx.arc(tipX, tipY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    const flickerWave =
      0.55 +
      0.45 *
        Math.sin(now * (0.028 + chargeP * 0.032) + seedOffset * 7) *
        Math.cos(now * 0.017 + seedOffset * 3);
    const blinkSpike = Math.sin(now * 0.048 + seedOffset * 11) > 0.72 ? 1.4 : 1.0;
    const coreR = (14 + chargeP * 25) * (0.82 + flickerWave * 0.35) * blinkSpike;

    drawGlowSprite(
      ctx,
      tipX,
      tipY,
      coreR * 1.9,
      colorA,
      Math.min(1, (0.52 + chargeP * 0.42) * flickerWave * blinkSpike),
      colorB
    );
    drawGlowSprite(
      ctx,
      tipX,
      tipY,
      coreR * 1.15,
      colorB,
      Math.min(1, (0.68 + chargeP * 0.32) * flickerWave * blinkSpike),
      '#FFFFFF'
    );

    const flare = coreR * 1.6;
    ctx.globalAlpha = Math.min(1, flickerWave * 0.92);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, flare, 2.4 + chargeP * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(tipX, tipY, 2.2 + chargeP * 1.8, flare * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    drawStarSprite(
      ctx,
      tipX,
      tipY,
      (18 + chargeP * 22) * blinkSpike,
      '#FFFFFF',
      Math.min(1, flickerWave * 0.96),
      now * 0.008 + seedOffset
    );

    if (chargeP > 0.35) {
      for (let b = 0; b < 3; b += 1) {
        const ang = (b * Math.PI * 2) / 3 + now * 0.02 + seedOffset;
        const len = 16 + chargeP * 24;
        const midX = tipX + Math.cos(ang + 0.35) * (len * 0.55);
        const midY = tipY + Math.sin(ang + 0.35) * (len * 0.55);
        const ex = tipX + Math.cos(ang) * len;
        const ey = tipY + Math.sin(ang) * len;

        ctx.strokeStyle = b % 2 === 0 ? '#FFFFFF' : colorB;
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.75 * flickerWave;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(midX, midY);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
  };

  const renderContinuousDuelBeam = (ctx, beam, now) => {
    const cSeatFallback = resolveCachedAnchor(
      `[data-seat-index="${beam.challengerSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.72,
      now
    );
    const dSeatFallback = resolveCachedAnchor(
      `[data-seat-index="${beam.defenderSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.25,
      now
    );
    const cPos = resolveCachedAnchor(
      `[data-staff-tip="${beam.challengerSeatIndex}"]`,
      cSeatFallback.x,
      cSeatFallback.y - 24,
      now
    );
    const dPos = resolveCachedAnchor(
      `[data-staff-tip="${beam.defenderSeatIndex}"]`,
      dSeatFallback.x,
      dSeatFallback.y - 24,
      now
    );

    if (beam.mode === 'charging') {
      const chargeElapsed = Math.max(0, now - (beam.chargeStartTime || now));
      const chargeP = Math.min(1, chargeElapsed / 1320);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawStaffChargeAura(ctx, cPos.x, cPos.y, beam.challengerColorA, beam.challengerColorB, chargeP, now, 0.3);
      drawStaffChargeAura(ctx, dPos.x, dPos.y, beam.defenderColorA, beam.defenderColorB, chargeP, now, 2.7);
      ctx.restore();
      return;
    }

    const fireElapsed = Math.max(0, now - (beam.fireStartTime || now));
    const launchP = Math.min(1, fireElapsed / 280);
    const launchEased = easeOutQuart(launchP);

    smoothBalanceRef.current += (beam.targetBalance - smoothBalanceRef.current) * 0.09;
    const t = Math.max(0.06, Math.min(0.94, 0.5 + (smoothBalanceRef.current / 100) * 0.44));

    const jitterX = Math.sin(now * 0.032) * 4;
    const jitterY = Math.cos(now * 0.027) * 4;
    const clashX = cPos.x + (dPos.x - cPos.x) * t + jitterX;
    const clashY = cPos.y + (dPos.y - cPos.y) * t + jitterY;

    const cTipX = cPos.x + (clashX - cPos.x) * launchEased;
    const cTipY = cPos.y + (clashY - cPos.y) * launchEased;
    const dTipX = dPos.x + (clashX - dPos.x) * launchEased;
    const dTipY = dPos.y + (clashY - dPos.y) * launchEased;

    const pulse = 1 + Math.sin(now * 0.015) * 0.16;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (fireElapsed < 340) {
      const mp = fireElapsed / 340;
      drawCrispFlashBlink(ctx, cPos.x, cPos.y, mp, 92, beam.challengerColorA, beam.challengerColorB);
      drawCrispFlashBlink(ctx, dPos.x, dPos.y, mp, 92, beam.defenderColorA, beam.defenderColorB);
    }

    drawEnergyBeam(
      ctx,
      cPos.x,
      cPos.y,
      cTipX,
      cTipY,
      beam.challengerColorA,
      beam.challengerColorB,
      (13 + Math.max(0, smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    drawEnergyBeam(
      ctx,
      dPos.x,
      dPos.y,
      dTipX,
      dTipY,
      beam.defenderColorA,
      beam.defenderColorB,
      (13 + Math.max(0, -smoothBalanceRef.current * 0.06)) * pulse,
      now
    );

    if (launchP < 1) {
      drawStarSprite(ctx, cTipX, cTipY, 26, '#FFFFFF', 0.98, now * 0.015);
      drawStarSprite(ctx, dTipX, dTipY, 26, '#FFFFFF', 0.98, -now * 0.015);
      ctx.restore();
      return;
    }

    if (fireElapsed < 660) {
      const impactP = Math.max(0, (fireElapsed - 250) / 410);
      drawCrispFlashBlink(ctx, clashX, clashY, impactP, 144, beam.challengerColorA, beam.defenderColorB);
    }

    const orbR = 42 * pulse;
    drawGlowSprite(ctx, clashX, clashY, orbR * 2.1, beam.challengerColorA, 0.85, '#FFF5D6');
    drawGlowSprite(ctx, clashX, clashY, orbR * 1.25, beam.defenderColorB, 0.96, '#FFFFFF');

    drawStarSprite(ctx, clashX, clashY, 40 * pulse, '#FFFFFF', 0.98, now * 0.007);
    drawStarSprite(ctx, clashX, clashY, 28 * pulse, beam.defenderColorB, 0.9, -now * 0.009);

    ctx.restore();

    drawElectricClashSparks(
      ctx,
      clashX,
      clashY,
      beam.challengerColorB,
      beam.defenderColorB,
      now,
      mobileRef.current,
      liteModeRef.current
    );
  };

  const renderBerryStorm = (ctx, fx, elapsed, now) => {
    const discardPos = resolveCachedAnchor(
      '[data-vfx-anchor="discard"]',
      window.innerWidth * 0.56,
      window.innerHeight * 0.42,
      now
    );
    const deckPos = resolveCachedAnchor(
      '[data-vfx-anchor="deck"]',
      window.innerWidth * 0.44,
      window.innerHeight * 0.45,
      now
    );
    const { colorA, colorB, petals } = fx;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 650) {
      const p = elapsed / 650;
      const intensity = Math.sin(p * Math.PI);
      for (let ring = 0; ring < 3; ring += 1) {
        const r = (24 + ring * 22) * (1 - p * 0.35);
        ctx.globalAlpha = intensity * (0.85 - ring * 0.18);
        ctx.strokeStyle = ring % 2 === 0 ? colorA : colorB;
        ctx.lineWidth = 4 - ring * 0.8;
        ctx.beginPath();
        const startA = now * 0.014 + ring * 2.1;
        ctx.arc(discardPos.x, discardPos.y, Math.max(6, r), startA, startA + Math.PI * 1.45);
        ctx.stroke();
      }
      drawCrispFlashBlink(ctx, discardPos.x, discardPos.y, p, 95, colorA, colorB);
    }

    const ctrlX = (discardPos.x + deckPos.x) / 2;
    const ctrlY = Math.min(discardPos.y, deckPos.y) - 82;

    for (const pt of petals) {
      if (elapsed < pt.delay) continue;
      const lp = Math.min(1, (elapsed - pt.delay) / pt.life);
      if (lp >= 1) continue;
      const eased = easeInOutCubic(lp);

      const baseX = quadBezier(discardPos.x, ctrlX, deckPos.x, eased);
      const baseY = quadBezier(discardPos.y, ctrlY, deckPos.y, eased);
      const spiralR = Math.sin(eased * Math.PI) * pt.orbitR;
      const ang = pt.startAng + eased * Math.PI * 5;
      const x = baseX + Math.cos(ang) * spiralR;
      const y = baseY + Math.sin(ang) * spiralR * 0.65;

      drawGlowSprite(ctx, x, y, pt.size * 2.8, pt.color, Math.sin(lp * Math.PI) * 0.95);
    }

    if (elapsed >= 720 && elapsed <= 1150) {
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, (elapsed - 720) / 430, 88, colorA, colorB);
    }

    ctx.restore();
  };

  const renderDuelExplosion = (ctx, fx, elapsed, now) => {
    const winnerPos = resolveCachedAnchor(
      `[data-seat-index="${fx.winnerSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.72,
      now
    );
    const loserPos = resolveCachedAnchor(
      `[data-seat-index="${fx.loserSeatIndex}"]`,
      window.innerWidth * 0.5,
      window.innerHeight * 0.25,
      now
    );

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 1150) {
      const p = elapsed / 1150;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, loserPos.x, loserPos.y, Math.min(1, p * 1.35), 185, fx.winColorA, fx.winColorB);

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = fx.winColorB;
      ctx.lineWidth = (1 - p) * 8;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 18 + eased * 170, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.76;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = (1 - p) * 4.5;
      ctx.beginPath();
      ctx.arc(loserPos.x, loserPos.y, 8 + eased * 125, 0, Math.PI * 2);
      ctx.stroke();

      for (const sh of fx.shards) {
        const sp = Math.min(1, elapsed / sh.life);
        if (sp >= 1) continue;
        const se = easeOutCubic(sp);
        const sx = loserPos.x + sh.dx * se;
        const sy = loserPos.y + sh.dy * se;
        drawGlowSprite(ctx, sx, sy, sh.size * (2.2 - sp * 0.8), sh.color, (1 - sp) * 0.95);
      }
    }

    if (elapsed >= 520 && elapsed <= 2000) {
      const p = (elapsed - 520) / 1480;
      const eased = easeInOutCubic(p);

      const midX = (winnerPos.x + loserPos.x) / 2;
      const midY = (winnerPos.y + loserPos.y) / 2;

      const xA = quadBezier(loserPos.x, midX - 105, winnerPos.x, eased);
      const yA = quadBezier(loserPos.y, midY - 28, winnerPos.y, eased);
      const xB = quadBezier(winnerPos.x, midX + 105, loserPos.x, eased);
      const yB = quadBezier(winnerPos.y, midY + 28, loserPos.y, eased);

      const alpha = Math.sin(p * Math.PI);
      drawGlowSprite(ctx, xA, yA, 34, fx.winColorB, alpha * 0.96);
      drawStarSprite(ctx, xA, yA, 22, '#FFFFFF', alpha, p * 5);

      drawGlowSprite(ctx, xB, yB, 34, fx.loseColorB, alpha * 0.96);
      drawStarSprite(ctx, xB, yB, 22, '#FFFFFF', alpha, -p * 5);
    }

    ctx.restore();
  };

  const renderRainbowBurn = (ctx, fx, elapsed, now) => {
    const { deckSelector, targets, embers, palette } = fx;
    const deckPos = resolveCachedAnchor(
      deckSelector,
      window.innerWidth * 0.45,
      window.innerHeight * 0.44,
      now
    );
    const hueTick = Math.floor(now * 0.012);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 500) {
      const p = elapsed / 500;
      const eased = easeOutQuart(p);
      drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, Math.min(1, p * 1.25), 145, '#FF66C4', '#4DA6FF');

      const tongueN = liteModeRef.current ? 3 : mobileRef.current ? 5 : 7;
      for (let i = 0; i < tongueN; i += 1) {
        const ox = (i - (tongueN - 1) / 2) * 14;
        const sway = Math.sin(now * 0.022 + i) * 11;
        drawRainbowFireTongue(
          ctx,
          deckPos.x + ox,
          deckPos.y + 14,
          15 * (1 - p * 0.3),
          (60 + (i % 2) * 24) * Math.sin(p * Math.PI),
          sway,
          (1 - p) * 0.95,
          i + hueTick
        );
      }

      palette.forEach((col, idx) => {
        const ringR = Math.max(6, 12 + eased * (172 - idx * 16));
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.8, (1 - p) * 5.6);
        ctx.beginPath();
        ctx.arc(deckPos.x, deckPos.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    if (elapsed >= 100 && elapsed <= 620) {
      const p = (elapsed - 100) / 520;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.42));

      targets.forEach((tgt, idx) => {
        const pos = resolveCachedAnchor(tgt.selector, tgt.fallbackX, tgt.fallbackY, now);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 64 : -64);
        const ctrlY = (deckPos.y + pos.y) / 2 - 52;

        const hx = quadBezier(deckPos.x, ctrlX, pos.x, headT);
        const hy = quadBezier(deckPos.y, ctrlY, pos.y, headT);
        const tx = quadBezier(deckPos.x, ctrlX, pos.x, tailT);
        const ty = quadBezier(deckPos.y, ctrlY, pos.y, tailT);

        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, 'rgba(255,253,249,0)');
        grad.addColorStop(0.2, '#FF4D79');
        grad.addColorStop(0.45, '#FFE45E');
        grad.addColorStop(0.7, '#4DE1B0');
        grad.addColorStop(0.9, '#A66CFF');
        grad.addColorStop(1, '#FFFFFF');

        ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.96;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 14; s += 1) {
          const st = tailT + ((headT - tailT) * s) / 14;
          const px = quadBezier(deckPos.x, ctrlX, pos.x, st);
          const py = quadBezier(deckPos.y, ctrlY, pos.y, st);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        drawRainbowFireTongue(ctx, hx, hy + 8, 15, 36, Math.sin(now * 0.03) * 9, 0.95, idx + hueTick);
        drawStarSprite(ctx, hx, hy, 22, '#FFFFFF', 0.94, p * 4.5);
      });
    }

    if (elapsed >= 340 && elapsed <= 1340) {
      const p = (elapsed - 340) / 1000;
      const fireIntensity = p < 0.16 ? p / 0.16 : p > 0.78 ? (1 - p) / 0.22 : 1;

      targets.forEach((tgt, idx) => {
        const pos = resolveCachedAnchor(tgt.selector, tgt.fallbackX, tgt.fallbackY, now);

        if (p < 0.26) {
          drawCrispFlashBlink(
            ctx,
            pos.x,
            pos.y,
            p / 0.26,
            106,
            palette[(idx + hueTick) % palette.length],
            palette[(idx + 3 + hueTick) % palette.length]
          );
        }

        const haloColor1 = palette[(idx + hueTick) % palette.length];
        const haloColor2 = palette[(idx + 3 + hueTick) % palette.length];
        drawGlowSprite(ctx, pos.x, pos.y, 80 * fireIntensity, haloColor1, fireIntensity * 0.78, haloColor2);

        const flameN = liteModeRef.current ? 3 : mobileRef.current ? 5 : 7;
        for (let f = 0; f < flameN; f += 1) {
          const ox = (f - (flameN - 1) / 2) * (tgt.isMe ? 13 : 10);
          const oy = 20 + Math.sin(f * 1.7 + now * 0.028) * 6;
          const sway = Math.sin(now * 0.026 + f * 1.4) * 11;
          const h = (tgt.isMe ? 66 : 46) + Math.sin(now * 0.032 + f * 2.1) * 16;
          drawRainbowFireTongue(
            ctx,
            pos.x + ox,
            pos.y + oy,
            tgt.isMe ? 15 : 11,
            h * fireIntensity,
            sway,
            fireIntensity * 0.95,
            idx + f + hueTick
          );
        }

        const spN = liteModeRef.current ? 3 : mobileRef.current ? 7 : 10;
        for (let s = 0; s < spN; s += 1) {
          const sp = (elapsed * 0.0021 + s * (1 / spN)) % 1;
          const sx = pos.x + Math.sin(s * 2.5 + sp * 6) * 32;
          const sy = pos.y + 18 - sp * 94;
          const col = palette[(s + hueTick) % palette.length];
          drawGlowSprite(ctx, sx, sy, (1 - sp) * 6 + 2, col, (1 - sp) * fireIntensity * 0.95);
        }
      });
    }

    if (elapsed >= 960 && elapsed <= 1540) {
      const p = (elapsed - 960) / 580;
      const eased = easeInOutCubic(Math.min(1, p));

      targets.forEach((tgt, idx) => {
        const pos = resolveCachedAnchor(tgt.selector, tgt.fallbackX, tgt.fallbackY, now);
        const ctrlX = (pos.x + deckPos.x) / 2 + (idx % 2 === 0 ? -72 : 72);
        const ctrlY = (pos.y + deckPos.y) / 2 - 46;

        for (let k = 0; k < 5; k += 1) {
          const kt = Math.max(0, Math.min(1, eased - k * 0.055));
          const bx = quadBezier(pos.x, ctrlX + (k - 2) * 15, deckPos.x, kt);
          const by = quadBezier(pos.y, ctrlY + (k - 2) * 11, deckPos.y, kt);
          const col = palette[(idx + k + hueTick) % palette.length];
          drawGlowSprite(ctx, bx, by, 22 - k * 2.4, col, Math.sin(Math.min(1, p) * Math.PI) * 0.92);
        }
      });
    }

    if (elapsed >= 1360 && elapsed <= 2120) {
      const p = (elapsed - 1360) / 760;
      const travelP = Math.min(1, p / 0.56);
      const eased = easeOutCubic(travelP);

      if (p < 0.32) {
        drawCrispFlashBlink(ctx, deckPos.x, deckPos.y, p / 0.32, 108, '#4DE1B0', '#A66CFF');
      }

      targets.forEach((tgt, idx) => {
        const pos = resolveCachedAnchor(tgt.selector, tgt.fallbackX, tgt.fallbackY, now);
        const ctrlX = (deckPos.x + pos.x) / 2 + (idx % 2 === 0 ? 52 : -52);
        const ctrlY = (deckPos.y + pos.y) / 2 - 40;
        const rx = quadBezier(deckPos.x, ctrlX, pos.x, eased);
        const ry = quadBezier(deckPos.y, ctrlY, pos.y, eased);
        const col = palette[(idx + 4 + hueTick) % palette.length];

        if (travelP < 1) {
          drawGlowSprite(ctx, rx, ry, 28, col, 0.96);
          drawStarSprite(ctx, rx, ry, 20, '#FFFFFF', 0.95, p * 6);
        }

        if (p >= 0.48) {
          drawCrispFlashBlink(ctx, pos.x, pos.y, (p - 0.48) / 0.52, 86, col, '#FFFFFF');
        }
      });
    }

    for (const em of embers) {
      if (elapsed < em.delay) continue;
      const lp = Math.min(1, (elapsed - em.delay) / em.life);
      if (lp >= 1) continue;
      const ex = deckPos.x + em.dx * easeOutCubic(lp);
      const ey = deckPos.y + em.dy * easeOutCubic(lp) - lp * 44;
      drawGlowSprite(ctx, ex, ey, em.size * (2.4 - lp * 0.8), em.color, (1 - lp) * 0.92);
    }

    ctx.restore();
  };

  const renderInstantFlash = (ctx, fx, elapsed) => {
    const p = elapsed / fx.duration;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawCrispFlashBlink(ctx, fx.x, fx.y, p, fx.maxRadius, fx.colorA, fx.colorB);
    ctx.restore();
  };

  const renderDeckWarp = (ctx, fx, elapsed, now) => {
    const { fromX, fromY, targetSelector, colorA, colorB, sparks } = fx;

    const liveTarget = resolveCachedAnchor(targetSelector, fx.lastToX, fx.lastToY, now);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;

    const toX = liveTarget.x;
    const toY = liveTarget.y;
    const ctrlX = (fromX + toX) / 2 + fx.curveDir * 56;
    const ctrlY = (fromY + toY) / 2 - 64;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (!fx.skipOriginFlash && elapsed < 260) {
      drawCrispFlashBlink(ctx, fromX, fromY, elapsed / 260, 104, colorA, colorB);
    }

    if (elapsed >= 40 && elapsed <= 460) {
      const p = (elapsed - 40) / 420;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.44));

      const hx = quadBezier(fromX, ctrlX, toX, headT);
      const hy = quadBezier(fromY, ctrlY, toY, headT);
      const tx = quadBezier(fromX, ctrlX, toX, tailT);
      const ty = quadBezier(fromY, ctrlY, toY, tailT);

      const beamGrad = ctx.createLinearGradient(tx, ty, hx, hy);
      beamGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      beamGrad.addColorStop(0.42, colorA);
      beamGrad.addColorStop(0.8, colorB);
      beamGrad.addColorStop(1, '#FFFFFF');

      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.96;
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 14;
      for (let s = 0; s <= steps; s += 1) {
        const st = tailT + ((headT - tailT) * s) / steps;
        const px = quadBezier(fromX, ctrlX, toX, st);
        const py = quadBezier(fromY, ctrlY, toY, st);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      drawGlowSprite(ctx, hx, hy, 32, colorB, 0.96);
      drawStarSprite(ctx, hx, hy, 22, '#FFFFFF', 0.96, p * 4.5);
    }

    for (const sp of sparks) {
      if (elapsed < sp.delay) continue;
      const localP = Math.min(1, (elapsed - sp.delay) / sp.life);
      if (localP >= 1) continue;

      let x;
      let y;
      let alpha;

      if (localP < 0.24) {
        const bp = easeOutCubic(localP / 0.24);
        x = fromX + sp.burstDx * bp;
        y = fromY + sp.burstDy * bp;
        alpha = 1;
      } else {
        const wp = easeInOutCubic((localP - 0.24) / 0.76);
        const sx = fromX + sp.burstDx;
        const sy = fromY + sp.burstDy;
        const cX = ctrlX + sp.ctrlJitterX;
        const cY = ctrlY + sp.ctrlJitterY;
        const convergeScale = 1 - wp;
        const finalX = toX + sp.endOx * convergeScale;
        const finalY = toY + sp.endOy * convergeScale;

        x = quadBezier(sx, cX, finalX, wp);
        y = quadBezier(sy, cY, finalY, wp);
        alpha = wp > 0.88 ? (1 - wp) / 0.12 : 1;
      }

      const r = sp.size * (1 - localP * 0.22);
      drawGlowSprite(ctx, x, y, r * 2.8, sp.color, alpha * 0.95);
    }


    if (elapsed >= 410 && elapsed <= 820) {
      drawCrispFlashBlink(ctx, toX, toY, (elapsed - 410) / 410, 96, colorA, colorB);
    }

    ctx.restore();
  };

  const renderDiscardDissolve = (ctx, fx, elapsed, now) => {
    const { cx, cy, targetSelector, color, sparkColor, mistPuffs, particles, spiralSign } = fx;

    const liveTarget = resolveCachedAnchor(targetSelector, fx.lastToX, fx.lastToY, now);
    fx.lastToX = liveTarget.x;
    fx.lastToY = liveTarget.y;
    const toX = liveTarget.x;
    const toY = liveTarget.y;

    const ctrlX = (cx + toX) / 2 + spiralSign * 85;
    const ctrlY = Math.min(cy, toY) - 72;

    const getSpiralPoint = (pt, progress) => {
      const baseX = quadBezier(pt.gatherX, ctrlX, toX + pt.targetOx, progress);
      const baseY = quadBezier(pt.gatherY, ctrlY, toY + pt.targetOy, progress);
      const env = Math.sin(progress * Math.PI);
      const radius = pt.helixRadius * env;
      const angle = pt.helixPhase + spiralSign * progress * pt.helixTurns * Math.PI * 2;
      return {
        x: baseX + Math.cos(angle) * radius,
        y: baseY + Math.sin(angle) * radius * 0.65
      };
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (elapsed < 250) {
      drawCrispFlashBlink(ctx, cx, cy, elapsed / 250, 98, color, sparkColor);
    }

    if (elapsed < 420) {
      for (const puff of mistPuffs) {
        const p = Math.min(1, elapsed / puff.life);
        if (p >= 1) continue;
        const eased = easeOutCubic(p);
        const px = cx + puff.dx * eased;
        const py = cy + puff.dy * eased - eased * 14;
        const r = puff.startR + (puff.endR - puff.startR) * eased;
        drawMistSprite(ctx, px, py, r, puff.color, (1 - p) * (1 - p) * 0.56);
      }
    }

    if (elapsed >= 180 && elapsed <= 700) {
      const p = (elapsed - 180) / 520;
      const headT = easeInOutCubic(Math.min(1, p));
      const tailT = easeInOutCubic(Math.max(0, p - 0.55));

      const steps = 18;
      const headPt = getSpiralPoint(fx.ribbonGuide, headT);
      const tailPt = getSpiralPoint(fx.ribbonGuide, tailT);
      const ribbonGrad = ctx.createLinearGradient(tailPt.x, tailPt.y, headPt.x, headPt.y);
      ribbonGrad.addColorStop(0, 'rgba(255, 253, 249, 0)');
      ribbonGrad.addColorStop(0.38, color);
      ribbonGrad.addColorStop(0.78, sparkColor);
      ribbonGrad.addColorStop(1, '#FFFFFF');

      ctx.globalAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.92;
      ctx.strokeStyle = ribbonGrad;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const st = tailT + ((headT - tailT) * s) / steps;
        const pt = getSpiralPoint(fx.ribbonGuide, st);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      drawStarSprite(ctx, headPt.x, headPt.y, 18, '#FFFFFF', 0.95, p * 6);
    }

    for (const pt of particles) {
      if (elapsed < pt.delay) continue;
      const localP = Math.min(1, (elapsed - pt.delay) / pt.totalDuration);
      if (localP >= 1) continue;

      const split = 0.28;
      if (localP < split) {
        const bp = easeOutCubic(localP / split);
        const x = pt.sx + (pt.gatherX - pt.sx) * bp;
        const y = pt.sy + (pt.gatherY - pt.sy) * bp;
        drawGlowSprite(ctx, x, y, pt.size * 2.4, pt.color, 0.92);
      } else {
        const sp = easeInOutCubic((localP - split) / (1 - split));
        const head = getSpiralPoint(pt, sp);
        const tailStart = Math.max(0, sp - 0.22);
        const fade = sp > 0.88 ? (1 - sp) / 0.12 : 0.95;

        ctx.globalAlpha = fade * 0.62;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.3, pt.size * 0.88);
        ctx.lineCap = 'round';
        ctx.beginPath();
        const segs = 5;
        for (let k = 0; k <= segs; k += 1) {
          const kt = tailStart + ((sp - tailStart) * k) / segs;
          const pos = getSpiralPoint(pt, kt);
          if (k === 0) ctx.moveTo(pos.x, pos.y);
          else ctx.lineTo(pos.x, pos.y);
        }
        ctx.stroke();

        drawGlowSprite(ctx, head.x, head.y, pt.size * 2.4, pt.color, fade * 0.96);
      }
    }


    if (elapsed >= 640 && elapsed <= 1040) {
      drawCrispFlashBlink(ctx, toX, toY, (elapsed - 640) / 400, 82, color, sparkColor);
    }

    ctx.restore();
  };

const DEAL_SUIT_PALETTE = {
  hearts: { a: '#F43F5E', b: '#FDA4AF', bg: '#FFF1F4', symbol: '♥' },
  diamonds: { a: '#EC4899', b: '#F9A8D4', bg: '#FDF2F8', symbol: '♦' },
  clubs: { a: '#0EA5E9', b: '#7DD3FC', bg: '#F0F9FF', symbol: '♣' },
  spades: { a: '#8B5CF6', b: '#DDD6FE', bg: '#F5F3FF', symbol: '♠' },
  golden: { a: '#F59E0B', b: '#FEF08A', bg: '#FFFBEB', symbol: '★' }
};

function renderDealCard(ctx, fx, elapsed, now) {
  const localElapsed = elapsed - (fx.delayMs || 0);
  if (localElapsed < 0) return;

  const t = Math.min(1, localElapsed / fx.duration);
  const eased = easeOutCubic(t);

  let endX = fx.toX;
  let endY = fx.toY;
  if (fx.targetSelector) {
    const live = resolveCachedAnchor(fx.targetSelector, fx.toX, fx.toY, now);
    if (live) {
      endX = live.x;
      endY = live.y;
    }
  }

  const ctrlX = (fx.fromX + endX) * 0.5 + fx.arcOffsetX;
  const ctrlY = Math.min(fx.fromY, endY) - fx.arcLiftY;

  const x = quadBezier(fx.fromX, ctrlX, endX, eased);
  const y = quadBezier(fx.fromY, ctrlY, endY, eased);

  // วาดประกายเวทไล่ตามเส้นโค้ง
  const trailSteps = 6;
  for (let i = trailSteps; i >= 1; i -= 1) {
    const tt = Math.max(0, eased - i * 0.042);
    const tx = quadBezier(fx.fromX, ctrlX, endX, tt);
    const ty = quadBezier(fx.fromY, ctrlY, endY, tt);
    const fade = (1 - i / (trailSteps + 1)) * (1 - t * 0.35);
    drawGlowSprite(ctx, tx, ty, 20 - i * 1.8, fx.colorA, fade * 0.52, fx.colorB);
  }

  // ตัวการ์ดหมุนและขยายเข้าสู่มือ/ที่นั่ง
  const scale = fx.faceUp
    ? 0.44 + easeOutQuart(t) * 0.58
    : 0.38 + Math.sin(t * Math.PI) * 0.24 + t * 0.14;
  const rot = (1 - eased) * fx.spinRad + fx.endTiltRad * eased;
  const alpha = t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : Math.min(1, t * 5);

  const cardW = fx.faceUp ? 54 : 38;
  const cardH = fx.faceUp ? 78 : 54;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // ออร่าเรืองแสงรอบใบการ์ด
  drawGlowSprite(ctx, 0, 0, cardH * 0.72, fx.colorA, 0.45, fx.colorB);

  // เงาใต้ใบการ์ด
  ctx.fillStyle = 'rgba(120, 78, 42, 0.16)';
  traceRoundedRect(ctx, -cardW / 2 + 2, -cardH / 2 + 4, cardW, cardH, 10);
  ctx.fill();

  if (fx.faceUp) {
    // หน้าการ์ดตรงตามดอกและแต้มจริง
    ctx.fillStyle = fx.cardBg || '#FFFDF9';
    ctx.strokeStyle = fx.colorA;
    ctx.lineWidth = 2.4;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    // กรอบในสีอ่อน
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    traceRoundedRect(ctx, -cardW / 2 + 3, -cardH / 2 + 3, cardW - 6, cardH - 6, 7);
    ctx.stroke();

    // แต้มมุมบนซ้าย + สัญลักษณ์กลางใบ
    ctx.fillStyle = fx.colorA;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '900 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(fx.rankLabel || '★', -cardW / 2 + 6, -cardH / 2 + 5);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(fx.suitSymbol || '✦', 0, 3);
  } else {
    // หลังการ์ดเซรามิกครีม-ทองพาสเทล (Cozy Ceramic)
    const grad = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
    grad.addColorStop(0, '#FFFDF9');
    grad.addColorStop(0.55, '#FDECD2');
    grad.addColorStop(1, '#F7D8B5');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#D99B52';
    ctx.lineWidth = 2;
    traceRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8);
    ctx.fill();
    ctx.stroke();

    // กรอบในครีมสว่าง
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.2;
    traceRoundedRect(ctx, -cardW / 2 + 3.5, -cardH / 2 + 3.5, cardW - 7, cardH - 7, 5.5);
    ctx.stroke();

    drawStarSprite(ctx, 0, 0, 15, '#E59A3C', 0.92, t * 2);
  }

  ctx.restore();

  // แสงวาบตอนการ์ดลงมือ/ที่นั่ง
  if (t >= 0.78) {
    const landP = (t - 0.78) / 0.22;
    drawCrispFlashBlink(ctx, endX, endY, landP, fx.faceUp ? 44 : 28, fx.colorA, fx.colorB);
  }
}

function renderTurnRelayOrb(ctx, fx, elapsed, now) {
  const t = Math.min(1, elapsed / fx.duration);
  let endX = fx.toX;
  let endY = fx.toY;
  if (fx.targetSelector) {
    const live = resolveCachedAnchor(fx.targetSelector, fx.toX, fx.toY, now);
    if (live) {
      endX = live.x;
      endY = live.y;
    }
  }

  const flyP = Math.min(1, t / 0.72);
  const easedFly = easeInOutCubic(flyP);
  const ctrlX = (fx.fromX + endX) * 0.5 + fx.arcOffsetX;
  const ctrlY = Math.min(fx.fromY, endY) - fx.arcLiftY;

  if (t <= 0.78) {
    const x = quadBezier(fx.fromX, ctrlX, endX, easedFly);
    const y = quadBezier(fx.fromY, ctrlY, endY, easedFly);

    // หางดาวแสงสีธีมผู้เล่น
    const trailSteps = 10;
    for (let i = trailSteps; i >= 1; i -= 1) {
      const tt = Math.max(0, easedFly - i * 0.032);
      const tx = quadBezier(fx.fromX, ctrlX, endX, tt);
      const ty = quadBezier(fx.fromY, ctrlY, endY, tt);
      const ratio = 1 - i / (trailSteps + 1);
      drawGlowSprite(ctx, tx, ty, 12 + ratio * 18, fx.colorA, ratio * 0.52, fx.colorB);
    }

    const orbFade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.08) : 1;
    drawGlowSprite(ctx, x, y, 36, fx.colorA, 0.85 * orbFade, fx.colorB);
    drawGlowSprite(ctx, x, y, 20, '#FFFFFF', 0.95 * orbFade, fx.colorB);
    drawStarSprite(ctx, x, y, 22, '#FFFFFF', 0.92 * orbFade, elapsed * 0.01);
  }

  // วงแหวนแสงกระเพื่อมรอบตัวละครเมื่อลูกแก้วเดินทางถึง
  if (t >= 0.66) {
    const ringP = Math.min(1, (t - 0.66) / 0.34);
    const easedR = easeOutQuart(ringP);
    const fade = Math.pow(1 - ringP, 1.35);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.globalAlpha = fade * 0.88;
    ctx.strokeStyle = fx.colorB;
    ctx.lineWidth = Math.max(1.4, 4.2 * (1 - ringP));
    ctx.beginPath();
    ctx.ellipse(endX, endY + 6, 22 + easedR * 66, 12 + easedR * 32, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = fade * 0.62;
    ctx.strokeStyle = fx.colorA;
    ctx.lineWidth = Math.max(1, 3 * (1 - ringP));
    ctx.beginPath();
    ctx.ellipse(endX, endY + 6, 12 + easedR * 46, 7 + easedR * 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    if (ringP < 0.65) {
      drawCrispFlashBlink(ctx, endX, endY, ringP / 0.65, 42, fx.colorA, fx.colorB);
    }
  }
}

function renderPileRipple(ctx, fx, elapsed, now) {
  const t = Math.min(1, elapsed / fx.duration);
  let x = fx.x;
  let y = fx.y;
  if (fx.selector) {
    const live = resolveCachedAnchor(fx.selector, fx.x, fx.y, now);
    if (live) {
      x = live.x;
      y = live.y;
    }
  }

  const eased = easeOutQuart(t);
  const fade = Math.pow(1 - t, 1.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (fx.mode === 'discard') {
    // วงแหวนคลื่นพลังสีตามชนิดเบอร์รี่แผ่ขยายบนหน้าโต๊ะ 3D
    ctx.globalAlpha = fade * 0.85;
    ctx.strokeStyle = fx.colorA;
    ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 28 + eased * 82, 18 + eased * 48, 0, 0, Math.PI * 2);
    ctx.stroke();

    const innerP = Math.max(0, Math.min(1, (t - 0.14) / 0.86));
    if (innerP > 0) {
      const innerE = easeOutCubic(innerP);
      const innerF = Math.pow(1 - innerP, 1.5);
      ctx.globalAlpha = innerF * 0.72;
      ctx.strokeStyle = fx.colorB;
      ctx.lineWidth = Math.max(1.2, 3 * (1 - innerP));
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 20 + innerE * 62, 13 + innerE * 36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawGlowSprite(ctx, x, y, 42 + eased * 24, fx.colorA, fade * 0.55, fx.colorB);
  } else {
    // กองจั่วเด้งรับมือพร้อมละอองแสงฟุ้ง
    ctx.globalAlpha = fade * 0.7;
    ctx.strokeStyle = fx.colorB;
    ctx.lineWidth = Math.max(1.2, 3.2 * (1 - t));
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 22 + eased * 48, 14 + eased * 28, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (const m of fx.motes || []) {
      const mx = x + m.dx * eased;
      const my = y + m.dy * eased - eased * 18;
      drawStarSprite(ctx, mx, my, m.size * (1 - t * 0.5), fx.colorB, fade * 0.9, t * 2);
    }
  }

  ctx.restore();
}

function renderMagicProjectileBurst(ctx, fx, elapsed, now) {
  const t = Math.min(1, elapsed / fx.duration);
  let endX = fx.toX;
  let endY = fx.toY;
  if (fx.targetSelector) {
    const live = resolveCachedAnchor(fx.targetSelector, fx.toX, fx.toY, now);
    if (live) {
      endX = live.x;
      endY = live.y;
    }
  }

  if (fx.subKind === 'chrono_vortex') {
    const eased = easeOutQuart(t);
    const fade = Math.pow(1 - t, 1.25);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = fx.colorB;
    ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
    ctx.beginPath();
    ctx.ellipse(endX, endY, 34 + eased * 185, 22 + eased * 112, 0, 0, Math.PI * 2);
    ctx.stroke();

    // ละอองทรายสีทองหมุนทวนเข็มรอบโต๊ะ
    for (const p of fx.particles || []) {
      const ang = p.angle - t * Math.PI * 2.8 * (fx.direction || -1);
      const r = p.radius * (0.35 + eased * 0.9);
      const px = endX + Math.cos(ang) * r;
      const py = endY + Math.sin(ang) * r * 0.58;
      drawStarSprite(ctx, px, py, p.size * (1 - t * 0.35), p.color, fade * 0.95, ang);
    }
    ctx.restore();
    return;
  }

  const flyP = Math.min(1, t / 0.62);
  const easedFly = easeInOutCubic(flyP);
  const ctrlX = (fx.fromX + endX) * 0.5 + fx.arcOffsetX;
  const ctrlY = Math.min(fx.fromY, endY) - fx.arcLiftY;

  if (t <= 0.68) {
    const x = quadBezier(fx.fromX, ctrlX, endX, easedFly);
    const y = quadBezier(fx.fromY, ctrlY, endY, easedFly);
    const trailSteps = 12;
    for (let i = trailSteps; i >= 1; i -= 1) {
      const tt = Math.max(0, easedFly - i * 0.032);
      const tx = quadBezier(fx.fromX, ctrlX, endX, tt);
      const ty = quadBezier(fx.fromY, ctrlY, endY, tt);
      const ratio = 1 - i / (trailSteps + 1);
      drawGlowSprite(ctx, tx, ty, 14 + ratio * 22, fx.colorA, ratio * 0.65, fx.colorB);
    }
    drawGlowSprite(ctx, x, y, 42, fx.colorA, 0.9, fx.colorB);
    drawStarSprite(ctx, x, y, 26, '#FFFFFF', 0.95, elapsed * 0.012);
  }

  if (t >= 0.56) {
    const bP = Math.min(1, (t - 0.56) / 0.44);
    const bE = easeOutQuart(bP);
    const fade = Math.pow(1 - bP, 1.3);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade * 0.88;
    ctx.strokeStyle = fx.colorB;
    ctx.lineWidth = Math.max(1.4, 4.2 * (1 - bP));
    ctx.beginPath();
    ctx.ellipse(endX, endY, 18 + bE * 76, 12 + bE * 46, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (const p of fx.particles || []) {
      const px = endX + p.dx * bE;
      const py = endY + p.dy * bE;
      drawStarSprite(ctx, px, py, p.size * (1 - bP * 0.4), p.color, fade * 0.95, bP * 4);
    }
    ctx.restore();
  }
}

function renderKnockFireworks(ctx, fx, elapsed) {
  const t = Math.min(1, elapsed / fx.duration);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of fx.particles || []) {
    const localT = (elapsed - p.delay) / p.life;
    if (localT <= 0 || localT >= 1) continue;
    const eased = easeOutCubic(localT);
    const fade = Math.pow(1 - localT, 1.35);
    const px = p.ox + p.vx * eased;
    const py = p.oy + p.vy * eased + localT * localT * 92;
    drawGlowSprite(ctx, px, py, p.size * 1.5, p.color, fade * 0.52, '#FFFFFF');
    drawStarSprite(ctx, px, py, p.size * (1 - localT * 0.3), p.color, fade * 0.96, localT * 6 + p.spin);
  }
  ctx.restore();
  return t;
}

  useImperativeHandle(ref, () => ({
    clearAll() {
      effectsRef.current = [];
      duelBeamRef.current = null;
      smoothBalanceRef.current = 0;
      clearAnchorCache();
      clearCanvasesAndStopRaf();
    },

    setDuelBeamState(config) {
      clearAnchorCache();
      if (!config || !vfxEnabledRef.current) {
        duelBeamRef.current = null;
        smoothBalanceRef.current = 0;
        if (effectsRef.current.length === 0) clearCanvasesAndStopRaf();
        return;
      }
      const prev = duelBeamRef.current;
      const now = performance.now();
      const sameDuel = prev && prev.duelId === config.duelId;

      if (!sameDuel) {
        smoothBalanceRef.current = config.targetBalance || 0;
      }

      const chargeStartTime =
        config.mode === 'charging'
          ? sameDuel && prev.mode === 'charging'
            ? prev.chargeStartTime
            : now
          : prev?.chargeStartTime || now;

      const fireStartTime =
        config.mode === 'clashing'
          ? sameDuel && prev.mode === 'clashing'
            ? prev.fireStartTime
            : now
          : null;

      duelBeamRef.current = {
        ...config,
        chargeStartTime,
        fireStartTime
      };
      ensureLoopRunning();
    },

    triggerBerryFairy({
      suit = 'hearts',
      casterSeatIndex = -1,
      mySeatIndex = -1
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createBerryFairyEffect({
          suit,
          casterSeatIndex,
          mySeatIndex,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerBlackCat({
      phase = 'drawn',
      actorSeatIndex = -1,
      mySeatIndex = -1,
      swapSource = 'discard',
      warpedCardId = null
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createBlackCatEffect({
          phase,
          actorSeatIndex,
          mySeatIndex,
          swapSource,
          warpedCardId,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerBerryWitch({
      suit = 'hearts',
      casterSeatIndex = -1,
      mySeatIndex = -1,
      transformedCount = 3,
      transformedCardIds = []
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createBerryWitchEffect({
          suit,
          casterSeatIndex,
          mySeatIndex,
          transformedCount,
          transformedCardIds,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerRuneCarousel({
      direction = 'cw',
      transfers = [],
      mySeatIndex = -1,
      myReceivedCardId = null
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createRuneCarouselEffect({
          direction,
          transfers,
          mySeatIndex,
          myReceivedCardId,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerRuneBlackHole({
      seatIndices = [],
      mySeatIndex = -1,
      myReceivedCardId = null
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createRuneBlackHoleEffect({
          seatIndices,
          mySeatIndex,
          myReceivedCardId,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerBerryStorm({
      suit = 'hearts',
      participants = [],
      discardCount = 0,
      mySeatIndex = -1,
      myNewCardIds = []
    } = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createBerryStormEffect({
          suit,
          participants,
          discardCount,
          mySeatIndex,
          myNewCardIds,
          isMobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerDuelExplosion({ winnerSeatIndex, loserSeatIndex, winnerTheme, loserTheme }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const winColorA = winnerTheme?.start || '#D49A2A';
      const winColorB = winnerTheme?.end || '#FEF5D6';
      const loseColorB = loserTheme?.end || '#7FD1FF';
      const count = scaleLiteCount(mobileRef.current ? 32 : 48, 10);

      const shards = Array.from({ length: count }, (_, i) => {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const dist = 65 + Math.random() * 170;
        return {
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          life: 680 + Math.random() * 440,
          size: 3.2 + Math.random() * 4.2,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? winColorA : winColorB
        };
      });

      effectsRef.current.push({
        kind: 'duel_explosion',
        startTime: performance.now(),
        duration: 2100,
        winnerSeatIndex,
        loserSeatIndex,
        winColorA,
        winColorB,
        loseColorB,
        shards
      });
      ensureLoopRunning();
    },

    triggerRainbowBurn({ affectedSeatIndices = [], mySeatIndex = -1, myCardSelector = null }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const targets = affectedSeatIndices.map((sIdx) => {
        const isMe = sIdx === mySeatIndex;
        return {
          seatIndex: sIdx,
          isMe,
          selector: isMe
            ? myCardSelector || '[data-vfx-anchor="hand"]'
            : `[data-seat-orbit="${sIdx}"]`,
          fallbackX: window.innerWidth * 0.5,
          fallbackY: isMe ? window.innerHeight * 0.84 : window.innerHeight * 0.24
        };
      });

      const emberCount = scaleLiteCount(mobileRef.current ? 40 : 62, 12);
      const embers = Array.from({ length: emberCount }, (_, i) => {
        const ang = (Math.PI * 2 * i) / emberCount + (Math.random() - 0.5) * 0.28;
        const dist = 60 + Math.random() * 220;
        return {
          delay: Math.random() * 200,
          life: 820 + Math.random() * 900,
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          size: 2.5 + Math.random() * 3.8,
          color: i % 4 === 0 ? '#FFFFFF' : RAINBOW_SPECTRUM[i % RAINBOW_SPECTRUM.length]
        };
      });

      effectsRef.current.push({
        kind: 'rainbow_burn',
        startTime: performance.now(),
        duration: 2160,
        deckSelector: '[data-vfx-anchor="deck"]',
        targets,
        embers,
        palette: RAINBOW_SPECTRUM
      });
      ensureLoopRunning();
    },

    triggerInstantFlash({ x, y, maxRadius = 104, colorA = '#D98A4E', colorB = '#FEF5D6' }) {
      if (!vfxEnabledRef.current) return;
      effectsRef.current.push({
        kind: 'instant_flash',
        startTime: performance.now(),
        duration: 280,
        x,
        y,
        maxRadius,
        colorA,
        colorB
      });
      ensureLoopRunning();
    },

    triggerTurnRelayOrb({
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = null,
      colorA = '#34D399',
      colorB = '#FEF08A'
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const dir = toX >= fromX ? 1 : -1;
      effectsRef.current.push({
        kind: 'turn_relay_orb',
        startTime: performance.now(),
        duration: 620,
        fromX,
        fromY,
        toX,
        toY,
        targetSelector,
        colorA,
        colorB,
        arcOffsetX: dir * 28,
        arcLiftY: 74
      });
      ensureLoopRunning();
    },

    triggerPileRipple({
      x,
      y,
      selector = null,
      mode = 'discard',
      colorA = '#D98A4E',
      colorB = '#FEF5D6'
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const moteCount = scaleLiteCount(8, 3);
      const motes =
        mode === 'draw'
          ? Array.from({ length: moteCount }, (_, i) => {
              const ang = (Math.PI * 2 * i) / moteCount + Math.random() * 0.4;
              const dist = 26 + Math.random() * 28;
              return {
                dx: Math.cos(ang) * dist,
                dy: Math.sin(ang) * dist * 0.6,
                size: 8 + Math.random() * 6
              };
            })
          : [];
      effectsRef.current.push({
        kind: 'pile_ripple',
        startTime: performance.now(),
        duration: mode === 'discard' ? 560 : 440,
        x,
        y,
        selector,
        mode,
        colorA,
        colorB,
        motes
      });
      ensureLoopRunning();
    },

    triggerMagicProjectileBurst({
      subKind = 'beam',
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = null,
      colorA = '#A855F7',
      colorB = '#F5D0FE',
      direction = -1
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const vortexN = scaleLiteCount(24, 8);
      const beamN = scaleLiteCount(14, 5);
      const particles =
        subKind === 'chrono_vortex'
          ? Array.from({ length: vortexN }, (_, i) => ({
              angle: (Math.PI * 2 * i) / vortexN,
              radius: 56 + (i % 4) * 34,
              size: 10 + (i % 3) * 4,
              color: i % 2 === 0 ? colorB : colorA
            }))
          : Array.from({ length: beamN }, (_, i) => {
              const ang = (Math.PI * 2 * i) / beamN + Math.random() * 0.35;
              const dist = 34 + Math.random() * 44;
              return {
                dx: Math.cos(ang) * dist,
                dy: Math.sin(ang) * dist * 0.72,
                size: 10 + Math.random() * 7,
                color: i % 2 === 0 ? colorB : colorA
              };
            });

      effectsRef.current.push({
        kind: 'magic_projectile_burst',
        subKind,
        startTime: performance.now(),
        duration: subKind === 'chrono_vortex' ? 920 : 680,
        fromX,
        fromY,
        toX,
        toY,
        targetSelector,
        colorA,
        colorB,
        direction,
        arcOffsetX: (toX >= fromX ? 1 : -1) * 26,
        arcLiftY: 78,
        particles
      });
      ensureLoopRunning();
    },

    triggerKnockFireworks() {
      if (!vfxEnabledRef.current) return;
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const palette = ['#FEF08A', '#F59E0B', '#F43F5E', '#EC4899', '#38BDF8', '#A855F7', '#34D399'];
      const origins = [
        { x: w * 0.5, y: h * 0.42, delay: 0 },
        { x: w * 0.28, y: h * 0.34, delay: 220 },
        { x: w * 0.72, y: h * 0.34, delay: 360 }
      ];
      const perOrigin = scaleLiteCount(24, 8);
      const particles = [];
      for (const o of origins) {
        for (let i = 0; i < perOrigin; i += 1) {
          const ang = (Math.PI * 2 * i) / perOrigin + Math.random() * 0.25;
          const speed = 95 + Math.random() * 175;
          particles.push({
            ox: o.x,
            oy: o.y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 35,
            size: 10 + Math.random() * 10,
            color: palette[i % palette.length],
            delay: o.delay + Math.random() * 70,
            life: 820 + Math.random() * 340,
            spin: Math.random() * Math.PI
          });
        }
      }
      effectsRef.current.push({
        kind: 'knock_fireworks',
        startTime: performance.now(),
        duration: 1550,
        particles
      });
      ensureLoopRunning();
    },

    triggerDealCard({
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = null,
      faceUp = false,
      card = null,
      endTiltRad = 0,
      colorA = '#D98A4E',
      colorB = '#FEF5D6',
      delayMs = 0
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const suitKey =
        card?.type === 'golden_wild' || card?.rank === 'WILD' || card?.suit === 'golden'
          ? 'golden'
          : card?.suit || null;
      const pal = suitKey && DEAL_SUIT_PALETTE[suitKey] ? DEAL_SUIT_PALETTE[suitKey] : null;
      const rankLabel =
        card?.type === 'black_cat'
          ? '🐱'
          : card?.type === 'berry_fairy'
            ? '✨'
            : card?.type === 'berry_witch'
              ? '🧙‍♀️'
              : card?.type === 'rainbow_burn'
                ? '🌈'
                : card?.rank === 'WILD'
                  ? '★'
                  : card?.rank || '';

      const dir = toX >= fromX ? 1 : -1;
      effectsRef.current.push({
        kind: 'deal_card',
        startTime: performance.now(),
        delayMs,
        duration: faceUp ? 265 : 230,
        fromX,
        fromY,
        toX,
        toY,
        targetSelector,
        faceUp: Boolean(faceUp && card),
        rankLabel,
        suitSymbol: pal?.symbol || '✦',
        cardBg: pal?.bg || '#FFFDF9',
        colorA: pal?.a || colorA,
        colorB: pal?.b || colorB,
        arcOffsetX: dir * (24 + Math.random() * 22),
        arcLiftY: 42 + Math.random() * 26,
        spinRad: dir * (0.65 + Math.random() * 0.35),
        endTiltRad
      });
      ensureLoopRunning();
    },

    triggerDeckWarp({
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = null,
      skipOriginFlash = false,
      colorA = '#D98A4E',
      colorB = '#FEF5D6'
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const curveDir = fromX > toX ? -1 : 1;
      const count = scaleLiteCount(mobileRef.current ? 26 : 38, 8);

      const sparks = Array.from({ length: count }, (_, i) => {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const burstDist = 26 + Math.random() * 62;
        return {
          delay: Math.random() * 45,
          life: 390 + Math.random() * 120,
          burstDx: Math.cos(angle) * burstDist,
          burstDy: Math.sin(angle) * burstDist,
          ctrlJitterX: (Math.random() - 0.5) * 120,
          ctrlJitterY: (Math.random() - 0.5) * 85,
          endOx: (Math.random() - 0.5) * 38,
          endOy: (Math.random() - 0.5) * 48,
          size: 2.3 + Math.random() * 2.8,
          color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? colorA : colorB
        };
      });

      effectsRef.current.push({
        kind: 'deck_warp',
        startTime: performance.now(),
        duration: 860,
        fromX,
        fromY,
        lastToX: toX,
        lastToY: toY,
        targetSelector,
        skipOriginFlash,
        curveDir,
        colorA,
        colorB,
        sparks
      });

      ensureLoopRunning();
    },

    triggerNewRuneFx(payload = {}) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      effectsRef.current.push(
        createNewRuneFxEffect({
          ...payload,
          mobile: mobileRef.current,
          liteMode: liteModeRef.current
        })
      );
      ensureLoopRunning();
    },

    triggerDiscardDissolve({
      rect,
      fromX,
      fromY,
      toX,
      toY,
      targetSelector = '[data-vfx-anchor="discard"]',
      color = '#D98A4E',
      sparkColor = '#FDECD8'
    }) {
      if (!vfxEnabledRef.current) return;
      clearAnchorCache();
      const hasRect = Boolean(rect && rect.width > 10 && rect.height > 10);
      const baseW = hasRect ? rect.width : 64;
      const baseH = hasRect ? rect.height : 94;
      const originLeft = hasRect ? rect.left : fromX - baseW / 2;
      const originTop = hasRect ? rect.top : fromY - baseH / 2;
      const cx = originLeft + baseW / 2;
      const cy = originTop + baseH / 2;
      const spiralSign = cx <= toX ? 1 : -1;

      const mistCount = scaleLiteCount(mobileRef.current ? 10 : 14, 4);
      const mistPuffs = Array.from({ length: mistCount }, (_, i) => {
        const angle = (Math.PI * 2 * i) / mistCount + (Math.random() - 0.5) * 0.4;
        const dist = 20 + Math.random() * 44;
        return {
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          startR: 12 + Math.random() * 12,
          endR: 32 + Math.random() * 22,
          life: 280 + Math.random() * 140,
          color: i % 2 === 0 ? sparkColor : color
        };
      });

      const ribbonGuide = {
        gatherX: cx,
        gatherY: cy - 22,
        targetOx: 0,
        targetOy: 0,
        helixRadius: 34,
        helixPhase: 0,
        helixTurns: 1.55
      };

      const cols = liteModeRef.current ? 3 : mobileRef.current ? 5 : 6;
      const rows = liteModeRef.current ? 4 : mobileRef.current ? 6 : 8;
      const particles = [];

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const sx = originLeft + u * baseW;
          const sy = originTop + v * baseH;

          const burstAng = Math.atan2(sy - cy, sx - cx) + (Math.random() - 0.5) * 0.65;
          const burstDist = 18 + Math.random() * 34;

          particles.push({
            sx,
            sy,
            gatherX: cx + Math.cos(burstAng) * burstDist,
            gatherY: cy - 16 + Math.sin(burstAng) * burstDist,
            targetOx: (u - 0.5) * 42,
            targetOy: (v - 0.5) * 58,
            helixRadius: 22 + Math.random() * 24,
            helixPhase: ((r * cols + c) / (rows * cols)) * Math.PI * 2,
            helixTurns: 1.35 + Math.random() * 0.45,
            delay: Math.random() * 55,
            totalDuration: 420 + Math.random() * 105,
            size: 2.1 + Math.random() * 2.5,
            color: (r + c) % 3 === 0 ? '#FFFFFF' : (r + c) % 2 === 0 ? color : sparkColor
          });
        }
      }

      effectsRef.current.push({
        kind: 'discard_dissolve',
        startTime: performance.now(),
        duration: 1060,
        cx,
        cy,
        lastToX: toX,
        lastToY: toY,
        targetSelector,
        color,
        sparkColor,
        spiralSign,
        ribbonGuide,
        mistPuffs,
        particles
      });

      ensureLoopRunning();
    }
  }));

  return (
    <>
      <canvas
        ref={backCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[5] pointer-events-none"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[45] pointer-events-none"
      />
    </>
  );
});

export default CardMagicVfxLayer;