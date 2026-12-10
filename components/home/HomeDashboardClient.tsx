"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowRight,
  Bot,
  Compass,
  Flame,
  Headset,
  Newspaper,
  Search,
  Sparkles,
  Stars,
  TrendingUp,
} from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { NEWS_CATEGORIES, ZODIAC_SIGNS } from "@/config/site";
import { NewsCard } from "@/components/news/NewsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { NormalizedNewsItem } from "@/services/news-provider";
import { formatRelativeDate } from "@/lib/utils";

interface HomeDashboardClientProps {
  initialNews: NormalizedNewsItem[];
  isLiveNews: boolean;
  providerName: string;
  skySummary: string;
}

export function HomeDashboardClient({
  initialNews,
  isLiveNews,
  providerName,
  skySummary,
}: HomeDashboardClientProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const [heroSearch, setHeroSearch] = useState("");
  const [selectedSign, setSelectedSign] = useState("aries");
  const [horoscope, setHoroscope] = useState<{
    overview: string;
    career: string;
    luckyColor: string;
    luckyNumber: number;
    planetaryTransitNote: string;
  } | null>(null);
  const [aiPreviewInput, setAiPreviewInput] = useState("");
  const [personalizedNews, setPersonalizedNews] = useState<NormalizedNewsItem[]>(
    initialNews.slice(0, 3)
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/astrology/horoscope?sign=${selectedSign}&period=daily&language=${language}`
        );
        if (res.ok && active) {
          const data = await res.json();
          setHoroscope(data.horoscope);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedSign, language]);

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    (async () => {
      try {
        const [prefNewsRes, savedRes] = await Promise.all([
          fetch("/api/news?personalized=true&limit=3"),
          fetch("/api/user/saved"),
        ]);
        if (prefNewsRes.ok && active) {
          const d = await prefNewsRes.json();
          if (Array.isArray(d.articles) && d.articles.length > 0) {
            setPersonalizedNews(d.articles);
          }
        }
        if (savedRes.ok && active) {
          const s = await savedRes.json();
          setBookmarkedIds(
            new Set(
              (s.savedArticles || []).map(
                (a: { articleExternalId: string }) => a.articleExternalId
              )
            )
          );
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [session?.user]);

  const toggleBookmark = async (article: NormalizedNewsItem) => {
    if (!session?.user) {
      router.push("/login?next=/");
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

  const breaking = initialNews.filter((n) => n.isBreaking).slice(0, 3);
  const trending = initialNews.filter((n) => n.isTrending).slice(0, 4);
  const latest = initialNews.slice(0, 6);
  const activeSignMeta =
    ZODIAC_SIGNS.find((z) => z.id === selectedSign) || ZODIAC_SIGNS[0];

  return (
    <div className="space-y-14 pb-10">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[#102A43] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 80% 20%, #0F766E 0%, transparent 45%), radial-gradient(circle at 15% 85%, #D6A84B 0%, transparent 35%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D6A84B]/40 bg-[#D6A84B]/15 px-3.5 py-1 text-xs font-semibold text-[#f3d182]">
                <Compass className="h-3.5 w-3.5" />
                <span>{t.hero.badge}</span>
              </div>

              <h1 className="font-serif text-4xl leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
                {t.hero.title}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#cbd5e1] sm:text-lg">
                {t.hero.subtitle}
              </p>

              {/* Hero Search */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (heroSearch.trim()) {
                    router.push(`/search?q=${encodeURIComponent(heroSearch.trim())}`);
                  }
                }}
                className="flex max-w-xl flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="h-12 w-full rounded-xl bg-white pl-10 pr-4 text-sm text-[#172B3A] placeholder:text-[#64748B] focus-visible:outline-2 focus-visible:outline-[#D6A84B]"
                  />
                </div>
                <Button type="submit" variant="gold" size="lg" className="h-12 px-6">
                  Search
                </Button>
              </form>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link href="/news">
                  <Button variant="teal" size="lg">
                    <Newspaper className="h-4 w-4" />
                    {t.hero.exploreNews}
                  </Button>
                </Link>
                <Link href="/astrology">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                  >
                    <Stars className="h-4 w-4 text-[#D6A84B]" />
                    {t.hero.generateKundli}
                  </Button>
                </Link>
                <Link href="/assistant">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                  >
                    <Bot className="h-4 w-4 text-[#5eead4]" />
                    {t.hero.askAssistant}
                  </Button>
                </Link>
              </div>
            </div>

            {/* Hero Right Panel: Live Sky & Breaking Pulse */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/8 p-5 backdrop-blur-sm">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D6A84B]">
                    <Flame className="h-4 w-4" />
                    {t.sections.breakingNews}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#cbd5e1]">
                    {isLiveNews ? "Live RSS Sync" : "Demo Archive"}
                  </span>
                </div>
                <div className="space-y-3">
                  {(breaking.length > 0 ? breaking : initialNews.slice(0, 3)).map((item) => (
                    <Link
                      key={item.externalId}
                      href="/news"
                      className="block rounded-xl border border-white/10 bg-[#0b1e30]/70 p-3 transition-colors hover:border-[#D6A84B]/50"
                    >
                      <div className="mb-1 flex items-center justify-between text-[11px] text-[#94a3b8]">
                        <span className="font-semibold text-[#5eead4]">{item.category}</span>
                        <span>{formatRelativeDate(item.publishedAt)}</span>
                      </div>
                      <p className="text-sm font-medium leading-snug text-white line-clamp-2">
                        {language === "hi" && item.headlineHi
                          ? item.headlineHi
                          : item.headline}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D6A84B]/30 bg-[#0b1e30]/80 p-4 text-xs text-[#cbd5e1]">
                <p className="mb-1 font-semibold text-[#D6A84B]">
                  Astronomical Sky Snapshot (Lahiri Sidereal)
                </p>
                <p>{skySummary}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6">
        {/* TRENDING NEWS STRIP */}
        <section aria-labelledby="trending-heading">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#0F766E]" />
              <h2 id="trending-heading" className="text-2xl font-bold tracking-tight">
                {t.sections.trendingNews}
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]"
            >
              <span>All stories</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trending.map((item) => (
              <Card key={item.externalId} className="flex flex-col justify-between p-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <Badge variant="teal">{item.category}</Badge>
                    <span className="text-[var(--text-secondary)]">
                      {formatRelativeDate(item.publishedAt)}
                    </span>
                  </div>
                  <h3 className="mb-2 text-sm font-bold leading-snug line-clamp-3">
                    {language === "hi" && item.headlineHi ? item.headlineHi : item.headline}
                  </h3>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                  <span className="truncate font-medium text-[var(--text-secondary)]">
                    {item.sourceName}
                  </span>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]"
                  >
                    Source →
                  </a>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* DAILY HOROSCOPE + AI ASSISTANT PREVIEW */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Daily Horoscope Card */}
          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <Badge variant="gold" className="mb-1.5">
                  Zodiac Pulse
                </Badge>
                <CardTitle className="text-xl">{t.sections.dailyHoroscope}</CardTitle>
              </div>
              <Link href={`/astrology?tab=horoscope&sign=${selectedSign}`}>
                <Button variant="outline" size="sm">
                  Full Horoscopes →
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              {/* Zodiac Selector Pills */}
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Zodiac sign selector">
                {ZODIAC_SIGNS.map((sign) => (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => setSelectedSign(sign.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedSign === sign.id
                        ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                        : "bg-[var(--bg-page)] text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    <span>{sign.symbol}</span>
                    <span>{language === "hi" ? sign.hi : sign.name}</span>
                  </button>
                ))}
              </div>

              {horoscope && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-bold text-[#102A43] dark:text-[#F5F7F4]">
                      {activeSignMeta.symbol}{" "}
                      {language === "hi" ? activeSignMeta.hi : activeSignMeta.name}{" "}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">
                        ({activeSignMeta.dates})
                      </span>
                    </p>
                    <div className="flex gap-2 text-xs">
                      <Badge variant="teal">Lucky #{horoscope.luckyNumber}</Badge>
                      <Badge variant="gold">{horoscope.luckyColor}</Badge>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-main)]">
                    {horoscope.overview}
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">
                    {horoscope.planetaryTransitNote} • Cultural interpretation, not scientific proof.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Assistant Preview */}
          <Card className="flex flex-col justify-between bg-[#102A43] text-white lg:col-span-5">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E]">
                <Sparkles className="h-5 w-5 text-[#D6A84B]" />
              </div>
              <CardTitle className="text-xl text-white">{t.sections.aiPreview}</CardTitle>
              <p className="text-sm text-[#cbd5e1]">
                Ask retrieval-grounded questions about today’s news, request plain-language
                explainers, or interpret your calculated Kundli chart.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {[
                  "Summarize today’s top technology & India briefs",
                  "Explain my Sidereal Moon sign and Nakshatra",
                  "Translate key science headlines into Hindi",
                ].map((prompt) => (
                  <Link
                    key={prompt}
                    href={`/assistant?q=${encodeURIComponent(prompt)}`}
                    className="block rounded-xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-xs font-medium text-[#e2e8f0] transition-colors hover:border-[#D6A84B] hover:bg-white/15"
                  >
                    “{prompt}” →
                  </Link>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  router.push(
                    aiPreviewInput.trim()
                      ? `/assistant?q=${encodeURIComponent(aiPreviewInput.trim())}`
                      : "/assistant"
                  );
                }}
                className="flex gap-2"
              >
                <input
                  value={aiPreviewInput}
                  onChange={(e) => setAiPreviewInput(e.target.value)}
                  placeholder="Ask Orbitly AI anything..."
                  className="h-10 flex-1 rounded-xl bg-white/10 px-3 text-xs text-white placeholder:text-[#94a3b8] focus-visible:outline-2 focus-visible:outline-[#D6A84B]"
                />
                <Button type="submit" variant="gold" size="sm" className="h-10 px-4">
                  Ask
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        {/* LATEST 60-WORD NEWS */}
        <section aria-labelledby="latest-news-heading">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="latest-news-heading" className="text-2xl font-bold tracking-tight">
                {t.sections.latestNews}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Source: {providerName} {!isLiveNews && "• Demo Archive Mode"}
              </p>
            </div>
            <Link href="/news">
              <Button variant="outline" size="sm">
                Open Full News Feed →
              </Button>
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {latest.map((article) => (
              <NewsCard
                key={article.externalId}
                article={article}
                isBookmarked={bookmarkedIds.has(article.externalId)}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        </section>

        {/* PERSONALIZED RECOMMENDATIONS & FEATURED ASTROLOGY */}
        <section className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <Badge variant="teal" className="w-fit">
                {session?.user ? "Tailored to Your Interests" : "Curated Highlights"}
              </Badge>
              <CardTitle>{t.sections.personalized}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {personalizedNews.map((item) => (
                <div
                  key={item.externalId}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3.5"
                >
                  <div>
                    <Badge variant="neutral" className="mb-1.5">
                      {item.category}
                    </Badge>
                    <h4 className="text-sm font-semibold leading-snug">{item.headline}</h4>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {item.sourceName}
                    </p>
                  </div>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]"
                  >
                    Read →
                  </a>
                </div>
              ))}
              <Link href="/profile" className="inline-block text-xs font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]">
                Manage your topic interests in Profile →
              </Link>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <Badge variant="gold" className="w-fit">
                Astronomical Precision
              </Badge>
              <CardTitle>{t.sections.featuredAstrology}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Free Vedic Kundli",
                  desc: "Compute exact Sidereal Lagna, houses, Nakshatra & planetary degrees.",
                  href: "/astrology?tab=kundli",
                },
                {
                  title: "Multi-Period Horoscopes",
                  desc: "Daily, weekly, monthly & yearly readings in English and Hindi.",
                  href: "/astrology?tab=horoscope",
                },
                {
                  title: "Zodiac Compatibility",
                  desc: "Guna-inspired compatibility & elemental synergy insights.",
                  href: "/astrology?tab=compatibility",
                },
                {
                  title: "Numerology Blueprint",
                  desc: "Life Path, Expression, Soul Urge & Birthday archetypes.",
                  href: "/astrology?tab=numerology",
                },
              ].map((tool) => (
                <Link
                  key={tool.title}
                  href={tool.href}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 transition-colors hover:border-[#0F766E]"
                >
                  <p className="font-semibold text-sm text-[var(--text-main)]">{tool.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {tool.desc}
                  </p>
                </Link>
              ))}
            </CardContent>
          </Card>
        </section>

        {/* POPULAR CATEGORIES */}
        <section>
          <h2 className="mb-4 text-xl font-bold tracking-tight">
            {t.sections.popularCategories}
          </h2>
          <div className="flex flex-wrap gap-2">
            {NEWS_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/news?category=${encodeURIComponent(cat)}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition-colors hover:border-[#0F766E] hover:text-[#0F766E]"
              >
                {cat}
              </Link>
            ))}
          </div>
        </section>

        {/* CUSTOMER SUPPORT ENTRY POINT */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0F766E]/12 text-[#0F766E]">
                <Headset className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">{t.sections.supportEntry}</h2>
                <p className="mt-1 max-w-xl text-sm text-[var(--text-secondary)]">
                  Questions about login, Kundli coordinates, news feeds, or bug reports?
                  Chat with Orbitly Support or create a tracked support ticket anytime.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/support">
                <Button variant="teal">Open Support Center</Button>
              </Link>
              <Link href="/support?tab=tickets">
                <Button variant="outline">Create Support Ticket</Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
