import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/Dashboard";

export const metadata: Metadata = {
  title: "Dashboard Pengelola",
  description: "Workspace internal pengelola dan owner Beauty Studio.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
