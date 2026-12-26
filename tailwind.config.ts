import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: "#B6774C", // Primary Warm Terracotta / Ochre
          hover: "#65340B",   // Deep Saddle Brown Hover
          light: "#F3E2D3",   // Soft Sand Tint
          dark: "#452003",    // Deep Espresso Brown
        },
        brand: {
          royal: "#B6774C",
          azure: "#F4B685",
          yellow: "#F4B685",
          black: "#452003",
          lavender: "#E7C3AB",
          dark: "#452003",
        },
        primary: "#452003",     // Deep Espresso
        secondary: "#6E4B33",   // Warm Editorial Brown
        muted: "#8C6A52",       // Muted Earth
        surface: "#FAF2E7",     // Warm Sand Cream
      },
      backgroundImage: {
        "futurewave": "linear-gradient(135deg, #B6774C 0%, #F4B685 55%, #E7C3AB 100%)",
        "midnight-surge": "linear-gradient(135deg, #452003 0%, #65340B 50%, #B6774C 100%)",
        "soft-glow": "linear-gradient(180deg, #FAF2E7 0%, #F3E2D3 100%)",
      },
      fontFamily: {
        sans: ["'Manjari'", "ui-serif", "Georgia", "Cambria", "\"Times New Roman\"", "Times", "serif"],
        serif: ["'Manjari'", "ui-serif", "Georgia", "Cambria", "\"Times New Roman\"", "Times", "serif"],
        malayalam: ["'Manjari'", "\"Noto Serif Malayalam\"", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        "royal": "0 4px 20px rgba(101, 52, 11, 0.15)",
        "royal-lg": "0 10px 30px rgba(69, 32, 3, 0.22)",
        "card": "0 2px 14px rgba(69, 32, 3, 0.05)",
        "card-hover": "0 12px 30px rgba(182, 119, 76, 0.14)",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-out forwards",
      },
    },
  },
  plugins: [
    typography,
  ],
};

export default config;
