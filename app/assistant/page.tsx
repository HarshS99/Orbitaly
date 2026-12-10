"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Bot,
  ExternalLink,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

interface AssistantMessage {
  _id?: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<{ title: string; sourceName: string; url: string }>;
}

interface ConversationSummary {
  _id: string;
  title: string;
  topic: string;
  lastMessageAt: string;
}

function AssistantContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const initialQ = searchParams.get("q") || "";
  const initialTopic = (searchParams.get("topic") as "general" | "news" | "astrology") || "general";

  const [topic, setTopic] = useState<"general" | "news" | "astrology">(initialTopic);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState(initialQ);
  const [streaming, setStreaming] = useState(false);
  const [providerBadge, setProviderBadge] = useState<string>("");
  const [birthProfiles, setBirthProfiles] = useState<Array<{ _id: string; name: string }>>([]);
  const [selectedBirthId, setSelectedBirthId] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    if (!session?.user) return;
    try {
      const [convRes, profRes] = await Promise.all([
        fetch("/api/ai/chat"),
        fetch("/api/astrology/kundli"),
      ]);
      if (convRes.ok) {
        const d = await convRes.json();
        setConversations(d.conversations || []);
      }
      if (profRes.ok) {
        const p = await profRes.json();
        setBirthProfiles(p.profiles || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const openConversation = async (id: string) => {
    setActiveConvId(id);
    const res = await fetch(`/api/ai/chat?conversationId=${encodeURIComponent(id)}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  };

  const deleteConversation = async (id: string) => {
    await fetch(`/api/ai/chat?conversationId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (activeConvId === id) {
      setActiveConvId(undefined);
      setMessages([]);
    }
    await loadConversations();
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || streaming) return;
    if (!textOverride) setInput("");
    setStreaming(true);

    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: "" },
    ]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId,
          message: text,
          topic,
          language,
          birthProfileId: selectedBirthId || undefined,
          stream: true,
        }),
      });

      const newConvId = res.headers.get("X-Orbitly-Conversation-Id");
      const provider = res.headers.get("X-Orbitly-Provider") || "fallback";
      const isFallback = res.headers.get("X-Orbitly-Demo-Fallback") === "true";
      const sourcesRaw = res.headers.get("X-Orbitly-Sources");
      let parsedSources: Array<{ title: string; sourceName: string; url: string }> = [];
      if (sourcesRaw) {
        try {
          parsedSources = JSON.parse(decodeURIComponent(sourcesRaw));
        } catch {
          parsedSources = [];
        }
      }

      if (newConvId) setActiveConvId(newConvId);
      setProviderBadge(isFallback ? "Grounded Fallback" : provider.toUpperCase());

      if (!res.body) {
        const txt = await res.text();
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: txt,
            sources: parsedSources,
          };
          return copy;
        });
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = {
              role: "assistant",
              content: accumulated,
              sources: parsedSources,
            };
            return copy;
          });
        }
      }
      await loadConversations();
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: "assistant",
          content: "Unable to complete AI request. Please try again.",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  };

  const suggestedPrompts =
    language === "hi"
      ? [
          "आज की प्रमुख तकनीक और विज्ञान खबरें सरल भाषा में समझाएं",
          "मेरी सहेजी गई कुंडली के अनुसार प्रमुख ग्रह स्थिति बताएं",
          "सत्यापित समाचार और अनुमान में अंतर कैसे समझें?",
        ]
      : [
          "Summarize today's top technology and India news briefs",
          "Explain a complex news topic in plain everyday language",
          "Interpret my saved Kundli Ascendant, Moon sign, and Nakshatra",
          "What are the current live sidereal sky transits?",
        ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Sidebar: History & Context */}
        <aside className="space-y-4 lg:col-span-3">
          <Card className="p-4">
            <Button
              variant="teal"
              className="w-full"
              onClick={() => {
                setActiveConvId(undefined);
                setMessages([]);
              }}
            >
              <MessageSquarePlus className="h-4 w-4" />
              {t.ai.newChat}
            </Button>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Focus Mode
                </label>
                <Select
                  value={topic}
                  onChange={(e) =>
                    setTopic(e.target.value as "general" | "news" | "astrology")
                  }
                >
                  <option value="general">General Knowledge & News</option>
                  <option value="news">Verified News Explainer</option>
                  <option value="astrology">Kundli & Horoscope Guide</option>
                </Select>
              </div>

              {birthProfiles.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Kundli Context
                  </label>
                  <Select
                    value={selectedBirthId}
                    onChange={(e) => setSelectedBirthId(e.target.value)}
                  >
                    <option value="">Latest saved profile</option>
                    {birthProfiles.map((bp) => (
                      <option key={bp._id} value={bp._id}>
                        {bp.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Conversation History
              </p>
              {!session?.user ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  <Link href="/login?next=/assistant" className="font-semibold text-[#0F766E] hover:underline">
                    Log in
                  </Link>{" "}
                  to save AI chats across devices.
                </p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No saved chats yet.</p>
              ) : (
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {conversations.map((c) => (
                    <div
                      key={c._id}
                      className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs ${
                        activeConvId === c._id
                          ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                          : "hover:bg-[var(--bg-muted)]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void openConversation(c._id)}
                        className="flex-1 truncate text-left cursor-pointer"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteConversation(c._id)}
                        aria-label="Delete conversation"
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card className="border-[#D6A84B]/40 bg-[#D6A84B]/10 p-3.5 text-xs">
            <p className="font-semibold text-[#8a6212] dark:text-[#f2cf7e]">
              Need Account or Ticket Help?
            </p>
            <p className="mt-1 text-[var(--text-secondary)]">
              Orbitly AI Assistant handles news & astrology. For login issues or bug tickets, visit{" "}
              <Link href="/support" className="font-semibold text-[#0F766E] underline">
                Orbitly Support
              </Link>
              .
            </p>
          </Card>
        </aside>

        {/* Main Chat Area */}
        <Card className="flex h-[76vh] min-h-[540px] flex-col overflow-hidden lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#102A43] text-[#D6A84B]">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold">{t.ai.title}</h1>
                <p className="text-xs text-[var(--text-secondary)]">{t.ai.subtitle}</p>
              </div>
            </div>
            {providerBadge && <Badge variant="teal">{providerBadge}</Badge>}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-2xl space-y-6 py-8 text-center">
                <Sparkles className="mx-auto h-10 w-10 text-[#0F766E]" />
                <div>
                  <h2 className="font-serif text-2xl">
                    Ask anything about the news or your birth chart
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {t.ai.disclaimer}
                  </p>
                </div>
                <div className="grid gap-2.5 text-left sm:grid-cols-2">
                  {suggestedPrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => void sendMessage(p)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 text-xs font-medium transition-colors hover:border-[#0F766E] hover:bg-[#0F766E]/5 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={m._id || idx}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-main)]"
                    }`}
                  >
                    {m.content ? (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Thinking with verified sources...
                      </span>
                    )}

                    {m.role === "assistant" && m.sources && m.sources.length > 0 && (
                      <div className="mt-3 border-t border-[var(--border-subtle)] pt-2">
                        <p className="mb-1 text-[11px] font-semibold text-[#0F766E] dark:text-[#5eead4]">
                          Retrieved Grounding Sources:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {m.sources.map((s, sIdx) => (
                            <a
                              key={sIdx}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] hover:underline"
                            >
                              <span>{s.sourceName}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.ai.placeholder}
              className="h-11"
            />
            <Button type="submit" variant="teal" className="h-11 px-5" disabled={streaming || !input.trim()}>
              {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading AI Assistant...</div>}>
      <AssistantContent />
    </Suspense>
  );
}
