"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const API = "http://127.0.0.1:5000";

const SEV: Record<string, string> = {
  High: "bg-red-500/20 text-red-400 border border-red-500/30",
  Medium: "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
  Low: "bg-green-500/20 text-green-400 border border-green-500/30",
};

function fmt(iso?: string) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function num(value: unknown, digits = 2) {
  if (value === null || value === undefined || value === "") return "-";
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(digits) : String(value);
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  created_at?: string;
  last_login?: string;
  prediction_count?: number;
}

interface Prediction {
  _id: string;
  user_name?: string;
  user_email?: string;
  severity?: "High" | "Medium" | "Low" | string;
  input?: {
    mag?: number;
    depth?: number;
    latitude?: number;
    longitude?: number;
    rms?: number;
    gap?: number;
    [key: string]: unknown;
  };
  created_at?: string;
}

type Stats = {
  total_users?: number;
  total_predictions?: number;
  high_risk?: number;
  medium_risk?: number;
  low_risk?: number;
};

function EditModal({
  user,
  onClose,
  onSave,
}: {
  user: User;
  onClose: () => void;
  onSave: (id: string, data: { name: string; email: string; role: string }) => Promise<string | null>;
}) {
  const [name, setName] = useState(user.name ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [role, setRole] = useState(user.role ?? "user");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setSaving(true);
    const err = await onSave(user._id, {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
    });
    setSaving(false);

    if (err) setError(err);
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md rounded-lg border border-gray-600 bg-gray-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-white">Edit User</h3>
          <button onClick={onClose} className="text-2xl leading-none text-gray-500 hover:text-white">
            x
          </button>
        </div>

        <div className="mb-5 rounded-lg bg-gray-800 p-3 text-sm text-gray-400">
          Editing: <span className="font-semibold text-white">{user.name}</span>
          <span className="ml-2 text-gray-600">({user.email})</span>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-gray-400">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-gray-800 p-3 text-base text-white transition focus:border-blue-500 focus:outline-none"
              placeholder="Enter full name"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-gray-400">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-gray-800 p-3 text-base text-white transition focus:border-blue-500 focus:outline-none"
              placeholder="Enter email"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-gray-400">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-gray-600 bg-gray-800 p-3 text-base text-white transition focus:border-blue-500 focus:outline-none"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>}

        <div className="mt-6 flex gap-3">
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 py-3 text-base font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <button onClick={onClose} className="flex-1 rounded-lg bg-gray-700 py-3 text-base font-semibold text-gray-200 transition hover:bg-gray-600">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteModal({
  user,
  onClose,
  onConfirm,
  deleting,
}: {
  user: User;
  onClose: () => void;
  onConfirm: () => void;
  deleting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-md rounded-lg border border-red-500/50 bg-gray-900 p-8 text-center shadow-2xl">
        <h3 className="mb-2 text-2xl font-bold text-white">Delete User?</h3>
        <p className="mb-1 text-base text-gray-400">You are about to permanently delete</p>
        <p className="mb-1 text-lg font-bold text-white">{user.name}</p>
        <p className="mb-3 text-sm text-gray-500">{user.email}</p>
        <p className="mb-6 text-sm font-semibold text-red-400">
          This will also delete all {user.prediction_count ?? 0} predictions. This cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 rounded-lg bg-red-600 py-3 text-base font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Yes, Delete"}
          </button>
          <button onClick={onClose} className="flex-1 rounded-lg bg-gray-700 py-3 text-base font-semibold text-gray-200 transition hover:bg-gray-600">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<"users" | "activity">("users");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [storedRole, setStoredRole] = useState("");

  const token = () => localStorage.getItem("token") ?? "";
  const h = useCallback(() => ({ Authorization: token(), "Content-Type": "application/json" }), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const sRes = await fetch(`${API}/admin/stats`, { headers: h() });
      if (sRes.status === 401 || sRes.status === 403) {
        setError("Access denied. Make sure you are logged in as Admin and the backend is running.");
        setLoading(false);
        return;
      }
      const sData = await sRes.json();
      if (sData?.error) {
        setError(sData.error);
        setLoading(false);
        return;
      }
      setStats(sData);
    } catch {
      setError("Cannot reach backend on port 5000. Start Flask first.");
      setLoading(false);
      return;
    }

    try {
      const uRes = await fetch(`${API}/admin/users`, { headers: h() });
      const uData = await uRes.json();
      setUsers(Array.isArray(uData) ? uData : []);
    } catch {
      setUsers([]);
    }

    try {
      const pRes = await fetch(`${API}/admin/predictions`, { headers: h() });
      const pData = await pRes.json();
      setPreds(Array.isArray(pData) ? pData : []);
    } catch {
      setPreds([]);
    }

    setLoading(false);
  }, [h]);

  useEffect(() => {
    setStoredRole(localStorage.getItem("role") ?? "");
    load();
  }, [load]);

  const handleUpdate = async (id: string, data: { name: string; email: string; role: string }): Promise<string | null> => {
    try {
      const res = await fetch(`${API}/admin/user/${id}`, {
        method: "PUT",
        headers: h(),
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return json.error ?? "Update failed";
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, ...data } : u)));
      load();
      return null;
    } catch {
      return "Network error";
    }
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API}/admin/user/${deleteUser._id}`, {
        method: "DELETE",
        headers: h(),
      });
      const json = await res.json();
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u._id !== deleteUser._id));
        load();
      } else {
        setError(json.error ?? "Delete failed");
      }
    } catch {
      setError("Network error during delete");
    }
    setDeleting(false);
    setDeleteUser(null);
  };

  const performance = useMemo(() => {
    const values = preds.map((p) => p.input ?? {});
    const avg = (key: "mag" | "depth" | "rms" | "gap") => {
      const nums = values.map((v) => Number(v[key])).filter((v) => Number.isFinite(v));
      return nums.length ? nums.reduce((sum, value) => sum + value, 0) / nums.length : null;
    };

    const total = preds.length || 1;
    return {
      avgMagnitude: avg("mag"),
      avgDepth: avg("depth"),
      avgRms: avg("rms"),
      avgGap: avg("gap"),
      highPercent: (((stats?.high_risk ?? 0) / total) * 100).toFixed(1),
      mediumPercent: (((stats?.medium_risk ?? 0) / total) * 100).toFixed(1),
      lowPercent: (((stats?.low_risk ?? 0) / total) * 100).toFixed(1),
    };
  }, [preds, stats]);

  const filteredUsers = users.filter((u) => {
    const term = search.toLowerCase();
    return u.name?.toLowerCase().includes(term) || u.email?.toLowerCase().includes(term);
  });

  const filteredPreds = preds.filter((p) => {
    const term = search.toLowerCase();
    return (
      p.user_email?.toLowerCase().includes(term) ||
      p.user_name?.toLowerCase().includes(term) ||
      p.severity?.toLowerCase().includes(term)
    );
  });

  const exportPdf = () => {
    setExporting(true);
    try {
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const generatedAt = new Date().toLocaleString("en-IN");

      doc.setFillColor(17, 24, 39);
      doc.rect(0, 0, 297, 28, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.text("CrisisConnect Admin Report", 14, 13);
      doc.setFontSize(9);
      doc.text(`Generated: ${generatedAt}`, 14, 21);

      doc.setTextColor(31, 41, 55);
      doc.setFontSize(12);
      doc.text("Overview Metrics", 14, 39);
      autoTable(doc, {
        startY: 44,
        theme: "grid",
        head: [["Total Users", "Total Predictions", "High Risk", "Medium Risk", "Low Risk"]],
        body: [[
          stats?.total_users ?? users.length,
          stats?.total_predictions ?? preds.length,
          stats?.high_risk ?? 0,
          stats?.medium_risk ?? 0,
          stats?.low_risk ?? 0,
        ]],
        headStyles: { fillColor: [37, 99, 235], textColor: 255 },
        styles: { fontSize: 9, cellPadding: 3 },
      });

      autoTable(doc, {
        startY: 68,
        theme: "striped",
        head: [["Performance Analysis", "Value"]],
        body: [
          ["High risk share", `${performance.highPercent}%`],
          ["Medium risk share", `${performance.mediumPercent}%`],
          ["Low risk share", `${performance.lowPercent}%`],
          ["Average magnitude", num(performance.avgMagnitude)],
          ["Average depth", `${num(performance.avgDepth)} km`],
          ["Average RMS", num(performance.avgRms)],
          ["Average gap", `${num(performance.avgGap)} deg`],
        ],
        headStyles: { fillColor: [55, 65, 81], textColor: 255 },
        styles: { fontSize: 9, cellPadding: 2.5 },
        margin: { left: 14, right: 190 },
      });

      autoTable(doc, {
        startY: 68,
        theme: "grid",
        head: [["#", "Name", "Email", "Role", "Registered", "Last Login", "Predictions"]],
        body: users.map((u, index) => [
          index + 1,
          u.name || "-",
          u.email || "-",
          u.role || "user",
          fmt(u.created_at),
          fmt(u.last_login),
          u.prediction_count ?? 0,
        ]),
        headStyles: { fillColor: [22, 163, 74], textColor: 255 },
        styles: { fontSize: 7.5, cellPadding: 2 },
        margin: { left: 112, right: 14 },
        columnStyles: {
          0: { cellWidth: 8 },
          1: { cellWidth: 25 },
          2: { cellWidth: 38 },
          3: { cellWidth: 17 },
          4: { cellWidth: 31 },
          5: { cellWidth: 31 },
          6: { cellWidth: 20 },
        },
      });

      doc.addPage("a4", "landscape");
      doc.setFontSize(12);
      doc.setTextColor(31, 41, 55);
      doc.text("Prediction Metrics and Location Details", 14, 16);
      autoTable(doc, {
        startY: 22,
        theme: "grid",
        head: [["#", "User", "Email", "Severity", "Mag", "Depth km", "Latitude", "Longitude", "RMS", "Gap deg", "Date & Time"]],
        body: preds.map((p, index) => {
          const input = p.input ?? {};
          return [
            index + 1,
            p.user_name || "-",
            p.user_email || "-",
            p.severity || "-",
            num(input.mag),
            num(input.depth),
            num(input.latitude, 4),
            num(input.longitude, 4),
            num(input.rms),
            num(input.gap),
            fmt(p.created_at),
          ];
        }),
        headStyles: { fillColor: [220, 38, 38], textColor: 255 },
        styles: { fontSize: 7.5, cellPadding: 2, overflow: "linebreak" },
        columnStyles: {
          0: { cellWidth: 8 },
          1: { cellWidth: 25 },
          2: { cellWidth: 42 },
          3: { cellWidth: 18 },
          4: { cellWidth: 16 },
          5: { cellWidth: 18 },
          6: { cellWidth: 20 },
          7: { cellWidth: 22 },
          8: { cellWidth: 15 },
          9: { cellWidth: 18 },
          10: { cellWidth: 45 },
        },
      });

      const pageCount = doc.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);
        doc.setFontSize(8);
        doc.setTextColor(107, 114, 128);
        doc.text(`Page ${page} of ${pageCount}`, 270, 202);
      }

      doc.save(`crisisconnect-admin-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      {editUser && <EditModal user={editUser} onClose={() => setEditUser(null)} onSave={handleUpdate} />}
      {deleteUser && <DeleteModal user={deleteUser} onClose={() => setDeleteUser(null)} onConfirm={handleDelete} deleting={deleting} />}

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-white">Admin Dashboard</h2>
            <p className="mt-1 text-base text-gray-400">Manage users, review predictions, and export complete reports.</p>
            <p className="mt-1 text-xs text-gray-600">Browser role: {storedRole || "not set"}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={exportPdf}
              disabled={loading || exporting}
              className="rounded-lg border border-blue-500/40 bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? "Exporting..." : "Export PDF"}
            </button>
            <button onClick={load} className="rounded-lg border border-gray-700 bg-gray-800 px-5 py-2.5 text-sm text-gray-300 transition hover:bg-gray-700 hover:text-white">
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/10 px-5 py-4 text-sm text-red-300">
            <div>
              <p className="font-semibold">Error loading admin data</p>
              <p className="mt-0.5 text-red-400">{error}</p>
            </div>
            <button onClick={() => setError("")} className="ml-auto text-lg text-red-400 hover:text-white">
              x
            </button>
          </div>
        )}

        {loading && (
          <div className="rounded-lg border border-gray-800 bg-gray-900 p-16 text-center">
            <p className="text-lg text-gray-400">Loading admin data...</p>
          </div>
        )}

        {!loading && (
          <>
            {stats && (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                {[
                  { label: "Total Users", value: stats.total_users, color: "text-blue-400" },
                  { label: "Total Predictions", value: stats.total_predictions, color: "text-purple-400" },
                  { label: "High Risk", value: stats.high_risk, color: "text-red-400" },
                  { label: "Medium Risk", value: stats.medium_risk, color: "text-yellow-400" },
                  { label: "Low Risk", value: stats.low_risk, color: "text-green-400" },
                ].map(({ label, value, color }) => (
                  <div key={label} className="rounded-lg border border-gray-800 bg-gray-900 p-5 text-center">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">{label}</p>
                    <p className={`text-4xl font-extrabold ${color}`}>{value ?? 0}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {[
                ["Avg Magnitude", num(performance.avgMagnitude)],
                ["Avg Depth", `${num(performance.avgDepth)} km`],
                ["High Risk Share", `${performance.highPercent}%`],
                ["Locations Logged", preds.filter((p) => p.input?.latitude != null && p.input?.longitude != null).length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-gray-800 bg-gray-900/80 p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-white">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-1 rounded-lg border border-gray-800 bg-gray-900 p-1">
                {(["users", "activity"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`rounded-md px-6 py-3 text-base font-semibold transition-all ${
                      tab === t ? "bg-blue-600 text-white shadow" : "text-gray-400 hover:bg-gray-800 hover:text-white"
                    }`}
                  >
                    {t === "users" ? `Users (${users.length})` : `All Predictions (${preds.length})`}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Search name, email or severity..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-72 rounded-lg border border-gray-700 bg-gray-800 px-4 py-3 text-sm text-white placeholder-gray-600 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {tab === "users" && (
              <div className="overflow-hidden rounded-lg border border-gray-800 bg-gray-900">
                <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
                  <h3 className="text-lg font-bold text-white">Registered Users ({filteredUsers.length})</h3>
                  <span className="text-sm text-gray-500">Export includes all users, not only filtered rows</span>
                </div>

                {filteredUsers.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-lg font-semibold text-gray-400">No users registered yet</p>
                    <p className="mt-1 text-sm text-gray-600">Users will appear here after they sign up.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-800/80">
                        <tr>
                          {["#", "Name", "Email", "Role", "Registered On", "Last Login", "Predictions", "Actions"].map((head) => (
                            <th key={head} className="whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                              {head}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u, i) => (
                          <tr key={u._id} className="border-t border-gray-800 transition hover:bg-gray-800/50">
                            <td className="px-5 py-4 text-sm text-gray-500">{i + 1}</td>
                            <td className="px-5 py-4 text-sm font-bold text-white">{u.name || "-"}</td>
                            <td className="px-5 py-4 text-sm text-gray-300">{u.email}</td>
                            <td className="px-5 py-4">
                              <span
                                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                                  u.role === "admin" ? "border-blue-500/40 bg-blue-500/20 text-blue-400" : "border-gray-600 bg-gray-700/60 text-gray-300"
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-400">{fmt(u.created_at)}</td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-400">{fmt(u.last_login)}</td>
                            <td className="px-5 py-4">
                              <span className="rounded-full border border-blue-500/30 bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-400">
                                {u.prediction_count ?? 0}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <button onClick={() => setEditUser(u)} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-500">
                                  Edit Details
                                </button>
                                <button
                                  onClick={() => setDeleteUser(u)}
                                  className="rounded-md border border-red-500/40 bg-red-600/20 px-4 py-2 text-xs font-bold text-red-400 transition hover:bg-red-600 hover:text-white"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === "activity" && (
              <div className="overflow-hidden rounded-lg border border-gray-800 bg-gray-900">
                <div className="border-b border-gray-800 px-6 py-4">
                  <h3 className="text-lg font-bold text-white">All Predictions ({filteredPreds.length})</h3>
                </div>

                {filteredPreds.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-lg font-semibold text-gray-400">No predictions yet</p>
                    <p className="mt-1 text-sm text-gray-600">Predictions appear here after users submit parameters.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-800/80">
                        <tr>
                          {["#", "User", "Email", "Severity", "Magnitude", "Depth", "Latitude", "Longitude", "RMS", "Gap", "Date & Time"].map((head) => (
                            <th key={head} className="whitespace-nowrap px-4 py-4 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">
                              {head}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPreds.map((p, i) => {
                          const input = p.input ?? {};
                          return (
                            <tr key={p._id} className="border-t border-gray-800 transition hover:bg-gray-800/50">
                              <td className="px-4 py-4 text-sm text-gray-500">{i + 1}</td>
                              <td className="whitespace-nowrap px-4 py-4 text-sm font-bold text-white">{p.user_name || "-"}</td>
                              <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-400">{p.user_email}</td>
                              <td className="px-4 py-4">
                                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${SEV[p.severity ?? ""] ?? SEV.Low}`}>{p.severity ?? "-"}</span>
                              </td>
                              <td className="px-4 py-4 font-semibold text-gray-200">{input.mag ?? "-"}</td>
                              <td className="px-4 py-4 text-sm text-gray-300">{input.depth != null ? `${input.depth} km` : "-"}</td>
                              <td className="px-4 py-4 text-sm text-gray-300">{input.latitude != null ? Number(input.latitude).toFixed(4) : "-"}</td>
                              <td className="px-4 py-4 text-sm text-gray-300">{input.longitude != null ? Number(input.longitude).toFixed(4) : "-"}</td>
                              <td className="px-4 py-4 text-sm text-gray-300">{input.rms ?? "-"}</td>
                              <td className="px-4 py-4 text-sm text-gray-300">{input.gap != null ? `${input.gap} deg` : "-"}</td>
                              <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-400">{fmt(p.created_at)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
