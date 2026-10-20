import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/Dashboard";

export const metadata: Metadata = {
  title: "Admin",
  description: "Dashboard pengelola studio (demo).",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs text-camel">MODE DEMO / TUGAS</p>
      <h1 className="mt-1 text-balance font-display text-4xl text-ink">
        Dashboard pengelola
      </h1>
      <p className="mt-2 max-w-xl text-pretty text-ink/70">
        Statistik, jadwal per stilis, blokir slot, dan kelola layanan. Data
        hidup di browser ini saja (localStorage).
      </p>
      <AdminDashboard />
    </div>
  );
}
