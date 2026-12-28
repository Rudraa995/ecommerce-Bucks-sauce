import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ember: "#100B06",
        cream: "#FFF1D6",
        mustard: "#E3A018",
        chilli: "#B3261E",
        leaf: "#2F6B3A",
      },
      fontFamily: {
        display: ["var(--font-bebas)", "Impact", "Arial Narrow", "sans-serif"],
        body: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "140": ["140px", { lineHeight: "1" }],
      },
      spacing: {
        "50": "12.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
