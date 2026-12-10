import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.url;
  const routes = [
    "",
    "/news",
    "/astrology",
    "/assistant",
    "/support",
    "/search",
    "/saved",
    "/notifications",
    "/profile",
    "/login",
    "/signup",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/news" || route === "" ? "hourly" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}
