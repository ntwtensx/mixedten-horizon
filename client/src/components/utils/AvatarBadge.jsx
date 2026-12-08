import React from 'react';
import { buildGradientCss } from './theme';

export default function AvatarBadge({
  avatar = '🦊',
  avatarImage = '',
  theme,
  className = 'w-10 h-10 rounded-xl text-xl',
  alt = 'avatar'
}) {
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center border-2 border-white shadow-sm shrink-0 ${className}`}
      style={{ background: buildGradientCss(theme) }}
    >
      {avatarImage ? (
        <img
          src={avatarImage}
          alt={alt}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      ) : (
        <span className="leading-none select-none">{avatar || '🦊'}</span>
      )}
    </div>
  );
}