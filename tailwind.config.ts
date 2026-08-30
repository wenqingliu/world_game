import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        board: {
          DEFAULT: '#e8c170',
          dark: '#d4a956',
        },
      },
    },
  },
  plugins: [],
} satisfies Config
