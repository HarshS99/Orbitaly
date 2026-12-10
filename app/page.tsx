import React from "react";
import { syncAndFetchNews } from "@/services/news-provider";
import { getCurrentPlanetarySummary } from "@/services/astrology/ephemeris";
import { HomeDashboardClient } from "@/components/home/HomeDashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { items, isLive, providerName } = await syncAndFetchNews();
  const skySummary = getCurrentPlanetarySummary();

  return (
    <HomeDashboardClient
      initialNews={items}
      isLiveNews={isLive}
      providerName={providerName}
      skySummary={skySummary}
    />
  );
}
