/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vellum: {
          50: '#FFFDF9',
          100: '#F6F2EA',
          200: '#EDE7DC',
          300: '#E2DACB',
          400: '#C8BFA9',
          500: '#78716C',
          600: '#57534E',
          700: '#44403C',
          800: '#292524',
          900: '#1C1917',
        },
        espresso: {
          50: '#F7F4ED',
          100: '#EAE5DC',
          200: '#CFC9C0',
          300: '#B5AEA5',
          400: '#8A847D',
          600: '#3E3B42',
          700: '#2D2B30',
          800: '#1F1E22',
          850: '#161518',
          900: '#101013',
          950: '#0A0A0C',
        },
        ribbon: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#F59E0B',
          500: '#D97706',
          600: '#B45309',
          700: '#92400E',
          800: '#78350F',
          900: '#451A03',
          950: '#2B1103',
        },
        sepia: {
          50: '#faf7f2',
          100: '#f5efe6',
          200: '#ede0d0',
          300: '#e0ccb4',
          400: '#cfb292',
          700: '#735738',
          800: '#523d26',
          900: '#382816',
        },
      },
      fontFamily: {
        serif: ['Merriweather', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        dyslexic: ['OpenDyslexic', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

