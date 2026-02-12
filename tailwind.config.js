export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clinical: {
          50: '#f6f7f9',
          100: '#edeef1',
          200: '#d7dbe0',
          300: '#b3bbc6',
          400: '#8a96a7',
          500: '#6b798d',
          600: '#566273',
          700: '#47505e',
          800: '#3d4450',
          900: '#363b45',
          950: '#0f1013',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      }
    },
  },
  plugins: [],
}