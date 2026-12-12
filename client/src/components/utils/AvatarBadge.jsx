import React from 'react';
import { buildGradientCss } from './theme';
import { sanitizeAvatarImageUrl } from './avatarTools';

export default function AvatarBadge({
  avatar = '🦊',
  avatarImage = '',
  theme,
  className = 'w-10 h-10 rounded-xl text-xl',
  alt = 'avatar'
}) {
  const safeImage = sanitizeAvatarImageUrl(avatarImage);
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center border-2 border-white shadow-sm shrink-0 ${className}`}
      style={{ background: buildGradientCss(theme) }}
    >
      {safeImage ? (
        <img
          src={safeImage}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      ) : (
        <span className="leading-none select-none">{avatar || '🦊'}</span>
      )}
    </div>
  );
}