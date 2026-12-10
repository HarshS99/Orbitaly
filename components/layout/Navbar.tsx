"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Bell,
  Globe,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { OrbitlyLogo } from "./OrbitlyLogo";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { language, setLanguage, theme, toggleTheme, unreadNotifications, t } = useOrbitly();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isStaff = ["admin", "support_agent", "content_manager"].includes(
    session?.user?.role || ""
  );

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/news", label: t.nav.news },
    { href: "/astrology", label: t.nav.astrology },
    { href: "/assistant", label: t.nav.aiAssistant },
    { href: "/saved", label: t.nav.saved },
    { href: "/notifications", label: t.nav.notifications },
    { href: "/support", label: t.nav.support },
    { href: "/profile", label: t.nav.profile },
  ];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const initials = (session?.user?.name || "O")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <OrbitlyLogo className="h-9 w-9" />
          <div className="leading-none">
            <span className="block text-base font-bold tracking-wider text-[#102A43] dark:text-[#F5F7F4]">
              ORBITLY
            </span>
            <span className="hidden text-[10px] font-medium tracking-wide text-[#0F766E] dark:text-[#5eead4] sm:block">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Global Search (Desktop) */}
        <form
          onSubmit={handleGlobalSearch}
          className="relative hidden max-w-xs flex-1 lg:flex xl:max-w-sm"
          role="search"
        >
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label="Global Search"
            className="h-9 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-4 text-xs text-[var(--text-main)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          />
        </form>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            aria-label="Toggle language between English and Hindi"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#0F766E]" />
            <span>{language === "en" ? "EN" : "हिन्दी"}</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4 text-[#102A43]" />
            ) : (
              <Sun className="h-4 w-4 text-[#D6A84B]" />
            )}
          </button>

          {/* Notifications Bell */}
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D6A84B] px-1 text-[10px] font-bold text-[#102A43]">
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            )}
          </Link>

          {/* Auth / User Avatar */}
          {session?.user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              {isStaff && (
                <Link href="/admin">
                  <Button variant="gold" size="sm" className="h-9 gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{t.nav.admin}</span>
                  </Button>
                </Link>
              )}
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] py-1 pl-1 pr-2.5 hover:bg-[var(--bg-muted)]"
              >
                <Avatar className="h-7 w-7">
                  <AvatarImage src={session.user.image || ""} alt={session.user.name || "User"} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="max-w-[96px] truncate text-xs font-medium">
                  {session.user.name?.split(" ")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="Log out"
                title={t.nav.logout}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link href="/login">
                <Button variant="outline" size="sm" className="h-9">
                  {t.nav.login}
                </Button>
              </Link>
              <Link href="/signup">
                <Button variant="teal" size="sm" className="h-9">
                  {t.nav.signup}
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] md:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Primary Navigation Strip */}
      <nav
        aria-label="Main navigation"
        className="hidden border-t border-[var(--border-subtle)] bg-[var(--bg-page)]/70 md:block"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
          {navLinks.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
          {isStaff && (
            <Link
              href="/admin"
              className={cn(
                "ml-auto whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-[#D6A84B] text-[#102A43]"
                  : "text-[#8a6212] hover:bg-[#D6A84B]/15 dark:text-[#e0b65e]"
              )}
            >
              {t.nav.admin} Dashboard
            </Link>
          )}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden">
          <form onSubmit={handleGlobalSearch} className="relative mb-3" role="search">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] pl-9 pr-3 text-sm"
            />
          </form>

          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-medium",
                    active
                      ? "bg-[#102A43] text-white dark:bg-[#0F766E]"
                      : "bg-[var(--bg-page)] text-[var(--text-main)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {isStaff && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 rounded-lg bg-[#D6A84B]/20 px-3 py-2 text-sm font-semibold text-[#8a6212] dark:text-[#e0b65e]"
              >
                {t.nav.admin} Dashboard
              </Link>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
            {session?.user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex flex-1 items-center gap-2 text-sm font-medium"
                >
                  <UserIcon className="h-4 w-4 text-[#0F766E]" />
                  <span>{session.user.name}</span>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                >
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="outline" className="w-full">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="teal" className="w-full">
                    {t.nav.signup}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
