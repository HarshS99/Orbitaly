import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IUserPreference {
  userId: string;
  language: "en" | "hi";
  theme: "light" | "dark";
  textScale: "normal" | "large" | "xlarge";
  interests: string[];
  zodiacSign: string;
  saveSearchHistory: boolean;
  digestFrequency: "daily" | "weekly" | "off";
  notifications: {
    consentGiven: boolean;
    breakingNews: boolean;
    dailyHoroscope: boolean;
    recommendations: boolean;
    savedTopics: boolean;
    supportTickets: boolean;
    accountSecurity: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

export const UserPreference: JsonModel<IUserPreference> = createJsonModel<IUserPreference>("preferences", {
  language: "en",
  theme: "light",
  textScale: "normal",
  interests: ["Technology", "India", "Science"],
  zodiacSign: "aries",
  saveSearchHistory: true,
  digestFrequency: "daily",
  notifications: {
    consentGiven: true,
    breakingNews: true,
    dailyHoroscope: true,
    recommendations: true,
    savedTopics: true,
    supportTickets: true,
    accountSecurity: true,
  },
});
