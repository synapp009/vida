import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { config } from "./config";
import { attachUser } from "./middleware/auth";
import authRouter from "./routes/auth";
import tripsRouter from "./routes/trips";
import planRouter from "./routes/plan";
import expertRouter from "./routes/expert";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "amble-api", time: new Date().toISOString() });
  });

  app.use(attachUser);
  app.use("/api/auth", authRouter);
  app.use("/api/trips", tripsRouter);
  app.use("/api", planRouter); // /api/plan, /api/refine
  app.use("/api/expert", expertRouter);

  // JSON 404 for unknown API routes.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  // In production the built frontend is served from ../frontend/dist. On Vercel
  // the bundle also carries a copy next to the compiled server, so probe a few
  // candidate locations and serve whichever one contains an index.html.
  const distCandidates = [
    path.resolve(__dirname, "../../frontend/dist"), // local: backend/dist → repo/frontend/dist
    path.resolve(__dirname, "../frontend/dist"), // vercel fn: server/ → fn/frontend/dist
    path.resolve(process.cwd(), "frontend/dist"),
  ];
  const distDir = distCandidates.find((d) => fs.existsSync(path.join(d, "index.html")));
  if (distDir) {
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) return next();
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  // Central error handler.
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || 500;
    if (status >= 500) console.error("[error]", err);
    res.status(status).json({ error: err.message || "Internal server error." });
  });

  return app;
}
