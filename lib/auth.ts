import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "bs_admin_session";
export const ARTIST_COOKIE = "bs_artist_session";

const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam

export interface AdminSessionUser {
  sub: string;
  email: string;
  name: string;
  role: "owner" | "admin";
}

export interface ArtistSessionUser {
  sub: string;
  email: string;
  name: string;
  artistId: string;
}

interface SessionPayload {
  role: "owner" | "admin" | "artist";
  sub: string;
  email: string;
  name: string;
  artistId?: string;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.MIDTRANS_SERVER_KEY;
  if (!secret || secret.includes("your-server-key")) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET belum dikonfigurasi.");
    }
    return "beauty-studio-local-dev-secret";
  }
  return secret;
}

function signPayload(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expected = createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function setAdminCookie(user: AdminSessionUser): Promise<void> {
  const jar = await cookies();
  const token = signPayload({
    role: user.role,
    sub: user.sub,
    email: user.email,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  jar.set(ADMIN_COOKIE, token, cookieOptions());
}

export async function clearAdminCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  const jar = await cookies();
  const payload = verifyToken(jar.get(ADMIN_COOKIE)?.value);
  if (!payload || (payload.role !== "admin" && payload.role !== "owner")) {
    return null;
  }
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function setArtistCookie(user: ArtistSessionUser): Promise<void> {
  const jar = await cookies();
  const token = signPayload({
    role: "artist",
    sub: user.sub,
    email: user.email,
    name: user.name,
    artistId: user.artistId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  jar.set(ARTIST_COOKIE, token, cookieOptions());
}

export async function clearArtistCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(ARTIST_COOKIE);
}

export async function getArtistSession(): Promise<ArtistSessionUser | null> {
  const jar = await cookies();
  const payload = verifyToken(jar.get(ARTIST_COOKIE)?.value);
  if (!payload || payload.role !== "artist" || !payload.artistId) {
    return null;
  }
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
    artistId: payload.artistId,
  };
}

export async function getAuthenticatedArtistId(): Promise<string | null> {
  const session = await getArtistSession();
  return session?.artistId ?? null;
}
