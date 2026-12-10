"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bell,
  Loader2,
  Newspaper,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { NEWS_CATEGORIES } from "@/config/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  newsArticles: number;
  aiRequests: number;
  totalTickets: number;
  openComplaints: number;
  resolvedTickets: number;
  supportConversations: number;
}

interface AdminTicket {
  _id: string;
  ticketNumber: string;
  subject: string;
  userName: string;
  userEmail: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  assignedAgentId?: string | null;
  assignedAgentName?: string | null;
  internalNotes?: Array<{ authorName: string; note: string; createdAt: string }>;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [systemHealth, setSystemHealth] = useState<Record<string, unknown> | null>(null);
  const [recentActivity, setRecentActivity] = useState<
    Array<{ _id: string; actorEmail: string; action: string; targetType: string; details: string; createdAt: string }>
  >([]);

  const [users, setUsers] = useState<
    Array<{ _id: string; name: string; email: string; role: string; status: string; provider: string }>
  >([]);
  const [userSearch, setUserSearch] = useState("");

  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [agents, setAgents] = useState<Array<{ _id: string; name: string; role: string }>>([]);
  const [ticketFilter, setTicketFilter] = useState("unresolved");
  const [ticketSearch, setTicketSearch] = useState("");
  const [activeTicket, setActiveTicket] = useState<AdminTicket | null>(null);
  const [agentReply, setAgentReply] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [supportConversations, setSupportConversations] = useState<
    Array<{ _id: string; status: string; language: string; lastMessageAt: string }>
  >([]);

  const [articles, setArticles] = useState<
    Array<{
      _id: string;
      headline: string;
      category: string;
      sourceName: string;
      moderationStatus: string;
      isBreaking: boolean;
      isTrending: boolean;
      views: number;
    }>
  >([]);
  const [categoryCounts, setCategoryCounts] = useState<Array<{ name: string; count: number }>>([]);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");
  const [broadcastStatus, setBroadcastStatus] = useState("");

