import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        si: {
          navy: "#121629",
          blue: "#3448a8",
          sky: "#eef3f4",
          green: "#22b8a3",
          orange: "#d36b36",
          ink: "#151a2f"
        }
      },
      boxShadow: {
        soft: "0 18px 50px rgba(18, 22, 41, 0.16)"
      }
    }
  },
  plugins: []
};

export default config;
