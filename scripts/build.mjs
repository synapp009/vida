#!/usr/bin/env node
/**
 * Amble build orchestrator.
 *
 *   node scripts/build.mjs            → compile backend + frontend (local build)
 *   node scripts/build.mjs --vercel   → same, then assemble `.vercel/output` for Vercel
 *
 * On Vercel the environment variable VERCEL=1 is set automatically, so the root
 * `npm run build` (default Build Command for framework "Other") produces the
 * Vercel Build Output API bundle without extra configuration.
 *
 * The `.vercel/output` bundle contains:
 *   static/                    → built frontend (served from the CDN)
 *   functions/api.func/        → the Express API as one Node serverless function
 *     ├─ index.js              → exports the Express app
 *     ├─ server/               → compiled backend
 *     ├─ frontend/dist/        → copy so the Express SPA fallback can resolve
 *     └─ node_modules/         → production deps + generated Prisma client
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const run = (cmd, cwd = root) => {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit", cwd });
};

const isVercel = process.env.VERCEL === "1" || process.argv.includes("--vercel");

function copyDir(src, dest, { exclude = [] } = {}) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (exclude.includes(entry.name)) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to, { exclude });
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

async function assembleVercel() {
  const out = path.join(root, ".vercel", "output");
  fs.rmSync(out, { recursive: true, force: true });
  const staticDir = path.join(out, "static");
  const funcDir = path.join(out, "functions", "api.func");
  const dist = path.join(root, "frontend", "dist");
  const backendDist = path.join(root, "backend", "dist");

  console.log("\n🔍 Assembling Vercel output…");
  if (!fs.existsSync(path.join(dist, "index.html"))) {
    throw new Error("frontend/dist/index.html missing — did the frontend build run?");
  }

  // 1) Static frontend
  copyDir(dist, staticDir);

  // 2) Serverless function: compiled backend
  copyDir(backendDist, path.join(funcDir, "server"), {
    exclude: ["index.js", "index.js.map"], // dist/index.js calls app.listen() — never import it
  });

  // 3) A copy of the SPA inside the function so Express' fallback can resolve
  copyDir(dist, path.join(funcDir, "frontend", "dist"));

  // 4) Regenerate Prisma client with the provider matching DATABASE_URL,
  //    then bundle the generated client into the function.
  run("node backend/prisma/generate-client.cjs");
  copyDir(
    path.join(root, "node_modules", ".prisma"),
    path.join(funcDir, "node_modules", ".prisma")
  );

  // 5) Handler + function package.json
  fs.writeFileSync(
    path.join(funcDir, "index.js"),
    "'use strict';\n// Amble Express app as a Vercel Node function.\n" +
      "const { createApp } = require('./server/app.js');\n" +
      "module.exports = createApp();\n"
  );

  const backendPkg = JSON.parse(fs.readFileSync(path.join(root, "backend", "package.json"), "utf8"));
  const funcPkg = {
    name: "amble-api",
    version: "1.0.0",
    private: true,
    main: "index.js",
    engines: { node: "20.x" },
    dependencies: backendPkg.dependencies || {},
  };
  fs.writeFileSync(path.join(funcDir, "package.json"), JSON.stringify(funcPkg, null, 2));

  // 6) Install production deps in an isolated temp dir (outside the npm workspace),
  //    then copy node_modules into the function.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "amble-func-"));
  fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify(funcPkg, null, 2));
  try {
    run("npm install --omit=dev --ignore-scripts --no-audit --no-fund", tmp);
    copyDir(path.join(tmp, "node_modules"), path.join(funcDir, "node_modules"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // Copy the generated client in after the fresh install (scripts were ignored,
  // so @prisma/client has no generated client of its own yet).
  copyDir(
    path.join(root, "node_modules", ".prisma"),
    path.join(funcDir, "node_modules", ".prisma")
  );

  // 7) Routing config: serve static files, then everything else through the API
  //    function (the Express app answers /api/* and SPA routes alike).
  fs.writeFileSync(
    path.join(out, "config.json"),
    JSON.stringify(
      {
        version: 3,
        routes: [
          { handle: "filesystem" },
          { src: "/api/(.*)", dest: "/api" },
          { src: "/(.*)", dest: "/api" },
        ],
      },
      null,
      2
    )
  );

  console.log("✅ Vercel output ready at .vercel/output");
  console.log(`   static files   : ${fs.readdirSync(staticDir).length} top-level entries`);
  console.log(`   function deps  : ${fs.readdirSync(path.join(funcDir, "node_modules")).length} packages`);
}

console.log(`🔨 Amble build (vercel=${isVercel})`);
run("npm run build -w backend");
run("npm run build -w frontend");

if (isVercel) {
  await assembleVercel();
} else {
  console.log("\n✅ Local build complete.");
}
