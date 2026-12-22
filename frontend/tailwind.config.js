/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        limebrand: {
          50: '#F8FDE6',
          100: '#F0FBC8',
          200: '#E5F8A0',
          300: '#D9F575',
          400: '#CDF14F',
          500: '#B9DE2F',
          600: '#9CBF1A',
          700: '#7A9812',
        },
        surface: {
          0: '#FFFFFF',
          25: '#FAFAFA',
          50: '#F7F7F7',
          100: '#F2F2F2',
          150: '#EBEBEB',
          200: '#D6D6D6',
          canvas: '#EEF1EC',
        },
        ink: {
          primary: '#1A1A1A',
          secondary: '#595959',
          muted: '#616161',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'Urbanist', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '16px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(26, 26, 26, 0.04)',
        sm: '0 1px 4px rgba(26, 26, 26, 0.08)',
        window: '0 20px 50px rgba(26, 26, 26, 0.10)',
      },
    },
  },
  plugins: [],
};
