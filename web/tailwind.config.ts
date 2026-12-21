import type { Config } from "tailwindcss";

// Mesmas cores e fontes do site (frontend/tailwind.config.ts), para a
// pré-visualização da vaga ficar igual ao que aparece no site.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Frutiger Next LT", "Arial", "sans-serif"],
        display: ["Frutiger Next LT", "Arial", "sans-serif"],
        body: ["Frutiger Next LT", "Arial", "sans-serif"],
        mono: ["Frutiger Next LT", "Arial", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        surface: {
          DEFAULT: "hsl(var(--surface))",
          elevated: "hsl(var(--surface-elevated))",
        },
        brand: {
          DEFAULT: "hsl(var(--brand))",
          foreground: "hsl(var(--brand-foreground))",
          deep: "hsl(var(--brand-deep))",
        },
        carbon: {
          DEFAULT: "hsl(var(--carbon))",
          foreground: "hsl(var(--carbon-foreground))",
        },
        bone: "hsl(var(--bone))",
        ok: "hsl(var(--ok))",
      },
      backgroundImage: {
        "gradient-brand": "var(--gradient-brand)",
      },
    },
  },
  plugins: [],
} satisfies Config;
