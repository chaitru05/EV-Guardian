/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#F1F6F1',
          900: '#FFFFFF',
          850: '#E4F0E6',
          800: '#EDF4EE',
          750: '#DCEFE1',
          700: '#D6E3D8',
          600: '#B8CBBF',
        },
        ev: {
          bg: '#F1F6F1',
          card: '#E4F0E6',
          white: '#FFFFFF',
          highlight: '#DCEFE1',
          surface: '#EDF4EE',
          primary: '#16834A',
          primaryHover: '#126A3C',
          dark: '#193326',
          light: '#E4F0E6',
          mint: '#16834A',
          text: '#193326',
          muted: '#68776D',
          border: '#D6E3D8',
          warning: '#E9A11B',
          critical: '#DC4545',
          info: '#0284C7',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      },
      boxShadow: {
        'ev-card': '0 1px 3px rgba(25, 51, 38, 0.05), 0 1px 2px rgba(25, 51, 38, 0.03)',
        'ev-elevated': '0 4px 12px rgba(25, 51, 38, 0.08)',
      }
    },
  },
  plugins: [],
}
