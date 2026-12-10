"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Bookmark, Clock, Compass, MessageSquare, Search, Stars, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatRelativeDate } from "@/lib/utils";

export default function SavedAndHistoryPage() {
  const { data: session, status } = useSession();
  const [savedArticles, setSavedArticles] = useState<
    Array<{
      _id: string;
      articleExternalId: string;
      headline: string;
      summary: string;
      category: string;
      sourceName: string;
      sourceUrl: string;
    }>
  >([]);
  const [birthProfiles, setBirthProfiles] = useState<
    Array<{
      _id: string;
      name: string;
      dateOfBirth: string;
      birthPlace: string;
      ascendantSign: string;
      moonSign: string;
    }>
  >([]);
  const [savedHoroscopes, setSavedHoroscopes] = useState<
    Array<{ _id: string; sign: string; period: string; periodKey: string; overview: string }>
  >([]);
  const [aiConversations, setAiConversations] = useState<
    Array<{ _id: string; title: string; topic: string; lastMessageAt: string }>
  >([]);
  const [readingHistory, setReadingHistory] = useState<
    Array<{
      _id: string;
      headline: string;
      category: string;
      sourceName: string;
      sourceUrl: string;
      readAt: string;
    }>
  >([]);
  const [searchHistory, setSearchHistory] = useState<
    Array<{ _id: string; query: string; scope: string; createdAt: string }>
  >([]);

  const loadAll = async () => {
    const [savedRes, histRes] = await Promise.all([
      fetch("/api/user/saved"),
      fetch("/api/user/history"),
    ]);
    if (savedRes.ok) {
      const s = await savedRes.json();
      setSavedArticles(s.savedArticles || []);
      setBirthProfiles(s.birthProfiles || []);
      setSavedHoroscopes(s.savedHoroscopes || []);
      setAiConversations(s.aiConversations || []);
    }
    if (histRes.ok) {
      const h = await histRes.json();
      setReadingHistory(h.readingHistory || []);
      setSearchHistory(h.searchHistory || []);
    }
  };

  useEffect(() => {
    if (status === "authenticated") void loadAll();
  }, [status]);

  if (status === "unauthenticated") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <Bookmark className="mx-auto mb-3 h-10 w-10 text-[#0F766E]" />
          <h1 className="text-2xl font-bold">Saved Items & Activity History</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in to view your bookmarked articles, saved Kundli charts, horoscopes, and AI conversations.
          </p>
          <Link href="/login?next=/saved" className="mt-5 inline-block">
            <Button variant="teal">Log In to View Saved</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-serif text-3xl">Saved & History</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Signed in as {session?.user?.email}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await fetch("/api/user/history?scope=search", { method: "DELETE" });
              await loadAll();
            }}
          >
            Clear Search History
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await fetch("/api/user/history?scope=reading", { method: "DELETE" });
              await loadAll();
            }}
          >
            Clear Reading History
          </Button>
        </div>
      </div>

      <Tabs defaultValue="articles">
        <TabsList>
          <TabsTrigger value="articles">
            <Bookmark className="mr-1.5 h-3.5 w-3.5" />
            Saved News ({savedArticles.length})
          </TabsTrigger>
          <TabsTrigger value="reading">
            <Clock className="mr-1.5 h-3.5 w-3.5" />
            Reading History ({readingHistory.length})
          </TabsTrigger>
          <TabsTrigger value="astrology">
            <Stars className="mr-1.5 h-3.5 w-3.5" />
            Kundli & Horoscopes ({birthProfiles.length + savedHoroscopes.length})
          </TabsTrigger>
          <TabsTrigger value="ai">
            <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
            AI & Search History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="articles" className="space-y-3">
          {savedArticles.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No bookmarked articles yet.
            </Card>
          ) : (
            savedArticles.map((a) => (
              <Card key={a._id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div>
                  <Badge variant="teal" className="mb-1">
                    {a.category}
                  </Badge>
                  <h3 className="text-sm font-bold">{a.headline}</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{a.summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={a.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    {a.sourceName} →
                  </a>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      await fetch(
                        `/api/user/saved?articleExternalId=${encodeURIComponent(
                          a.articleExternalId
                        )}`,
                        { method: "DELETE" }
                      );
                      await loadAll();
                    }}
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="reading" className="space-y-2.5">
          {readingHistory.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No reading history recorded yet.
            </Card>
          ) : (
            readingHistory.map((r) => (
              <Card key={r._id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <Badge variant="neutral" className="mb-1">
                    {r.category}
                  </Badge>
                  <p className="text-sm font-semibold">{r.headline}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {r.sourceName} • Read {formatRelativeDate(r.readAt)}
                  </p>
                </div>
                <a
                  href={r.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
                >
                  Open →
                </a>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="astrology" className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="h-4 w-4 text-[#0F766E]" />
                Saved Birth Profiles ({birthProfiles.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {birthProfiles.map((bp) => (
                <div key={bp._id} className="rounded-xl bg-[var(--bg-page)] p-3 text-xs">
                  <p className="font-bold">{bp.name}</p>
                  <p className="text-[var(--text-secondary)]">
                    {bp.dateOfBirth} • {bp.birthPlace}
                  </p>
                  <p className="mt-1">
                    Lagna: {bp.ascendantSign} • Moon: {bp.moonSign}
                  </p>
                </div>
              ))}
              <Link href="/astrology?tab=saved" className="inline-block text-xs font-semibold text-[#0F766E] hover:underline">
                Manage in Astrology Studio →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stars className="h-4 w-4 text-[#D6A84B]" />
                Saved Horoscopes ({savedHoroscopes.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {savedHoroscopes.map((h) => (
                <div key={h._id} className="rounded-xl bg-[var(--bg-page)] p-3 text-xs">
                  <p className="font-bold capitalize">
                    {h.sign} ({h.period} • {h.periodKey})
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">{h.overview}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">AI Assistant Conversations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {aiConversations.map((c) => (
                <Link
                  key={c._id}
                  href="/assistant"
                  className="block rounded-xl bg-[var(--bg-page)] p-3 text-xs hover:bg-[var(--bg-muted)]"
                >
                  <p className="font-semibold">{c.title}</p>
                  <p className="text-[var(--text-secondary)]">
                    Topic: {c.topic} • {formatRelativeDate(c.lastMessageAt)}
                  </p>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4 text-[#0F766E]" />
                Search History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {searchHistory.map((s) => (
                <Link
                  key={s._id}
                  href={`/search?q=${encodeURIComponent(s.query)}`}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-page)] p-2.5 text-xs hover:bg-[var(--bg-muted)]"
                >
                  <span className="font-medium">{s.query}</span>
                  <span className="text-[var(--text-secondary)]">
                    {formatRelativeDate(s.createdAt)}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
