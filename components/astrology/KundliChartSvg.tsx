"use client";

import React from "react";
import type { ComputedPlanet } from "@/services/astrology/ephemeris";

interface KundliChartSvgProps {
  ascendantSignIndex: number;
  ascendantSign: string;
  planets: ComputedPlanet[];
}

const PLANET_ABBR: Record<string, string> = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
};

/**
 * North-Indian diamond Kundli chart rendered as crisp SVG.
 * Houses 1..12 are placed in traditional diamond regions with sidereal sign numbers and planets.
 */
export function KundliChartSvg({
  ascendantSignIndex,
  ascendantSign,
  planets,
}: KundliChartSvgProps) {
  const housePlanets = new Map<number, string[]>();
  for (let h = 1; h <= 12; h++) housePlanets.set(h, []);
  for (const p of planets) {
    const abbr = `${PLANET_ABBR[p.planet] || p.planet.slice(0, 2)}${
      p.isRetrograde && !["Rahu", "Ketu"].includes(p.planet) ? "*" : ""
    }`;
    housePlanets.get(p.house)?.push(abbr);
  }

  // Coordinates (0..400 box) for the 12 North-Indian house centers
  const housePositions: Array<{ house: number; x: number; y: number }> = [
    { house: 1, x: 200, y: 95 },
    { house: 2, x: 100, y: 45 },
    { house: 3, x: 45, y: 100 },
    { house: 4, x: 100, y: 200 },
    { house: 5, x: 45, y: 300 },
    { house: 6, x: 100, y: 355 },
    { house: 7, x: 200, y: 305 },
    { house: 8, x: 300, y: 355 },
    { house: 9, x: 355, y: 300 },
    { house: 10, x: 300, y: 200 },
    { house: 11, x: 355, y: 100 },
    { house: 12, x: 300, y: 45 },
  ];

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[360px] rounded-2xl border border-[#D6A84B]/50 bg-[#FFFDF8] shadow-sm dark:bg-[#0d2136]"
        role="img"
        aria-label={`North Indian Kundli chart with ${ascendantSign} Ascendant`}
      >
        {/* Outer border & diagonals */}
        <rect
          x="10"
          y="10"
          width="380"
          height="380"
          fill="none"
          stroke="#102A43"
          strokeWidth="2.5"
          className="dark:stroke-[#D6A84B]"
        />
        <line
          x1="10"
          y1="10"
          x2="390"
          y2="390"
          stroke="#0F766E"
          strokeWidth="1.6"
        />
        <line
          x1="390"
          y1="10"
          x2="10"
          y2="390"
          stroke="#0F766E"
          strokeWidth="1.6"
        />
        {/* Inner diamond */}
        <polygon
          points="200,10 390,200 200,390 10,200"
          fill="none"
          stroke="#D6A84B"
          strokeWidth="2"
        />

        {housePositions.map(({ house, x, y }) => {
          const signNumber = ((ascendantSignIndex + house - 1) % 12) + 1;
          const items = housePlanets.get(house) || [];
          return (
            <g key={house}>
              <text
                x={x}
                y={y - 10}
                textAnchor="middle"
                className="fill-[#64748B] text-[10px] font-semibold dark:fill-[#9fb0c2]"
              >
                {house === 1 ? `H1 (Lagna) • R${signNumber}` : `R${signNumber}`}
              </text>
              <text
                x={x}
                y={y + 8}
                textAnchor="middle"
                className="fill-[#102A43] text-[12px] font-bold dark:fill-[#F5F7F4]"
              >
                {items.length > 0 ? items.slice(0, 3).join(" ") : "—"}
              </text>
              {items.length > 3 && (
                <text
                  x={x}
                  y={y + 23}
                  textAnchor="middle"
                  className="fill-[#0F766E] text-[11px] font-bold dark:fill-[#5eead4]"
                >
                  {items.slice(3).join(" ")}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-xs text-[var(--text-secondary)]">
        R1–R12 indicate Sidereal Rashis (1=Aries … 12=Pisces) • * indicates retrograde
      </p>
    </div>
  );
}
