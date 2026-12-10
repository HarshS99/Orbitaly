import * as Astronomy from "astronomy-engine";

export const SIDEREAL_SIGNS = [
  { name: "Aries", hi: "मेष", ruler: "Mars" },
  { name: "Taurus", hi: "वृषभ", ruler: "Venus" },
  { name: "Gemini", hi: "मिथुन", ruler: "Mercury" },
  { name: "Cancer", hi: "कर्क", ruler: "Moon" },
  { name: "Leo", hi: "सिंह", ruler: "Sun" },
  { name: "Virgo", hi: "कन्या", ruler: "Mercury" },
  { name: "Libra", hi: "तुला", ruler: "Venus" },
  { name: "Scorpio", hi: "वृश्चिक", ruler: "Mars" },
  { name: "Sagittarius", hi: "धनु", ruler: "Jupiter" },
  { name: "Capricorn", hi: "मकर", ruler: "Saturn" },
  { name: "Aquarius", hi: "कुंभ", ruler: "Saturn" },
  { name: "Pisces", hi: "मीन", ruler: "Jupiter" },
] as const;

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
] as const;

export interface ComputedPlanet {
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

export interface ComputedHouse {
  house: number;
  sign: string;
  signIndex: number;
  startLongitude: number;
}

export interface CalculatedBirthChart {
  utcTimestamp: string;
  ayanamsa: number;
  ascendantSign: string;
  ascendantSignIndex: number;
  ascendantDegree: number;
  ascendantLongitude: number;
  sunSign: string;
  moonSign: string;
  nakshatra: string;
  planets: ComputedPlanet[];
  houses: ComputedHouse[];
  engineUsed: string;
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Lahiri (Chitrapaksha) Ayanamsa in degrees for a given UTC Date.
 * Base value at J2000.0 (2000-01-01T12:00:00Z): 23.8570° + precession (~50.29"/year).
 */
export function calculateLahiriAyanamsa(date: Date): number {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const yearsSinceJ2000 = (date.getTime() - j2000Ms) / (365.24219 * 86400 * 1000);
  return 23.8570 + yearsSinceJ2000 * (50.29 / 3600);
}

function getNakshatraAndPada(siderealLon: number): { nakshatra: string; pada: number } {
  const norm = normalizeDeg(siderealLon);
  const nakSpan = 360 / 27; // 13°20'
  const nakIndex = Math.floor(norm / nakSpan) % 27;
  const withinNak = norm - nakIndex * nakSpan;
  const pada = Math.floor(withinNak / (nakSpan / 4)) + 1;
  return {
    nakshatra: NAKSHATRAS[nakIndex],
    pada: Math.min(4, Math.max(1, pada)),
  };
}

function getMeanRahuLongitudeTropical(date: Date): number {
  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const T = (date.getTime() - j2000Ms) / (36525 * 86400 * 1000);
  return normalizeDeg(125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000);
}

function calculateTropicalAscendant(
  date: Date,
  latitudeDeg: number,
  longitudeDeg: number
): number {
  const gmstHours = Astronomy.SiderealTime(date);
  const ramcDeg = normalizeDeg(gmstHours * 15 + longitudeDeg);
  const ramcRad = (ramcDeg * Math.PI) / 180;
  const latRad = (latitudeDeg * Math.PI) / 180;

  const j2000Ms = Date.UTC(2000, 0, 1, 12, 0, 0);
  const T = (date.getTime() - j2000Ms) / (36525 * 86400 * 1000);
  const epsDeg = 23.4392911 - 0.0130042 * T;
  const epsRad = (epsDeg * Math.PI) / 180;

  const y = Math.cos(ramcRad);
  const x = -(Math.sin(epsRad) * Math.tan(latRad) + Math.cos(epsRad) * Math.sin(ramcRad));
  return normalizeDeg((Math.atan2(y, x) * 180) / Math.PI);
}

function getTropicalPlanetLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) {
    return Astronomy.SunPosition(date).elon;
  }
  if (body === Astronomy.Body.Moon) {
    return Astronomy.EclipticGeoMoon(date).lon;
  }
  return Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon;
}

export function localBirthToUtcDate(
  dateOfBirth: string,
  birthTime: string,
  timezoneOffsetMinutes: number
): Date {
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const [hour, minute] = birthTime.split(":").map(Number);
  const utcMs =
    Date.UTC(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0) -
    timezoneOffsetMinutes * 60_000;
  return new Date(utcMs);
}

/**
 * Computes full Sidereal (Lahiri) Kundli chart using astronomy-engine (VSOP87 / ELP2000).
 * Separates deterministic astronomical math from traditional interpretation.
 */
export function calculateBirthChart(input: {
  dateOfBirth: string;
  birthTime: string;
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes: number;
}): CalculatedBirthChart {
  const utcDate = localBirthToUtcDate(
    input.dateOfBirth,
    input.birthTime,
    input.timezoneOffsetMinutes
  );
  const nextHourDate = new Date(utcDate.getTime() + 3600_000);
  const ayanamsa = calculateLahiriAyanamsa(utcDate);

  const tropAsc = calculateTropicalAscendant(utcDate, input.latitude, input.longitude);
  const sidAsc = normalizeDeg(tropAsc - ayanamsa);
  const ascSignIndex = Math.floor(sidAsc / 30) % 12;
  const ascendantDegree = Number((sidAsc % 30).toFixed(2));
  const ascSign = SIDEREAL_SIGNS[ascSignIndex];

  const houses: ComputedHouse[] = Array.from({ length: 12 }, (_, idx) => {
    const signIndex = (ascSignIndex + idx) % 12;
    return {
      house: idx + 1,
      sign: SIDEREAL_SIGNS[signIndex].name,
      signIndex,
      startLongitude: signIndex * 30,
    };
  });

  const planetDefs: Array<{
    name: string;
    hi: string;
    body?: Astronomy.Body;
    node?: "rahu" | "ketu";
  }> = [
    { name: "Sun", hi: "सूर्य", body: Astronomy.Body.Sun },
    { name: "Moon", hi: "चंद्र", body: Astronomy.Body.Moon },
    { name: "Mars", hi: "मंगल", body: Astronomy.Body.Mars },
    { name: "Mercury", hi: "बुध", body: Astronomy.Body.Mercury },
    { name: "Jupiter", hi: "गुरु", body: Astronomy.Body.Jupiter },
    { name: "Venus", hi: "शुक्र", body: Astronomy.Body.Venus },
    { name: "Saturn", hi: "शनि", body: Astronomy.Body.Saturn },
    { name: "Rahu", hi: "राहु", node: "rahu" },
    { name: "Ketu", hi: "केतु", node: "ketu" },
  ];

  const planets: ComputedPlanet[] = planetDefs.map((p) => {
    let tropLon = 0;
    let nextTropLon = 0;

    if (p.body !== undefined) {
      tropLon = getTropicalPlanetLongitude(p.body, utcDate);
      nextTropLon = getTropicalPlanetLongitude(p.body, nextHourDate);
    } else if (p.node === "rahu") {
      tropLon = getMeanRahuLongitudeTropical(utcDate);
      nextTropLon = getMeanRahuLongitudeTropical(nextHourDate);
    } else {
      tropLon = normalizeDeg(getMeanRahuLongitudeTropical(utcDate) + 180);
      nextTropLon = normalizeDeg(getMeanRahuLongitudeTropical(nextHourDate) + 180);
    }

    const sidLon = normalizeDeg(tropLon - ayanamsa);
    const nextSidLon = normalizeDeg(nextTropLon - ayanamsa);
    const delta = ((nextSidLon - sidLon + 540) % 360) - 180;
    const isRetrograde =
      p.name !== "Sun" && p.name !== "Moon" && (p.node ? true : delta < 0);

    const signIndex = Math.floor(sidLon / 30) % 12;
    const signObj = SIDEREAL_SIGNS[signIndex];
    const house = ((signIndex - ascSignIndex + 12) % 12) + 1;
    const { nakshatra, pada } = getNakshatraAndPada(sidLon);

    return {
      planet: p.name,
      planetHi: p.hi,
      sign: signObj.name,
      signHi: signObj.hi,
      signIndex,
      degreeInSign: Number((sidLon % 30).toFixed(2)),
      longitude: Number(sidLon.toFixed(2)),
      nakshatra,
      pada,
      house,
      isRetrograde,
    };
  });

  const sun = planets.find((p) => p.planet === "Sun")!;
  const moon = planets.find((p) => p.planet === "Moon")!;

  return {
    utcTimestamp: utcDate.toISOString(),
    ayanamsa: Number(ayanamsa.toFixed(4)),
    ascendantSign: ascSign.name,
    ascendantSignIndex: ascSignIndex,
    ascendantDegree,
    ascendantLongitude: Number(sidAsc.toFixed(2)),
    sunSign: sun.sign,
    moonSign: moon.sign,
    nakshatra: moon.nakshatra,
    planets,
    houses,
    engineUsed:
      process.env.ASTRO_ENGINE === "swisseph"
        ? "swisseph-compatible (astronomy-engine)"
        : "astronomy-engine (VSOP87/ELP2000 + Lahiri)",
  };
}

export function getCurrentPlanetarySummary(): string {
  const now = new Date();
  const ayanamsa = calculateLahiriAyanamsa(now);
  const sunSid = normalizeDeg(Astronomy.SunPosition(now).elon - ayanamsa);
  const moonSid = normalizeDeg(Astronomy.EclipticGeoMoon(now).lon - ayanamsa);
  const jupSid = normalizeDeg(
    Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Jupiter, now, true)).elon - ayanamsa
  );
  const satSid = normalizeDeg(
    Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Saturn, now, true)).elon - ayanamsa
  );

  const signOf = (lon: number) => SIDEREAL_SIGNS[Math.floor(lon / 30) % 12].name;
  return `Live Sidereal Sky: Sun in ${signOf(sunSid)}, Moon in ${signOf(moonSid)}, Jupiter in ${signOf(jupSid)}, Saturn in ${signOf(satSid)}`;
}
