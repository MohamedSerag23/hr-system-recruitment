"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

type TerminationRow = {
  id?: string;
  employeeId?: string;
  initiator?: string;
  status?: string;
  effectiveDate?: string;
  terminationDate?: string;
  createdAt?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function normalizeError(e: any) {
  const message = e?.message || "Failed to load data";
  if (typeof message === "string" && (message.includes("403") || message.toLowerCase().includes("forbidden"))) {
    return "Not authorized";
  }
  return message;
}

export default function OffboardingHomePage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [rows, setRows] = useState<TerminationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const statusOptions = useMemo(() => {
    const fromData = Array.from(new Set(rows.map((r) => r.status).filter(Boolean) as string[]));
    const base = ["pending", "approved", "rejected"];
    return Array.from(new Set([...base, ...fromData]));
  }, [rows]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = employeeId.trim();
    if (!trimmed) {
      setError("Employee ID is required.");
      return;
    }
    setError(null);
    router.push(`/offboarding/${trimmed}`);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setListError(null);
      try {
        const data = await apiFetch(
          `/offboarding/termination-reviews?status=${encodeURIComponent(statusFilter || "pending")}`
        );
        setRows(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setListError(normalizeError(e));
        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Termination Reviews Inbox</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <label className="text-xs uppercase text-muted-foreground">Status</label>
              <select
                className="w-48 rounded-md border bg-background px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
            {listError && <p className="text-sm text-red-500">{listError}</p>}
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No termination reviews found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Initiator</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Effective Date</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="w-24">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id ?? `${row.employeeId}-${row.effectiveDate ?? ""}`}>
                    <TableCell className="text-sm">{row.id || "-"}</TableCell>
                    <TableCell className="text-sm">{row.employeeId || "-"}</TableCell>
                    <TableCell className="text-sm">{row.initiator || "-"}</TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="secondary">{row.status || "-"}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(row.effectiveDate || row.terminationDate)}
                    </TableCell>
                    <TableCell className="text-sm">{formatDate(row.createdAt)}</TableCell>
                    <TableCell className="text-sm">
                      {row.employeeId ? (
                        <Button size="sm" variant="outline" onClick={() => router.push(`/offboarding/${row.employeeId}`)}>
                          Open
                        </Button>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Direct Lookup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            Enter an employee ID to view termination or resignation details,
            clearance checklist, and settlement preview.
          </p>
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="employee-id">Employee ID</Label>
              <Input
                id="employee-id"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="Enter employee ID"
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit">View Offboarding</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
