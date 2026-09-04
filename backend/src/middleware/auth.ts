import type { NextFunction, Request, Response } from "express";
import { userFromRequest } from "../lib/sessions";

/** Optionally resolve req.user from the session cookie. Never blocks. */
export async function attachUser(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await userFromRequest(req);
    req.user = user
      ? {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          authProvider: user.authProvider,
        }
      : null;
  } catch {
    req.user = null;
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "You need to be signed in for that." });
    return;
  }
  next();
}
