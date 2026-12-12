/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './animations/**/*.{js,ts,jsx,tsx}',
    './charts/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // PLOS Design Tokens
        bg: {
          primary:   '#0a0e1a',
          secondary: '#0f1525',
          tertiary:  '#141b2d',
        },
        card: {
          DEFAULT: '#111827',
          hover:   '#1a2235',
        },
        border: {
          DEFAULT: '#1e2d4a',
          accent:  '#253354',
        },
        accent: {
          blue:   '#3b82f6',
          cyan:   '#06b6d4',
          purple: '#8b5cf6',
        },
        status: {
          green:  '#10b981',
          amber:  '#f59e0b',
          red:    '#ef4444',
          pink:   '#ec4899',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'gradient-plos':  'linear-gradient(135deg, #3b82f6, #8b5cf6)',
        'gradient-glow':  'radial-gradient(circle at 50% 50%, rgba(59,130,246,0.15), transparent 70%)',
        'grid-pattern':   'linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px)',
      },
      boxShadow: {
        glow:    '0 0 30px rgba(59,130,246,0.3)',
        'glow-sm':'0 0 12px rgba(59,130,246,0.2)',
        card:    '0 4px 24px rgba(0,0,0,0.4)',
      },
      animation: {
        'pulse-slow':  'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'spin-slow':   'spin 3s linear infinite',
        'fade-in':     'fadeIn 0.5s ease forwards',
        'slide-up':    'slideUp 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'draw-route':  'drawRoute 2s ease forwards',
      },
      keyframes: {
        fadeIn:    { to: { opacity: '1' } },
        slideUp:   { to: { opacity: '1', transform: 'translateY(0)' } },
        drawRoute: { to: { strokeDashoffset: '0' } },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
