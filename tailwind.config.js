/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Palette principale — Sénégal vert & terre
        brand: {
          50:  '#edf7f1',
          100: '#d0ecdb',
          200: '#a4d9ba',
          300: '#6abf92',
          400: '#3da370',
          500: '#1a6b3a',  // vert principal
          600: '#155730',
          700: '#104227',
          800: '#0b2e1b',
          900: '#071a10',
          950: '#030d08',
        },
        gold: {
          400: '#f4c842',
          500: '#e8b81a',
          600: '#c49a10',
        },
        // Tons terre sénégalais
        terracotta: '#c45a2a',
        sand: '#e8d5b0',
        baobab: '#4a3728',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.06), 0 4px 16px 0 rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px 0 rgba(0,0,0,0.10), 0 12px 32px 0 rgba(0,0,0,0.07)',
        'glow': '0 0 0 3px rgba(26,107,58,0.2)',
        'inner-brand': 'inset 0 1px 0 rgba(255,255,255,0.1)',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #1a6b3a 0%, #104227 100%)',
        'gradient-gold': 'linear-gradient(135deg, #f4c842 0%, #e8b81a 100%)',
        'gradient-mesh': 'radial-gradient(at 40% 20%, #1a6b3a22 0px, transparent 50%), radial-gradient(at 80% 0%, #f4c84211 0px, transparent 50%), radial-gradient(at 0% 50%, #1a6b3a11 0px, transparent 50%)',
        'pattern-adinkra': "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%231a6b3a' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease-out forwards',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-in-right': 'slideInRight 0.3s ease-out forwards',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'shimmer': 'shimmer 1.8s ease-in-out infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      borderRadius: {
        'xl2': '1rem',
        'xl3': '1.5rem',
      },
    },
  },
  plugins: [],
};
