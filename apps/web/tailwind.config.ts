import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f6f1e8",
        ink: "#1b1815",
        accent: "#c96342",
        accentDark: "#8c3218",
        fog: "#efe5d7",
        pine: "#28534f",
        gold: "#f1bf63"
      },
      boxShadow: {
        panel: "0 24px 60px rgba(36, 28, 21, 0.12)"
      },
      borderRadius: {
        xl2: "1.75rem"
      }
    }
  },
  plugins: []
};

export default config;