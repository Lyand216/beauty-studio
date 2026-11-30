import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/Dashboard";

export const metadata: Metadata = {
  title: "Admin",
  description: "Dashboard pengelola studio Beauty Studio.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="w-full px-5 py-12 sm:px-8 lg:px-12 xl:px-16">
      <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
        Pengelola Studio
      </p>
      <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
        Dashboard pengelola
      </h1>
      <p className="mt-2 max-w-2xl text-pretty text-sm text-navy/70">
        Pantau statistik harian, ubah status reservasi, blokir slot, dan kelola
        katalog layanan secara real-time dengan Supabase PostgreSQL.
      </p>
      <AdminDashboard />
    </div>
  );
}
