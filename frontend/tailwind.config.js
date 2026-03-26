/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        deep: '#070b14',
        dark: '#0d1321',
        card: '#111827',
        input: '#1a2235',
        hover: '#1e2a40',
        border: '#1e2d4a',
        'border-light': '#253654',
        accent: '#3b6ef5',
        accent2: '#5b8af8',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
