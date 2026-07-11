/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1E40AF',
          800: '#1e3a8a',
          900: '#172554',
        },
        ink: {
          900: '#1F2937',
          600: '#374151',
          500: '#6B7280',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F5F7FA',
          deep: '#EEF2F7',
        },
      },
      fontFamily: {
        sans: ['PingFang SC', '思源黑体', 'Microsoft YaHei', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16,24,40,0.06), 0 4px 16px -4px rgba(16,24,40,0.08)',
        glow: '0 8px 30px -8px rgba(37,99,235,0.35)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.4s ease-out',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: ['tailwindcss-animate'],
}
