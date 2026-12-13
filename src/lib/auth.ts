import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET_RAW = process.env.JWT_SECRET || "byfabia-fallback-secret-key-change-in-production";
const secretKey = new TextEncoder().encode(JWT_SECRET_RAW);

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "pd.hsantos24@gmail.com").toLowerCase().trim();

export interface SessionPayload {
  email: string;
  role: "admin" | "customer";
  name?: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return {
      email: String(payload.email || ""),
      role: payload.role === "admin" ? "admin" : "customer",
      name: payload.name ? String(payload.name) : undefined,
    };
  } catch {
    return null;
  }
}

export function isAdminEmail(email: string): boolean {
  return email.toLowerCase().trim() === ADMIN_EMAIL;
}
