"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function RequisitionPreviewPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
  (async () => {
    try {
      setError(null);

      // 1) try the preview endpoint
      const preview = await apiFetch(
        `/recruitment/job-requisitions/${id}/preview`,
        { method: "GET", auth: true }
      );

      // 2) also get the raw requisition (always has real stored data)
      const req = await apiFetch(
        `/recruitment/job-requisitions/${id}`,
        { method: "GET", auth: true }
      );

      // 3) merge (req as fallback, preview overrides when it exists)
      const merged = { ...(req || {}), ...(preview || {}) };

      setData(merged);
    } catch (e: any) {
      setError(e.message || "Failed to load preview.");
    }
  })();
  }, [id]);


  return (
    <Card className="max-w-3xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Requisition Preview</CardTitle>
        <Button variant="outline" onClick={() => router.back()}>
          Back
        </Button>
      </CardHeader>
      <CardContent>
        {error && <p className="text-sm text-red-500">{error}</p>}
        {!error && !data && <p className="text-sm text-muted-foreground">Loading...</p>}
        {data && (
          <div className="space-y-3">
            <div><b>Title:</b> {data.title || data.jobTitle || "-"}</div>
            <div><b>Department:</b> {data.department || "-"}</div>
            <div><b>Description:</b> {data.description || "-"}</div>
            <div><b>Location:</b> {data.location}</div>
            <div><b>Openings:</b> {data.openings}</div>

            <div>
              <b>Qualifications:</b>
              <ul className="list-disc pl-6">
                {(data.qualifications || []).length > 0 ? (
                  <ul className="list-disc pl-6">
                    {data.qualifications.map((q: string, i: number) => <li key={i}>{q}</li>)}
                  </ul>
                ) : (
                <div className="text-sm text-muted-foreground">-</div>
     )}
              </ul>
            </div>

            <div>
              <b>Skills:</b>
              {(data.skills || []).length > 0 ? (
                <ul className="list-disc pl-6">
                  {data.skills.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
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
  );
}
