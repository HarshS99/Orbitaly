import { NextResponse } from "next/server";
import { searchBirthLocations } from "@/services/astrology/locations";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  return NextResponse.json({ locations: searchBirthLocations(q) });
}
