import { prisma } from "../db";
import { config } from "../config";
import { parse } from "cookie";
import type { Request, Response } from "express";

/** Create a DB-backed session row and return its id. */
export async function createSession(userId: string): Promise<string> {
  const expiresAt = new Date(Date.now() + config.sessionTtlDays * 86_400_000);
  const session = await prisma.session.create({ data: { userId, expiresAt } });
  return session.id;
}

function cookieAttributes(maxAgeSeconds: number): string {
  const secure = config.nodeEnv === "production";
  return `Max-Age=${maxAgeSeconds}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function setSessionCookie(res: Response, sessionId: string): void {
  res.setHeader(
    "Set-Cookie",
    `${config.cookieName}=${sessionId}; ${cookieAttributes(config.sessionTtlDays * 86_400)}`
  );
}

export function clearSessionCookie(res: Response): void {
  res.setHeader("Set-Cookie", `${config.cookieName}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`);
}

/** Look up the user behind a request's session cookie (or null). */
export async function userFromRequest(req: Request) {
  const raw = parse(req.headers.cookie || "")[config.cookieName];
  if (!raw) return null;
  try {
    const session = await prisma.session.findUnique({
      where: { id: raw },
      include: { user: true },
    });
    if (!session || session.expiresAt.getTime() < Date.now()) return null;
    return session.user;
  } catch {
    return null;
  }
}

export async function destroySession(req: Request): Promise<void> {
  const raw = parse(req.headers.cookie || "")[config.cookieName];
  if (!raw) return;
  try {
    await prisma.session.deleteMany({ where: { id: raw } });
  } catch {
    /* ignore */
  }
}
