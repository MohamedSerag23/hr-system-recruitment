"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUser } from "@/lib/api";

export default function RecruitmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "allowed">("checking");

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role === "Job Candidate") {
      router.replace("/careers/jobs");
      return;
    }
    setStatus("allowed");
  }, [router]);

  if (status !== "allowed") {
    return <div className="p-4 text-sm text-muted-foreground">Redirecting...</div>;
  }

  return <>{children}</>;
}
