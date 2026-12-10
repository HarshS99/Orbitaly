import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IDailyDigest {
  userId: string;
  digestDate: string;
  language: "en" | "hi";
  zodiacSign: string;
  topStories: Array<{ title: string; category: string; sourceName: string; url: string }>;
  techHighlights: Array<{ title: string; sourceName: string; url: string }>;
  businessUpdates: Array<{ title: string; sourceName: string; url: string }>;
  horoscopeSummary: string;
  createdAt: Date;
}

export const DailyDigest: JsonModel<IDailyDigest> = createJsonModel<IDailyDigest>("daily_digests", {
  language: "en",
  zodiacSign: "aries",
  topStories: [],
  techHighlights: [],
  businessUpdates: [],
  horoscopeSummary: "",
});
