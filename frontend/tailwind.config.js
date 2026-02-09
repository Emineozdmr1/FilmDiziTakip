/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {

      keyframes: {
        fadeInSlow: {
          "0%": { opacity: 0, transform: "translateY(20px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
      },
      animation: {
        fadeInSlow: "fadeInSlow 1.4s ease-out forwards",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
      },
      colors: {
        brand: {
          600: "#ef4444", // red-500 tarzı
          700: "#dc2626",
        },
      },
    },
  },
  plugins: [],
};
