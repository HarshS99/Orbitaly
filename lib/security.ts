import { NextResponse } from "next/server";
import crypto from "crypto";
export { sanitizeText } from "@/lib/utils";

export type UserRole = "user" | "support_agent" | "content_manager" | "admin";

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  user: 1,
  content_manager: 2,
  support_agent: 2,
  admin: 4,
};

export function hasRole(userRole: string | undefined, allowed: UserRole[]): boolean {
  if (!userRole) return false;
  if (userRole === "admin") return true;
  return allowed.includes(userRole as UserRole);
}

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

export function generateToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function validateAttachmentDataUrl(dataUrl: string): {
  valid: boolean;
  reason?: string;
  sizeBytes?: number;
} {
  if (!dataUrl) return { valid: true };
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      valid: false,
      reason: "Only PNG, JPEG, or WebP images are permitted.",
    };
  }
  const base64Length = match[2].length;
  const sizeBytes = Math.floor((base64Length * 3) / 4);
  if (sizeBytes > 2 * 1024 * 1024) {
    return {
      valid: false,
      reason: "Attachment exceeds maximum size of 2 MB.",
    };
  }
  return { valid: true, sizeBytes };
}

export function logSafe(scope: string, message: string, meta?: Record<string, unknown>) {
  const safeMeta = meta
    ? Object.fromEntries(
        Object.entries(meta).filter(
          ([k]) =>
            !["password", "passwordHash", "token", "secret", "apiKey", "authorization"].includes(
              k.toLowerCase()
            )
        )
      )
    : undefined;
  console.info(`[Orbitly:${scope}] ${message}`, safeMeta ?? "");
}
