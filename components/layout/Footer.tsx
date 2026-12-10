"use client";

import React from "react";
import Link from "next/link";
import { OrbitlyLogo } from "./OrbitlyLogo";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";

export function Footer() {
  const { t } = useOrbitly();

  return (
    <footer className="mt-16 border-t border-[var(--border-subtle)] bg-[#102A43] text-[#F5F7F4]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <OrbitlyLogo className="h-9 w-9" />
              <div>
                <p className="text-base font-bold tracking-wider">ORBITLY</p>
                <p className="text-xs text-[#D6A84B]">{t.tagline}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#cbd5e1]">
              An independent editorial news, astronomical Kundli, and AI intelligence
              platform built for clarity, verification, and calm daily utility.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D6A84B]">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-[#e2e8f0]">
              <li><Link href="/news" className="hover:text-[#D6A84B]">60-Word News</Link></li>
              <li><Link href="/astrology" className="hover:text-[#D6A84B]">Kundli & Horoscope</Link></li>
              <li><Link href="/assistant" className="hover:text-[#D6A84B]">Orbitly AI Assistant</Link></li>
              <li><Link href="/search" className="hover:text-[#D6A84B]">Global Search</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D6A84B]">
              Account & Support
            </h4>
            <ul className="space-y-2 text-sm text-[#e2e8f0]">
              <li><Link href="/support" className="hover:text-[#D6A84B]">Orbitly Support</Link></li>
              <li><Link href="/saved" className="hover:text-[#D6A84B]">Saved & History</Link></li>
              <li><Link href="/notifications" className="hover:text-[#D6A84B]">Smart Notifications</Link></li>
              <li><Link href="/profile" className="hover:text-[#D6A84B]">Profile & Preferences</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#D6A84B]">
              Standards & Policies
            </h4>
            <ul className="space-y-2 text-xs leading-relaxed text-[#cbd5e1]">
              <li>News summaries link back to original publishers and preserve attribution.</li>
              <li>Astrology readings represent traditional cultural interpretation, not scientific proof.</li>
              <li>Contact: support@orbitly.app</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#94a3b8] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Orbitly Platform. All rights reserved.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/support" className="hover:text-white">Help Center</Link>
            <Link href="/profile" className="hover:text-white">Privacy Controls</Link>
            <Link href="/sitemap.xml" className="hover:text-white">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
