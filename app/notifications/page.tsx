"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { formatRelativeDate } from "@/lib/utils";

interface NotifItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { status } = useSession();
  const { refreshNotificationsCount } = useOrbitly();
  const [items, setItems] = useState<NotifItem[]>([]);
  const [prefs, setPrefs] = useState({
    consentGiven: true,
    breakingNews: true,
    dailyHoroscope: true,
    recommendations: true,
    savedTopics: true,
    supportTickets: true,
    accountSecurity: true,
  });

  const loadData = async () => {
    const [notifRes, prefRes] = await Promise.all([
      fetch("/api/notifications"),
      fetch("/api/notifications/preferences"),
    ]);
    if (notifRes.ok) {
      const d = await notifRes.json();
      setItems(d.notifications || []);
    }
    if (prefRes.ok) {
      const p = await prefRes.json();
      if (p.notifications) setPrefs(p.notifications);
    }
    await refreshNotificationsCount();
  };

  useEffect(() => {
    if (status === "authenticated") void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const updatePref = async (key: keyof typeof prefs, val: boolean) => {
    const next = { ...prefs, [key]: val };
    setPrefs(next);
    await fetch("/api/notifications/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: val }),
    });
  };

  if (status === "unauthenticated") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <Bell className="mx-auto mb-3 h-10 w-10 text-[#0F766E]" />
          <h1 className="text-2xl font-bold">Smart Notifications</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Log in to view breaking alerts, daily horoscope updates, support ticket replies, and manage consent preferences.
          </p>
          <Link href="/login?next=/notifications" className="mt-5 inline-block">
            <Button variant="teal">Log In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-serif text-3xl">Smart Notifications</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Real-time updates for news, horoscopes, support tickets, and account security.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await fetch("/api/notifications", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "mark_all_read" }),
            });
            await loadData();
          }}
        >
          <CheckCheck className="h-4 w-4" />
          Mark All Read
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Feed */}
        <div className="space-y-3 lg:col-span-7">
          {items.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--text-secondary)]">
              You are all caught up — no notifications right now.
            </Card>
          ) : (
            items.map((n) => (
              <Card
                key={n._id}
                className={`p-4 ${!n.isRead ? "border-l-4 border-l-[#0F766E]" : "opacity-85"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <Badge variant={n.isRead ? "neutral" : "teal"}>
                        {n.type.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {formatRelativeDate(n.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold">{n.title}</h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.message}</p>
                    {n.link && (
                      <Link
                        href={n.link}
                        onClick={async () => {
                          await fetch("/api/notifications", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "mark_read",
                              notificationId: n._id,
                            }),
                          });
                        }}
                        className="mt-2 inline-block text-xs font-semibold text-[#0F766E] hover:underline"
                      >
                        View details →
                      </Link>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      await fetch("/api/notifications", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "delete",
                          notificationId: n._id,
                        }),
                      });
                      await loadData();
                    }}
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Preferences & Consent */}
        <Card className="h-fit lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Notification Consent & Channels</CardTitle>
            <CardDescription>
              Choose which smart notifications you consent to receive.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {[
              { key: "consentGiven", label: "Enable Orbitly Smart Notifications (Consent)" },
              { key: "breakingNews", label: "Breaking News Alerts" },
              { key: "dailyHoroscope", label: "Daily Horoscope Brief" },
              { key: "recommendations", label: "Personalized Article Recommendations" },
              { key: "savedTopics", label: "Saved Topic Updates" },
              { key: "supportTickets", label: "Support Ticket Replies & Status" },
              { key: "accountSecurity", label: "Account Security Alerts" },
            ].map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium">{row.label}</span>
                <Switch
                  checked={prefs[row.key as keyof typeof prefs]}
                  onCheckedChange={(checked) =>
                    void updatePref(row.key as keyof typeof prefs, checked)
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
