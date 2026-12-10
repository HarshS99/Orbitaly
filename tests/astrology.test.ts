import { describe, it, expect } from "vitest";
import {
  calculateBirthChart,
  calculateLahiriAyanamsa,
  getCurrentPlanetarySummary,
} from "@/services/astrology/ephemeris";
import {
  buildHoroscopeReading,
  calculateZodiacCompatibility,
  calculateNumerology,
} from "@/services/astrology/interpretations";
import { searchBirthLocations } from "@/services/astrology/locations";

describe("Astronomical Ephemeris & Kundli Engine", () => {
  it("computes Lahiri ayanamsa accurately near J2000", () => {
    const ayanamsa = calculateLahiriAyanamsa(new Date("2000-01-01T12:00:00Z"));
    expect(ayanamsa).toBeGreaterThan(23.8);
    expect(ayanamsa).toBeLessThan(23.9);
  });

  it("computes deterministic Sidereal Kundli with 9 planets and 12 houses", () => {
    const chart = calculateBirthChart({
      dateOfBirth: "1995-08-15",
      birthTime: "08:30",
      latitude: 28.6139,
      longitude: 77.209,
      timezoneOffsetMinutes: 330,
    });

    expect(chart.planets).toHaveLength(9);
    expect(chart.houses).toHaveLength(12);
    expect(chart.ascendantDegree).toBeGreaterThanOrEqual(0);
    expect(chart.ascendantDegree).toBeLessThan(30);
    expect(chart.nakshatra.length).toBeGreaterThan(2);

    // Rahu & Ketu must be 180 degrees apart
    const rahu = chart.planets.find((p) => p.planet === "Rahu")!;
    const ketu = chart.planets.find((p) => p.planet === "Ketu")!;
    const diff = Math.abs(Math.abs(rahu.longitude - ketu.longitude) - 180);
    expect(diff).toBeLessThan(0.05);
  });

  it("provides live sidereal sky summary and birthplace autocomplete", () => {
    const sky = getCurrentPlanetarySummary();
    expect(sky).toContain("Live Sidereal Sky:");
    const delhi = searchBirthLocations("Delhi");
    expect(delhi.length).toBeGreaterThan(0);
    expect(delhi[0].timezoneOffsetMinutes).toBe(330);
  });

  it("computes bilingual horoscopes, compatibility, and numerology", () => {
    const enH = buildHoroscopeReading({ sign: "aries", period: "daily", language: "en" });
    const hiH = buildHoroscopeReading({ sign: "aries", period: "daily", language: "hi" });
    expect(enH.overview.length).toBeGreaterThan(20);
    expect(hiH.overview).toContain("मेष");

    const compat = calculateZodiacCompatibility("aries", "leo");
    expect(compat.gunaScore).toBeGreaterThanOrEqual(14);
    expect(compat.gunaScore).toBeLessThanOrEqual(36);

    const num = calculateNumerology("Aarav Sharma", "1995-08-15");
    expect(num.lifePath.number).toBeGreaterThan(0);
  });
});
