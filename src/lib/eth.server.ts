import { createHmac, timingSafeEqual } from "crypto";
import { ssoPayload } from "./eth";

export function sign(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}
export function signatureMatches(secret: string, data: string, given: string): boolean {
  const a = Buffer.from(sign(secret, data));
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function buildSsoUrl(base: string, secret: string, p: { email: string; ref: string; studentId: string; ts: number }): string {
  const url = new URL("/auth/qcsso/launch.php", base);
  url.searchParams.set("email", p.email.toLowerCase());
  url.searchParams.set("ref", p.ref);
  url.searchParams.set("sid", p.studentId);
  url.searchParams.set("ts", String(p.ts));
  url.searchParams.set("sig", sign(secret, ssoPayload(p)));
  return url.toString();
}
