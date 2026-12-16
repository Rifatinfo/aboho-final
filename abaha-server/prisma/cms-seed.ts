// The CMS base data now lives in src/app/bootstrap/cms-base.ts so the compiled
// server can create it on first start; the prisma scripts keep importing it here.
export * from "../src/app/bootstrap/cms-base.js";
