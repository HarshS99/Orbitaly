import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { BirthProfile } from "@/models";
import { KundliChartSvg } from "@/components/astrology/KundliChartSvg";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SharedAstrologyReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const db = await connectDB();
  if (!db) notFound();

  const profile = await BirthProfile.findOne({
    shareToken: token,
    isPublicShare: true,
  }).lean();

  if (!profile) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="gold" className="mb-2">
            Shared Orbitly Kundli Report
          </Badge>
          <h1 className="font-serif text-3xl">{profile.name} — Birth Chart</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            {profile.dateOfBirth} • {profile.birthTime} • {profile.birthPlace}
          </p>
        </div>
        <Link href="/astrology">
          <Button variant="teal">Generate Your Own Kundli</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sidereal Summary (Lahiri Ayanamsa: {profile.ayanamsa}°)</CardTitle>
        </CardHeader>
        <CardContent className="grid items-center gap-6 md:grid-cols-2">
          <KundliChartSvg
            ascendantSignIndex={profile.houses[0]?.signIndex ?? 0}
            ascendantSign={profile.ascendantSign}
            planets={profile.planets}
          />
          <div className="space-y-2 text-sm">
            <p><strong>Ascendant (Lagna):</strong> {profile.ascendantSign} ({profile.ascendantDegree}°)</p>
            <p><strong>Sun Sign:</strong> {profile.sunSign}</p>
            <p><strong>Moon Sign (Rashi):</strong> {profile.moonSign}</p>
            <p><strong>Birth Nakshatra:</strong> {profile.nakshatra}</p>
            <p className="pt-2 text-xs text-[var(--text-secondary)]">
              Traditional cultural interpretation based on deterministic astronomical positions ({profile.engineUsed}).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
