"use client";

import { useEffect, useState } from "react";
import type { PredictionResult } from "@/types/prediction";

const SEVERITY_CONFIG: Record<string, { border: string; bg: string; badge: string; icon: string }> = {
  Low:    { border: "border-green-500",  bg: "bg-green-500/10",  badge: "bg-green-500/20 text-green-400",  icon: "🟢" },
  Medium: { border: "border-yellow-500", bg: "bg-yellow-500/10", badge: "bg-yellow-500/20 text-yellow-400", icon: "🟡" },
  High:   { border: "border-red-500",    bg: "bg-red-500/10",    badge: "bg-red-500/20 text-red-400",       icon: "🔴" },
};

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en",
          "User-Agent": "CrisisConnect/1.0 (earthquake-prediction-app)",
        },
      }
    );
    if (!res.ok) return `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
    const data = await res.json();

    // display_name is always present — e.g. "Lhasa, Tibet, China"
    if (data.display_name) {
      // Take first 3 parts for a clean readable name
      const parts = data.display_name.split(",").map((s: string) => s.trim());
      return parts.slice(0, 3).join(", ");
    }

    const a = data.address ?? {};
    const name =
      a.city ?? a.town ?? a.village ?? a.municipality ??
      a.county ?? a.state_district ?? a.state ?? a.country;
    return name ?? `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
  } catch {
    return `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`;
  }
}

export default function ResultCard({ result }: { result: PredictionResult }) {
  const [placeName, setPlaceName] = useState<string | null>(null);

  useEffect(() => {
    const lat = result?.input?.latitude;
    const lon = result?.input?.longitude;
    if (lat != null && lon != null) {
      reverseGeocode(Number(lat), Number(lon)).then(setPlaceName);
    }
  }, [result?.input?.latitude, result?.input?.longitude]);

  if (!result?.severity) return null;

  const cfg = SEVERITY_CONFIG[result.severity] ?? SEVERITY_CONFIG["Low"];
  const { resources, probabilities } = result;

  return (
    <div className={`border-l-4 ${cfg.border} ${cfg.bg} p-8 rounded-2xl space-y-6`}>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-gray-400 text-base uppercase tracking-widest font-medium">Predicted Severity</p>
          <h2 className="text-5xl font-extrabold text-white flex items-center gap-3">
            {cfg.icon} {result.severity}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-lg">📍</span>
            {placeName === null ? (
              <span className="text-gray-500 text-base animate-pulse">Locating place...</span>
            ) : (
              <span className="text-gray-200 text-lg font-semibold">{placeName}</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-gray-500 text-sm">
            <span>🌐</span>
            <span>
              {Number(result.input?.latitude).toFixed(4)}°N,{" "}
              {Number(result.input?.longitude).toFixed(4)}°E
            </span>
          </div>
        </div>
        <span className={`px-5 py-2.5 rounded-full text-base font-bold whitespace-nowrap ${cfg.badge}`}>
          {result.severity} Risk
        </span>
      </div>

      {/* Probability bars */}
      {probabilities && (
        <div className="space-y-3">
          <p className="text-gray-400 text-sm uppercase tracking-widest font-medium">Model Confidence</p>
          {Object.entries(probabilities).map(([label, val]) => {
            const pct = Math.round((val as number) * 100);
            const colors: Record<string, string> = {
              Low: "bg-green-500",
              Medium: "bg-yellow-500",
              High: "bg-red-500",
            };
            return (
              <div key={label} className="flex items-center gap-4">
                <span className="text-gray-300 text-base w-20 font-medium">{label}</span>
                <div className="flex-1 bg-gray-800 rounded-full h-3">
                  <div
                    className={`${colors[label]} h-3 rounded-full transition-all duration-700`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-gray-200 text-base font-bold w-12 text-right">{pct}%</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Resource Allocation */}
      {resources && (
        <div className="space-y-3">
          <p className="text-gray-400 text-sm uppercase tracking-widest font-medium">Resource Allocation</p>
          {[
            { key: "government", label: "🏛️ Government",  color: "text-blue-400" },
            { key: "ngos",       label: "🤝 NGOs",         color: "text-purple-400" },
            { key: "individuals",label: "👤 Individuals",   color: "text-orange-400" },
          ].map(({ key, label, color }) => {
            const items: string[] = resources[key] ?? [];
            if (!items.length) return null;
            return (
              <div key={key} className="bg-gray-800/70 rounded-xl p-4">
                <p className={`text-sm font-bold mb-3 ${color}`}>{label}</p>
                <div className="flex flex-wrap gap-2">
                  {items.map((item) => (
                    <span
                      key={item}
                      className="bg-gray-700 text-gray-200 text-sm px-3 py-1.5 rounded-full font-medium"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
