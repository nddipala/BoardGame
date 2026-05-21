/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Player colors — each player has a distinct identity
        player: {
          red:    { DEFAULT: '#E53E3E', light: '#FEB2B2', dark: '#C53030' },
          blue:   { DEFAULT: '#3182CE', light: '#BEE3F8', dark: '#2C5282' },
          green:  { DEFAULT: '#38A169', light: '#C6F6D5', dark: '#276749' },
          yellow: { DEFAULT: '#D69E2E', light: '#FEFCBF', dark: '#B7791F' },
        },
        // Board colors
        board: {
          bg:         '#F5E6C8',   // parchment background
          border:     '#8B6914',   // golden border
          safe:       '#90EE90',   // light green safe squares
          center:     '#FFD700',   // gold center home
          path:       '#FFF8E7',   // light path squares
          darkPath:   '#E8D5A0',   // alternating path squares
        },
      },
      fontFamily: {
        display: ['"Cinzel"', 'serif'],
        body:    ['"Lato"', 'sans-serif'],
      },
      animation: {
        'dice-roll':    'diceRoll 0.6s ease-out',
        'piece-bounce': 'pieceBounce 0.3s ease-out',
        'piece-glow':   'pieceGlow 1.5s ease-in-out infinite',
        'win-pulse':    'winPulse 0.8s ease-in-out infinite',
      },
      keyframes: {
        diceRoll: {
          '0%':   { transform: 'rotate(0deg) scale(1)' },
          '25%':  { transform: 'rotate(90deg) scale(1.1)' },
          '50%':  { transform: 'rotate(180deg) scale(0.9)' },
          '75%':  { transform: 'rotate(270deg) scale(1.1)' },
          '100%': { transform: 'rotate(360deg) scale(1)' },
        },
        pieceBounce: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%':      { transform: 'scale(1.3)' },
        },
        pieceGlow: {
          '0%, 100%': { filter: 'drop-shadow(0 0 4px currentColor)' },
          '50%':      { filter: 'drop-shadow(0 0 12px currentColor)' },
        },
        winPulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%':      { opacity: '0.7', transform: 'scale(1.05)' },
        },
      },
    },
  },
  plugins: [],
}
