/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#15803D',
          hover: '#166534',
          light: '#DCFCE7',
          subtle: '#F0FDF4',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          bg: '#F8FAFC',
          muted: '#F1F5F9',
        },
        ink: {
          DEFAULT: '#111827',
          secondary: '#64748B',
          muted: '#94A3B8',
        },
        border: {
          DEFAULT: '#E2E8F0',
          strong: '#CBD5E1',
        },
        danger: {
          DEFAULT: '#DC2626',
          hover: '#B91C1C',
          light: '#FEE2E2',
        },
        warning: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Malayalam"', 'system-ui', '-apple-system', 'sans-serif'],
        malayalam: ['"Noto Sans Malayalam"', '"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
