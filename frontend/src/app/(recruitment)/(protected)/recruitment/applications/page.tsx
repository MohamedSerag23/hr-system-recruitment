"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  candidateId?: string;
  requisitionId?: string;
  status?: string;
  currentStage?: string;
  createdAt?: string;
  candidateName?: string;
  candidateEmail?: string;
  requisitionTitle?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

export default function ApplicationsInboxPage() {
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [stageFilter, setStageFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const STATUS_OPTIONS = useMemo(
    () => ["submitted", "in_process", "offer", "hired", "rejected"],
    []
  );
  const STAGE_OPTIONS = useMemo(
    () => ["screening", "department_interview", "hr_interview", "offer"],
    []
  );
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter && row.status !== statusFilter) return false;
      if (stageFilter && row.currentStage !== stageFilter) return false;

      if (!term) return true;
      const candidate = `${row.candidateName ?? ""} ${row.candidateEmail ?? ""}`.toLowerCase();
      const requisition = `${row.requisitionTitle ?? ""}`.toLowerCase();
      const appId = row._id.toLowerCase();
      return (
        appId.includes(term) ||
        candidate.includes(term) ||
        requisition.includes(term)
      );
    });
  }, [rows, search, stageFilter, statusFilter]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch("/recruitment/applications", {
          method: "GET",
          auth: true,
        });
        setRows(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setError(e.message || "Failed to load applications");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Applications</CardTitle>
        <Button variant="outline" asChild>
          <Link href="/recruitment/job-requisitions">Back</Link>
        </Button>
      </CardHeader>

      <CardContent>
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <>
            <div className="mb-4 grid gap-3 md:grid-cols-4">
              <div className="space-y-1">
                <label className="text-xs uppercase text-muted-foreground">
                  Status
                </label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All</option>
                  {STATUS_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs uppercase text-muted-foreground">
                  Stage
                </label>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                >
                  <option value="">All</option>
                  {STAGE_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs uppercase text-muted-foreground">
                  Search
                </label>
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by application, candidate, or job"
                />
              </div>
              <div className="md:col-span-4 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter("");
                    setStageFilter("");
                    setSearch("");
                  }}
                >
                  Clear filters
                </Button>
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Application ID</TableHead>
                  <TableHead>Requisition</TableHead>
                  <TableHead>Candidate</TableHead>
                <TableHead>Status / Stage</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredRows.map((row) => (
                <TableRow key={row._id}>
                  <TableCell className="font-medium">{row._id}</TableCell>
                  <TableCell>
                    {row.requisitionTitle || row.requisitionId || "-"}
                  </TableCell>
                  <TableCell>
                    {row.candidateName || row.candidateEmail || row.candidateId || "-"}
                    {row.candidateEmail && row.candidateName ? (
                      <span className="text-xs text-muted-foreground"> ({row.candidateEmail})</span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {row.status || "-"}
                    {row.currentStage ? ` / ${row.currentStage}` : ""}
                  </TableCell>
                  <TableCell>{formatDate(row.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/recruitment/applications/${row._id}`}>
                        View
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {filteredRows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No applications yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}
