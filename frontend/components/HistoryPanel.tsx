"use client";

import type { PredictionResult } from "@/types/prediction";

const SEVERITY_COLORS: Record<string, { border: string; text: string; bg: string }> = {
  Low:    { border: "border-green-500",  text: "text-green-400",  bg: "bg-green-500/10" },
  Medium: { border: "border-yellow-500", text: "text-yellow-400", bg: "bg-yellow-500/10" },
  High:   { border: "border-red-500",    text: "text-red-400",    bg: "bg-red-500/10" },
};

export default function HistoryPanel({ history }: { history: PredictionResult[] }) {
  if (!history?.length) {
    return (
      <div className="text-center py-10">
        <p className="text-gray-500 text-base">No prediction history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-white text-lg font-bold">🕒 Recent Predictions</h3>
      {history.slice(0, 5).map((item) => {
        const sev = item.severity ?? item.details?.level ?? "Low";
        const cfg = SEVERITY_COLORS[sev] ?? SEVERITY_COLORS["Low"];
        return (
          <div
            key={item._id}
            className={`${cfg.bg} border-l-4 ${cfg.border} rounded-xl p-5`}
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className={`text-base font-bold ${cfg.text}`}>{sev} Risk</span>
                {item.input && (
                  <p className="text-gray-400 text-sm">
                    Mag: <span className="text-gray-200 font-semibold">{item.input.mag}</span>
                    {" · "}Depth: <span className="text-gray-200 font-semibold">{item.input.depth} km</span>
                    {" · "}
                    <span className="text-gray-200 font-semibold">
                      {Number(item.input.latitude).toFixed(3)}°, {Number(item.input.longitude).toFixed(3)}°
                    </span>
                  </p>
                )}
              </div>
              <span className="text-gray-500 text-sm whitespace-nowrap">
                {item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit", month: "short", year: "numeric",
                }) : "-"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
