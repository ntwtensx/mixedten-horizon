/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F6F0E6',
        sage: '#EAEFE8',
        ceramic: '#FFFDF9',
        ceramicSub: '#F7F1E8',
        ceramicLine: '#EFE7DB',
        ink: '#3B312B',
        inkSoft: '#5B4D42',
        inkMuted: '#7D6C5E',
        caramel: '#D98A4E',
        seaMint: '#2A9D8F',
        skyClear: '#3B9AB2',
        leafGreen: '#5A9A6E',
        lavender: '#8A6BC1',
        honey: '#D49A2A',
        rosePetal: '#C46D8A',
        terracotta: '#C95B49'
      },
      fontFamily: {
        sans: ['"Prompt"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};