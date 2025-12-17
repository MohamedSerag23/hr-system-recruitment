"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearToken, clearUser, getUser } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

type NavItem = { label: string; href: string; hrOnly?: boolean };

const nav: NavItem[] = [
  { label: "Job Templates", href: "/recruitment/job-templates", hrOnly: true },
  { label: "Job Requisitions", href: "/recruitment/job-requisitions", hrOnly: true },
  { label: "Analytics", href: "/recruitment/analytics", hrOnly: true },
  { label: "Onboarding", href: "/onboarding" },
  { label: "Offboarding", href: "/offboarding" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const user = getUser();
    setRole(user?.role ?? null);
  }, []);

  const canSeeHr = role === "HR Manager" || role === "HR Employee";

  function logout() {
    clearToken();
    clearUser();
    router.replace("/login");
  }

  return (
    <aside className="w-64 border-r bg-background p-4 flex flex-col">
      <div className="font-semibold text-lg">HR System</div>
      <div className="text-sm text-muted-foreground">Recruitment Module</div>

      <Separator className="my-4" />

      <nav className="flex flex-col gap-1">
        {nav
          .filter((item) => !item.hrOnly || canSeeHr)
          .map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[
                  "rounded-md px-3 py-2 text-sm transition",
                  active
                    ? "bg-muted font-medium"
                    : "hover:bg-muted/60 text-muted-foreground hover:text-foreground",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
      </nav>

      <div className="mt-auto pt-4">
        <Button variant="outline" className="w-full" onClick={logout}>
          Logout
        </Button>
      </div>
    </aside>
  );
}
