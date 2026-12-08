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
  { id: 'leaf-mint', name: 'Botanical', start: '#5A9A6E', end: '#2A9D8F', angle: 125 },
  { id: 'lavender-rose', name: 'Lavender Rose', start: '#8A6BC1', end: '#C46D8A', angle: 140 },
  { id: 'terracotta-warm', name: 'Terracotta', start: '#C95B49', end: '#D98A4E', angle: 135 }
];

export function buildGradientCss(theme) {
  const start = theme?.start || '#D98A4E';
  const end = theme?.end || '#D49A2A';
  const angle = Number.isFinite(theme?.angle) ? theme.angle : 135;
  return `linear-gradient(${angle}deg, ${start}, ${end})`;
}