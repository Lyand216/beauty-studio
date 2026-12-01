import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLogin";

export const metadata: Metadata = {
  title: "Login Pengelola",
  description: "Masuk dengan akun pengelola Beauty Studio.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-porcelain px-4 py-10">
      <AdminLoginForm />
    </div>
  );
}
