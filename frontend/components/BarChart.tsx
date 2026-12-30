"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const COLORS: Record<string, string> = {
  government: "#3b82f6",
  ngos:       "#a855f7",
  individuals:"#f97316",
};

export default function ResourceBarChart({ resources }: { resources?: Record<string, string[]> }) {
  if (!resources) return null;

  const data = Object.entries(resources)
    .filter(([, items]) => items.length > 0)
    .map(([key, items]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      count: items.length,
      key,
    }));

  if (!data.length) return null;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barCategoryGap="40%">
        <XAxis
          dataKey="name"
          tick={{ fill: "#d1d5db", fontSize: 14, fontWeight: 600 }}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fill: "#9ca3af", fontSize: 13 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: 10,
            fontSize: 14,
          }}
          labelStyle={{ color: "#f3f4f6", fontWeight: 700 }}
          formatter={(v: unknown) => [`${Number(v ?? 0)} actions`, "Resources"]}
        />
        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.key} fill={COLORS[entry.key.toLowerCase()] ?? "#6b7280"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
