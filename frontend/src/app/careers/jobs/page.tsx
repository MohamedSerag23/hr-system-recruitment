"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, clearToken, clearUser } from "@/lib/api";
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

type PublicJob = {
  _id: string;
  requisitionId?: string;
  title?: string;
  department?: string;
  location?: string;
  openings?: number;
  postingDate?: string;
  expiryDate?: string;
  publishStatus?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

export default function CareersJobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<PublicJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch("/recruitment/public/job-requisitions", {
          method: "GET",
          auth: false,
        });
        setJobs(Array.isArray(res) ? res : []);
      } catch (e: any) {
        setError(e.message || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  function logout() {
    clearToken();
    clearUser();
    router.push("/login");
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Careers &mdash; Open Roles</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/careers/applications">My Applications</Link>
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
                <TableHead>Requisition ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Openings</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Posting</TableHead>
                <TableHead>Expiry</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => (
                <TableRow key={job._id}>
                  <TableCell>
                    <Link
                      className="text-blue-600 hover:underline"
                      href={`/careers/jobs/${job._id}`}
                    >
                      {job.requisitionId || "-"}
                    </Link>
                  </TableCell>
                  <TableCell>{job.title || "-"}</TableCell>
                  <TableCell>{job.department || "-"}</TableCell>
                  <TableCell>{job.location || "-"}</TableCell>
                  <TableCell>{job.openings ?? "-"}</TableCell>
                  <TableCell>{job.publishStatus || "-"}</TableCell>
                  <TableCell>{formatDate(job.postingDate)}</TableCell>
                  <TableCell>{formatDate(job.expiryDate)}</TableCell>
                </TableRow>
              ))}
              {jobs.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No published jobs yet.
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
