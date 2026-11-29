import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#182230",
        muted: "#667085",
        line: "#e7ebf0",
        brand: {
          50: "#eff8ff",
          100: "#dbeeff",
          500: "#2478d4",
          600: "#1766bd",
          700: "#15549a",
        },
        positive: "#16845b",
        negative: "#d34a55",
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 8px 24px rgba(16, 24, 40, 0.035)",
        modal: "0 24px 64px rgba(16, 24, 40, 0.18)",
      },
      borderRadius: {
        xl2: "1.125rem",
      },
    },
  },
  plugins: [forms],
};

export default config;
