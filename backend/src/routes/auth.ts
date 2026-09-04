import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db";
import { config, googleConfigured } from "../config";
import { asyncHandler, HttpError } from "../lib/http";
import {
  createSession,
  setSessionCookie,
  clearSessionCookie,
  destroySession,
} from "../lib/sessions";

const router = Router();

function publicUser(u: {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  authProvider: string;
}) {
  return { id: u.id, email: u.email, name: u.name, image: u.image, authProvider: u.authProvider };
}

const credentialsSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(6).max(200),
  name: z.string().min(1).max(80).optional(),
});

async function sessionFor(res: Parameters<typeof setSessionCookie>[0], userId: string) {
  const sid = await createSession(userId);
  setSessionCookie(res, sid);
}

router.get("/me", asyncHandler(async (req, res) => {
  res.json({ user: req.user ?? null });
}));

router.get("/providers", (_req, res) => {
  res.json({
    google: { configured: googleConfigured },
    email: { configured: true },
  });
});

router.post("/register", asyncHandler(async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Check your email and use a password of at least 6 characters.");
  }
  const { email, password, name } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) throw new HttpError(409, "An account with that email already exists.");

  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash: hash,
      name: (name || email.split("@")[0]).slice(0, 80),
      authProvider: "email",
    },
  });
  await sessionFor(res, user.id);
  res.status(201).json({ user: publicUser(user) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const parsed = z
    .object({ email: z.string().email(), password: z.string().min(1) })
    .safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid email or password.");

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.passwordHash) {
    throw new HttpError(401, "Invalid email or password.");
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid email or password.");

  await sessionFor(res, user.id);
  res.json({ user: publicUser(user) });
}));

router.post("/logout", asyncHandler(async (req, res) => {
  await destroySession(req);
  clearSessionCookie(res);
  res.json({ ok: true });
}));

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
});

router.put("/profile", asyncHandler(async (req, res) => {
  if (!req.user) throw new HttpError(401, "Not signed in.");
  const parsed = profileSchema.safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Invalid profile data.");
  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}) },
  });
  res.json({ user: publicUser(user) });
}));

// --- Google OAuth (stub until GOOGLE_CLIENT_ID/SECRET are configured) ---

router.get("/google", (_req, res) => {
  if (!googleConfigured) {
    res.status(501).json({ error: "Google sign-in is not configured on this deployment." });
    return;
  }
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

router.get("/google/callback", asyncHandler(async (req, res) => {
  const code = typeof req.query.code === "string" ? req.query.code : null;
  if (!googleConfigured || !code) {
    res.redirect(`${config.clientOrigin}/auth?error=google`);
    return;
  }
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.google.clientId,
        client_secret: config.google.clientSecret,
        redirect_uri: config.google.redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });
    const tokens = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokens.access_token) throw new Error("token exchange failed");

    const infoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const info = (await infoRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
      id?: string;
    };
    if (!info.email) throw new Error("no email from google");

    const email = info.email.toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: info.name || email.split("@")[0],
          image: info.picture || null,
          authProvider: "google",
        },
      });
    } else if (user.authProvider !== "google") {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { authProvider: "google", image: info.picture || user.image },
      });
    }
    await sessionFor(res, user.id);
    res.redirect(`${config.clientOrigin}/dashboard`);
  } catch {
    res.redirect(`${config.clientOrigin}/auth?error=google`);
  }
}));

export default router;
