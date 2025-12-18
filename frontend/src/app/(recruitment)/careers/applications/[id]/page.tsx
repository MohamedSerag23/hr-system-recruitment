"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, getUser, type AuthUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type ApplicationRow = {
  _id: string;
  requisitionId: string;
  status?: string;
  stage?: string;
  createdAt?: string;
};

type OfferRow = {
  _id: string;
  applicationId?: string;
  candidateId?: string;
  hrEmployeeId?: string;
  grossSalary?: number;
  signingBonus?: number;
  benefits?: string[];
  conditions?: string;
  insurances?: string;
  content?: string;
  role?: string;
  deadline?: string;
  applicantResponse?: string;
  finalStatus?: string;
  createdAt?: string;
};

type InterviewRow = {
  _id: string;
  applicationId?: string;
  stage?: string;
  scheduledDate?: string;
  method?: string;
  panel?: string[];
  calendarEventId?: string;
  videoLink?: string;
  status?: string;
  feedbackId?: string;
  candidateFeedback?: string;
  createdAt?: string;
  updatedAt?: string;
  notes?: string;
  rescheduleNotes?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function labelize(v?: string) {
  if (!v) return "-";
  return v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CandidateApplicationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [app, setApp] = useState<ApplicationRow | null>(null);
  const [offer, setOffer] = useState<OfferRow | null>(null);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerSaving, setOfferSaving] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState<string | null>(null);
  const [interviews, setInterviews] = useState<InterviewRow[]>([]);
  const [interviewsLoading, setInterviewsLoading] = useState(false);
  const [interviewsError, setInterviewsError] = useState<string | null>(null);

  const candidateId = useMemo(() => {
    if (!user) return null;
    return user.employeeId || user.userId;
  }, [user]);

  useEffect(() => {
    const u = getUser();
    if (!u) {
      router.replace("/login");
      return;
    }
    setUser(u);
  }, [router]);

  useEffect(() => {
    const load = async () => {
      if (!candidateId || !id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch(
          `/recruitment/public/candidates/${candidateId}/applications`,
          { method: "GET", auth: false }
        );
        const list: ApplicationRow[] = Array.isArray(data) ? data : [];
        const found = list.find((item) => item._id === id) || null;
        setApp(found);
        if (!found) {
          setError("Application not found");
        }
      } catch (e: any) {
        setError(e.message || "Failed to load application");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [candidateId, id]);

  useEffect(() => {
    const loadOffer = async () => {
      if (!id) return;
      setOfferLoading(true);
      setOfferError(null);
      try {
        const res = await apiFetch(`/recruitment/public/applications/${id}/offer`, {
          method: "GET",
          auth: false,
        });
        setOffer(res ?? null);
      } catch (e: any) {
        // absence is fine; log only real errors
        setOffer(null);
        if (e?.message && !`${e.message}`.toLowerCase().includes("not found")) {
          setOfferError(e.message);
        }
      } finally {
        setOfferLoading(false);
      }
    };

    loadOffer();
  }, [id]);

  useEffect(() => {
    const loadInterviews = async () => {
      if (!id) return;
      setInterviewsLoading(true);
      setInterviewsError(null);
      try {
        const res = await apiFetch(
          `/recruitment/public/applications/${id}/interviews`,
          {
            method: "GET",
            auth: false,
          }
        );
        setInterviews(Array.isArray(res) ? res : []);
      } catch (e: any) {
        setInterviews([]);
        if (e?.message && !`${e.message}`.toLowerCase().includes("not found")) {
          setInterviewsError(e.message);
        }
      } finally {
        setInterviewsLoading(false);
      }
    };

    loadInterviews();
  }, [id]);

  async function respondToOffer(response: "accepted" | "rejected") {
    if (!offer?._id) return;
    setOfferSaving(true);
    setOfferError(null);
    setOfferSuccess(null);
    try {
      await apiFetch(`/recruitment/offers/${offer._id}/respond`, {
        method: "POST",
        auth: false,
        body: JSON.stringify({ applicantResponse: response }),
      });
      setOfferSuccess(`Offer ${response}.`);
      // refetch offer to reflect updated status
      const refreshed = await apiFetch(
        `/recruitment/public/applications/${id}/offer`,
        { method: "GET", auth: false }
      );
      setOffer(refreshed ?? null);
    } catch (e: any) {
      setOfferError(e.message || "Failed to respond to offer");
    } finally {
      setOfferSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>My Application</CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/careers/applications">Back to My Applications</Link>
          </Button>
          {app?.requisitionId && (
            <Button variant="outline" asChild>
              <Link href={`/careers/jobs/${app.requisitionId}`}>View Job</Link>
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {!error && loading && (
          <p className="text-sm text-muted-foreground">Loading...</p>
        )}
        {!error && !loading && app && (
          <div className="space-y-2 text-sm">
            <div>
              <b>Application ID:</b> {app._id}
            </div>
            <div>
              <b>Status:</b> {labelize(app.status)}
            </div>
            <div>
              <b>Stage:</b> {labelize(app.stage)}
            </div>
            <div>
              <b>Applied:</b> {formatDate(app.createdAt)}
            </div>
            <div>
              <b>Requisition:</b> {app.requisitionId || "-"}
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2">
          <h3 className="text-base font-semibold">Offer</h3>
          {offerError && <p className="text-sm text-red-500">{offerError}</p>}
          {offerSuccess && <p className="text-sm text-green-600">{offerSuccess}</p>}
          {offerLoading ? (
            <p className="text-sm text-muted-foreground">Loading offer...</p>
          ) : offer ? (
            <div className="space-y-2 rounded-md border p-3 text-sm">
              <div>
                <b>Offer ID:</b> {offer._id}
              </div>
              <div>
                <b>Gross Salary:</b>{" "}
                {offer.grossSalary !== undefined ? offer.grossSalary : "-"}
              </div>
              <div>
                <b>Signing Bonus:</b>{" "}
                {offer.signingBonus !== undefined ? offer.signingBonus : "-"}
              </div>
              <div>
                <b>Role:</b> {offer.role || "-"}
              </div>
              <div>
                <b>Deadline:</b> {formatDate(offer.deadline)}
              </div>
              <div>
                <b>Status:</b>{" "}
                {labelize(offer.finalStatus || offer.applicantResponse || "pending")}
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="default"
                  size="sm"
                  disabled={offerSaving || offer.applicantResponse === "accepted"}
                  onClick={() => respondToOffer("accepted")}
                >
                  {offerSaving ? "Saving..." : "Accept"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={offerSaving || offer.applicantResponse === "rejected"}
                  onClick={() => respondToOffer("rejected")}
                >
                  {offerSaving ? "Saving..." : "Reject"}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No offer yet.</p>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <h3 className="text-base font-semibold">Interviews</h3>
          {interviewsError && (
            <p className="text-sm text-red-500">{interviewsError}</p>
          )}
          {interviewsLoading ? (
            <p className="text-sm text-muted-foreground">Loading interviews...</p>
          ) : interviews.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 pr-3">Stage</th>
                    <th className="py-1 pr-3">Scheduled</th>
                    <th className="py-1 pr-3">Method</th>
                    <th className="py-1 pr-3">Status</th>
                    <th className="py-1 pr-3">Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {interviews.map((int) => {
                    const rescheduled =
                      int.updatedAt && int.createdAt && int.updatedAt !== int.createdAt;
                    const lastUpdated = int.updatedAt;
                    const note = int.rescheduleNotes || int.notes;
                    return (
                      <tr key={int._id} className="border-t">
                        <td className="py-2 pr-3 capitalize">
                          {labelize(int.stage) || "-"}
                        </td>
                        <td className="py-2 pr-3">
                          <div>{formatDateTime(int.scheduledDate)}</div>
                          {rescheduled && (
                            <span className="mt-1 inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              Rescheduled
                            </span>
                          )}
                          {note && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Notes: {note}
                            </div>
                          )}
                          {lastUpdated && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Last updated: {formatDateTime(lastUpdated)}
                            </div>
                          )}
                        </td>
                        <td className="py-2 pr-3 capitalize">
                          {labelize(int.method)}
                          {int.videoLink && (
                            <div className="text-xs text-muted-foreground break-all">
                              {int.videoLink}
                            </div>
                          )}
                        </td>
                        <td className="py-2 pr-3 capitalize">
                          {labelize(int.status) || "-"}
                        </td>
                        <td className="py-2 pr-3">
                          {int.candidateFeedback ||
                          int.feedbackId ||
                          int.calendarEventId
                            ? int.candidateFeedback || "Feedback recorded"
                            : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No interviews scheduled yet.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
