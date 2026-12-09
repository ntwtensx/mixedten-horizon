import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BG_EYES = [
  { id: 'bg1', top: '9%', left: '8%', size: 78, rot: -10, iris: '#38BDF8', floatDur: '4.6s', blinkDur: '5.3s', watchDur: '3.7s', delay: '0s', opacity: 0.72 },
  { id: 'bg2', top: '11%', left: '80%', size: 84, rot: 12, iris: '#C084FC', floatDur: '5.2s', blinkDur: '6.0s', watchDur: '4.1s', delay: '0.3s', opacity: 0.76 },
  { id: 'bg3', top: '26%', left: '16%', size: 54, rot: 7, iris: '#E879F9', floatDur: '4.1s', blinkDur: '4.8s', watchDur: '3.4s', delay: '0.8s', opacity: 0.56, hideMobile: true },
  { id: 'bg4', top: '23%', left: '72%', size: 58, rot: -9, iris: '#7DD3FC', floatDur: '4.9s', blinkDur: '5.7s', watchDur: '3.9s', delay: '1.1s', opacity: 0.62, hideMobile: true },
  { id: 'bg5', top: '6%', left: '46%', size: 64, rot: 2, iris: '#A855F7', floatDur: '5.5s', blinkDur: '6.2s', watchDur: '4.0s', delay: '0.2s', opacity: 0.68 },
  { id: 'bg6', top: '44%', left: '4%', size: 76, rot: -16, iris: '#60A5FA', floatDur: '4.8s', blinkDur: '5.4s', watchDur: '4.2s', delay: '0.6s', opacity: 0.66 },
  { id: 'bg7', top: '46%', left: '87%', size: 72, rot: 15, iris: '#E879F9', floatDur: '4.3s', blinkDur: '5.0s', watchDur: '3.6s', delay: '1.3s', opacity: 0.68 },
  { id: 'bg8', top: '70%', left: '10%', size: 66, rot: 10, iris: '#38BDF8', floatDur: '5.0s', blinkDur: '5.8s', watchDur: '3.8s', delay: '0.4s', opacity: 0.6 },
  { id: 'bg9', top: '72%', left: '82%', size: 70, rot: -12, iris: '#C084FC', floatDur: '4.5s', blinkDur: '5.1s', watchDur: '4.0s', delay: '1.0s', opacity: 0.64 },
  { id: 'bg10', top: '34%', left: '89%', size: 46, rot: -6, iris: '#4DE1B0', floatDur: '3.9s', blinkDur: '4.7s', watchDur: '3.2s', delay: '0.7s', opacity: 0.52, hideMobile: true }
];

export default function AstralPresenceBg({ presence }) {
  const isIntense = presence?.intensity === 'intense';

  return (
    <AnimatePresence>
      {presence && (
        <motion.div
          key={presence.id}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: isIntense ? 1 : 0.82 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
          className="fixed inset-0 z-[4] pointer-events-none overflow-hidden"
        >
          <div className="astral-presence-veil absolute inset-0" />
          <div className="astral-beam-sweep absolute -inset-[25%] opacity-60" />

          {BG_EYES.map((eye) => (
            <div
              key={eye.id}
              className={`astral-eye-float absolute select-none ${
                eye.hideMobile ? 'hidden sm:block' : 'block'
              }`}
              style={{
                top: eye.top,
                left: eye.left,
                width: eye.size,
                height: Math.round(eye.size * 0.58),
                transform: `rotate(${eye.rot}deg)`,
                '--eye-float-dur': eye.floatDur,
                '--eye-delay': eye.delay,
                '--eye-dx': `${eye.rot > 0 ? 5 : -5}px`,
                '--eye-dy': '-8px'
              }}
            >
              <div
                className="astral-eye-blink w-full h-full"
                style={{
                  '--eye-blink-dur': eye.blinkDur,
                  '--eye-delay': eye.delay,
                  '--eye-opacity': isIntense ? Math.min(0.95, eye.opacity + 0.16) : eye.opacity
                }}
              >
                <svg viewBox="0 0 100 58" className="w-full h-full overflow-visible">
                  <path
                    d="M4 29 Q50 -8 96 29 Q50 66 4 29 Z"
                    fill="rgba(14, 8, 34, 0.84)"
                    stroke={eye.iris}
                    strokeWidth="2.4"
                    strokeOpacity="0.88"
                  />
                  <path
                    d="M12 29 Q50 1 88 29 Q50 57 12 29 Z"
                    fill="rgba(224, 242, 254, 0.12)"
                    stroke="#FFFFFF"
                    strokeWidth="1"
                    strokeOpacity="0.52"
                  />
                  <g
                    className="astral-pupil-track"
                    style={{
                      '--eye-watch-dur': eye.watchDur,
                      '--eye-delay': eye.delay
                    }}
                  >
                    <circle cx="50" cy="29" r="14" fill={eye.iris} fillOpacity="0.4" />
                    <circle cx="50" cy="29" r="10.5" fill={eye.iris} stroke="#FFFFFF" strokeWidth="1.2" />
                    <ellipse cx="50" cy="29" rx="3.4" ry="8.5" fill="#0A0518" />
                    <circle cx="46" cy="25" r="2.4" fill="#FFFFFF" fillOpacity="0.92" />
                  </g>
                </svg>
              </div>
            </div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}