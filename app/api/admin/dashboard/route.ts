import { NextResponse } from "next/server";
import { connectDB, getDatabaseStatus } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import { getConfiguredLLMProvider } from "@/services/llm";
import { isCloudinaryConfigured } from "@/services/cloudinary";
import {
  User,
  NewsArticle,
  ChatMessage,
  SupportTicket,
  SupportConversation,
  AdminActivity,
} from "@/models";

export async function GET() {
  const actor = await requireRole(["admin", "support_agent", "content_manager"]);
  if (!actor) return jsonError("Admin or staff privileges required", 403);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activeUsers,
    newsArticles,
    aiRequests,
    totalTickets,
    openTickets,
    resolvedTickets,
    supportConversations,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ lastActiveAt: { $gte: sevenDaysAgo }, status: "active" }),
    NewsArticle.countDocuments(),
    ChatMessage.countDocuments({ role: "assistant" }),
    SupportTicket.countDocuments(),
    SupportTicket.countDocuments({
      status: { $in: ["Open", "In Progress", "Waiting for Customer"] },
    }),
    SupportTicket.countDocuments({ status: { $in: ["Resolved", "Closed"] } }),
    SupportConversation.countDocuments(),
    AdminActivity.find().sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  return NextResponse.json({
    overview: {
      totalUsers,
      activeUsers,
      newsArticles,
      aiRequests,
      totalTickets,
      openComplaints: openTickets,
      resolvedTickets,
      supportConversations,
    },
    systemHealth: {
      database: getDatabaseStatus(),
      aiProvider: getConfiguredLLMProvider(),
      cloudinaryConfigured: isCloudinaryConfigured(),
      googleOAuthConfigured: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ),
      humanSupportOnline: process.env.SUPPORT_AGENT_ONLINE === "true",
      astroEngine: process.env.ASTRO_ENGINE || "astronomy-engine",
    },
    recentActivity,
  });
}
