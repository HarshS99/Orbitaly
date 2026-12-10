import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IHoroscope {
  userId?: string | null;
  sign: string;
  period: "daily" | "weekly" | "monthly" | "yearly";
  periodKey: string;
  language: "en" | "hi";
  overview: string;
  career: string;
  relationships: string;
  wellness: string;
  luckyColor: string;
  luckyNumber: number;
  planetaryTransitNote: string;
  isSavedByUser: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const Horoscope: JsonModel<IHoroscope> = createJsonModel<IHoroscope>("horoscopes", {
  userId: null,
  language: "en",
  isSavedByUser: false,
});
