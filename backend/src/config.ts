import dotenv from "dotenv";
import path from "path";

// Load order: backend/.env (default), then repo-root/.env, then two levels up.
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

export const config = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  nodeEnv: process.env.NODE_ENV || "development",

  sessionSecret: process.env.SESSION_SECRET || "amble-dev-insecure-secret-change-me",
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS || 30),
  cookieName: "amble_session",

  // --- LLM ---
  llmProvider: (process.env.LLM_PROVIDER || "auto").toLowerCase(),
  openaiApiKey: process.env.OPENAI_API_KEY || process.env.LLM_API_KEY || "",
  llmModel: process.env.LLM_MODEL || "gpt-4o-mini",
  llmBaseUrl: (process.env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      "http://localhost:4000/api/auth/google/callback",
  },
} as const;

export const googleConfigured = Boolean(
  config.google.clientId && config.google.clientSecret
);
