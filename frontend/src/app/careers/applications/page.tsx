"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  clearToken,
  clearUser,
  getUser,
  type AuthUser,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ApplicationRow = {
  _id: string;
  requisitionId: string;
  status?: string;
  stage?: string;
  createdAt?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

export default function CandidateApplicationsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const candidateId = useMemo(() => {
    if (!user) return null;
    return user.employeeId || user.userId;
  }, [user]);

  useEffect(() => {
    const current = getUser();
    if (!current) {
      router.replace("/login");
      return;
    }
    setUser(current);
  }, [router]);

  useEffect(() => {
    const load = async () => {
      if (!candidateId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch(
          `/recruitment/public/candidates/${candidateId}/applications`,
          { method: "GET", auth: false }
        );
        setRows(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setError(e.message || "Failed to load applications");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [candidateId]);

  function logout() {
    clearToken();
    clearUser();
    router.push("/login");
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>My Applications</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/careers/jobs">Back to Jobs</Link>
            </Button>
            <Button variant="outline" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Application ID</TableHead>
                <TableHead>Requisition</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row._id}>
                  <TableCell>
                    <Link
                      href={`/careers/applications/${row._id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {row._id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/careers/jobs/${row.requisitionId}`}
                      className="text-blue-600 hover:underline"
                    >
                      {row.requisitionId}
                    </Link>
                  </TableCell>
                  <TableCell>{row.status || row.stage || "-"}</TableCell>
                  <TableCell>{formatDate(row.createdAt)}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No applications yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
