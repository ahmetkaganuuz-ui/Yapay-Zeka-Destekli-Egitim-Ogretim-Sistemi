import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          900: '#070b1d',
          800: '#0d1330',
          700: '#141d45',
          600: '#1d2a5c',
        },
        neon: {
          pink: '#ff2d92',
          cyan: '#2de2ff',
          lime: '#a3ff12',
          amber: '#ffb020',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px rgba(45, 226, 255, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
