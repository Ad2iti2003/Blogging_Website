/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: { fontFamily: { serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'], sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] } } },
  plugins: [],
};
