import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F8F5F0",
        beige: "#E8DED2",
        sage: { DEFAULT: "#A8B5A0", dark: "#7E8C76", light: "#DDE3D8" },
        charcoal: "#292929",
        gold: { DEFAULT: "#B99A70", dark: "#94784F" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { widest2: "0.25em" },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: { "fade-up": "fade-up 0.9s cubic-bezier(.2,.7,.2,1) both" },
    },
  },
  plugins: [],
};

export default config;
