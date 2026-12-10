"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Newspaper, Stars, HelpCircle, FolderOpen, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function SearchInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const qParam = searchParams.get("q") || "";
  const [query, setQuery] = useState(qParam);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    articles: Array<{
      externalId: string;
      headline: string;
      summary: string;
      category: string;
      sourceName: string;
      sourceUrl: string;
    }>;
    categories: string[];
    astrology: Array<{ title: string; href: string; tag: string }>;
    help: Array<{ id: string; question: string; category: string; href: string }>;
  }>({ articles: [], categories: [], astrology: [], help: [] });

  useEffect(() => {
    setQuery(qParam);
    if (!qParam.trim()) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(qParam.trim())}`);
        if (res.ok && active) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [qParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-serif text-3xl">Global Search</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Search across Orbitly news briefs, categories, astrology tools, and help docs.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try 'India', 'Kundli', 'Aries', 'password'..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="teal">
          Search
        </Button>
      </form>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#0F766E]" />
          <span>Searching Orbitly...</span>
        </div>
      ) : qParam ? (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Newspaper className="h-4 w-4 text-[#0F766E]" />
                News Articles ({results.articles.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {results.articles.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No matching articles.</p>
              ) : (
                results.articles.map((a) => (
                  <div
                    key={a.externalId}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <Badge variant="teal">{a.category}</Badge>
                      <span className="text-xs text-[var(--text-secondary)]">{a.sourceName}</span>
                    </div>
                    <p className="text-sm font-semibold">{a.headline}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{a.summary}</p>
                    <a
                      href={a.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-[#0F766E] hover:underline"
                    >
                      Read original source →
                    </a>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stars className="h-4 w-4 text-[#D6A84B]" />
                Astrology & Zodiac ({results.astrology.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {results.astrology.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No astrology matches.</p>
              ) : (
                results.astrology.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="flex items-center justify-between rounded-lg bg-[var(--bg-page)] px-3 py-2 text-xs hover:bg-[var(--bg-muted)]"
                  >
                    <span className="font-medium">{item.title}</span>
                    <Badge variant="gold">{item.tag}</Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <HelpCircle className="h-4 w-4 text-[#0F766E]" />
                Help & Categories ({results.help.length + results.categories.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {results.categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/news?category=${encodeURIComponent(cat)}`}
                  className="flex items-center gap-2 rounded-lg bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)]"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>News Category: {cat}</span>
                </Link>
              ))}
              {results.help.map((h) => (
                <Link
                  key={h.id}
                  href={h.href}
                  className="block rounded-lg bg-[var(--bg-page)] px-3 py-2 text-xs hover:bg-[var(--bg-muted)]"
                >
                  <span className="font-semibold text-[#0F766E]">[{h.category}] </span>
                  {h.question}
                </Link>
              ))}
              {results.help.length === 0 && results.categories.length === 0 && (
                <p className="text-xs text-[var(--text-secondary)]">No help or category matches.</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading search...</div>}>
      <SearchInner />
    </Suspense>
  );
}
