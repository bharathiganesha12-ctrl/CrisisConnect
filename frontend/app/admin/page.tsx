"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";

export default function AdminPage() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token || role?.trim().toLowerCase() !== "admin") {
      router.push("/");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-950">
      <nav className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-800 bg-gray-900 px-6 py-4">
        <h1 className="text-xl font-bold text-white">Crisis Connect Admin</h1>
        <Link href="/dashboard" className="rounded-lg px-4 py-2 text-gray-400 transition hover:bg-gray-800 hover:text-white">
          Dashboard
        </Link>
      </nav>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <AdminDashboard />
      </main>
    </div>
  );
}
