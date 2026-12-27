import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#02040a",
          900: "#03060e",
          850: "#050912",
          800: "#080f1d",
          700: "#0d1729",
          600: "#13213a",
        },
        gold: "#f6c987",
        pearl: "#f8efe1",
        ice: "#9bc8ff",
        rose: "#ff8a98",
        violet: "#b18cff",
        amber: "#ffbf6b",
        copper: "#f2955f",
      },
      fontFamily: {
        editorial: ["var(--font-editorial)"],
        script: ["var(--font-script)"],
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "0.45", transform: "scale(0.96)" },
          "50%": { opacity: "1", transform: "scale(1.04)" },
        },
        "spin-slow": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        rise: "rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both",
        "fade-in": "fade-in 1.2s ease both",
        "pulse-soft": "pulse-soft 2.8s ease-in-out infinite",
        "spin-slow": "spin-slow 14s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
