"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { PredictionResult } from "@/types/prediction";

const SEVERITY_COLORS: Record<string, { border: string; badge: string; icon: string }> = {
  Low:    { border: "border-green-500",  badge: "bg-green-500/20 text-green-400",  icon: "🟢" },
  Medium: { border: "border-yellow-500", badge: "bg-yellow-500/20 text-yellow-400", icon: "🟡" },
  High:   { border: "border-red-500",    badge: "bg-red-500/20 text-red-400",       icon: "🔴" },
};

export default function HistoryPage() {
  const [history, setHistory] = useState<PredictionResult[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { router.push("/"); return; }
    fetch("http://127.0.0.1:5000/history", { headers: { Authorization: token } })
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setHistory(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-950">
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🌍</span>
          <span className="text-white font-bold text-lg">Crisis Connect</span>
        </div>
        <Link href="/dashboard">
          <button className="text-gray-400 hover:text-white text-sm px-3 py-2 rounded-lg hover:bg-gray-800 transition">
            ← Dashboard
          </button>
        </Link>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">📋 Prediction History</h1>

        {loading && <p className="text-gray-500 text-center py-10">Loading...</p>}

        {!loading && !history.length && (
          <div className="text-center py-16 text-gray-600">
            <div className="text-5xl mb-4">📭</div>
            <p>No predictions yet. Go make one!</p>
          </div>
        )}

        <div className="space-y-4">
          {history.map((item) => {
            const sev = item.severity ?? item.details?.level ?? "Low";
            const cfg = SEVERITY_COLORS[sev] ?? SEVERITY_COLORS["Low"];
            const inp = item.input ?? {};
            return (
              <div key={item._id} className={`bg-gray-900 border-l-4 ${cfg.border} rounded-2xl p-5`}>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{cfg.icon}</span>
                    <div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cfg.badge}`}>
                        {sev} Risk
                      </span>
                    </div>
                  </div>
                  <span className="text-gray-600 text-xs">
                    {item.created_at ? new Date(item.created_at).toLocaleString() : "-"}
                  </span>
                </div>

                {/* Input params */}
                <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-3">
                  {[
                    ["Mag", inp.mag],
                    ["Depth", inp.depth ? `${inp.depth}km` : "—"],
                    ["Lat", inp.latitude],
                    ["Lon", inp.longitude],
                    ["RMS", inp.rms],
                    ["Gap", inp.gap ? `${inp.gap}°` : "—"],
                  ].map(([label, val]) => (
                    <div key={label as string} className="bg-gray-800 rounded-lg p-2 text-center">
                      <p className="text-gray-500 text-xs">{label}</p>
                      <p className="text-white text-sm font-semibold">{val ?? "—"}</p>
                    </div>
                  ))}
                </div>

                {/* Resources */}
                {item.resources && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[...(item.resources.government ?? []), ...(item.resources.ngos ?? []), ...(item.resources.individuals ?? [])].map((r: string) => (
                      <span key={r} className="bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-full">{r}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
