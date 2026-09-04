/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm terracotta / coral accent
        ember: {
          50: "#fdf4ef",
          100: "#fae5da",
          200: "#f4c6b0",
          300: "#eca07c",
          400: "#e3764f",
          500: "#d95a31", // primary
          600: "#c14224",
          700: "#a0321e",
          800: "#812b1e",
          900: "#68261d",
        },
        // Warm cream / sand neutrals
        cream: "#fbf7f1",
        sand: "#f4ece1",
        dune: "#e8dccb",
        // Warm ink & muted text
        ink: "#2b241f",
        clay: "#6b5f55",
      },
      fontFamily: {
        display: ['"Fraunces"', "Georgia", "serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(43,36,31,0.05), 0 8px 24px -8px rgba(43,36,31,0.12)",
        lift: "0 2px 4px rgba(43,36,31,0.06), 0 16px 40px -12px rgba(43,36,31,0.22)",
        glow: "0 10px 40px -10px rgba(217,90,49,0.5)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      maxWidth: {
        shell: "76rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        blink: {
          "0%, 80%, 100%": { opacity: "0.2" },
          "40%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out both",
        "fade-in": "fade-in 0.4s ease-out both",
        "pop-in": "pop-in 0.25s ease-out both",
        "dot-blink": "blink 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};
