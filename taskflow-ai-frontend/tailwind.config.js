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
          50: '#f8f7ff',
          100: '#e8e7f8',
          200: '#c5c3f0',
          300: '#a09de7',
          400: '#7b77de',
          500: '#5651d5',
          600: '#3d39c0',
          700: '#302da0',
          800: '#252280',
          900: '#1a1860',
        },
      },
      backgroundImage: {
        'gradient-purple-pink': 'linear-gradient(135deg, #8B5CF6 0%, #EC4899 100%)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
