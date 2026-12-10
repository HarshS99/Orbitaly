import { createJsonModel, type JsonModel } from "@/lib/json-store";

export interface IPlanetPosition {
  planet: string;
  planetHi: string;
  sign: string;
  signHi: string;
  signIndex: number;
  degreeInSign: number;
  longitude: number;
  nakshatra: string;
  pada: number;
  house: number;
  isRetrograde: boolean;
}

export interface IBirthProfile {
  userId: string;
  name: string;
  dateOfBirth: string;
  birthTime: string;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes: number;
  timezoneName: string;
  ayanamsa: number;
  ascendantSign: string;
  ascendantDegree: number;
  sunSign: string;
  moonSign: string;
  nakshatra: string;
  planets: IPlanetPosition[];
  houses: Array<{ house: number; sign: string; signIndex: number; startLongitude: number }>;
  engineUsed: string;
  shareToken: string;
  isPublicShare: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const BirthProfile: JsonModel<IBirthProfile> = createJsonModel<IBirthProfile>("birth_profiles", {
  timezoneName: "Asia/Kolkata",
  planets: [],
  houses: [],
  engineUsed: "astronomy-engine",
  isPublicShare: false,
});
