"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, getUser } from "@/lib/api";

const ALLOWED_ROLES = ["HR Manager", "HR Employee"]; // keep it simple

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    const user = getUser();

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    if (!ALLOWED_ROLES.includes(user.role)) {
      router.replace("/login"); // or make /unauthorized page later
      return;
    }
  }, [router]);

  return <>{children}</>;
}

