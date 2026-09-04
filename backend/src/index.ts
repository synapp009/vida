import { createApp } from "./app";
import { config, googleConfigured } from "./config";
import { resolveProvider } from "./lib/llm";

const app = createApp();
const port = config.port;

app.listen(port, () => {
  const provider = resolveProvider();
  const providerNote =
    provider.id === "mock"
      ? "NO API key found — using the built-in mock planner (set OPENAI_API_KEY or LLM_API_KEY for live AI)."
      : `connected via ${config.llmModel} (${config.llmBaseUrl}).`;
  console.log("─────────────────────────────────────────────");
  console.log(`  Amble API listening on http://localhost:${port}`);
  console.log(`  LLM provider : ${provider.id} — ${providerNote}`);
  console.log(`  Google OAuth : ${googleConfigured ? "configured" : "not configured (stub)"}`);
  console.log(`  Frontend     : ${config.clientOrigin} (dev) / static build served when present`);
  console.log("─────────────────────────────────────────────");
});
