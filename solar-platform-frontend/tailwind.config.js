/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
  safelist: [
    'bg-orange-100',
    'bg-orange-600',
    'bg-orange-700',
    'bg-blue-100',
    'bg-blue-600',
    'bg-blue-700',
    'text-orange-600',
    'text-blue-600',
  ],
}