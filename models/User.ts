import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IUser {
  name: string;
  email: string;
  passwordHash?: string;
  image?: string;
  role: "user" | "support_agent" | "content_manager" | "admin";
  status: "active" | "suspended";
  emailVerified?: Date | null;
  verificationTokenHash?: string | null;
  verificationExpiresAt?: Date | null;
  resetTokenHash?: string | null;
  resetExpiresAt?: Date | null;
  provider: "credentials" | "google";
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const User: JsonModel<IUser> = createJsonModel<IUser>("users", {
  image: "",
  role: "user",
  status: "active",
  provider: "credentials",
  lastActiveAt: new Date(),
});
