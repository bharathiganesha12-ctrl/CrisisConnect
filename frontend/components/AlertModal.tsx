"use client";

import { usePredictionStore } from "@/store/predictionStore";

export default function AlertModal() {
  const { showAlert, closeAlert } = usePredictionStore();

  if (!showAlert) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div className="w-full max-w-md rounded-lg border border-red-500/40 bg-gray-950 p-6 shadow-2xl">
        <div className="mb-4">
          <h2 className="text-2xl font-extrabold text-red-300">High Earthquake Risk Detected</h2>
          <p className="mt-2 text-sm text-gray-400">
            Follow immediate safety steps and move away from unsafe structures.
          </p>
        </div>

        <div className="space-y-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-gray-100">
          <p>Drop, cover, and hold until shaking stops.</p>
          <p>Move to an open area when it is safe.</p>
          <p>Avoid elevators, windows, and unstable walls.</p>
          <p>Keep emergency contacts and supplies ready.</p>
        </div>

        <button
          onClick={closeAlert}
          className="mt-5 w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700"
        >
          Close Alert
        </button>
      </div>
    </div>
  );
}
