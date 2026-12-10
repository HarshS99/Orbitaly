"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { CheckCircle2, Loader2, ShieldAlert, User as UserIcon } from "lucide-react";
import { NEWS_CATEGORIES, ZODIAC_SIGNS } from "@/config/site";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ProfilePage() {
  const { status } = useSession();
  const { language, setLanguage, theme, setTheme, textScale, setTextScale } = useOrbitly();

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [emailVerified, setEmailVerified] = useState(false);
  const [image, setImage] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [zodiacSign, setZodiacSign] = useState("aries");
  const [digestFrequency, setDigestFrequency] = useState("daily");
  const [saveSearchHistory, setSaveSearchHistory] = useState(true);
  const [stats, setStats] = useState({ savedCount: 0, birthCount: 0, unreadNotifications: 0 });
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/user/profile");
        if (res.ok) {
          const data = await res.json();
          setName(data.user.name || "");
          setEmail(data.user.email || "");
          setRole(data.user.role || "user");
          setEmailVerified(Boolean(data.user.emailVerified));
          setImage(data.user.image || "");
          setStats(data.stats || { savedCount: 0, birthCount: 0, unreadNotifications: 0 });
          if (data.preferences) {
            setInterests(data.preferences.interests || []);
            setZodiacSign(data.preferences.zodiacSign || "aries");
            setDigestFrequency(data.preferences.digestFrequency || "daily");
            setSaveSearchHistory(data.preferences.saveSearchHistory !== false);
          }
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [status]);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
      });
      if (res.ok) {
        const d = await res.json();
        setImage(d.user.image);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner("");
    try {
      await Promise.all([
        fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        }),
        fetch("/api/user/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language,
            theme,
            textScale,
            interests,
            zodiacSign,
            digestFrequency,
            saveSearchHistory,
          }),
        }),
      ]);
      setSavedBanner("Profile & preferences saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Permanently delete your Orbitly account, saved articles, Kundli profiles, and history? This cannot be undone."
      )
    ) {
      return;
    }
    setDeleting(true);
    const res = await fetch("/api/user/profile", { method: "DELETE" });
    if (res.ok) {
      await signOut({ callbackUrl: "/" });
    } else {
      setDeleting(false);
    }
  };

  if (status === "unauthenticated") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <UserIcon className="mx-auto mb-3 h-10 w-10 text-[#0F766E]" />
          <h1 className="text-2xl font-bold">My Profile & Preferences</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Log in to personalize your news categories, zodiac sign, language, and accessibility settings.
          </p>
          <Link href="/login?next=/profile" className="mt-5 inline-block">
            <Button variant="teal">Log In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F766E]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={image} alt={name} />
            <AvatarFallback>{name.slice(0, 2).toUpperCase() || "O"}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{name}</h1>
              <Badge variant="teal" className="capitalize">
                {role.replace("_", " ")}
              </Badge>
              {emailVerified ? (
                <Badge variant="gold">Verified</Badge>
              ) : (
                <Badge variant="neutral">Unverified Email</Badge>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{email}</p>
            <label className="mt-1.5 inline-block cursor-pointer text-xs font-semibold text-[#0F766E] hover:underline">
              Change Profile Photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="flex gap-3 text-center text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
            <p className="text-lg font-bold">{stats.savedCount}</p>
            <span className="text-[var(--text-secondary)]">Saved News</span>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
            <p className="text-lg font-bold">{stats.birthCount}</p>
            <span className="text-[var(--text-secondary)]">Birth Charts</span>
          </div>
        </div>
      </div>

      <form onSubmit={saveAll} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account, Language & Accessibility</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Preferred Language</label>
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Appearance Theme</label>
              <Select
                value={theme}
                onChange={(e) => setTheme(e.target.value as "light" | "dark")}
              >
                <option value="light">Light Editorial Theme</option>
                <option value="dark">Navy & Charcoal Dark Theme</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Accessibility Text Scale</label>
              <Select
                value={textScale}
                onChange={(e) =>
                  setTextScale(e.target.value as "normal" | "large" | "xlarge")
                }
              >
                <option value="normal">Standard (100%)</option>
                <option value="large">Large (110%)</option>
                <option value="xlarge">Extra Large (120%)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Default Zodiac Sign</label>
              <Select value={zodiacSign} onChange={(e) => setZodiacSign(e.target.value)}>
                {ZODIAC_SIGNS.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.symbol} {z.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Daily Digest Frequency</label>
              <Select
                value={digestFrequency}
                onChange={(e) => setDigestFrequency(e.target.value)}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="off">Off</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Personalized News Interests</CardTitle>
            <CardDescription>
              Select topics to prioritize in your &ldquo;For You&rdquo; news feed and Daily Digest.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {NEWS_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#0F766E] text-white"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-page)] hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <div>
                <p className="text-xs font-semibold">Save Search History</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pause storing search queries in your Orbitly history.
                </p>
              </div>
              <Switch checked={saveSearchHistory} onCheckedChange={setSaveSearchHistory} />
            </div>
          </CardContent>
        </Card>

        {savedBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/10 p-3 text-sm text-[#0F766E] dark:text-[#5eead4]">
            <CheckCircle2 className="h-4 w-4" />
            <span>{savedBanner}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="submit" variant="teal" disabled={saving}>
            {saving ? "Saving..." : "Save Profile & Preferences"}
          </Button>

          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={handleDeleteAccount}
          >
            <ShieldAlert className="h-4 w-4" />
            {deleting ? "Deleting..." : "Delete Account Permanently"}
          </Button>
        </div>
      </form>
    </div>
  );
}
