"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const validate = () => {
    const emailRegex    = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&]).{1,8}$/;
    if (!emailRegex.test(email))    { setError("Invalid email format"); return false; }
    if (!passwordRegex.test(password)) { setError("Password: max 8 chars, include letter + number + special char"); return false; }
    if (!isLogin && !name.trim())   { setError("Name is required"); return false; }
    return true;
  };

  const handleAuth = async () => {
    setError("");
    if (!validate()) return;
    setLoading(true);
    try {
      const url  = isLogin ? "login" : "register";
      const body = isLogin ? { email, password } : { name, email, password };
      const res  = await fetch(`http://127.0.0.1:5000/${url}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          localStorage.setItem("token", data.token);
          localStorage.setItem("role",  data.role  ?? "user");
          localStorage.setItem("name",  data.name  ?? "");
          router.push("/dashboard");
        } else {
          setIsLogin(true);
          setError("Registered successfully! Please login.");
        }
      } else {
        setError(data.error || "Something went wrong");
      }
    } catch {
      setError("Server error. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950">
      <div className="bg-gray-900 border border-gray-800 p-8 rounded-2xl shadow-2xl w-96">

        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🌍</div>
          <h1 className="text-2xl font-bold text-blue-400">Crisis Connect</h1>
          <p className="text-gray-500 text-sm mt-1">Earthquake Prediction System</p>
        </div>

        {/* Tab toggle */}
        <div className="flex bg-gray-800 rounded-lg p-1 mb-6">
          {["Login", "Register"].map((t) => (
            <button
              key={t}
              onClick={() => { setIsLogin(t === "Login"); setError(""); }}
              className={`flex-1 py-2 rounded-md text-sm font-semibold transition-all ${
                (t === "Login") === isLogin
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {!isLogin && (
            <input
              type="text"
              placeholder="Full Name"
              className="w-full bg-gray-800 border border-gray-700 text-white p-3 rounded-lg focus:outline-none focus:border-blue-500 transition"
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            type="email"
            placeholder="Email"
            className="w-full bg-gray-800 border border-gray-700 text-white p-3 rounded-lg focus:outline-none focus:border-blue-500 transition"
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            className="w-full bg-gray-800 border border-gray-700 text-white p-3 rounded-lg focus:outline-none focus:border-blue-500 transition"
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAuth()}
          />
        </div>

        {error && (
          <p className={`text-sm mt-3 ${error.includes("Registered") ? "text-green-400" : "text-red-400"}`}>
            {error}
          </p>
        )}

        <button
          onClick={handleAuth}
          disabled={loading}
          className="mt-5 w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
        >
          {loading ? "Please wait…" : isLogin ? "Login" : "Register"}
        </button>

        {isLogin && (
          <p className="text-gray-600 text-xs text-center mt-4">
            First registered account becomes Admin automatically.
          </p>
        )}
      </div>
    </div>
  );
}
