"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Bookmark,
  Compass,
  HeartHandshake,
  Hash,
  Loader2,
  MapPin,
  Share2,
  Sparkles,
  Stars,
  Trash2,
  Check,
} from "lucide-react";
import { ZODIAC_SIGNS } from "@/config/site";
import { useOrbitly } from "@/components/providers/OrbitlyProvider";
import { KundliChartSvg } from "@/components/astrology/KundliChartSvg";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CalculatedBirthChart } from "@/services/astrology/ephemeris";
import type { BirthLocation } from "@/services/astrology/locations";

interface SavedBirthProfile {
  _id: string;
  name: string;
  dateOfBirth: string;
  birthTime: string;
  birthPlace: string;
  ayanamsa: number;
  ascendantSign: string;
  ascendantDegree: number;
  sunSign: string;
  moonSign: string;
  nakshatra: string;
  planets: CalculatedBirthChart["planets"];
  houses: CalculatedBirthChart["houses"];
  engineUsed: string;
  shareToken: string;
  isPublicShare: boolean;
}

function AstrologyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { language, t } = useOrbitly();

  const defaultTab = searchParams.get("tab") || "kundli";
  const defaultSign = searchParams.get("sign") || "aries";

  const [activeTab, setActiveTab] = useState(defaultTab);

  // Kundli form state
  const [name, setName] = useState("Aarav Sharma");
  const [dob, setDob] = useState("1995-08-15");
  const [birthTime, setBirthTime] = useState("08:30");
  const [placeQuery, setPlaceQuery] = useState("New Delhi");
  const [locationResults, setLocationResults] = useState<BirthLocation[]>([]);
  const [showLocations, setShowLocations] = useState(false);
  const [latitude, setLatitude] = useState(28.6139);
  const [longitude, setLongitude] = useState(77.209);
  const [timezoneOffset, setTimezoneOffset] = useState(330);
  const [timezoneName, setTimezoneName] = useState("Asia/Kolkata");
  const [includeAi, setIncludeAi] = useState(true);

  const [kundliLoading, setKundliLoading] = useState(false);
  const [kundliError, setKundliError] = useState("");
  const [chart, setChart] = useState<CalculatedBirthChart | null>(null);
  const [interpretation, setInterpretation] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState("");

  // Horoscope state
  const [horoscopeSign, setHoroscopeSign] = useState(defaultSign);
  const [horoscopePeriod, setHoroscopePeriod] = useState<
    "daily" | "weekly" | "monthly" | "yearly"
  >("daily");
  const [horoscope, setHoroscope] = useState<{
    signName: string;
    symbol: string;
    overview: string;
    career: string;
    relationships: string;
    wellness: string;
    luckyColor: string;
    luckyNumber: number;
    planetaryTransitNote: string;
  } | null>(null);
  const [savingHoroscope, setSavingHoroscope] = useState(false);
  const [horoscopeSavedMsg, setHoroscopeSavedMsg] = useState("");

  // Compatibility state
  const [signA, setSignA] = useState("aries");
  const [signB, setSignB] = useState("leo");
  const [compatResult, setCompatResult] = useState<{
    gunaScore: number;
    maxScore: number;
    percentage: number;
    relationshipDynamic: string;
    communicationScore: number;
    emotionalScore: number;
    longTermScore: number;
    guidance: string;
  } | null>(null);

  // Numerology state
  const [numName, setNumName] = useState("Aarav Sharma");
  const [numDob, setNumDob] = useState("1995-08-15");
  const [numResult, setNumResult] = useState<{
    lifePath: { number: number; title: string; traits: string };
    expressionNumber: { number: number; title: string; traits: string };
    soulUrgeNumber: { number: number; title: string; traits: string };
    birthdayNumber: { number: number; title: string; traits: string };
    disclaimer: string;
  } | null>(null);

  // Saved birth profiles
  const [savedProfiles, setSavedProfiles] = useState<SavedBirthProfile[]>([]);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);

  // Location autocomplete
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/astrology/locations?q=${encodeURIComponent(placeQuery)}`
        );
        if (res.ok && active) {
          const data = await res.json();
          setLocationResults(data.locations || []);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [placeQuery]);

  // Fetch Horoscope
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/astrology/horoscope?sign=${horoscopeSign}&period=${horoscopePeriod}&language=${language}`
        );
        if (res.ok && active) {
          const data = await res.json();
          setHoroscope(data.horoscope);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [horoscopeSign, horoscopePeriod, language]);

  const loadSavedProfiles = async () => {
    if (!session?.user) return;
    try {
      const res = await fetch("/api/astrology/kundli");
      if (res.ok) {
        const data = await res.json();
        setSavedProfiles(data.profiles || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadSavedProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user]);

  const runKundli = async (save = false) => {
    if (save && !session?.user) {
      router.push("/login?next=/astrology");
      return;
    }
    setKundliError("");
    setSaveFeedback("");
    if (save) setSavingProfile(true);
    else setKundliLoading(true);

    try {
      const res = await fetch("/api/astrology/kundli", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          dateOfBirth: dob,
          birthTime,
          birthPlace: placeQuery,
          latitude,
          longitude,
          timezoneOffsetMinutes: timezoneOffset,
          timezoneName,
          saveProfile: save,
          includeInterpretation: includeAi,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setKundliError(data.error || "Failed to calculate Kundli.");
      } else {
        setChart(data.chart);
        setInterpretation(data.interpretation || "");
        if (save && data.savedProfile) {
          setSaveFeedback("Birth profile saved to your account.");
          await loadSavedProfiles();
        }
      }
    } catch {
      setKundliError("Network error computing birth chart.");
    } finally {
      setKundliLoading(false);
      setSavingProfile(false);
    }
  };

  const saveCurrentHoroscope = async () => {
    if (!session?.user) {
      router.push("/login?next=/astrology?tab=horoscope");
      return;
    }
    setSavingHoroscope(true);
    setHoroscopeSavedMsg("");
    try {
      const res = await fetch("/api/astrology/horoscope", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sign: horoscopeSign,
          period: horoscopePeriod,
          language,
        }),
      });
      if (res.ok) setHoroscopeSavedMsg("Saved to your Horoscope collection!");
    } finally {
      setSavingHoroscope(false);
    }
  };

  const runCompatibility = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/astrology/compatibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signA, signB }),
    });
    const data = await res.json();
    if (res.ok) setCompatResult(data.compatibility);
  };

  const runNumerology = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/astrology/numerology", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: numName, dateOfBirth: numDob }),
    });
    const data = await res.json();
    if (res.ok) setNumResult(data.numerology);
  };

  const toggleShareProfile = async (profile: SavedBirthProfile) => {
    const nextPublic = !profile.isPublicShare;
    const res = await fetch("/api/astrology/kundli", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId: profile._id, isPublicShare: nextPublic }),
    });
    if (res.ok) {
      await loadSavedProfiles();
      if (nextPublic) {
        const shareUrl = `${window.location.origin}/astrology/share/${profile.shareToken}`;
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShareId(profile._id);
        setTimeout(() => setCopiedShareId(null), 2000);
      }
    }
  };

  const deleteSavedProfile = async (id: string) => {
    const res = await fetch(`/api/user/saved?birthProfileId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) await loadSavedProfiles();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge variant="gold" className="mb-2">
          AstroSage-Inspired • Astronomical Sidereal Engine
        </Badge>
        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
          {t.astrology.title}
        </h1>
        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.astrology.disclaimer} Astronomical longitudes are computed deterministically via VSOP87/ELP2000 orbital mechanics and Lahiri Ayanamsa—never fabricated by an AI model.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="kundli">
            <Compass className="mr-1.5 h-4 w-4" />
            {t.astrology.kundliTab}
          </TabsTrigger>
          <TabsTrigger value="horoscope">
            <Stars className="mr-1.5 h-4 w-4" />
            {t.astrology.horoscopeTab}
          </TabsTrigger>
          <TabsTrigger value="compatibility">
            <HeartHandshake className="mr-1.5 h-4 w-4" />
            {t.astrology.compatibilityTab}
          </TabsTrigger>
          <TabsTrigger value="numerology">
            <Hash className="mr-1.5 h-4 w-4" />
            {t.astrology.numerologyTab}
          </TabsTrigger>
          <TabsTrigger value="saved">
            <Bookmark className="mr-1.5 h-4 w-4" />
            {t.astrology.savedProfilesTab}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: FREE KUNDLI */}
        <TabsContent value="kundli" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Birth Details Form */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Birth Details</CardTitle>
                <CardDescription>
                  Enter exact birth date, time, and birthplace for Sidereal Lagna & planetary positions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runKundli(false);
                  }}
                  className="space-y-3.5"
                >
                  <div>
                    <label htmlFor="kundli-name" className="mb-1 block text-xs font-semibold">
                      Full Name
                    </label>
                    <Input
                      id="kundli-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="kundli-dob" className="mb-1 block text-xs font-semibold">
                        Date of Birth
                      </label>
                      <Input
                        id="kundli-dob"
                        type="date"
                        required
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="kundli-time" className="mb-1 block text-xs font-semibold">
                        Exact Birth Time
                      </label>
                      <Input
                        id="kundli-time"
                        type="time"
                        required
                        value={birthTime}
                        onChange={(e) => setBirthTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <label htmlFor="kundli-place" className="mb-1 block text-xs font-semibold">
                      Birthplace Search
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <Input
                        id="kundli-place"
                        required
                        value={placeQuery}
                        onFocus={() => setShowLocations(true)}
                        onChange={(e) => {
                          setPlaceQuery(e.target.value);
                          setShowLocations(true);
                        }}
                        placeholder="Search city (e.g., New Delhi, Mumbai, London)"
                        className="pl-9"
                      />
                    </div>
                    {showLocations && locationResults.length > 0 && (
                      <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-lg">
                        {locationResults.map((loc) => (
                          <button
                            key={`${loc.name}-${loc.latitude}`}
                            type="button"
                            onClick={() => {
                              setPlaceQuery(`${loc.name}, ${loc.stateOrCountry}`);
                              setLatitude(loc.latitude);
                              setLongitude(loc.longitude);
                              setTimezoneOffset(loc.timezoneOffsetMinutes);
                              setTimezoneName(loc.timezoneName);
                              setShowLocations(false);
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-muted)] cursor-pointer"
                          >
                            <span className="font-semibold">{loc.name}</span>
                            <span className="text-[var(--text-secondary)]">
                              {loc.stateOrCountry} ({loc.timezoneName})
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        Latitude
                      </label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={latitude}
                        onChange={(e) => setLatitude(Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        Longitude
                      </label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={longitude}
                        onChange={(e) => setLongitude(Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        TZ Offset (min)
                      </label>
                      <Input
                        type="number"
                        value={timezoneOffset}
                        onChange={(e) => setTimezoneOffset(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[var(--text-main)]">
                    <input
                      type="checkbox"
                      checked={includeAi}
                      onChange={(e) => setIncludeAi(e.target.checked)}
                      className="rounded border-[var(--border-subtle)] accent-[#0F766E]"
                    />
                    <span>Include separate AI traditional interpretation</span>
                  </label>

                  {kundliError && <p className="text-xs text-red-600">{kundliError}</p>}
                  {saveFeedback && (
                    <p className="text-xs font-medium text-[#0F766E] dark:text-[#5eead4]">
                      {saveFeedback}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="submit" variant="teal" className="flex-1" disabled={kundliLoading}>
                      {kundliLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Calculating...
                        </>
                      ) : (
                        t.astrology.generate
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingProfile}
                      onClick={() => void runKundli(true)}
                    >
                      {savingProfile ? "Saving..." : t.astrology.saveProfile}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Computed Chart Output */}
            <div className="space-y-6 lg:col-span-7">
              {chart ? (
                <>
                  <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle>{name} — Sidereal Birth Chart</CardTitle>
                        <CardDescription>
                          Engine: {chart.engineUsed} • Ayanamsa (Lahiri): {chart.ayanamsa}°
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="default">Lagna: {chart.ascendantSign}</Badge>
                        <Badge variant="teal">Moon: {chart.moonSign}</Badge>
                        <Badge variant="gold">Nakshatra: {chart.nakshatra}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="grid items-center gap-6 md:grid-cols-2">
                      <KundliChartSvg
                        ascendantSignIndex={chart.ascendantSignIndex}
                        ascendantSign={chart.ascendantSign}
                        planets={chart.planets}
                      />
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold">Core Highlights</h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl bg-[var(--bg-page)] p-3">
                            <span className="text-[var(--text-secondary)]">Ascendant (Lagna)</span>
                            <p className="mt-0.5 font-bold">
                              {chart.ascendantSign} ({chart.ascendantDegree}°)
                            </p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-page)] p-3">
                            <span className="text-[var(--text-secondary)]">Sun Sign (Sidereal)</span>
                            <p className="mt-0.5 font-bold">{chart.sunSign}</p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-page)] p-3">
                            <span className="text-[var(--text-secondary)]">Moon Sign (Rashi)</span>
                            <p className="mt-0.5 font-bold">{chart.moonSign}</p>
                          </div>
                          <div className="rounded-xl bg-[var(--bg-page)] p-3">
                            <span className="text-[var(--text-secondary)]">Birth Nakshatra</span>
                            <p className="mt-0.5 font-bold">{chart.nakshatra}</p>
                          </div>
                        </div>

                        {interpretation && (
                          <div className="rounded-xl border border-[#0F766E]/25 bg-[#0F766E]/5 p-3.5 text-xs leading-relaxed">
                            <p className="mb-1 flex items-center gap-1.5 font-semibold text-[#0F766E] dark:text-[#5eead4]">
                              <Sparkles className="h-3.5 w-3.5" />
                              Traditional Cultural Interpretation
                            </p>
                            <p className="whitespace-pre-wrap">{interpretation}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Planetary Positions Table */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Planetary Positions (Graha Sthiti)</CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                            <th className="py-2 pr-3">Planet</th>
                            <th className="py-2 pr-3">Sign (Rashi)</th>
                            <th className="py-2 pr-3">Degree</th>
                            <th className="py-2 pr-3">Nakshatra / Pada</th>
                            <th className="py-2 pr-3">House</th>
                            <th className="py-2">Motion</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chart.planets.map((p) => (
                            <tr
                              key={p.planet}
                              className="border-b border-[var(--border-subtle)]/60"
                            >
                              <td className="py-2.5 pr-3 font-semibold">
                                {p.planet} <span className="text-[var(--text-secondary)]">({p.planetHi})</span>
                              </td>
                              <td className="py-2.5 pr-3">
                                {p.sign} ({p.signHi})
                              </td>
                              <td className="py-2.5 pr-3">{p.degreeInSign}°</td>
                              <td className="py-2.5 pr-3">
                                {p.nakshatra} (P{p.pada})
                              </td>
                              <td className="py-2.5 pr-3">House {p.house}</td>
                              <td className="py-2.5">
                                {p.isRetrograde ? (
                                  <Badge variant="gold">Retrograde</Badge>
                                ) : (
                                  <Badge variant="neutral">Direct</Badge>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  {/* House Information Grid */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">12 Houses (Bhava Chakram)</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {chart.houses.map((h) => (
                        <div
                          key={h.house}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-xs"
                        >
                          <p className="font-bold text-[#102A43] dark:text-[#D6A84B]">
                            House {h.house}
                          </p>
                          <p className="mt-0.5 font-medium">{h.sign}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card className="flex h-full min-h-[360px] flex-col items-center justify-center p-8 text-center">
                  <Compass className="mb-3 h-12 w-12 text-[#0F766E]" />
                  <h3 className="text-lg font-bold">Ready to compute your Vedic Kundli</h3>
                  <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
                    Fill in your birth date, time, and city on the left, then click{" "}
                    <strong>{t.astrology.generate}</strong> to see your North-Indian chart,
                    planetary longitudes, Nakshatra, and houses.
                  </p>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: HOROSCOPES */}
        <TabsContent value="horoscope" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Daily, Weekly, Monthly & Yearly Horoscopes</CardTitle>
                <CardDescription>
                  Select any zodiac sign and timeframe to view structured cultural guidance.
                </CardDescription>
              </div>
              <div className="flex gap-1.5">
                {(["daily", "weekly", "monthly", "yearly"] as const).map((p) => (
                  <Button
                    key={p}
                    variant={horoscopePeriod === p ? "teal" : "outline"}
                    size="sm"
                    onClick={() => setHoroscopePeriod(p)}
                    className="capitalize"
                  >
                    {p}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
                {ZODIAC_SIGNS.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setHoroscopeSign(z.id)}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      horoscopeSign === z.id
                        ? "border-[#0F766E] bg-[#0F766E] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-page)] hover:bg-[var(--bg-muted)]"
                    }`}
                  >
                    <span className="text-lg">{z.symbol}</span>
                    <span className="mt-1">{language === "hi" ? z.hi : z.name}</span>
                  </button>
                ))}
              </div>

              {horoscope && (
                <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-bold">
                        {horoscope.symbol} {horoscope.signName} —{" "}
                        <span className="capitalize">{horoscopePeriod}</span>
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {horoscope.planetaryTransitNote}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="gold">Lucky #{horoscope.luckyNumber}</Badge>
                      <Badge variant="teal">{horoscope.luckyColor}</Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={savingHoroscope}
                        onClick={saveCurrentHoroscope}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {savingHoroscope ? "Saving..." : "Save Reading"}
                      </Button>
                    </div>
                  </div>

                  {horoscopeSavedMsg && (
                    <p className="text-xs font-semibold text-[#0F766E] dark:text-[#5eead4]">
                      {horoscopeSavedMsg}
                    </p>
                  )}

                  <p className="text-sm leading-relaxed">{horoscope.overview}</p>

                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-4">
                      <p className="mb-1 text-xs font-bold uppercase text-[#0F766E]">Career</p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {horoscope.career}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-4">
                      <p className="mb-1 text-xs font-bold uppercase text-[#D6A84B]">
                        Relationships
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {horoscope.relationships}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-4">
                      <p className="mb-1 text-xs font-bold uppercase text-[#102A43] dark:text-[#5eead4]">
                        Wellness
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {horoscope.wellness}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: COMPATIBILITY */}
        <TabsContent value="compatibility">
          <Card>
            <CardHeader>
              <CardTitle>Zodiac Compatibility (Guna-Inspired Matching)</CardTitle>
              <CardDescription>
                Compare elemental synergy and communication dynamics between two signs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={runCompatibility} className="grid items-end gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">First Sign</label>
                  <Select value={signA} onChange={(e) => setSignA(e.target.value)}>
                    {ZODIAC_SIGNS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.symbol} {z.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Second Sign</label>
                  <Select value={signB} onChange={(e) => setSignB(e.target.value)}>
                    {ZODIAC_SIGNS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.symbol} {z.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" variant="teal">
                  Calculate Compatibility
                </Button>
              </form>

              {compatResult && (
                <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-2xl font-bold text-[#102A43] dark:text-[#D6A84B]">
                        {compatResult.gunaScore} / {compatResult.maxScore} Gunas ({compatResult.percentage}%)
                      </p>
                      <p className="text-sm font-medium text-[#0F766E] dark:text-[#5eead4]">
                        {compatResult.relationshipDynamic}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                      <span className="text-[var(--text-secondary)]">Communication</span>
                      <p className="mt-1 text-lg font-bold">{compatResult.communicationScore}%</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                      <span className="text-[var(--text-secondary)]">Emotional Harmony</span>
                      <p className="mt-1 text-lg font-bold">{compatResult.emotionalScore}%</p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-3 text-xs">
                      <span className="text-[var(--text-secondary)]">Long-Term Outlook</span>
                      <p className="mt-1 text-lg font-bold">{compatResult.longTermScore}%</p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {compatResult.guidance}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: NUMEROLOGY */}
        <TabsContent value="numerology">
          <Card>
            <CardHeader>
              <CardTitle>Numerology Calculator</CardTitle>
              <CardDescription>
                Compute Life Path, Expression, Soul Urge, and Birthday numbers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={runNumerology} className="grid items-end gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <Input
                    required
                    value={numName}
                    onChange={(e) => setNumName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Date of Birth</label>
                  <Input
                    type="date"
                    required
                    value={numDob}
                    onChange={(e) => setNumDob(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="teal">
                  Calculate Numbers
                </Button>
              </form>

              {numResult && (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: "Life Path", item: numResult.lifePath },
                      { label: "Expression", item: numResult.expressionNumber },
                      { label: "Soul Urge", item: numResult.soulUrgeNumber },
                      { label: "Birthday", item: numResult.birthdayNumber },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
                      >
                        <span className="text-xs font-semibold text-[#0F766E]">
                          {card.label}
                        </span>
                        <p className="mt-1 text-3xl font-bold text-[#102A43] dark:text-[#D6A84B]">
                          {card.item.number}
                        </p>
                        <p className="text-sm font-semibold">{card.item.title}</p>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {card.item.traits}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{numResult.disclaimer}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: SAVED BIRTH PROFILES */}
        <TabsContent value="saved">
          <Card>
            <CardHeader>
              <CardTitle>Saved Birth Profiles & Shareable Reports</CardTitle>
              <CardDescription>
                Private to your account unless you explicitly enable public link sharing.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!session?.user ? (
                <div className="py-6 text-center text-sm">
                  <p className="mb-3 text-[var(--text-secondary)]">
                    Please log in to view and manage your saved birth profiles.
                  </p>
                  <Button variant="teal" onClick={() => router.push("/login?next=/astrology")}>
                    Log In
                  </Button>
                </div>
              ) : savedProfiles.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
                  No saved birth profiles yet. Calculate a Kundli and click &ldquo;Save Birth Profile&rdquo;.
                </p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {savedProfiles.map((p) => (
                    <div
                      key={p._id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold">{p.name}</h4>
                          <Badge variant="teal">Lagna: {p.ascendantSign}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {p.dateOfBirth} • {p.birthTime} • {p.birthPlace}
                        </p>
                        <p className="mt-2 text-xs">
                          Sun: <strong>{p.sunSign}</strong> • Moon: <strong>{p.moonSign}</strong> • Nakshatra:{" "}
                          <strong>{p.nakshatra}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setName(p.name);
                            setChart({
                              utcTimestamp: "",
                              ayanamsa: p.ayanamsa,
                              ascendantSign: p.ascendantSign,
                              ascendantSignIndex: p.houses[0]?.signIndex ?? 0,
                              ascendantDegree: p.ascendantDegree,
                              ascendantLongitude: 0,
                              sunSign: p.sunSign,
                              moonSign: p.moonSign,
                              nakshatra: p.nakshatra,
                              planets: p.planets,
                              houses: p.houses,
                              engineUsed: p.engineUsed,
                            });
                            setActiveTab("kundli");
                          }}
                        >
                          View Chart
                        </Button>
                        <Button
                          variant={p.isPublicShare ? "gold" : "outline"}
                          size="sm"
                          onClick={() => void toggleShareProfile(p)}
                        >
                          {copiedShareId === p._id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Link Copied
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3.5 w-3.5" />
                              {p.isPublicShare ? "Shared (Copy Link)" : "Share Report"}
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void deleteSavedProfile(p._id)}
                          aria-label={`Delete ${p.name}`}
                          className="ml-auto text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function AstrologyPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading Astrology Studio...</div>}>
      <AstrologyContent />
    </Suspense>
  );
}
