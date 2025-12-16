"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/api";
import Sidebar from "@/components/layout/sidebar";
import RequireAuth from "@/components/auth/RequireAuth";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    if (!token) router.replace("/login");
  }, [router]);

  return (
    <RequireAuth>
      <div className="min-h-screen flex">
        <Sidebar />
       <main className="flex-1 p-6">{children}</main>
      </div>
    </RequireAuth>
  );
}
