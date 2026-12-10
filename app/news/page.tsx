"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Flame,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Loader2,
  BookOpen,
} from "lucide-react";
import { NEWS_CATEGORIES } from "@/config/site";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { NewsCard } from "@/components/news/NewsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { NormalizedNewsItem } from "@/services/news-provider";

function NewsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const initialCat = searchParams.get("category") || "All";
  const [category, setCategory] = useState(initialCat);
  const [personalized, setPersonalized] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [articles, setArticles] = useState<NormalizedNewsItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const [providerName, setProviderName] = useState("");
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  // Related stories dialog
  const [relatedTarget, setRelatedTarget] = useState<NormalizedNewsItem | null>(null);
  const [relatedStories, setRelatedStories] = useState<NormalizedNewsItem[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  // Daily digest dialog
  const [digestOpen, setDigestOpen] = useState(false);
  const [digestData, setDigestData] = useState<{
    date: string;
    topStories: Array<{ title: string; category: string; sourceName: string; url: string }>;
    techHighlights: Array<{ title: string; sourceName: string; url: string }>;
    businessUpdates: Array<{ title: string; sourceName: string; url: string }>;
    horoscope: { signName: string; overview: string };
  } | null>(null);
  const [loadingDigest, setLoadingDigest] = useState(false);

  const fetchFeed = useCallback(
    async (pageNum: number, append: boolean, refresh = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        if (searchQuery.trim()) {
          const qs = new URLSearchParams({ q: searchQuery.trim() });
          if (category !== "All") qs.set("category", category);
          const res = await fetch(`/api/news/search?${qs.toString()}`);
          const data = await res.json();
          setArticles(data.articles || []);
          setHasMore(false);
        } else {
          const qs = new URLSearchParams({
            page: String(pageNum),
            limit: "9",
            personalized: String(personalized),
          });
          if (category !== "All") qs.set("category", category);
          if (refresh) qs.set("refresh", "true");
          const res = await fetch(`/api/news?${qs.toString()}`);
          const data = await res.json();
          const incoming: NormalizedNewsItem[] = data.articles || [];
          setArticles((prev) => (append ? [...prev, ...incoming] : incoming));
          setHasMore(Boolean(data.pagination?.hasMore));
          setIsLive(Boolean(data.meta?.isLive));
          setProviderName(data.meta?.providerName || "");
        }
      } catch {
        // handled by empty state
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category, personalized, searchQuery]
  );

  useEffect(() => {
    setPage(1);
    void fetchFeed(1, false);
  }, [fetchFeed]);

  useEffect(() => {
    if (!session?.user) return;
    (async () => {
      try {
        const res = await fetch("/api/user/saved");
        if (res.ok) {
          const data = await res.json();
          setBookmarkedIds(
            new Set(
              (data.savedArticles || []).map(
                (a: { articleExternalId: string }) => a.articleExternalId
              )
            )
          );
        }
      } catch {
        // ignore
      }
    })();
  }, [session?.user]);

  const toggleBookmark = async (article: NormalizedNewsItem) => {
    if (!session?.user) {
      router.push("/login?next=/news");
      return;
    }
    const already = bookmarkedIds.has(article.externalId);
    const next = new Set(bookmarkedIds);
    if (already) {
      next.delete(article.externalId);
      setBookmarkedIds(next);
      await fetch(
        `/api/user/saved?articleExternalId=${encodeURIComponent(article.externalId)}`,
        { method: "DELETE" }
      );
    } else {
      next.add(article.externalId);
      setBookmarkedIds(next);
      await fetch("/api/user/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleExternalId: article.externalId,
          headline: article.headline,
          summary: article.summary,
          category: article.category,
          sourceName: article.sourceName,
          sourceUrl: article.sourceUrl,
          imageUrl: article.imageUrl || "",
          publishedAt: article.publishedAt,
        }),
      });
    }
  };

  const openRelated = async (article: NormalizedNewsItem) => {
    setRelatedTarget(article);
    setLoadingRelated(true);
    try {
      const res = await fetch(`/api/news/${encodeURIComponent(article.externalId)}`);
      const data = await res.json();
      setRelatedStories(data.related || []);
    } catch {
      setRelatedStories([]);
    } finally {
      setLoadingRelated(false);
    }
  };

  const openDailyDigest = async () => {
    setDigestOpen(true);
    setLoadingDigest(true);
    try {
      const res = await fetch(`/api/digest?language=${language}`);
      const data = await res.json();
      setDigestData(data.digest);
    } catch {
      setDigestData(null);
    } finally {
      setLoadingDigest(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-end">
        <div>
          <Badge variant="teal" className="mb-2">
            Inshorts-Inspired • 60-Word Verified Briefs
          </Badge>
          <h1 className="font-serif text-3xl font-normal tracking-tight sm:text-4xl">
            Orbitly Editorial Newsroom
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Concise summaries with source attribution, audio narration, and bilingual AI explainers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="gold" size="sm" onClick={openDailyDigest}>
            <Sun className="h-4 w-4" />
            Daily Digest
          </Button>
          <Button
            variant={personalized ? "teal" : "outline"}
            size="sm"
            onClick={() => setPersonalized((p) => !p)}
          >
            <Sparkles className="h-4 w-4" />
            {t.news.forYou}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchFeed(1, false, true)}
            aria-label="Refresh news feed"
          >
            <RefreshCw className="h-4 w-4" />
            Sync
          </Button>
        </div>
      </div>

      {/* Transparency banner when fallback demo archive is active */}
      {!loading && !isLive && (
        <div className="rounded-xl border border-[#D6A84B]/50 bg-[#D6A84B]/12 px-4 py-3 text-xs font-medium text-[#8a6212] dark:text-[#f2cf7e]">
          {t.news.demoNotice} ({providerName})
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter headlines, sources, or topics..."
              className="pl-9"
            />
          </div>
          {searchQuery && (
            <Button variant="outline" onClick={() => setSearchQuery("")}>
              Clear Search
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="News categories">
          {["All", ...NEWS_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
              }`}
            >
              {cat === "All" ? t.news.allCategories : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Grid */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx} className="h-96 animate-pulse bg-[var(--bg-muted)]" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto mb-2 h-8 w-8 text-[var(--text-secondary)]" />
          <p className="text-sm font-medium">{t.news.noResults}</p>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <NewsCard
                key={article.externalId}
                article={article}
                isBookmarked={bookmarkedIds.has(article.externalId)}
                onToggleBookmark={toggleBookmark}
                onSelectRelated={openRelated}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                size="lg"
                disabled={loadingMore}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  void fetchFeed(next, true);
                }}
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  t.news.loadMore
                )}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Related Stories Dialog */}
      <Dialog open={Boolean(relatedTarget)} onOpenChange={() => setRelatedTarget(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Related Stories — {relatedTarget?.category}</DialogTitle>
          </DialogHeader>
          {loadingRelated ? (
            <div className="flex items-center gap-2 py-6 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
              <span>Finding related briefs...</span>
            </div>
          ) : relatedStories.length === 0 ? (
            <p className="py-4 text-sm text-[var(--text-secondary)]">
              No additional stories in this category yet.
            </p>
          ) : (
            <div className="space-y-3">
              {relatedStories.map((rel) => (
                <div
                  key={rel.externalId}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                >
                  <p className="text-sm font-semibold">{rel.headline}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{rel.summary}</p>
                  <a
                    href={rel.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs font-semibold text-[#0F766E] hover:underline"
                  >
                    {rel.sourceName} →
                  </a>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Daily Digest Dialog */}
      <Dialog open={digestOpen} onOpenChange={setDigestOpen}>
        <DialogContent className="max-h-[82vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#D6A84B]" />
              <span>Orbitly Daily Digest ({digestData?.date || "Today"})</span>
            </DialogTitle>
          </DialogHeader>
          {loadingDigest || !digestData ? (
            <div className="flex items-center gap-2 py-8 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
              <span>Compiling your personalized digest...</span>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Top Stories</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {digestData.topStories.map((s, idx) => (
                    <a
                      key={idx}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg bg-[var(--bg-page)] p-2.5 text-xs hover:underline"
                    >
                      <span className="font-semibold text-[#0F766E]">[{s.category}] </span>
                      {s.title} — <span className="text-[var(--text-secondary)]">{s.sourceName}</span>
                    </a>
                  ))}
                </CardContent>
              </Card>

              {digestData.techHighlights.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Technology Highlights</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-xs">
                    {digestData.techHighlights.map((tItem, idx) => (
                      <p key={idx}>• {tItem.title}</p>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">
                    Selected Horoscope ({digestData.horoscope.signName})
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {digestData.horoscope.overview}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function NewsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading newsroom...</div>}>
      <NewsContent />
    </Suspense>
  );
}
