"use client";

import { useEffect, useRef, useState } from "react";
import type { PredictionResult } from "@/types/prediction";

const FIELDS = [
  { name: "mag", label: "Magnitude", placeholder: "e.g. 5.2", min: 0, max: 10, step: 0.1 },
  { name: "depth", label: "Depth (km)", placeholder: "e.g. 35", min: 0, max: 700, step: 1 },
  { name: "latitude", label: "Latitude", placeholder: "e.g. 28.6", min: -90, max: 90, step: 0.001 },
  { name: "longitude", label: "Longitude", placeholder: "e.g. 77.2", min: -180, max: 180, step: 0.001 },
  { name: "rms", label: "RMS", placeholder: "e.g. 0.75", min: 0, max: 5, step: 0.01 },
  { name: "gap", label: "Gap (°)", placeholder: "e.g. 120", min: 0, max: 360, step: 1 },
];

export default function InputForm({ setResult }: { setResult: (data: PredictionResult) => void }) {
  const [form, setForm] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map((f) => [f.name, ""]))
  );
  const [location, setLocation] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (location.trim().length < 3) {
      setLocationStatus("");
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLocationStatus("Fetching coordinates...");
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`,
          { headers: { "Accept-Language": "en" } }
        );
        const data = await res.json();
        if (data?.[0]) {
          setForm((current) => ({
            ...current,
            latitude: String(Number(data[0].lat).toFixed(6)),
            longitude: String(Number(data[0].lon).toFixed(6)),
          }));
          setLocationStatus("Coordinates added");
        } else {
          setLocationStatus("Location not found");
        }
      } catch {
        setLocationStatus("Could not fetch coordinates");
      }
    }, 600);
  }, [location]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    setError("");
    const token = localStorage.getItem("token");
    if (!token) { setError("Please login first"); return; }
    if (Object.values(form).some((v) => v === "")) { setError("Please fill all fields"); return; }

    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:5000/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f.name, parseFloat(form[f.name])]))),
      });
      const data = await res.json();
      if (res.ok) setResult(data);
      else setError(data.error || "Prediction failed");
    } catch {
      setError("Server error. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl max-w-2xl mx-auto">
      <h2 className="text-xl font-bold mb-5 text-blue-400 flex items-center gap-2">
        <span>🔍</span> Earthquake Parameters
      </h2>

      <div className="mb-4">
        <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">Location Name</label>
        <input
          type="text"
          placeholder="Type a place, city, or region"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 text-white p-3 rounded-lg focus:outline-none focus:border-blue-500 transition placeholder-gray-600"
        />
        {locationStatus && <p className="mt-1 text-xs text-gray-500">{locationStatus}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wide">{f.label}</label>
            <input
              name={f.name}
              type="number"
              step={f.step}
              placeholder={f.placeholder}
              value={form[f.name]}
              onChange={handleChange}
              className="w-full bg-gray-800 border border-gray-700 text-white p-3 rounded-lg focus:outline-none focus:border-blue-500 transition placeholder-gray-600"
            />
          </div>
        ))}
      </div>

      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}

      <button
        onClick={handleSubmit}
        disabled={loading}
        className="mt-5 w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg transition flex items-center justify-center gap-2"
      >
        {loading ? (
          <><span className="animate-spin">⟳</span> Analyzing...</>
        ) : (
          <><span>⚡</span> Predict Severity</>
        )}
      </button>
    </div>
  );
}
