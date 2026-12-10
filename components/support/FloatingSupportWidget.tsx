"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Headset,
  Send,
  X,
  Paperclip,
  TicketPlus,
  Loader2,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

interface SupportMsg {
  _id?: string;
  senderType: "user" | "bot" | "agent";
  senderName: string;
  content: string;
  attachmentUrl?: string;
  createdAt?: string;
}

export function FloatingSupportWidget() {
  const { data: session } = useSession();
  const { language, t } = useOrbitly();
  const [open, setOpen] = useState(false);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [humanOnline, setHumanOnline] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [guestSessionId, setGuestSessionId] = useState<string>("");
  const [messages, setMessages] = useState<SupportMsg[]>([]);
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Ticket creation form state
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Account & Login");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [createdTicketNum, setCreatedTicketNum] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let storedGuest = localStorage.getItem("orbitly_support_guest_id");
    if (!storedGuest) {
      storedGuest = `guest-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("orbitly_support_guest_id", storedGuest);
    }
    setGuestSessionId(storedGuest);

    const storedConv = localStorage.getItem("orbitly_support_conv_id");
    if (storedConv) setConversationId(storedConv);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/support/faq", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          setHumanOnline(Boolean(data.humanAgentOnline));
        }
        if (conversationId) {
          const qs = new URLSearchParams({ conversationId });
          if (guestSessionId) qs.set("guestSessionId", guestSessionId);
          const convRes = await fetch(`/api/support/chat?${qs.toString()}`);
          if (convRes.ok && active) {
            const convData = await convRes.json();
            if (Array.isArray(convData.messages) && convData.messages.length > 0) {
              setMessages(convData.messages);
            }
          }
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [open, conversationId, guestSessionId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, showTicketForm]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrorMsg("Only PNG, JPEG, or WebP screenshots are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Screenshot must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment(String(reader.result || ""));
      setErrorMsg("");
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setErrorMsg("");
    setSending(true);
    if (!textOverride) setInput("");

    const optimistic: SupportMsg = {
      senderType: "user",
      senderName: session?.user?.name || "You",
      content: text,
      attachmentUrl: attachment || undefined,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    const currentAttachment = attachment;
    setAttachment("");

    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationId || undefined,
          guestSessionId: guestSessionId || undefined,
          message: text,
          language,
          attachmentDataUrl: currentAttachment || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to reach support right now.");
      } else {
        if (data.conversationId) {
          setConversationId(data.conversationId);
          localStorage.setItem("orbitly_support_conv_id", data.conversationId);
        }
        setHumanOnline(Boolean(data.humanAgentOnline));
        if (data.reply) {
          setMessages((prev) => [...prev, data.reply]);
        }
      }
    } catch {
      setErrorMsg("Network error sending support message.");
    } finally {
      setSending(false);
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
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
          conversationId: conversationId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to create ticket");
      } else {
        setCreatedTicketNum(data.ticket.ticketNumber);
        setSubject("");
        setDescription("");
        setShowTicketForm(false);
        setMessages((prev) => [
          ...prev,
          {
            senderType: "bot",
            senderName: "Orbitly Support",
            content: `Confirmed: Support ticket ${data.ticket.ticketNumber} has been created with status "Open". You can track replies anytime in /support.`,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setErrorMsg("Unable to create support ticket.");
    } finally {
      setCreatingTicket(false);
    }
  };

  const quickQuestions =
    language === "hi"
      ? [
          "पासवर्ड रीसेट कैसे करें?",
          "कुंडली गणना समस्या",
          "सहायता टिकट बनाएं",
        ]
      : [
          "How do I reset my password?",
          "Kundli birth time help",
          "Report a technical bug",
        ];

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Orbitly Support Chat"
          className="mb-3 flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#102A43] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E]">
                <Headset className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold">{t.support.title}</p>
                <div className="flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      humanOnline ? "bg-[#22c55e]" : "bg-[#D6A84B]"
                    }`}
                  />
                  <span>
                    {humanOnline ? t.support.agentOnline : t.support.agentOffline}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                href="/support"
                onClick={() => setOpen(false)}
                title="Open full support center"
                className="rounded-lg p-1.5 text-[#cbd5e1] hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close support chat"
                className="rounded-lg p-1.5 text-[#cbd5e1] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setShowTicketForm((prev) => !prev);
                setCreatedTicketNum(null);
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] hover:underline cursor-pointer dark:text-[#5eead4]"
            >
              <TicketPlus className="h-3.5 w-3.5" />
              <span>{showTicketForm ? "Back to Chat" : t.support.createTicket}</span>
            </button>
            <Link href="/support" onClick={() => setOpen(false)} className="text-[var(--text-secondary)] hover:underline">
              {t.support.myTickets}
            </Link>
          </div>

          {/* Body */}
          {showTicketForm ? (
            <form onSubmit={submitTicket} className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
              <p className="font-semibold text-[var(--text-main)]">Submit a Support Ticket</p>
              {!session?.user && (
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required
                    placeholder="Your name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                  <Input
                    required
                    type="email"
                    placeholder="Your email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                  />
                </div>
              )}
              <Input
                required
                placeholder="Subject (e.g., Cannot save Kundli)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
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
                <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Urgent">Urgent</option>
                </Select>
              </div>
              <Textarea
                required
                rows={4}
                placeholder="Describe what happened and any steps to reproduce..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
              <Button type="submit" variant="teal" className="w-full" disabled={creatingTicket}>
                {creatingTicket ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Ticket...
                  </>
                ) : (
                  "Submit Support Ticket"
                )}
              </Button>
            </form>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-sm">
                {/* Welcome Message */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-xs leading-relaxed">
                  <p className="mb-1 font-semibold text-[#102A43] dark:text-[#D6A84B]">
                    Orbitly Support
                  </p>
                  <p>{t.support.welcome}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {quickQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-full border border-[#0F766E]/30 bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[#0F766E] hover:bg-[#0F766E] hover:text-white cursor-pointer dark:text-[#5eead4]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {createdTicketNum && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/10 p-2.5 text-xs text-[#0F766E] dark:text-[#5eead4]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Ticket {createdTicketNum} confirmed!</span>
                  </div>
                )}

                {messages.map((m, idx) => (
                  <div
                    key={m._id || idx}
                    className={`flex flex-col ${
                      m.senderType === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        m.senderType === "user"
                          ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-main)]"
                      }`}
                    >
                      {m.attachmentUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.attachmentUrl}
                          alt="Support attachment"
                          className="mb-2 max-h-32 rounded-lg object-cover"
                        />
                      )}
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                    <span className="mt-1 text-[10px] text-[var(--text-secondary)]">
                      {m.senderName} •{" "}
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Now"}
                    </span>
                  </div>
                ))}

                {sending && (
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F766E]" />
                    <span>Orbitly Support is typing...</span>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Input Footer */}
              <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                {errorMsg && <p className="mb-1.5 text-[11px] text-red-600">{errorMsg}</p>}
                {attachment && (
                  <div className="mb-2 flex items-center justify-between rounded-lg bg-[var(--bg-page)] px-2.5 py-1 text-xs">
                    <Badge variant="teal">Screenshot attached</Badge>
                    <button
                      type="button"
                      onClick={() => setAttachment("")}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <label
                    title="Attach screenshot (PNG/JPEG/WebP, max 2MB)"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                  >
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t.support.placeholder}
                    className="h-9 text-xs"
                  />
                  <Button
                    type="submit"
                    variant="teal"
                    size="icon"
                    disabled={sending || !input.trim()}
                    aria-label="Send support message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Orbitly Customer Support"
        className="flex items-center gap-2 rounded-full bg-[#102A43] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#0F766E] cursor-pointer dark:bg-[#0F766E] dark:hover:bg-[#14968c]"
      >
        <Headset className="h-5 w-5 text-[#D6A84B]" />
        <span className="hidden sm:inline">Orbitly Support</span>
      </button>
    </div>
  );
}
