// Tailwind v4 through PostCSS. Both bundlers read this file:
// webpack (`npm run dev`, used because Windows Smart App Control blocks Next's native
// compiler on this machine) and Turbopack (`npm run dev:turbo`, when that compiler is allowed).
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
