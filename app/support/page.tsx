"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  Headset,
  HelpCircle,
  Loader2,
  Paperclip,
  RotateCcw,
  Send,
  TicketPlus,
} from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { FaqEntry } from "@/services/support/faq";

interface SupportTicketItem {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  description: string;
  priority: string;
  status: string;
  assignedAgentName?: string;
  createdAt: string;
  updatedAt: string;
}

interface TicketMsg {
  _id: string;
  senderType: string;
  senderName: string;
  content: string;
  attachmentUrl?: string;
  createdAt: string;
}

function SupportContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const [tab, setTab] = useState(searchParams.get("tab") || "chat");
  const [humanOnline, setHumanOnline] = useState(false);
  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [faqSearch, setFaqSearch] = useState("");

  // Chatbot state
  const [convId, setConvId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{ _id?: string; senderType: string; senderName: string; content: string; createdAt?: string }>
  >([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Ticket creation state
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Account & Login");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [ticketAttachment, setTicketAttachment] = useState("");
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [ticketResult, setTicketResult] = useState<string | null>(null);
  const [ticketError, setTicketError] = useState("");

  // My Tickets state
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicketItem | null>(null);
  const [ticketThread, setTicketThread] = useState<TicketMsg[]>([]);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch(`/api/support/faq?q=${encodeURIComponent(faqSearch)}`);
      if (res.ok) {
        const d = await res.json();
        setFaqs(d.faqs || []);
        setHumanOnline(Boolean(d.humanAgentOnline));
      }
    })();
  }, [faqSearch]);

  const loadMyTickets = async () => {
    if (!session?.user) return;
    const res = await fetch("/api/support/tickets");
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets || []);
    }
  };

  useEffect(() => {
    void loadMyTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user]);

  const openTicketThread = async (ticket: SupportTicketItem) => {
    setSelectedTicket(ticket);
    const res = await fetch(`/api/support/tickets/${ticket._id}`);
    if (res.ok) {
      const data = await res.json();
      setTicketThread(data.messages || []);
    }
  };

  const sendSupportChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const text = chatInput.trim();
    setChatInput("");
    setChatLoading(true);
    setChatMessages((prev) => [
      ...prev,
      { senderType: "user", senderName: session?.user?.name || "You", content: text },
    ]);
    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: convId || undefined,
          message: text,
          language,
        }),
      });
      const data = await res.json();
      if (data.conversationId) setConvId(data.conversationId);
      if (data.reply) setChatMessages((prev) => [...prev, data.reply]);
      setHumanOnline(Boolean(data.humanAgentOnline));
    } finally {
      setChatLoading(false);
    }
  };

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setTicketError("Only PNG, JPEG, or WebP images are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setTicketError("Attachment must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setTicketAttachment(String(reader.result || ""));
      setTicketError("");
    };
    reader.readAsDataURL(file);
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError("");
    setTicketResult(null);
    setCreatingTicket(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          category,
          priority,
          description,
          userName: session?.user?.name || guestName,
          userEmail: session?.user?.email || guestEmail,
          attachmentDataUrl: ticketAttachment || undefined,
          conversationId: convId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTicketError(data.error || "Unable to create ticket.");
      } else {
        setTicketResult(data.message);
        setSubject("");
        setDescription("");
        setTicketAttachment("");
        await loadMyTickets();
      }
    } catch {
      setTicketError("Network error submitting ticket.");
    } finally {
      setCreatingTicket(false);
    }
  };

  const sendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim() || replying) return;
    setReplying(true);
    try {
      const res = await fetch(`/api/support/tickets/${selectedTicket._id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyText.trim() }),
      });
      if (res.ok) {
        setReplyText("");
        await openTicketThread(selectedTicket);
        await loadMyTickets();
      }
    } finally {
      setReplying(false);
    }
  };

  const reopenTicket = async (ticket: SupportTicketItem) => {
    const res = await fetch(`/api/support/tickets/${ticket._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reopen" }),
    });
    if (res.ok) {
      await loadMyTickets();
      await openTicketThread({ ...ticket, status: "Open" });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <Badge variant="teal" className="mb-2">
            Dedicated Customer Care
          </Badge>
          <h1 className="font-serif text-3xl sm:text-4xl">{t.support.title} Center</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Separate from Orbitly AI Assistant — get account help, report bugs, and track support tickets.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              humanOnline ? "bg-[#22c55e]" : "bg-[#D6A84B]"
            }`}
          />
          <span>{humanOnline ? t.support.agentOnline : t.support.agentOffline}</span>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="chat">
            <Headset className="mr-1.5 h-4 w-4" />
            Support Chat
          </TabsTrigger>
          <TabsTrigger value="tickets">
            <TicketPlus className="mr-1.5 h-4 w-4" />
            {t.support.createTicket}
          </TabsTrigger>
          <TabsTrigger value="my-tickets">
            {t.support.myTickets} ({tickets.length})
          </TabsTrigger>
          <TabsTrigger value="faq">
            <HelpCircle className="mr-1.5 h-4 w-4" />
            {t.support.faq}
          </TabsTrigger>
        </TabsList>

        {/* Support Chat Tab */}
        <TabsContent value="chat">
          <Card className="flex h-[520px] flex-col overflow-hidden">
            <CardHeader className="border-b border-[var(--border-subtle)] py-3.5">
              <CardTitle className="text-base">Orbitly Support Desk</CardTitle>
              <CardDescription>{t.support.welcome}</CardDescription>
            </CardHeader>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {chatMessages.length === 0 && (
                <div className="rounded-xl bg-[var(--bg-page)] p-4 text-xs text-[var(--text-secondary)]">
                  Ask about password reset, Kundli birth time accuracy, news feed sync, or type a ticket number like <strong>ORB-123456</strong> to check status.
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div
                  key={m._id || i}
                  className={`flex flex-col ${
                    m.senderType === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.senderType === "user"
                        ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                  <span className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    {m.senderName}
                  </span>
                </div>
              ))}
              {chatLoading && (
                <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Orbitly Support is replying...
                </p>
              )}
            </div>
            <form
              onSubmit={sendSupportChat}
              className="flex gap-2 border-t border-[var(--border-subtle)] p-3.5"
            >
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={t.support.placeholder}
              />
              <Button type="submit" variant="teal" disabled={chatLoading || !chatInput.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </TabsContent>

        {/* Create Ticket Tab */}
        <TabsContent value="tickets">
          <Card>
            <CardHeader>
              <CardTitle>Create a Support Ticket</CardTitle>
              <CardDescription>
                Generate a confirmed ORB-XXXXXX ticket ID for our support team.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={createTicket} className="space-y-4">
                {!session?.user && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Your Name</label>
                      <Input
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Your Email</label>
                      <Input
                        type="email"
                        required
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">Subject</label>
                    <Input
                      required
                      minLength={4}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your issue"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Priority</label>
                    <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </Select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Issue Category</label>
                  <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Account & Login">Account & Login</option>
                    <option value="Astrology & Kundli">Astrology & Kundli</option>
                    <option value="News Feed">News Feed</option>
                    <option value="AI Assistant">AI Assistant</option>
                    <option value="Billing & Subscription">Billing & Subscription</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Description</label>
                  <Textarea
                    required
                    minLength={10}
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide clear details, error messages, or steps..."
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium hover:bg-[var(--bg-muted)]">
                    <Paperclip className="h-4 w-4 text-[#0F766E]" />
                    <span>Attach Screenshot (PNG/JPEG/WebP, max 2MB)</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAttachment}
                      className="sr-only"
                    />
                  </label>
                  {ticketAttachment && <Badge variant="teal">Screenshot Ready</Badge>}
                </div>

                {ticketError && <p className="text-xs text-red-600">{ticketError}</p>}
                {ticketResult && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/10 p-3 text-sm text-[#0F766E] dark:text-[#5eead4]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{ticketResult}</span>
                  </div>
                )}

                <Button type="submit" variant="teal" disabled={creatingTicket}>
                  {creatingTicket ? "Submitting..." : "Submit Support Ticket"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Tickets Tab */}
        <TabsContent value="my-tickets">
          {!session?.user ? (
            <Card className="p-8 text-center">
              <p className="mb-3 text-sm text-[var(--text-secondary)]">
                Log in to view your submitted support tickets and agent replies.
              </p>
              <Button variant="teal" onClick={() => router.push("/login?next=/support?tab=my-tickets")}>
                Log In
              </Button>
            </Card>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">Your Tickets</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {tickets.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)]">No tickets yet.</p>
                  ) : (
                    tickets.map((tk) => (
                      <button
                        key={tk._id}
                        type="button"
                        onClick={() => void openTicketThread(tk)}
                        className={`w-full rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          selectedTicket?._id === tk._id
                            ? "border-[#0F766E] bg-[#0F766E]/5"
                            : "border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F766E] dark:text-[#5eead4]">
                            {tk.ticketNumber}
                          </span>
                          <Badge
                            variant={
                              tk.status === "Resolved" || tk.status === "Closed"
                                ? "teal"
                                : "gold"
                            }
                          >
                            {tk.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-semibold">{tk.subject}</p>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {tk.category} • {tk.priority}
                        </p>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-7">
                {selectedTicket ? (
                  <div className="flex h-[500px] flex-col">
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
                      <div>
                        <CardTitle className="text-base">
                          {selectedTicket.ticketNumber} — {selectedTicket.subject}
                        </CardTitle>
                        <CardDescription>
                          Status: {selectedTicket.status} • Priority: {selectedTicket.priority}
                          {selectedTicket.assignedAgentName
                            ? ` • Assigned to ${selectedTicket.assignedAgentName}`
                            : ""}
                        </CardDescription>
                      </div>
                      {["Resolved", "Closed"].includes(selectedTicket.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void reopenTicket(selectedTicket)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen Ticket
                        </Button>
                      )}
                    </CardHeader>

                    <div className="flex-1 space-y-3 overflow-y-auto p-4">
                      {ticketThread.map((msg) => (
                        <div
                          key={msg._id}
                          className={`rounded-xl p-3 text-xs ${
                            msg.senderType === "user"
                              ? "ml-8 bg-[#102A43] text-white dark:bg-[#0F766E]"
                              : "mr-8 border border-[var(--border-subtle)] bg-[var(--bg-page)]"
                          }`}
                        >
                          <p className="mb-1 font-semibold opacity-85">{msg.senderName}</p>
                          {msg.attachmentUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={msg.attachmentUrl}
                              alt="Attachment"
                              className="mb-2 max-h-40 rounded-lg"
                            />
                          )}
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={sendTicketReply}
                      className="flex gap-2 border-t border-[var(--border-subtle)] p-3"
                    >
                      <Input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply to support..."
                      />
                      <Button type="submit" variant="teal" disabled={replying || !replyText.trim()}>
                        Send
                      </Button>
                    </form>
                  </div>
                ) : (
                  <CardContent className="flex h-full min-h-[300px] items-center justify-center text-sm text-[var(--text-secondary)]">
                    Select a ticket on the left to view conversation & updates.
                  </CardContent>
                )}
              </Card>
            </div>
          )}
        </TabsContent>

        {/* FAQ Tab */}
        <TabsContent value="faq" className="space-y-4">
          <Input
            type="search"
            value={faqSearch}
            onChange={(e) => setFaqSearch(e.target.value)}
            placeholder="Search help articles & FAQs..."
          />
          <div className="grid gap-4 md:grid-cols-2">
            {faqs.map((faq) => (
              <Card key={faq.id}>
                <CardHeader className="pb-2">
                  <Badge variant="neutral" className="w-fit">
                    {faq.category}
                  </Badge>
                  <CardTitle className="text-base">
                    {language === "hi" ? faq.questionHi : faq.question}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {language === "hi" ? faq.answerHi : faq.answer}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading Support...</div>}>
      <SupportContent />
    </Suspense>
  );
}
