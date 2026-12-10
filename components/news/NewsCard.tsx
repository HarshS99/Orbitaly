"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  ExternalLink,
  Share2,
  Volume2,
  Square,
  Sparkles,
  ListChecks,
  Languages,
  MessageSquare,
  Loader2,
  Check,
} from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/utils";
import type { NormalizedNewsItem } from "@/services/news-provider";

interface NewsCardProps {
  article: NormalizedNewsItem;
  isBookmarked?: boolean;
  onToggleBookmark?: (article: NormalizedNewsItem) => void;
  onSelectRelated?: (article: NormalizedNewsItem) => void;
}

export function NewsCard({
  article,
  isBookmarked = false,
  onToggleBookmark,
  onSelectRelated,
}: NewsCardProps) {
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [copied, setCopied] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiModeLabel, setAiModeLabel] = useState("");
  const [qaInput, setQaInput] = useState("");
  const [showQa, setShowQa] = useState(false);

  const displayHeadline =
    language === "hi" && article.headlineHi ? article.headlineHi : article.headline;
  const displaySummary =
    language === "hi" && article.summaryHi ? article.summaryHi : article.summary;

  const recordRead = async () => {
    if (!session?.user) return;
    try {
      await fetch("/api/user/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "read",
          articleExternalId: article.externalId,
          headline: article.headline,
          category: article.category,
          sourceName: article.sourceName,
          sourceUrl: article.sourceUrl,
          imageUrl: article.imageUrl || "",
        }),
      });
    } catch {
      // ignore
    }
  };

  const toggleSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${displayHeadline}. ${displaySummary}`);
    utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = speed;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
    void recordRead();
  };

  const handleShare = async () => {
    const shareText = `${displayHeadline} — ${article.sourceName}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: displayHeadline,
          text: displaySummary,
          url: article.sourceUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${article.sourceUrl}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // cancelled
    }
  };

  const runAiAction = async (
    mode: "simple" | "keypoints" | "translate_hi" | "qa",
    label: string,
    question?: string
  ) => {
    setAiLoading(true);
    setAiModeLabel(label);
    try {
      const res = await fetch("/api/news/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: article.headline,
          summary: article.summary,
          sourceName: article.sourceName,
          mode,
          question,
          language,
        }),
      });
      const data = await res.json();
      setAiOutput(data.output || data.error || "Unable to summarize right now.");
      void recordRead();
    } catch {
      setAiOutput("Network error running AI helper.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Editorial Header Media */}
      <div className="relative h-44 w-full overflow-hidden bg-[#102A43]">
        {article.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.imageUrl}
            alt={displayHeadline}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-[linear-gradient(135deg,#102A43_0%,#0F766E_100%)] p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                {article.category}
              </span>
              <span className="text-[11px] text-[#D6A84B]">60-Word Brief</span>
            </div>
            <p className="font-serif text-xl leading-snug text-white/95 line-clamp-2">
              {displayHeadline}
            </p>
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="default" className="bg-[#102A43]/90 text-white">
            {article.category}
          </Badge>
          {article.isBreaking && (
            <Badge variant="gold" className="bg-[#D6A84B] text-[#102A43]">
              Breaking
            </Badge>
          )}
          {article.isDemoFallback && (
            <Badge variant="neutral" className="bg-white/90 text-[#102A43]">
              Demo Archive
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[#0F766E] dark:text-[#5eead4]">
            {article.sourceName}
          </span>
          <time dateTime={article.publishedAt}>{formatRelativeDate(article.publishedAt)}</time>
        </div>

        <h3 className="mb-2.5 text-lg font-bold leading-snug text-[var(--text-main)]">
          {displayHeadline}
        </h3>

        <p className="mb-4 flex-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          {displaySummary}
        </p>

        {/* Listen-to-News + Utility Row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-subtle)] py-2.5">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant={speaking ? "gold" : "outline"}
              size="sm"
              onClick={toggleSpeech}
              aria-label={speaking ? t.news.stopListening : t.news.listen}
            >
              {speaking ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>{t.news.stopListening}</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>{t.news.listen}</span>
                </>
              )}
            </Button>
            <select
              aria-label="Audio playback speed"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 text-xs"
            >
              <option value={0.85}>0.85x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            {onToggleBookmark && (
              <Button
                type="button"
                variant={isBookmarked ? "teal" : "ghost"}
                size="sm"
                onClick={() => onToggleBookmark(article)}
                aria-label={isBookmarked ? t.news.saved : t.news.save}
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {isBookmarked ? t.news.saved : t.news.save}
                </span>
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={handleShare}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#0F766E]" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{copied ? "Copied" : t.news.share}</span>
            </Button>
          </div>
        </div>

        {/* AI Micro-actions */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => runAiAction("simple", "Simple Explanation")}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-page)] px-2.5 py-1 text-xs font-medium text-[var(--text-main)] hover:bg-[#0F766E]/10 hover:text-[#0F766E] cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#D6A84B]" />
            <span>{t.news.explainSimple}</span>
          </button>
          <button
            type="button"
            onClick={() => runAiAction("keypoints", "Key Points")}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-page)] px-2.5 py-1 text-xs font-medium text-[var(--text-main)] hover:bg-[#0F766E]/10 hover:text-[#0F766E] cursor-pointer"
          >
            <ListChecks className="h-3 w-3 text-[#0F766E]" />
            <span>{t.news.keyPoints}</span>
          </button>
          <button
            type="button"
            onClick={() => runAiAction("translate_hi", "हिन्दी अनुवाद")}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-page)] px-2.5 py-1 text-xs font-medium text-[var(--text-main)] hover:bg-[#0F766E]/10 hover:text-[#0F766E] cursor-pointer"
          >
            <Languages className="h-3 w-3 text-[#102A43] dark:text-[#D6A84B]" />
            <span>हिन्दी</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQa((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-page)] px-2.5 py-1 text-xs font-medium text-[var(--text-main)] hover:bg-[#0F766E]/10 hover:text-[#0F766E] cursor-pointer"
          >
            <MessageSquare className="h-3 w-3 text-[#0F766E]" />
            <span>{t.news.askAboutArticle}</span>
          </button>
        </div>

        {showQa && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (qaInput.trim()) void runAiAction("qa", "Article Q&A", qaInput.trim());
            }}
            className="mb-3 flex gap-1.5"
          >
            <input
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              placeholder="Ask a question about this brief..."
              className="h-8 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 text-xs"
            />
            <Button type="submit" variant="teal" size="sm" disabled={aiLoading}>
              Ask
            </Button>
          </form>
        )}

        {(aiLoading || aiOutput) && (
          <div className="mb-3 rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/5 p-3 text-xs leading-relaxed">
            <div className="mb-1 flex items-center justify-between font-semibold text-[#0F766E] dark:text-[#5eead4]">
              <span>{aiModeLabel}</span>
              {aiOutput && (
                <button
                  type="button"
                  onClick={() => setAiOutput(null)}
                  className="text-[11px] text-[var(--text-secondary)] hover:underline cursor-pointer"
                >
                  Close
                </button>
              )}
            </div>
            {aiLoading ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing article...
              </span>
            ) : (
              <p className="whitespace-pre-wrap text-[var(--text-main)]">{aiOutput}</p>
            )}
          </div>
        )}

        {/* Attribution Footer */}
        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void recordRead()}
            className="inline-flex items-center gap-1 font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]"
          >
            <span>{t.news.readFull}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <div className="flex items-center gap-2">
            {onSelectRelated && (
              <button
                type="button"
                onClick={() => {
                  void recordRead();
                  onSelectRelated(article);
                }}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:underline cursor-pointer"
              >
                Related
              </button>
            )}
            <Link
              href={`/assistant?topic=news&q=${encodeURIComponent(
                `Explain this story simply: ${article.headline}`
              )}`}
              className="text-xs font-medium text-[#102A43] hover:underline dark:text-[#D6A84B]"
            >
              Open in AI →
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
