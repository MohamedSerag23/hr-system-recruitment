"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, getUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Preview = {
  requisitionId?: string;
  title?: string;
  department?: string;
  qualifications?: string[];
  skills?: string[];
  description?: string;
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

export default function CareersJobDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();

  const [data, setData] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [appliedCheckLoading, setAppliedCheckLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const preview = await apiFetch(
          `/recruitment/public/job-requisitions/${id}`,
          {
            method: "GET",
            auth: false,
          }
        );
        setData(preview || null);
      } catch (e: any) {
        setError(e.message || "Failed to load job");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  useEffect(() => {
    const user = getUser();
    const candidateId = user?.employeeId || user?.userId;
    if (!candidateId || !id) return;

    const check = async () => {
      setAppliedCheckLoading(true);
      try {
        const apps = await apiFetch(
          `/recruitment/public/candidates/${candidateId}/applications`,
          { method: "GET", auth: false }
        );
        const list = Array.isArray(apps) ? apps : [];
        setApplied(list.some((a: any) => a?.requisitionId === id));
      } catch {
        // fail silently; keep apply visible
      } finally {
        setAppliedCheckLoading(false);
      }
    };
    check();
  }, [id]);

  const quals = data?.qualifications ?? [];
  const skills = data?.skills ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl p-6">
      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{data?.title || "Job Details"}</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push("/careers/jobs")}>
              Back
            </Button>
            {applied ? (
              <div className="flex items-center gap-2">
                <Button variant="outline" asChild>
                  <Link href="/careers/applications">My Applications</Link>
                </Button>
                <Button variant="secondary" disabled>
                  Already applied
                </Button>
              </div>
            ) : (
              <Button asChild disabled={appliedCheckLoading}>
                <Link href={`/careers/jobs/${id}/apply`}>Apply</Link>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <p className="text-sm text-red-500">{error}</p>}
          {!error && loading && (
            <p className="text-sm text-muted-foreground">Loading...</p>
          )}
          {!error && !loading && data && (
            <div className="space-y-3">
              <div>
                <b>Requisition ID:</b> {data.requisitionId || "-"}
              </div>
              <div>
                <b>Title:</b> {data.title || "-"}
              </div>
              <div>
                <b>Department:</b> {data.department || "-"}
              </div>
              <div>
                <b>Location:</b> {data.location || "-"}
              </div>
              <div>
                <b>Openings:</b> {data.openings ?? "-"}
              </div>
              <div>
                <b>Status:</b> {data.publishStatus || "-"}
              </div>
              <div>
                <b>Posting Date:</b> {formatDate(data.postingDate)}
              </div>
              <div>
                <b>Expiry Date:</b> {formatDate(data.expiryDate)}
              </div>
              <div>
                <b>Description:</b>
                <div className="mt-1 text-sm text-muted-foreground">
                  {data.description || "-"}
                </div>
              </div>
              <div>
                <b>Qualifications:</b>
                {quals.length ? (
                  <ul className="list-disc pl-6 mt-1 space-y-1">
                    {quals.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-muted-foreground">-</div>
                )}
              </div>
              <div>
                <b>Skills:</b>
                {skills.length ? (
                  <ul className="list-disc pl-6 mt-1 space-y-1">
                    {skills.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-muted-foreground">-</div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
