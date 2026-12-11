import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User, UserPreference } from "@/models";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

const authSecret =
  process.env.AUTH_SECRET ||
  (process.env.NODE_ENV === "production"
    ? (() => {
        throw new Error("AUTH_SECRET must be configured in production.");
      })()
    : "orbitly-dev-fallback-secret-change-in-prod");

const providers = [
  Credentials({
    name: "Orbitly Account",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = credentialsSchema.safeParse(credentials);
      if (!parsed.success) return null;

      const db = await connectDB();
      if (!db) return null;

      const user = await User.findOne({
        email: parsed.data.email.toLowerCase().trim(),
      }).select("+passwordHash");

      if (!user || !user.passwordHash) return null;
      if (user.status === "suspended") return null;

      const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!isValid) return null;

      user.lastActiveAt = new Date();
      await user.save();

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        image: user.image || undefined,
        role: user.role,
      };
    },
  }),
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  logger: {
    error(error) {
      console.error("[Orbitly auth]", error.name, error.message);
    },
  },
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  secret: authSecret,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const db = await connectDB();
        if (!db) return false;
        let existing = await User.findOne({ email: user.email.toLowerCase() });
        if (!existing) {
          existing = await User.create({
            name: user.name || "Orbitly Explorer",
            email: user.email.toLowerCase(),
            image: user.image || "",
            provider: "google",
            emailVerified: new Date(),
            role: "user",
          });
          await UserPreference.create({ userId: existing._id });
        } else if (existing.status === "suspended") {
          return false;
        } else {
          existing.lastActiveAt = new Date();
          if (user.image && !existing.image) existing.image = user.image;
          await existing.save();
        }
        user.id = existing._id.toString();
        (user as { role?: string }).role = existing.role;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id || token.sub || "");
        session.user.role = String(token.role || "user");
      }
      return session;
    },
  },
});
