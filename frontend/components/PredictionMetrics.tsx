"use client";

import { Card } from "@/components/ui/card";
import type { PredictionMetrics as PredictionMetricsType } from "@/types/prediction";

const METRICS = [
  ["accuracy", "Accuracy"],
  ["precision", "Precision"],
  ["recall", "Recall"],
  ["f1", "F1 Score"],
] as const;

export default function PredictionMetrics({
  metrics,
}: {
  metrics?: PredictionMetricsType;
}) {
  if (!metrics) return null;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {METRICS.map(([key, label]) => (
        <Card key={key} className="p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-extrabold text-blue-300">
            {Math.round((metrics[key] ?? 0) * 100)}%
          </p>
        </Card>
      ))}
    </div>
  );
}
