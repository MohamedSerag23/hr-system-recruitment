"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, getUser } from "@/lib/api";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type JobRequisition = {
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

export default function JobRequisitionsPage() {
  const [rows, setRows] = useState<JobRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ƒ?? IMPORTANT: role must be loaded on client only to avoid hydration mismatch
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    setRole(getUser()?.role ?? null);
  }, []);

  const canCreateReq = useMemo(() => {
    return role === "HR Manager" || role === "HR Employee";
  }, [role]);

  const canApprove = useMemo(() => {
    return role === "HR Manager";
  }, [role]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch("/recruitment/job-requisitions", {
        method: "GET",
        auth: true,
      });
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e.message || "Failed to load requisitions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function togglePublish(id: string, publish: boolean) {
    try {
      await apiFetch(`/recruitment/job-requisitions/${id}/status`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          publishStatus: publish ? "published" : "draft",
        }),
      });
      await load();
    } catch (e: any) {
      alert(e.message || "Failed to update status");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Job Requisitions</CardTitle>

        <div className="flex items-center gap-2">
          {role !== null && (
            <Button asChild variant="outline">
              <Link href="/recruitment/applications">Applications</Link>
            </Button>
          )}

          {/* ƒ?? Only show after role is loaded (prevents hydration mismatch) */}
          {role !== null && canCreateReq && (
            <Button asChild>
              <Link href="/recruitment/job-requisitions/new">New Requisition</Link>
            </Button>
          )}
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
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {rows.map((r) => (
                <TableRow key={r._id}>
                  <TableCell>{r.requisitionId || "-"}</TableCell>
                  <TableCell>
                    {r.title ||
                      (r as any).jobTitle ||
                      (r as any).positionTitle ||
                      "-"}
                  </TableCell>
                  <TableCell>
                    {r.department || (r as any).departmentName || "-"}
                  </TableCell>
                  <TableCell>{r.location || "-"}</TableCell>
                  <TableCell>{r.openings ?? "-"}</TableCell>
                  <TableCell>{r.publishStatus || "-"}</TableCell>

                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="outline">
                          Actions
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/recruitment/job-requisitions/${r._id}/preview`}
                          >
                            Preview
                          </Link>
                        </DropdownMenuItem>

                        <DropdownMenuItem asChild>
                          <Link
                            href={`/recruitment/job-requisitions/${r._id}/edit`}
                          >
                            Edit
                          </Link>
                        </DropdownMenuItem>

                        {role !== null && canApprove && (
                          <>
                            {r.publishStatus !== "published" ? (
                              <DropdownMenuItem
                                onClick={() => togglePublish(r._id, true)}
                              >
                                Publish
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => togglePublish(r._id, false)}
                              >
                                Unpublish
                              </DropdownMenuItem>
                            )}
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}

              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-center text-sm text-muted-foreground"
                  >
                    No requisitions yet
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
