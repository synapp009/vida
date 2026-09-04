import "express";

declare global {
  namespace Express {
    interface Request {
      /** Resolved from the session cookie by `attachUser`. Null when anonymous. */
      user?: {
        id: string;
        email: string;
        name: string | null;
        image: string | null;
        authProvider: string;
      } | null;
    }
  }
}

export {};
