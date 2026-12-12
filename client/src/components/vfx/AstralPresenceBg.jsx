import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const BG_EYES = [
  { id: 'bg1', top: '9%', left: '8%', size: 76, rot: -10, iris: '#38BDF8', floatDur: '4.8s', blinkDur: '5.5s', watchDur: '3.9s', delay: '0s', opacity: 0.72 },
  { id: 'bg2', top: '11%', left: '80%', size: 80, rot: 12, iris: '#C084FC', floatDur: '5.3s', blinkDur: '6.1s', watchDur: '4.2s', delay: '0.35s', opacity: 0.75 },
  { id: 'bg5', top: '6%', left: '46%', size: 62, rot: 2, iris: '#A855F7', floatDur: '5.6s', blinkDur: '6.3s', watchDur: '4.1s', delay: '0.2s', opacity: 0.66, hideMobile: true },
  { id: 'bg6', top: '45%', left: '4%', size: 72, rot: -15, iris: '#60A5FA', floatDur: '4.9s', blinkDur: '5.5s', watchDur: '4.3s', delay: '0.6s', opacity: 0.65 },
  { id: 'bg7', top: '46%', left: '86%', size: 70, rot: 14, iris: '#E879F9', floatDur: '4.5s', blinkDur: '5.2s', watchDur: '3.7s', delay: '1.2s', opacity: 0.66 },
  { id: 'bg9', top: '71%', left: '81%', size: 68, rot: -11, iris: '#C084FC', floatDur: '4.7s', blinkDur: '5.3s', watchDur: '4.0s', delay: '0.95s', opacity: 0.62, hideMobile: true }
];

export default function AstralPresenceBg({ presence, liteMode = false, vfxEnabled = true }) {
  const isIntense = presence?.intensity === 'intense';
  const activePresence = vfxEnabled ? presence : null;

  return (
    <AnimatePresence>
      {activePresence && (
        <motion.div
          key={activePresence.id}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: isIntense ? 1 : 0.82 }}
          exit={{ opacity: 0 }}
          transition={{ duration: liteMode ? 0.25 : 0.55, ease: 'easeInOut' }}
          className="fixed inset-0 z-[4] pointer-events-none overflow-hidden"
        >
          <div className="astral-presence-veil absolute inset-0" />

          {!liteMode && (
            <>
              <div className="astral-beam-sweep absolute -inset-[25%] opacity-55" />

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
                        <circle cx="50" cy="29" r="14" fill={eye.iris} fillOpacity="0.38" />
                        <circle cx="50" cy="29" r="10.5" fill={eye.iris} stroke="#FFFFFF" strokeWidth="1.2" />
                        <ellipse cx="50" cy="29" rx="3.4" ry="8.5" fill="#0A0518" />
                        <circle cx="46" cy="25" r="2.4" fill="#FFFFFF" fillOpacity="0.92" />
                      </g>
                    </svg>
                  </div>
                </div>
              ))}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}