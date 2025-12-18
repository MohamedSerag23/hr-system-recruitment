"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch, getUser, type AuthUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export default function CareersJobApplyPage() {
  const params = useParams<{ id: string }>();
  const requisitionId = params.id;

  const [candidateId, setCandidateId] = useState("");
  const [consentToDataProcessing, setConsentToDataProcessing] = useState(false);
  const [consentToBackgroundChecks, setConsentToBackgroundChecks] =
    useState(false);

  const [user, setUserState] = useState<AuthUser | null>(null);

  const [loading, setLoading] = useState(false);
  const [checkingApplied, setCheckingApplied] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [jobTitle, setJobTitle] = useState<string | null>(null);

  useEffect(() => {
    const u = getUser();
    setUserState(u);

    if (u?.role === "Job Candidate") {
      const autoId = u.employeeId || u.userId;
      if (autoId) {
        setCandidateId(autoId);
      }
    }
  }, []);

  useEffect(() => {
    if (!requisitionId) return;
    const loadJob = async () => {
      try {
        const preview = await apiFetch(
          `/recruitment/public/job-requisitions/${requisitionId}`,
          { method: "GET", auth: false }
        );
        setJobTitle(preview?.title ?? null);
      } catch {
        // ignore preview errors for apply
      }
    };
    loadJob();
  }, [requisitionId]);

  useEffect(() => {
    const user = getUser();
    const cid = user?.employeeId || user?.userId;
    if (!cid || !requisitionId) return;

    const check = async () => {
      setCheckingApplied(true);
      try {
        const apps = await apiFetch(
          `/recruitment/public/candidates/${cid}/applications`,
          { method: "GET", auth: false }
        );
        const list = Array.isArray(apps) ? apps : [];
        setAlreadyApplied(list.some((a: any) => a?.requisitionId === requisitionId));
      } catch {
        // ignore check errors; allow apply attempt
      } finally {
        setCheckingApplied(false);
      }
    };
    check();
  }, [requisitionId]);

  const isCandidateKnown = useMemo(() => Boolean(candidateId), [candidateId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!candidateId) {
      setError("You must be signed in as a candidate to apply.");
      return;
    }
    if (!consentToDataProcessing) {
      setError("Consent to data processing is required.");
      return;
    }
    if (alreadyApplied) {
      setError("You have already applied to this job. View My Applications.");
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
          consentToDataProcessing,
          consentToBackgroundChecks,
        }),
      });
      setSuccess(true);
    } catch (e: any) {
      const msg = e.message || "Failed to submit application.";
      if (msg.toLowerCase().includes("already")) {
        setError("You have already applied to this job. View My Applications.");
        setAlreadyApplied(true);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl p-6">
      <Card className="w-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Apply to Job</CardTitle>
            {jobTitle && (
              <div className="text-sm text-muted-foreground">{jobTitle}</div>
            )}
          </div>
          <Button asChild variant="outline">
            <Link href={`/careers/jobs/${requisitionId}`}>Back</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {alreadyApplied ? (
            <div className="space-y-3 rounded-md border p-4 text-sm">
              <p className="font-medium">You already applied to this job.</p>
              <div className="flex gap-3">
                <Link
                  className="text-blue-600 hover:underline"
                  href="/careers/applications"
                >
                  Go to My Applications
                </Link>
                <Link
                  className="text-blue-600 hover:underline"
                  href={`/careers/jobs/${requisitionId}`}
                >
                  View Job
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Requisition ID: {requisitionId}
            </div>

            <div className="space-y-1">
              <Label>Candidate</Label>
              <div className="text-sm">
                {isCandidateKnown ? candidateId : "Sign in to apply"}
              </div>
              {!isCandidateKnown && (
                <p className="text-xs text-red-500">
                  Sign in as a candidate before applying.
                </p>
              )}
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
