import React from 'react';
import FairyIcon from '../utils/FairyIcon';
import EventPillBanner from './EventPillBanner';

const FAIRY_GLASS_THEMES = {
  hearts: {
    name: 'นางฟ้าสตรอว์เบอร์รี',
    fruit: 'สตรอว์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(225, 29, 72, 0.56) 0%, rgba(251, 113, 133, 0.48) 55%, rgba(244, 63, 94, 0.54) 100%)',
    subColor: '#FFF1F2'
  },
  clubs: {
    name: 'นางฟ้าบลูเบอร์รี',
    fruit: 'บลูเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(2, 132, 199, 0.58) 0%, rgba(56, 189, 248, 0.46) 55%, rgba(37, 99, 235, 0.54) 100%)',
    subColor: '#F0F9FF'
  },
  diamonds: {
    name: 'นางฟ้าราสป์เบอร์รี',
    fruit: 'ราสป์เบอร์รี',
    bg: 'linear-gradient(135deg, rgba(219, 39, 119, 0.56) 0%, rgba(244, 114, 182, 0.48) 55%, rgba(168, 85, 247, 0.52) 100%)',
    subColor: '#FDF2F8'
  },
  spades: {
    name: 'นางฟ้าแบล็กเบอร์รี',
    fruit: 'แบล็กเบอร์รี',
    bg: 'linear-gradient(135deg, rgba(109, 40, 217, 0.60) 0%, rgba(168, 85, 247, 0.48) 55%, rgba(76, 29, 149, 0.58) 100%)',
    subColor: '#F5F3FF'
  }
};

export default function BerryFairyBanner({ fairyInfo }) {
  const suit = fairyInfo?.suit || 'hearts';
  const theme = FAIRY_GLASS_THEMES[suit] || FAIRY_GLASS_THEMES.hearts;
  const title = fairyInfo?.fairyName || fairyInfo?.name || theme.name;
  const fruit = fairyInfo?.fruitName || theme.fruit;
  const caster = fairyInfo?.casterName ? `ให้ ${fairyInfo.casterName}` : '';

  return (
    <EventPillBanner
      show={Boolean(fairyInfo)}
      itemKey={fairyInfo?.id || 'berry-fairy-banner'}
      bg={theme.bg}
      icon={<FairyIcon suit={suit} size={34} className="drop-shadow-md" />}
      title={title}
      subtitle={`กำลังมอบพร${fruit}${caster}...`}
      subColor={theme.subColor}
    />
  );
}