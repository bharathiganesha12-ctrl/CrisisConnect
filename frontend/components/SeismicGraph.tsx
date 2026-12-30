"use client";

const SEVERITY_CONFIG: Record<string, { width: string; color: string; label: string; glow: string }> = {
  Low:    { width: "33%",  color: "bg-green-500",  label: "Low Activity",      glow: "shadow-green-500/40" },
  Medium: { width: "66%",  color: "bg-yellow-500", label: "Moderate Activity", glow: "shadow-yellow-500/40" },
  High:   { width: "100%", color: "bg-red-500",    label: "High Activity",     glow: "shadow-red-500/40" },
};

export default function SeismicGraph({ severity }: { severity?: string }) {
  const cfg = SEVERITY_CONFIG[severity ?? "Low"] ?? SEVERITY_CONFIG["Low"];

  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm text-gray-400 font-medium">
        <span>Seismic Intensity</span>
        <span className="text-gray-200 font-semibold">{cfg.label}</span>
      </div>
      <div className="h-6 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${cfg.color} rounded-full animate-pulse transition-all duration-1000 shadow-lg ${cfg.glow}`}
          style={{ width: cfg.width }}
        />
      </div>
      <div className="flex justify-between text-sm text-gray-500 font-medium px-1">
        <span>🟢 Low</span>
        <span>🟡 Medium</span>
        <span>🔴 High</span>
      </div>
    </div>
  );
}
