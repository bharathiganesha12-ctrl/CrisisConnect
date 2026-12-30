"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import InputForm from "@/components/InputForm";
import ResultCard from "@/components/ResultCard";
import ResourceBarChart from "@/components/BarChart";
import SeismicGraph from "@/components/SeismicGraph";
import HistoryPanel from "@/components/HistoryPanel";
import MetricsDashboard from "@/components/MetricsDashboard";
import LocationPredict from "@/components/LocationPredict";
import AdminDashboard from "@/components/AdminDashboard";

type Page = "home" | "predict" | "location" | "metrics" | "history" | "admin";

// ── High Severity Alert Modal ─────────────────────────────────────────────────
function HighAlertModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      {/* Pulsing red ring */}
      <div className="absolute w-72 h-72 rounded-full border-4 border-red-500 animate-ping opacity-20" />
      <div className="absolute w-56 h-56 rounded-full border-4 border-red-400 animate-ping opacity-10" style={{ animationDelay: "0.3s" }} />

      <div className="relative bg-gray-950 border-2 border-red-500 rounded-3xl p-10 w-full max-w-lg shadow-2xl shadow-red-500/30 text-center">
        {/* Siren icon */}
        <div className="text-7xl mb-4 animate-bounce">🚨</div>

        <h2 className="text-4xl font-extrabold text-red-400 mb-2 tracking-wide">HIGH RISK ALERT</h2>
        <p className="text-red-300 text-lg font-semibold mb-1">SEVERE EARTHQUAKE DETECTED</p>
        <p className="text-gray-400 text-base mb-6">
          Magnitude indicates a <span className="text-red-400 font-bold">High severity</span> earthquake.
          Immediate action is required.
        </p>

        {/* Action items */}
        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-6 text-left space-y-2">
          {[
            "🏃 Evacuate the area immediately",
            "📞 Contact emergency services: 1078",
            "🏥 Medical units and rescue teams deployed",
            "📻 Monitor official emergency broadcasts",
            "🚫 Do NOT re-enter damaged structures",
          ].map((item) => (
            <p key={item} className="text-red-200 text-sm font-medium">{item}</p>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full bg-red-600 hover:bg-red-700 text-white text-lg font-bold py-4 rounded-xl transition"
        >
          I Understand — Dismiss Alert
        </button>
      </div>
    </div>
  );
}

function getMapUrl(lat: number, lon: number) {
  const d = 1.5;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`;
}

// ── Sidebar nav item ──────────────────────────────────────────────────────────
function NavItem({
  icon, label, active, onClick,
}: {
  icon: string; label: string; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-base font-medium transition-all ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
          : "text-gray-400 hover:text-white hover:bg-gray-800"
      }`}
    >
      <span className="text-xl">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

// ── Home / Info page ──────────────────────────────────────────────────────────
function HomePage() {
  const INFO_CARDS = [
    {
      icon: "🌍",
      title: "About Crisis Connect",
      color: "border-blue-500/40",
      content: (
        <p className="text-gray-300 text-base leading-relaxed">
          Crisis Connect is an AI-powered earthquake disaster prediction system trained on real
          USGS seismic data. It uses a Random Forest machine learning model to classify earthquake
          severity into <span className="text-green-400 font-semibold">Low</span>,{" "}
          <span className="text-yellow-400 font-semibold">Medium</span>, and{" "}
          <span className="text-red-400 font-semibold">High</span> risk levels based on seismic
          parameters like magnitude, depth, RMS, gap, latitude and longitude.
        </p>
      ),
    },
    {
      icon: "⚙️",
      title: "How It Works",
      color: "border-purple-500/40",
      content: (
        <ol className="space-y-3 text-gray-300 text-base">
          {[
            ["1", "Enter seismic parameters", "Magnitude, Depth, RMS, Gap and coordinates — or search by location name."],
            ["2", "ML Model Prediction",       "A Random Forest model trained on 1000+ real earthquakes classifies severity."],
            ["3", "Resource Allocation",       "Based on severity, the system recommends government, NGO and individual actions."],
            ["4", "Visualisation",             "Results are shown with confidence bars, maps, seismic activity and charts."],
          ].map(([num, title, desc]) => (
            <li key={num as string} className="flex gap-3">
              <span className="bg-blue-600 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                {num}
              </span>
              <span><span className="text-white font-semibold">{title}</span> — {desc}</span>
            </li>
          ))}
        </ol>
      ),
    },
    {
      icon: "📊",
      title: "Severity Levels Explained",
      color: "border-yellow-500/40",
      content: (
        <div className="space-y-4">
          {[
            { level: "Low",    mag: "< 4.0",   color: "bg-green-500/20 border-green-500/40 text-green-300",  desc: "Minor shaking. No structural damage expected. Stay alert and follow basic precautions." },
            { level: "Medium", mag: "4.0–5.9", color: "bg-yellow-500/20 border-yellow-500/40 text-yellow-300", desc: "Moderate shaking. Some damage to weak structures. NGOs and local emergency services alerted." },
            { level: "High",   mag: "≥ 6.0",   color: "bg-red-500/20 border-red-500/40 text-red-300",        desc: "Severe shaking. Major damage likely. Government, rescue teams and hospitals deployed immediately." },
          ].map(({ level, mag, color, desc }) => (
            <div key={level} className={`border rounded-xl p-4 ${color}`}>
              <div className="flex items-center gap-3 mb-1">
                <span className="font-bold text-lg">{level} Risk</span>
                <span className="text-xs opacity-70 font-mono">Mag {mag}</span>
              </div>
              <p className="text-sm opacity-80">{desc}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: "✅",
      title: "Earthquake Safety — What To Do",
      color: "border-green-500/40",
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            ["Drop, Cover and Hold On", "Get under a sturdy table or desk immediately."],
            ["Move to open area",       "Stay away from buildings, trees and power lines."],
            ["Follow evacuation routes","Use official routes and avoid shortcuts."],
            ["Keep emergency kit ready","Water, food, torch, first aid for 72 hours."],
            ["Stay calm",               "Panic causes more injuries than the earthquake."],
            ["Check for injuries",      "Help others only after ensuring your own safety."],
          ].map(([title, desc]) => (
            <div key={title as string} className="flex gap-3 bg-green-500/5 border border-green-500/20 rounded-xl p-3">
              <span className="text-green-400 text-lg mt-0.5">✓</span>
              <div>
                <p className="text-white text-sm font-semibold">{title}</p>
                <p className="text-gray-400 text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: "❌",
      title: "Earthquake Safety — What NOT To Do",
      color: "border-red-500/40",
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            ["Do not use elevators",        "Power may fail and you could be trapped."],
            ["Do not stand near windows",   "Glass shattering causes severe injuries."],
            ["Do not run outside during shaking", "Most injuries happen when people move."],
            ["Do not spread rumours",       "Only share verified information from authorities."],
            ["Do not re-enter damaged buildings", "Aftershocks can cause further collapse."],
            ["Do not use open flames",      "Gas leaks may cause fires or explosions."],
          ].map(([title, desc]) => (
            <div key={title as string} className="flex gap-3 bg-red-500/5 border border-red-500/20 rounded-xl p-3">
              <span className="text-red-400 text-lg mt-0.5">✗</span>
              <div>
                <p className="text-white text-sm font-semibold">{title}</p>
                <p className="text-gray-400 text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      icon: "🚨",
      title: "Emergency Contacts",
      color: "border-orange-500/40",
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            ["National Disaster Helpline", "1078",       "text-blue-400"  ],
            ["Police",                     "100",        "text-red-400"   ],
            ["Ambulance",                  "108",        "text-green-400" ],
            ["Fire Brigade",               "101",        "text-orange-400"],
            ["NDRF Helpline",              "011-24363260","text-purple-400"],
            ["Disaster Management",        "1070",       "text-yellow-400"],
          ].map(([name, number, color]) => (
            <div key={name as string} className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3">
              <span className="text-gray-300 text-sm font-medium">{name}</span>
              <span className={`font-bold text-lg font-mono ${color}`}>{number}</span>
            </div>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-extrabold text-white">Welcome to Crisis Connect 🌍</h1>
        <p className="text-gray-400 text-lg mt-2">
          Your AI-powered earthquake severity prediction and disaster response system.
        </p>
        <div className="mt-4 rounded-lg border border-blue-500/40 bg-blue-600/15 px-4 py-3 text-sm font-semibold text-blue-200">
          Admin update active: use the Admin Panel button in the top bar or the Admin item in the sidebar.
        </div>
      </div>
      {INFO_CARDS.map(({ icon, title, color, content }) => (
        <div key={title} className={`bg-gray-900 border ${color} rounded-2xl p-7`}>
          <h2 className="text-white text-xl font-bold flex items-center gap-3 mb-5">
            <span>{icon}</span> {title}
          </h2>
          {content}
        </div>
      ))}
    </div>
  );
}

// ── Predict page ──────────────────────────────────────────────────────────────
function PredictPage({ result, setResult, history }: { result: any; setResult: (d: any) => void; history: any[] }) {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold text-white">⚡ Earthquake Prediction</h1>
        <p className="text-gray-400 text-base mt-1">Enter seismic parameters to predict severity.</p>
      </div>
      <InputForm setResult={setResult} />
      {result && (
        <div className="space-y-6 mt-6">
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
          {result.input?.latitude && result.input?.longitude && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
              <h3 className="text-white text-lg font-bold mb-4">🗺️ Earthquake Location Map</h3>
              <iframe
                width="100%" height="420" loading="lazy"
                className="rounded-xl border border-gray-700"
                src={getMapUrl(Number(result.input.latitude), Number(result.input.longitude))}
                title="Earthquake Location"
              />
              <p className="text-gray-600 text-xs mt-2 text-right">© OpenStreetMap contributors</p>
            </div>
          )}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
            <HistoryPanel history={history} />
          </div>
        </div>
      )}
      {!result && history.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7 mt-6">
          <HistoryPanel history={history} />
        </div>
      )}
    </>
  );
}

// ── History page ──────────────────────────────────────────────────────────────
function HistoryPage({ history }: { history: any[] }) {
  const SEV: Record<string, { border: string; badge: string; icon: string }> = {
    Low:    { border: "border-green-500",  badge: "bg-green-500/20 text-green-400",  icon: "🟢" },
    Medium: { border: "border-yellow-500", badge: "bg-yellow-500/20 text-yellow-400", icon: "🟡" },
    High:   { border: "border-red-500",    badge: "bg-red-500/20 text-red-400",       icon: "🔴" },
  };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold text-white">📋 Prediction History</h1>
        <p className="text-gray-400 text-base mt-1">All your past earthquake predictions.</p>
      </div>
      {!history.length ? (
        <div className="text-center py-20 text-gray-600">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-lg">No predictions yet. Go make one!</p>
        </div>
      ) : (
        history.map((item) => {
          const sev = item.severity ?? item.details?.level ?? "Low";
          const cfg = SEV[sev] ?? SEV["Low"];
          const inp = item.input ?? {};
          return (
            <div key={item._id} className={`bg-gray-900 border-l-4 ${cfg.border} rounded-2xl p-6`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{cfg.icon}</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${cfg.badge}`}>{sev} Risk</span>
                </div>
                <span className="text-gray-500 text-sm">
                  {item.created_at ? new Date(item.created_at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                </span>
              </div>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                {[["Mag", inp.mag], ["Depth", inp.depth ? `${inp.depth}km` : "—"], ["Lat", inp.latitude ? Number(inp.latitude).toFixed(3) : "—"], ["Lon", inp.longitude ? Number(inp.longitude).toFixed(3) : "—"], ["RMS", inp.rms], ["Gap", inp.gap ? `${inp.gap}°` : "—"]].map(([label, val]) => (
                  <div key={label as string} className="bg-gray-800 rounded-xl p-3 text-center">
                    <p className="text-gray-500 text-xs uppercase tracking-wide">{label}</p>
                    <p className="text-white text-sm font-bold mt-1">{val ?? "—"}</p>
                  </div>
                ))}
              </div>
              {item.resources && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {[...(item.resources.government ?? []), ...(item.resources.ngos ?? []), ...(item.resources.individuals ?? [])].map((r: string) => (
                    <span key={r} className="bg-gray-800 text-gray-400 text-xs px-2 py-1 rounded-full">{r}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [page, setPage]         = useState<Page>("home");
  const [result, setResult]     = useState<any>(null);
  const [token, setToken]       = useState<string | null>(null);
  const [role, setRole]         = useState("user");
  const [userName, setUserName] = useState("");
  const [history, setHistory]   = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showHighAlert, setShowHighAlert] = useState(false);
  const router = useRouter();
  const isAdmin = role.trim().toLowerCase() === "admin";

  useEffect(() => {
    const t = localStorage.getItem("token");
    const r = (localStorage.getItem("role") ?? "user").trim().toLowerCase();
    const n = localStorage.getItem("name") ?? "";
    if (!t) { router.push("/"); return; }
    setToken(t); setRole(r); setUserName(n);
    loadHistory(t);
  }, []);

  const loadHistory = async (t: string) => {
    try {
      const res = await fetch("http://127.0.0.1:5000/history", { headers: { Authorization: t } });
      const data = await res.json();
      if (Array.isArray(data)) setHistory(data);
    } catch {}
  };

  const handleResult = (data: any) => {
    setResult(data);
    if (token) loadHistory(token);
    // Fire high severity alert
    if (data?.severity === "High") setShowHighAlert(true);
  };

  const handleLogout = () => { localStorage.clear(); router.push("/"); };

  const NAV_ITEMS: { id: Page; icon: string; label: string; adminOnly?: boolean }[] = [
    { id: "home",     icon: "🏠", label: "Home"            },
    { id: "predict",  icon: "⚡", label: "Predict"         },
    { id: "location", icon: "📍", label: "Location Search" },
    { id: "metrics",  icon: "📊", label: "Metrics"         },
    { id: "history",  icon: "📋", label: "History"         },
    { id: "admin",    icon: "🛡️", label: "Admin",  adminOnly: true },
  ];

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">

      {/* High Severity Alert */}
      {showHighAlert && <HighAlertModal onClose={() => setShowHighAlert(false)} />}

      {/* ── Top Navbar ── */}
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          {isAdmin && (
            <button
              onClick={() => setPage("admin")}
              className={`hidden rounded-lg border px-4 py-2 text-sm font-semibold transition md:inline-flex ${
                page === "admin"
                  ? "border-blue-500/50 bg-blue-600 text-white"
                  : "border-blue-500/30 bg-blue-600/20 text-blue-300 hover:bg-blue-600/30"
              }`}
            >
              Admin Panel
            </button>
          )}
          {/* Hamburger */}
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition"
            aria-label="Toggle sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="text-2xl">🌍</span>
          <span className="text-white font-bold text-xl">Crisis Connect</span>
        </div>
        <div className="flex items-center gap-4">
          {userName && (
            <span className="text-gray-400 text-sm hidden md:flex items-center gap-2">
              👋 <span className="text-gray-200">{userName}</span>
              {isAdmin && (
                <span className="bg-blue-600/30 text-blue-400 text-xs px-2 py-0.5 rounded-full border border-blue-500/30 font-semibold">
                  Admin
                </span>
              )}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="bg-red-600/20 text-red-400 hover:bg-red-600/30 text-sm px-4 py-2 rounded-lg transition font-medium border border-red-500/20"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* ── Body: Sidebar + Content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Sidebar ── */}
        <aside
          className={`${
            sidebarOpen ? "w-64" : "w-0 overflow-hidden"
          } bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 shrink-0`}
        >
          <div className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
            {visibleNav.map((item) => (
              <NavItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={page === item.id}
                onClick={() => setPage(item.id)}
              />
            ))}
          </div>

          {/* Sidebar footer */}
          <div className="px-3 py-4 border-t border-gray-800">
            <div className="bg-gray-800 rounded-xl p-3 text-center">
              <p className="text-gray-500 text-xs">Logged in as</p>
              <p className="text-white text-sm font-semibold mt-0.5 truncate">{userName || "User"}</p>
              <p className="text-gray-600 text-xs mt-0.5 capitalize">{role}</p>
            </div>
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className="flex-1 overflow-y-auto">
          <div className={`${page === "admin" ? "max-w-7xl" : "max-w-5xl"} mx-auto px-6 py-8`}>
            {page === "home"     && <HomePage />}
            {page === "predict"  && <PredictPage result={result} setResult={handleResult} history={history} />}
            {page === "location" && <LocationPredict />}
            {page === "metrics"  && <MetricsDashboard />}
            {page === "history"  && <HistoryPage history={history} />}
            {page === "admin" && <AdminDashboard />}
          </div>
        </main>
      </div>
    </div>
  );
}
