import { createHmac, randomBytes } from "node:crypto";
import type { Db } from "./db";
import { Problem } from "./http";
import { isPasswordHash, verifyPassword } from "./password";

export const SESSION_MS = 12 * 60 * 60 * 1000;

const isProduction = () => process.env.NODE_ENV === "production";
/** The __Host- prefix makes browsers insist on Secure, Path=/ and this exact host. */
const cookieName = () => (isProduction() ? "__Host-staff" : "staff");

interface Settings {
  passwordHash: string;
  secret: string;
}

function settings(): Settings | null {
  const passwordHash = process.env.STAFF_PASSWORD_HASH ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  return isPasswordHash(passwordHash) && secret.length >= 32 ? { passwordHash, secret } : null;
}

/** Keyed with the secret and the password hash, so changing either one signs everyone out. */
const sessionHash = (token: string, s: Settings) =>
  createHmac("sha256", `${s.secret}\n${s.passwordHash}`).update(token).digest("base64url");

const cookie = (value: string, maxAge: number) =>
  `${cookieName()}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isProduction() ? "; Secure" : ""}`;

export const clearedCookie = () => cookie("", 0);

function readToken(request: Request): string | null {
  for (const part of request.headers.get("cookie")?.split(";") ?? []) {
    const [name, value] = part.trim().split("=", 2);
    if (name === cookieName() && value && /^[\w-]{43}$/.test(value)) return value;
  }
  return null;
}

// Each check uses about 32 MB, so a burst of logins must not run all at once.
let checking = 0;
const MAX_CHECKS = 4;

/** Returns the Set-Cookie value for a new session. */
export async function logIn(db: Db, request: Request, password: string, now = Date.now()): Promise<string> {
  const s = settings();
  if (!s) {
    console.error(
      "[staff] Login refused: set STAFF_PASSWORD_HASH and SESSION_SECRET (32 characters or more). See .env.example.",
    );
    throw new Problem(401, "UNAUTHORIZED", "Staff sign-in isn't set up yet.");
  }
  if (checking >= MAX_CHECKS) {
    throw new Problem(429, "RATE_LIMITED", "Please wait a moment and try again.", undefined, { "Retry-After": "2" });
  }
  checking++;
  let correct: boolean;
  try {
    correct = await verifyPassword(password, s.passwordHash);
  } finally {
    checking--;
  }
  if (!correct) throw new Problem(401, "UNAUTHORIZED", "That password isn't right.");

  logOut(db, request);
  const token = randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM staff_sessions WHERE expires_at <= ?").run(now);
  db.prepare("INSERT INTO staff_sessions (token_hash, expires_at) VALUES (?, ?)").run(sessionHash(token, s), now + SESSION_MS);
  return cookie(token, SESSION_MS / 1000);
}

export function logOut(db: Db, request: Request): void {
  const s = settings();
  const token = readToken(request);
  if (s && token) db.prepare("DELETE FROM staff_sessions WHERE token_hash = ?").run(sessionHash(token, s));
}

export function requireStaff(db: Db, request: Request, now = Date.now()): void {
  const s = settings();
  const token = readToken(request);
  const valid =
    s &&
    token &&
    db.prepare("SELECT 1 FROM staff_sessions WHERE token_hash = ? AND expires_at > ?").get(sessionHash(token, s), now);
  if (!valid) throw new Problem(401, "UNAUTHORIZED", "Please sign in.");
}
