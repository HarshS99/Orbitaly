import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IUser extends Document {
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

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    image: { type: String, default: "" },
    role: {
      type: String,
      enum: ["user", "support_agent", "content_manager", "admin"],
      default: "user",
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
      index: true,
    },
    emailVerified: { type: Date, default: null },
    verificationTokenHash: { type: String, select: false, default: null },
    verificationExpiresAt: { type: Date, select: false, default: null },
    resetTokenHash: { type: String, select: false, default: null },
    resetExpiresAt: { type: Date, select: false, default: null },
    provider: { type: String, enum: ["credentials", "google"], default: "credentials" },
    lastActiveAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
