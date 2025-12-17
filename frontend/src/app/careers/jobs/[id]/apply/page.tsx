"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch, getUser, type AuthUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function CareersJobApplyPage() {
  const params = useParams<{ id: string }>();
  const requisitionId = params.id;

  const [candidateId, setCandidateId] = useState("");
  const [assignedHr, setAssignedHr] = useState("");
  const [resumeDocumentId, setResumeDocumentId] = useState("");
  const [consentToDataProcessing, setConsentToDataProcessing] = useState(false);
  const [consentToBackgroundChecks, setConsentToBackgroundChecks] =
    useState(false);

  const [user, setUserState] = useState<AuthUser | null>(null);
  const [candidateLocked, setCandidateLocked] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const u = getUser();
    setUserState(u);

    if (u?.role === "Job Candidate") {
      const autoId = u.employeeId || u.userId;
      if (autoId) {
        setCandidateId(autoId);
        setCandidateLocked(true);
      }
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!candidateId) {
      setError("Candidate ID is required.");
      return;
    }
    if (!consentToDataProcessing) {
      setError("Consent to data processing is required.");
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/recruitment/applications", {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          candidateId,
          requisitionId,
          assignedHr: assignedHr || undefined,
          resumeDocumentId: resumeDocumentId || undefined,
          consentToDataProcessing,
          consentToBackgroundChecks,
        }),
      });
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || "Failed to submit application.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Apply to Job</CardTitle>
          <Button asChild variant="outline">
            <Link href={`/careers/jobs/${requisitionId}`}>Back</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Requisition ID: {requisitionId}
            </div>

            {candidateLocked ? (
              <div className="space-y-1">
                <Label>Candidate ID</Label>
                <div className="text-sm">{candidateId}</div>
                <p className="text-xs text-muted-foreground">
                  Prefilled from your candidate profile.
                </p>
                <input type="hidden" value={candidateId} readOnly />
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Candidate ID (MongoId)</Label>
                <Input
                  required
                  value={candidateId}
                  onChange={(e) => setCandidateId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Paste your Candidate MongoId.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Assigned HR (optional MongoId)</Label>
              <Input
                value={assignedHr}
                onChange={(e) => setAssignedHr(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Resume Document ID (optional MongoId)</Label>
              <Input
                value={resumeDocumentId}
                onChange={(e) => setResumeDocumentId(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="consent-data"
                  checked={consentToDataProcessing}
                  onChange={(e) => setConsentToDataProcessing(e.target.checked)}
                  className="mt-1"
                />
                <Label htmlFor="consent-data" className="cursor-pointer">
                  I consent to data processing (required)
                </Label>
              </div>
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="consent-bg"
                  checked={consentToBackgroundChecks}
                  onChange={(e) => setConsentToBackgroundChecks(e.target.checked)}
                  className="mt-1"
                />
                <Label htmlFor="consent-bg" className="cursor-pointer">
                  I consent to background checks (optional)
                </Label>
              </div>
            </div>

            {error && <p className="text-sm text-red-500">{error}</p>}
            {success && (
              <div className="space-y-2 rounded-md border p-3 text-sm">
                <p className="font-medium">Application submitted successfully.</p>
                <div className="flex gap-3">
                  <Link
                    className="text-blue-600 hover:underline"
                    href="/careers/jobs"
                  >
                    Back to jobs
                  </Link>
                  <Link
                    className="text-blue-600 hover:underline"
                    href={`/careers/jobs/${requisitionId}`}
                  >
                    View job
                  </Link>
                </div>
              </div>
            )}

            <Button type="submit" disabled={loading || success}>
              {loading ? "Submitting..." : "Submit Application"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