  const [analytics, setAnalytics] = useState<{
    newsByCategory: Array<{ _id: string; articles: number; views: number }>;
    ticketsByStatus: Array<{ _id: string; count: number }>;
    aiUsage: { byProvider: Array<{ _id: string; count: number }>; totalTokens: number; totalReplies: number };
    engagement: { totalBirthCharts: number; totalReads: number };
  } | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/dashboard");
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    if (res.ok) {
      const d = await res.json();
      setOverview(d.overview);
      setSystemHealth(d.systemHealth);
      setRecentActivity(d.recentActivity || []);
    }
    setLoading(false);
  }, []);

  const loadTickets = useCallback(async () => {
    const [tkRes, convRes] = await Promise.all([
      fetch(
        `/api/admin/tickets?status=${encodeURIComponent(ticketFilter)}&q=${encodeURIComponent(
          ticketSearch
        )}`
      ),
      fetch("/api/admin/tickets?view=conversations"),
    ]);
    if (tkRes.ok) {
      const d = await tkRes.json();
      setTickets(d.tickets || []);
      setAgents(d.agents || []);
    }
    if (convRes.ok) {
      const c = await convRes.json();
      setSupportConversations(c.conversations || []);
    }
  }, [ticketFilter, ticketSearch]);

  const loadUsers = useCallback(async () => {
    const res = await fetch(`/api/admin/users?q=${encodeURIComponent(userSearch)}`);
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
    }
  }, [userSearch]);

  const loadNewsAndAnalytics = useCallback(async (sync = false) => {
    const [newsRes, anRes] = await Promise.all([
      fetch(`/api/admin/news${sync ? "?sync=true" : ""}`),
      fetch("/api/admin/analytics"),
    ]);
    if (newsRes.ok) {
      const n = await newsRes.json();
      setArticles(n.articles || []);
      setCategoryCounts(n.categories || []);
    }
    if (anRes.ok) {
      const a = await anRes.json();
      setAnalytics(a);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      void loadOverview();
      void loadTickets();
      void loadUsers();
      void loadNewsAndAnalytics();
    } else if (status === "unauthenticated") {
      setForbidden(true);
      setLoading(false);
    }
  }, [status, loadOverview, loadTickets, loadUsers, loadNewsAndAnalytics]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F766E]" />
      </div>
    );
  }

  if (forbidden || !session?.user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-[#D6A84B]" />
          <h1 className="text-2xl font-bold">Staff & Admin Access Required</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This dashboard enforces server-side role checks for Admin, Support Agent, and Content Manager roles.
          </p>
          <Link href="/" className="mt-5 inline-block">
            <Button variant="teal">Return Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const updateUser = async (userId: string, patch: { role?: string; status?: string }) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    if (res.ok) await loadUsers();
  };

  const updateTicket = async (
    ticketId: string,
    patch: {
      status?: string;
      priority?: string;
      assignedAgentId?: string | null;
      replyMessage?: string;
      internalNote?: string;
    }
  ) => {
    const res = await fetch("/api/admin/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, ...patch }),
    });
    if (res.ok) {
      const data = await res.json();
      setActiveTicket(data.ticket);
      setAgentReply("");
      setInternalNote("");
      await Promise.all([loadTickets(), loadOverview()]);
    }
  };

  const moderateArticle = async (
    articleId: string,
    patch: { moderationStatus?: string; isBreaking?: boolean; isTrending?: boolean; category?: string }
  ) => {
    const res = await fetch("/api/admin/news", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "moderate", articleId, ...patch }),
    });
    if (res.ok) await loadNewsAndAnalytics();
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setBroadcastStatus("");
    const res = await fetch("/api/admin/news", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "broadcast_notification",
        notificationTitle: broadcastTitle,
        notificationMessage: broadcastMsg,
        notificationType: "breaking_news",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setBroadcastStatus(`Notification delivered to ${d.sentCount} active user(s).`);
      setBroadcastTitle("");
      setBroadcastMsg("");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <Badge variant="gold" className="mb-1.5 capitalize">
            Role: {session.user.role.replace("_", " ")}
          </Badge>
          <h1 className="font-serif text-3xl">Orbitly Operations & Admin Console</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void loadOverview();
            void loadTickets();
            void loadUsers();
            void loadNewsAndAnalytics();
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Refresh All
        </Button>
      </div>

      {/* Overview KPIs */}
      {overview && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Users", value: overview.totalUsers, sub: `${overview.activeUsers} active (7d)` },
            { label: "News Articles", value: overview.newsArticles, sub: "Persisted in JSON storage" },
            { label: "Support Tickets", value: overview.totalTickets, sub: `${overview.openComplaints} open • ${overview.resolvedTickets} resolved` },
            { label: "AI Assistant Replies", value: overview.aiRequests, sub: `${overview.supportConversations} support chats` },
          ].map((kpi) => (
            <Card key={kpi.label} className="p-4">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">{kpi.label}</p>
              <p className="mt-1 text-2xl font-bold text-[#102A43] dark:text-[#F5F7F4]">
                {kpi.value}
              </p>
              <p className="mt-0.5 text-xs text-[#0F766E] dark:text-[#5eead4]">{kpi.sub}</p>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="tickets">
        <TabsList>
          <TabsTrigger value="tickets">
            <Ticket className="mr-1.5 h-3.5 w-3.5" />
            Support & Escalations
          </TabsTrigger>
          <TabsTrigger value="news">
            <Newspaper className="mr-1.5 h-3.5 w-3.5" />
            News & Notifications
          </TabsTrigger>
          <TabsTrigger value="users">
            <Users className="mr-1.5 h-3.5 w-3.5" />
            Users & Roles
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="mr-1.5 h-3.5 w-3.5" />
            Analytics & AI Usage
          </TabsTrigger>
          <TabsTrigger value="system">
            <Activity className="mr-1.5 h-3.5 w-3.5" />
            System Health & Audit
          </TabsTrigger>
        </TabsList>

        {/* SUPPORT TICKETS + CONVERSATIONS */}
        <TabsContent value="tickets" className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search ticket ID, email, subject..."
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select
              value={ticketFilter}
              onChange={(e) => setTicketFilter(e.target.value)}
              className="w-48"
            >
              <option value="unresolved">Unresolved Queue</option>
              <option value="All">All Tickets</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Waiting for Customer">Waiting for Customer</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Incoming Tickets ({tickets.length})</CardTitle>
              </CardHeader>
              <CardContent className="max-h-[520px] space-y-2.5 overflow-y-auto">
                {tickets.map((tk) => (
                  <button
                    key={tk._id}
                    type="button"
                    onClick={() => setActiveTicket(tk)}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                      activeTicket?._id === tk._id
                        ? "border-[#0F766E] bg-[#0F766E]/5"
                        : "border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0F766E]">{tk.ticketNumber}</span>
                      <div className="flex gap-1">
                        <Badge variant="gold">{tk.priority}</Badge>
                        <Badge variant="neutral">{tk.status}</Badge>
                      </div>
                    </div>
                    <p className="mt-1 text-sm font-semibold">{tk.subject}</p>
                    <p className="mt-0.5 text-[var(--text-secondary)]">
                      {tk.userName} ({tk.userEmail})
                    </p>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              {activeTicket ? (
                <CardContent className="space-y-4 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <h3 className="text-base font-bold">
                        {activeTicket.ticketNumber} — {activeTicket.subject}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {activeTicket.userName} ({activeTicket.userEmail}) • {activeTicket.category}
                      </p>
                    </div>
                  </div>

                  <p className="rounded-xl bg-[var(--bg-page)] p-3 text-xs leading-relaxed">
                    {activeTicket.description}
                  </p>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Status</label>
                      <Select
                        value={activeTicket.status}
                        onChange={(e) =>
                          void updateTicket(activeTicket._id, { status: e.target.value })
                        }
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Waiting for Customer">Waiting for Customer</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Priority</label>
                      <Select
                        value={activeTicket.priority}
                        onChange={(e) =>
                          void updateTicket(activeTicket._id, { priority: e.target.value })
                        }
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Assign Agent</label>
                      <Select
                        value={activeTicket.assignedAgentId || ""}
                        onChange={(e) =>
                          void updateTicket(activeTicket._id, {
                            assignedAgentId: e.target.value || null,
                          })
                        }
                      >
                        <option value="">Unassigned</option>
                        {agents.map((ag) => (
                          <option key={ag._id} value={ag._id}>
                            {ag.name} ({ag.role})
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold">Human Agent Reply (Visible to Customer)</label>
                    <Textarea
                      rows={3}
                      value={agentReply}
                      onChange={(e) => setAgentReply(e.target.value)}
                      placeholder="Write a helpful response..."
                    />
                    <Button
                      variant="teal"
                      size="sm"
                      disabled={!agentReply.trim()}
                      onClick={() =>
                        void updateTicket(activeTicket._id, { replyMessage: agentReply })
                      }
                    >
                      Send Customer Reply
                    </Button>
                  </div>

                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <label className="block text-xs font-semibold">Internal Staff Note (Private)</label>
                    <div className="flex gap-2">
                      <Input
                        value={internalNote}
                        onChange={(e) => setInternalNote(e.target.value)}
                        placeholder="Add internal triage note..."
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!internalNote.trim()}
                        onClick={() =>
                          void updateTicket(activeTicket._id, { internalNote })
                        }
                      >
                        Add Note
                      </Button>
                    </div>
                    {activeTicket.internalNotes && activeTicket.internalNotes.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        {activeTicket.internalNotes.map((n, i) => (
                          <div key={i} className="rounded-lg bg-[#D6A84B]/12 p-2 text-xs">
                            <strong>{n.authorName}:</strong> {n.note}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              ) : (
                <CardContent className="flex min-h-[360px] items-center justify-center text-sm text-[var(--text-secondary)]">
                  Select a support ticket to assign, reply, or add internal notes.
                </CardContent>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Recent Support Chat Sessions ({supportConversations.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-3">
              {supportConversations.slice(0, 6).map((c) => (
                <div key={c._id} className="rounded-xl bg-[var(--bg-page)] p-3 text-xs">
                  <div className="flex justify-between">
                    <Badge variant="teal">{c.status}</Badge>
                    <span className="uppercase text-[var(--text-secondary)]">{c.language}</span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
                    ID: {c._id}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* NEWS & NOTIFICATIONS */}
        <TabsContent value="news" className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bell className="h-4 w-4 text-[#D6A84B]" />
                  Broadcast Notification
                </CardTitle>
                <CardDescription>
                  Send a breaking news or system alert to active users.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={sendBroadcast} className="space-y-3">
                  <Input
                    required
                    placeholder="Alert title"
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                  />
                  <Textarea
                    required
                    rows={3}
                    placeholder="Alert message"
                    value={broadcastMsg}
                    onChange={(e) => setBroadcastMsg(e.target.value)}
                  />
                  {broadcastStatus && (
                    <p className="text-xs font-medium text-[#0F766E]">{broadcastStatus}</p>
                  )}
                  <Button type="submit" variant="teal" size="sm">
                    Send Notification Broadcast
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Category Inventory</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadNewsAndAnalytics(true)}
                >
                  Force RSS Sync
                </Button>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {categoryCounts.map((c) => (
                  <Badge key={c.name} variant="neutral">
                    {c.name}: {c.count}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Content Moderation Queue ({articles.length})</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[460px] space-y-2.5 overflow-y-auto">
              {articles.map((art) => (
                <div
                  key={art._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-semibold text-sm">{art.headline}</p>
                    <p className="text-[var(--text-secondary)]">
                      {art.sourceName} • {art.views} views
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={art.category}
                      onChange={(e) =>
                        void moderateArticle(art._id, { category: e.target.value })
                      }
                      className="h-8 w-32 text-xs"
                    >
                      {NEWS_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={art.moderationStatus}
                      onChange={(e) =>
                        void moderateArticle(art._id, { moderationStatus: e.target.value })
                      }
                      className="h-8 w-28 text-xs"
                    >
                      <option value="approved">Approved</option>
                      <option value="flagged">Flagged</option>
                      <option value="hidden">Hidden</option>
                    </Select>
                    <Button
                      variant={art.isBreaking ? "gold" : "outline"}
                      size="sm"
                      onClick={() =>
                        void moderateArticle(art._id, { isBreaking: !art.isBreaking })
                      }
                    >
                      Breaking
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* USERS & ROLES */}
        <TabsContent value="users">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">User & Role Management</CardTitle>
              <Input
                placeholder="Search name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="max-w-xs"
              />
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 pr-3">User</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id} className="border-b border-[var(--border-subtle)]/60">
                      <td className="py-2.5 pr-3 font-semibold">{u.name}</td>
                      <td className="py-2.5 pr-3">{u.email}</td>
                      <td className="py-2.5 pr-3">
                        <Select
                          value={u.role}
                          onChange={(e) => void updateUser(u._id, { role: e.target.value })}
                          className="h-8 w-40 text-xs"
                        >
                          <option value="user">User</option>
                          <option value="support_agent">Support Agent</option>
                          <option value="content_manager">Content Manager</option>
                          <option value="admin">Admin</option>
                        </Select>
                      </td>
                      <td className="py-2.5">
                        <Select
                          value={u.status}
                          onChange={(e) => void updateUser(u._id, { status: e.target.value })}
                          className="h-8 w-28 text-xs"
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ANALYTICS & AI USAGE */}
        <TabsContent value="analytics">
          {analytics && (
            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">AI Usage Monitoring</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex justify-between rounded-xl bg-[var(--bg-page)] p-3">
                    <span>Total AI Replies</span>
                    <strong>{analytics.aiUsage.totalReplies}</strong>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[var(--bg-page)] p-3">
                    <span>Estimated Tokens Consumed</span>
                    <strong>{analytics.aiUsage.totalTokens}</strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {analytics.aiUsage.byProvider.map((p) => (
                      <Badge key={p._id} variant="teal">
                        {p._id}: {p.count} chats
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Platform Engagement</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex justify-between rounded-xl bg-[var(--bg-page)] p-3">
                    <span>Saved Kundli Birth Profiles</span>
                    <strong>{analytics.engagement.totalBirthCharts}</strong>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[var(--bg-page)] p-3">
                    <span>Total Article Read Events</span>
                    <strong>{analytics.engagement.totalReads}</strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {analytics.ticketsByStatus.map((t) => (
                      <Badge key={t._id} variant="gold">
                        {t._id}: {t.count}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">News Views by Category</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 sm:grid-cols-5">
                  {analytics.newsByCategory.map((cat) => (
                    <div key={cat._id} className="rounded-xl bg-[var(--bg-page)] p-3 text-xs">
                      <p className="font-bold">{cat._id}</p>
                      <p className="text-[var(--text-secondary)]">
                        {cat.articles} articles • {cat.views} views
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* SYSTEM HEALTH & AUDIT */}
        <TabsContent value="system" className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">System Configuration & Health</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {systemHealth &&
                Object.entries(systemHealth).map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-page)] p-3"
                  >
                    <span className="font-semibold">{k}</span>
                    <span className="text-[var(--text-secondary)]">
                      {typeof v === "object" ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Admin Audit Log</CardTitle>
            </CardHeader>
            <CardContent className="max-h-96 space-y-2 overflow-y-auto text-xs">
              {recentActivity.length === 0 ? (
                <p className="text-[var(--text-secondary)]">No audit events recorded yet.</p>
              ) : (
                recentActivity.map((act) => (
                  <div key={act._id} className="rounded-xl bg-[var(--bg-page)] p-3">
                    <p className="font-semibold">
                      {act.action} ({act.targetType})
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      {act.actorEmail} — {act.details}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
