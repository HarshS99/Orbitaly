import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { connectDB } from "../lib/db";
import {
  User,
  UserPreference,
  NewsArticle,
  SupportTicket,
  SupportMessage,
  Notification,
} from "../models";
import { DEMO_FALLBACK_ARTICLES } from "../services/news-provider";

function loadEnvLocal() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, "utf8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

async function seed() {
  loadEnvLocal();
  if (!process.env.MONGODB_URI) {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/orbitaly";
  }

  const db = await connectDB();
  if (!db) {
    console.error("Failed to connect to MongoDB.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash("Orbitly@2026!", 12);

  const seedUsers = [
    {
      name: "Orbitly Admin",
      email: "admin@orbitly.app",
      role: "admin",
    },
    {
      name: "Maya Support",
      email: "support@orbitly.app",
      role: "support_agent",
    },
    {
      name: "Kabir Editor",
      email: "editor@orbitly.app",
      role: "content_manager",
    },
    {
      name: "Aarav Explorer",
      email: "user@orbitly.app",
      role: "user",
    },
  ] as const;

  const createdUsers: Record<string, string> = {};
  for (const u of seedUsers) {
    const doc = await User.findOneAndUpdate(
      { email: u.email },
      {
        $setOnInsert: {
          name: u.name,
          email: u.email,
          passwordHash,
          role: u.role,
          status: "active",
          emailVerified: new Date(),
          provider: "credentials",
        },
      },
      { upsert: true, new: true }
    );
    createdUsers[u.email] = doc._id.toString();

    await UserPreference.findOneAndUpdate(
      { userId: doc._id },
      {
        $setOnInsert: {
          userId: doc._id,
          language: "en",
          theme: "light",
          interests: ["India", "Technology", "Science"],
          zodiacSign: "aries",
        },
      },
      { upsert: true }
    );
  }

  for (const article of DEMO_FALLBACK_ARTICLES) {
    await NewsArticle.findOneAndUpdate(
      { externalId: article.externalId },
      {
        $setOnInsert: {
          ...article,
          publishedAt: new Date(article.publishedAt),
          moderationStatus: "approved",
        },
      },
      { upsert: true }
    );
  }

  const existingTicket = await SupportTicket.findOne({ ticketNumber: "ORB-100001" });
  if (!existingTicket && createdUsers["user@orbitly.app"]) {
    const tk = await SupportTicket.create({
      ticketNumber: "ORB-100001",
      userId: createdUsers["user@orbitly.app"],
      userEmail: "user@orbitly.app",
      userName: "Aarav Explorer",
      subject: "Sample Ticket: Birthplace timezone verification for Pune",
      category: "Astrology & Kundli",
      description:
        "Testing how Orbitly displays Asia/Kolkata (+330m) timezone offset for saved Kundli charts.",
      priority: "Low",
      status: "Open",
    });

    await SupportMessage.create({
      ticketId: tk._id,
      senderType: "user",
      senderName: "Aarav Explorer",
      senderId: createdUsers["user@orbitly.app"],
      content: tk.description,
    });

    await Notification.create({
      userId: createdUsers["user@orbitly.app"],
      type: "support_ticket",
      title: "Welcome & Sample Ticket ORB-100001",
      message: "Your sample support ticket is active in the support queue.",
      link: "/support?tab=my-tickets",
    });
  }

  console.log("Orbitly seed completed successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
