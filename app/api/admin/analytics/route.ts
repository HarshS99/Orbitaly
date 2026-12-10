import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { jsonError } from "@/lib/security";
import {
  NewsArticle,
  SupportTicket,
  ChatMessage,
  ChatConversation,
  BirthProfile,
  ReadingHistory,
} from "@/models";

export async function GET() {
  const actor = await requireRole(["admin", "content_manager", "support_agent"]);
  if (!actor) return jsonError("Staff privileges required", 403);

  const db = await connectDB();
  if (!db) return jsonError("Database unavailable", 503);

  const [
    newsByCategory,
    ticketsByStatus,
    ticketsByPriority,
    aiByProvider,
    aiTokenAgg,
    totalBirthCharts,
    totalReads,
  ] = await Promise.all([
    NewsArticle.aggregate([
      {
        $group: {
          _id: "$category",
          articles: { $sum: 1 },
          views: { $sum: "$views" },
        },
      },
      { $sort: { views: -1 } },
    ]),
    SupportTicket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    SupportTicket.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
    ChatConversation.aggregate([{ $group: { _id: "$provider", count: { $sum: 1 } } }]),
    ChatMessage.aggregate([
      { $match: { role: "assistant" } },
      { $group: { _id: null, totalTokens: { $sum: "$tokensUsed" }, totalReplies: { $sum: 1 } } },
    ]),
    BirthProfile.countDocuments(),
    ReadingHistory.countDocuments(),
  ]);

  return NextResponse.json({
    newsByCategory,
    ticketsByStatus,
    ticketsByPriority,
    aiUsage: {
      byProvider: aiByProvider,
      totalTokens: aiTokenAgg[0]?.totalTokens ?? 0,
      totalReplies: aiTokenAgg[0]?.totalReplies ?? 0,
    },
    engagement: {
      totalBirthCharts,
      totalReads,
    },
  });
}
