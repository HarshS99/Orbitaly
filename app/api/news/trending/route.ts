import { NextResponse } from "next/server";
import { syncAndFetchNews } from "@/services/news-provider";

export async function GET() {
  const { items, isLive, providerName } = await syncAndFetchNews();
  const trending = items.filter((i) => i.isTrending).slice(0, 8);
  const breaking = items.filter((i) => i.isBreaking).slice(0, 4);

  return NextResponse.json({
    trending: trending.length > 0 ? trending : items.slice(0, 6),
    breaking: breaking.length > 0 ? breaking : items.slice(0, 3),
    meta: { isLive, providerName },
  });
}
