"use client";

import { useState, useEffect, useRef } from "react";
import ResultCard from "@/components/ResultCard";
import ResourceBarChart from "@/components/BarChart";
import SeismicGraph from "@/components/SeismicGraph";

interface GeoSuggestion {
  display_name: string;
  lat: string;
  lon: string;
}

const SEISMIC_FIELDS = [
  { name: "mag",   label: "Magnitude",  placeholder: "e.g. 5.2",  step: 0.1  },
  { name: "depth", label: "Depth (km)", placeholder: "e.g. 35",   step: 1    },
  { name: "rms",   label: "RMS",        placeholder: "e.g. 0.75", step: 0.01 },
  { name: "gap",   label: "Gap (°)",    placeholder: "e.g. 120",  step: 1    },
];

function getMapUrl(lat: number, lon: number) {
  const d = 1.5;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`;
}

export default function LocationPredict() {
  const [query, setQuery]             = useState("");
  const [suggestions, setSuggestions] = useState<GeoSuggestion[]>([]);
  const [searching, setSearching]     = useState(false);
  const [selected, setSelected]       = useState<GeoSuggestion | null>(null);
  const [fields, setFields]           = useState<Record<string, string>>(
    Object.fromEntries(SEISMIC_FIELDS.map((f) => [f.name, ""]))
  );
  const [result, setResult]   = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 3) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=6`,
          { headers: { "Accept-Language": "en", "User-Agent": "CrisisConnect/1.0" } }
        );
        setSuggestions(await res.json());
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  }, [query]);

  const handleSelect = (place: GeoSuggestion) => {
    setSelected(place);
    setQuery(place.display_name.split(",").slice(0, 3).join(", "));
    setSuggestions([]);
    setResult(null);
    setError("");
  };

  const handlePredict = async () => {
    setError("");
    const token = localStorage.getItem("token");
    if (!token)    { setError("Please login first"); return; }
    if (!selected) { setError("Please select a location from the dropdown"); return; }
    if (SEISMIC_FIELDS.some((f) => fields[f.name] === "")) {
      setError("Please fill all seismic parameter fields");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:5000/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({
          latitude:  parseFloat(selected.lat),
          longitude: parseFloat(selected.lon),
          mag:   parseFloat(fields.mag),
          depth: parseFloat(fields.depth),
          rms:   parseFloat(fields.rms),
          gap:   parseFloat(fields.gap),
        }),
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
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white flex items-center gap-3">
          📍 Location-Based Prediction
        </h2>
        <p className="text-gray-400 text-lg mt-2">
          Type any place name — latitude &amp; longitude are auto-filled automatically.
        </p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 space-y-8">

        {/* Search */}
        <div>
          <label className="block text-sm text-gray-400 uppercase tracking-widest font-semibold mb-3">
            🔎 Search Location by Name
          </label>
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelected(null); setResult(null); }}
              placeholder="Type a city, region or country… e.g. Kathmandu, Lhasa, Islamabad"
              className="w-full bg-gray-800 border border-gray-700 text-white text-lg p-4 rounded-xl focus:outline-none focus:border-blue-500 transition placeholder-gray-600"
            />
            {searching && (
              <span className="absolute right-4 top-4 text-gray-500 text-sm animate-pulse">Searching…</span>
            )}
            {suggestions.length > 0 && (
              <ul className="absolute z-30 w-full mt-1 bg-gray-800 border border-gray-700 rounded-xl overflow-hidden shadow-2xl">
                {suggestions.map((s, i) => (
                  <li
                    key={i}
                    onClick={() => handleSelect(s)}
                    className="px-5 py-4 hover:bg-gray-700 cursor-pointer border-b border-gray-700 last:border-0 transition"
                  >
                    <p className="text-white text-base font-medium leading-snug">
                      {s.display_name.split(",").slice(0, 4).join(", ")}
                    </p>
                    <p className="text-gray-500 text-sm mt-0.5">
                      {parseFloat(s.lat).toFixed(5)}°N &nbsp;|&nbsp; {parseFloat(s.lon).toFixed(5)}°E
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Auto-filled lat/lon */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { label: "Latitude (auto-filled)",  value: selected ? parseFloat(selected.lat).toFixed(6) : null },
            { label: "Longitude (auto-filled)", value: selected ? parseFloat(selected.lon).toFixed(6) : null },
          ].map(({ label, value }) => (
            <div key={label}>
              <label className="block text-sm text-gray-400 uppercase tracking-widest font-semibold mb-3">{label}</label>
              <div className={`w-full p-4 rounded-xl border text-lg font-bold tracking-wide ${
                value ? "bg-blue-950 border-blue-600 text-blue-300" : "bg-gray-800 border-gray-700 text-gray-600 font-normal text-base"
              }`}>
                {value ?? "— select a location above —"}
              </div>
            </div>
          ))}
        </div>

        {/* Mini map preview */}
        {selected && (
          <div>
            <label className="block text-sm text-gray-400 uppercase tracking-widest font-semibold mb-3">
              🗺️ Location Preview
            </label>
            <iframe
              width="100%" height="260" loading="lazy"
              className="rounded-xl border border-gray-700"
              src={getMapUrl(parseFloat(selected.lat), parseFloat(selected.lon))}
              title="Location Preview"
            />
            <p className="text-gray-600 text-xs mt-1 text-right">© OpenStreetMap contributors</p>
          </div>
        )}

        <div className="border-t border-gray-800" />

        {/* Seismic fields */}
        <div>
          <label className="block text-sm text-gray-400 uppercase tracking-widest font-semibold mb-4">
            ⚡ Seismic Parameters
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {SEISMIC_FIELDS.map((f) => (
              <div key={f.name}>
                <label className="block text-sm text-gray-400 uppercase tracking-widest font-medium mb-2">{f.label}</label>
                <input
                  name={f.name} type="number" step={f.step} placeholder={f.placeholder}
                  value={fields[f.name]}
                  onChange={(e) => setFields({ ...fields, [e.target.name]: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 text-white text-base p-4 rounded-xl focus:outline-none focus:border-blue-500 transition placeholder-gray-600"
                />
              </div>
            ))}
          </div>
        </div>

        {error && <p className="text-red-400 text-base font-semibold">{error}</p>}

        <button
          onClick={handlePredict}
          disabled={loading || !selected}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xl font-bold py-5 rounded-xl transition flex items-center justify-center gap-3"
        >
          {loading ? (
            <><span className="animate-spin text-2xl">⟳</span> Analyzing…</>
          ) : (
            <><span>⚡</span> Predict Severity {selected && <span className="text-blue-200 font-medium text-lg">— {query.split(",")[0].trim()}</span>}</>
          )}
        </button>
      </div>

      {result && (
        <div className="space-y-6">
          <ResultCard result={result} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
              <h3 className="text-white text-lg font-bold mb-4">📦 Resource Distribution</h3>
              <ResourceBarChart resources={result.resources} />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
              <h3 className="text-white text-lg font-bold mb-4">🌊 Seismic Activity</h3>
              <SeismicGraph severity={result.severity} />
            </div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
            <h3 className="text-white text-lg font-bold mb-4">🗺️ Earthquake Location Map</h3>
            <iframe
              width="100%" height="440" loading="lazy"
              className="rounded-xl border border-gray-700"
              src={getMapUrl(parseFloat(selected!.lat), parseFloat(selected!.lon))}
              title="Earthquake Location"
            />
            <p className="text-gray-600 text-xs mt-2 text-right">© OpenStreetMap contributors</p>
          </div>
        </div>
      )}
    </div>
  );
}
