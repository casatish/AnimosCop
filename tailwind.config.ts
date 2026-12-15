import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        studio: {
          bg: '#09090b',
          panel: '#111114',
          card: '#18181c',
          border: '#27272d',
          accent: '#6366f1',
          accentHover: '#4f46e5',
        },
      },
    },
  },
  plugins: [],
};

export default config;