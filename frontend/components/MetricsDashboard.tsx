"use client";

import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid,
} from "recharts";

interface MetricSet {
  label: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  confusion_matrix: number[][];
}

interface MetricsData {
  train: MetricSet;
  test: MetricSet;
}

const METRIC_KEYS = ["accuracy", "precision", "recall", "f1"] as const;
const LABELS = ["Low", "Medium", "High"];

function heatColor(val: number, max: number) {
  const ratio = max > 0 ? val / max : 0;
  const r = Math.round(20 + ratio * 210);
  const g = Math.round(50 + ratio * 80);
  const b = Math.round(120 + ratio * 120);
  return `rgb(${r},${g},${b})`;
}

export default function MetricsDashboard() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://127.0.0.1:5000/metrics")
      .then((r) => r.json())
      .then(setMetrics)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center text-gray-500 text-lg py-16">Loading metrics...</div>;
  if (!metrics) return <div className="text-center text-red-400 text-lg py-16">Failed to load metrics</div>;

  const barData = METRIC_KEYS.map((key) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    Training: Math.round(metrics.train[key] * 100),
    Testing:  Math.round(metrics.test[key] * 100),
  }));

  return (
    <div className="space-y-8">

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {METRIC_KEYS.map((key) => (
          <div key={key} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center">
            <p className="text-gray-400 text-sm uppercase tracking-widest mb-2">{key}</p>
            <p className="text-4xl font-extrabold text-blue-400">
              {Math.round(metrics.test[key] * 100)}%
            </p>
            <p className="text-gray-500 text-sm mt-2">Test Set</p>
          </div>
        ))}
      </div>

      {/* Bar Chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
        <h3 className="text-white text-xl font-bold mb-6">📊 Training vs Testing Metrics</h3>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart data={barData} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="name" tick={{ fill: "#d1d5db", fontSize: 14, fontWeight: 600 }} />
            <YAxis domain={[0, 100]} tick={{ fill: "#9ca3af", fontSize: 13 }} unit="%" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#1f2937",
                border: "1px solid #374151",
                borderRadius: 10,
                fontSize: 14,
              }}
              labelStyle={{ color: "#f3f4f6", fontWeight: 700 }}
              formatter={(v: unknown) => `${Number(v ?? 0)}%`}
            />
            <Legend wrapperStyle={{ color: "#d1d5db", fontSize: 14 }} />
            <Bar dataKey="Training" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            <Bar dataKey="Testing"  fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Confusion Matrices */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {(["train", "test"] as const).map((split) => {
          const cm = metrics[split].confusion_matrix;
          const maxVal = Math.max(...cm.flat());
          return (
            <div key={split} className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
              <h3 className="text-white text-lg font-bold mb-5 capitalize">
                🔲 {split === "train" ? "Training" : "Testing"} Confusion Matrix
              </h3>
              <table className="w-full text-center text-base">
                <thead>
                  <tr>
                    <th className="text-gray-500 p-3 text-sm">Actual ↓ / Pred →</th>
                    {LABELS.map((l) => (
                      <th key={l} className="text-blue-400 p-3 text-sm font-bold">{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cm.map((row, i) => (
                    <tr key={i}>
                      <td className="text-green-400 p-3 text-sm font-bold">{LABELS[i]}</td>
                      {row.map((val, j) => (
                        <td
                          key={j}
                          className="p-4 rounded-lg font-extrabold text-white text-lg"
                          style={{ backgroundColor: heatColor(val, maxVal) }}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}
