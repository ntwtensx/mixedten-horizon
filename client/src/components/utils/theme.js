export const COZY_PALETTE = {
  caramel: { main: '#D98A4E', soft: '#FDECD8' },
  seaMint: { main: '#2A9D8F', soft: '#DCF5F0' },
  sky: { main: '#3B9AB2', soft: '#DCF3F8' },
  leaf: { main: '#5A9A6E', soft: '#E0F3E5' },
  lavender: { main: '#8A6BC1', soft: '#EDE6FA' },
  honey: { main: '#D49A2A', soft: '#FEF5D6' },
  rose: { main: '#C46D8A', soft: '#FBE8F0' },
  terracotta: { main: '#C95B49', soft: '#FCE8E4' }
};

export const WARM_GRADIENT_PRESETS = [
  { id: 'caramel-honey', name: 'Caramel Honey', start: '#D98A4E', end: '#D49A2A', angle: 135 },
  { id: 'sea-mint', name: 'Sea Mint', start: '#2A9D8F', end: '#3B9AB2', angle: 135 },
  { id: 'botanical-sage', name: 'Botanical Sage', start: '#5A9A6E', end: '#2A9D8F', angle: 125 },
  { id: 'lavender-rose', name: 'Lavender Rose', start: '#8A6BC1', end: '#C46D8A', angle: 140 },
  { id: 'terracotta-warm', name: 'Warm Terracotta', start: '#C95B49', end: '#D98A4E', angle: 135 },
  { id: 'twilight-sky', name: 'Twilight Sky', start: '#3B9AB2', end: '#7E6BC4', angle: 145 }
];

export const AVATAR_EMOJIS = ['🦊', '🐱', '🐻', '🐰', '🦉', '🦝', '🦌', '🐸', '☕', '🍵', '🥐', '🌿'];

const COZY_RANDOM_SWATCHES = [
  '#D98A4E', '#2A9D8F', '#3B9AB2', '#5A9A6E',
  '#8A6BC1', '#D49A2A', '#C46D8A', '#C95B49', '#7E6BC4'
];

export function randomCozyGradient() {
  const firstIdx = Math.floor(Math.random() * COZY_RANDOM_SWATCHES.length);
  let secondIdx = Math.floor(Math.random() * COZY_RANDOM_SWATCHES.length);
  if (secondIdx === firstIdx) {
    secondIdx = (firstIdx + 2) % COZY_RANDOM_SWATCHES.length;
  }
  const angle = Math.floor(Math.random() * 12) * 30;
  return {
    start: COZY_RANDOM_SWATCHES[firstIdx],
    end: COZY_RANDOM_SWATCHES[secondIdx],
    angle
  };
}

export function buildGradientCss(theme) {
  const start = theme?.start || '#D98A4E';
  const end = theme?.end || '#D49A2A';
  const angle = Number.isFinite(theme?.angle) ? theme.angle : 135;
  return `linear-gradient(${angle}deg, ${start}, ${end})`;
}