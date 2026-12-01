import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLogin";

export const metadata: Metadata = {
  title: "Login Pengelola",
  description: "Masuk dengan akun pengelola Beauty Studio.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex max-w-6xl justify-center px-4 pb-20 pt-8 sm:px-6">
      <AdminLoginForm />
    </div>
  );
}
