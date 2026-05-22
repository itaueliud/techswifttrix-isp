/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#edfdf4',
          100: '#d3f9e4',
          200: '#aaf2cc',
          300: '#72e6ad',
          400: '#38d18a',
          500: '#14b86e',
          600: '#09975a',
          700: '#087849',
          800: '#0a5f3c',
          900: '#094e32',
          950: '#042b1d',
        },
        surface: {
          900: '#080f0c',
          800: '#0d1a15',
          700: '#122118',
          600: '#183020',
          500: '#1e4029',
        },
        accent: {
          teal:  '#14d4c4',
          blue:  '#3b8bff',
          amber: '#f59e0b',
          rose:  '#f43f5e',
        },
      },
      fontFamily: {
        sans:    ['var(--font-syne)',    'system-ui', 'sans-serif'],
        mono:    ['var(--font-jetbrains)', 'monospace'],
        display: ['var(--font-cabinet)', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'grid-green': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M0 0h40v40H0z' fill='none'/%3E%3Cpath d='M0 0h1v40H0zm39 0h1v40h-1zM0 0v1h40V0zm0 39v1h40v-1z' fill='%2314b86e10'/%3E%3C/svg%3E\")",
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E\")",
      },
      animation: {
        'pulse-slow':    'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-in-up':   'slideInUp 0.4s ease-out',
        'fade-in':       'fadeIn 0.3s ease-out',
        'glow':          'glow 2s ease-in-out infinite alternate',
        'counter':       'counter 0.6s ease-out',
        'shimmer':       'shimmer 2s infinite',
      },
      keyframes: {
        slideInUp:  { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:     { from: { opacity: 0 }, to: { opacity: 1 } },
        glow:       { from: { boxShadow: '0 0 5px #14b86e40' }, to: { boxShadow: '0 0 20px #14b86e80, 0 0 40px #14b86e30' } },
        shimmer:    { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
}
