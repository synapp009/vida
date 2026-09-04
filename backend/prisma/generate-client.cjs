/**
 * Chooses the Prisma schema to generate based on the runtime DATABASE_URL.
 *
 * - postgres:// or postgresql://  → prisma/schema.vercel.prisma (PostgreSQL,
 *   for Vercel / Neon / Supabase)
 * - anything else (or unset)      → prisma/schema.prisma (SQLite, local dev)
 *
 * Wired to the `postinstall` hook of backend/package.json so a plain
 * `npm install` always leaves the generated client matching the target DB.
 */
const { execSync } = require("child_process");
const path = require("path");

const dbUrl = String(process.env.DATABASE_URL || "").trim();
const isPostgres = /^postgres(ql)?:\/\//i.test(dbUrl);
const schema = isPostgres ? "prisma/schema.vercel.prisma" : "prisma/schema.prisma";
const cwd = path.resolve(__dirname, "..");

console.log(`[prisma] generating client with ${schema} (${isPostgres ? "postgresql" : "sqlite"})`);
try {
  execSync(`npx prisma generate --schema ${schema}`, { stdio: "inherit", cwd });
} catch (err) {
  console.error("[prisma] client generation failed:", err.message);
  process.exit(1);
}
