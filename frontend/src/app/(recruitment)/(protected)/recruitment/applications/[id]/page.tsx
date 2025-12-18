"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, getUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ApplicationDetail = {
  _id: string;
  candidateId?: string;
  candidateName?: string;
  candidateEmail?: string;
  requisitionId?: string;
  requisitionTitle?: string;
  status?: string;
  currentStage?: string;
  createdAt?: string;
  updatedAt?: string;
};

type OfferDetail = {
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

type InterviewDetail = {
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
};

type ToastMessage = { type: "success" | "error"; message: string };
type FeedbackDetail = {
  score?: number;
  comments?: string;
  interviewerId?: string;
  createdAt?: string;
};

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function formatOfferStatus(o: OfferDetail | null) {
  if (!o) return "No offer";
  return o.finalStatus || o.applicantResponse || "pending";
}

function toDateTimeLocal(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
}

function labelize(v: string) {
  return v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ApplicationDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();

  // Keep the exact values you said your DB expects
  const STATUS_OPTIONS = useMemo(
    () => ["submitted", "in_process", "offer", "hired", "rejected"],
    []
  );

  const STAGE_OPTIONS = useMemo(
    () => ["screening", "department_interview", "hr_interview", "offer"],
    []
  );

  const [data, setData] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // store selected values; "" means "don't change"
  const [statusInput, setStatusInput] = useState<string>("");
  const [stageInput, setStageInput] = useState<string>("");

  const [success, setSuccess] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const [offer, setOffer] = useState<OfferDetail | null>(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [offerSuccess, setOfferSuccess] = useState<string | null>(null);
  const [offerSaving, setOfferSaving] = useState(false);
  const [grossSalary, setGrossSalary] = useState<string>("");
  const [signingBonus, setSigningBonus] = useState<string>("");
  const [deadline, setDeadline] = useState<string>("");
  const [offerRole, setOfferRole] = useState<string>("");
  const [conditions, setConditions] = useState<string>("");
  const [benefits, setBenefits] = useState<string>("");
  const [interviews, setInterviews] = useState<InterviewDetail[]>([]);
  const [interviewsLoading, setInterviewsLoading] = useState(false);
  const [interviewsError, setInterviewsError] = useState<string | null>(null);

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleStage, setScheduleStage] = useState<string>("");
  const [scheduleMethod, setScheduleMethod] = useState<string>("");
  const [scheduleDate, setScheduleDate] = useState<string>("");
  const [schedulePanel, setSchedulePanel] = useState<string>("");
  const [scheduleCalendarEventId, setScheduleCalendarEventId] =
    useState<string>("");
  const [scheduleVideoLink, setScheduleVideoLink] = useState<string>("");
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] =
    useState<InterviewDetail | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>("");
  const [rescheduleNotes, setRescheduleNotes] = useState<string>("");
  const [rescheduleCalendarEventId, setRescheduleCalendarEventId] =
    useState<string>("");
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<InterviewDetail | null>(
    null
  );
  const [feedbackRating, setFeedbackRating] = useState<string>("");
  const [feedbackComments, setFeedbackComments] = useState<string>("");
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackCache, setFeedbackCache] = useState<
    Record<string, FeedbackDetail>
  >({});

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [onboardingSaving, setOnboardingSaving] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);

  const canCreateOffer = useMemo(() => {
    return role === "HR Manager";
  }, [role]);
  const canManageInterviews = canCreateOffer;
  const INTERVIEW_METHOD_OPTIONS = useMemo(
    () => ["onsite", "video", "phone"],
    []
  );
  const isHired = data?.status === "hired";

  useEffect(() => {
    const user = getUser();
    setRole(user?.role ?? null);
    setUserId(user?.userId ?? null);
  }, []);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      setSuccess(null);

      try {
        const res = await apiFetch(`/recruitment/applications/${id}`, {
          method: "GET",
          auth: true,
        });

        setData(res ?? null);

        // Preselect current values if they exist (otherwise empty -> no change)
        setStatusInput(res?.status ?? "");
        setStageInput(res?.currentStage ?? "");
      } catch (e: any) {
        setError(e.message || "Failed to load application");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  useEffect(() => {
    const loadOffer = async () => {
      if (!id) return;
      setOfferLoading(true);
      setOfferError(null);
      try {
        const res = await apiFetch(`/recruitment/applications/${id}/offer`, {
          method: "GET",
          auth: true,
        });
        setOffer(res ?? null);
      } catch (e: any) {
        setOffer(null);
        // 404/null should just mean no offer yet
        if (e?.message && !`${e.message}`.toLowerCase().includes("not found")) {
          setOfferError(e.message);
        }
      } finally {
        setOfferLoading(false);
      }
    };

    loadOffer();
  }, [id]);

  const loadInterviews = useCallback(async () => {
    if (!id) return;
    setInterviewsLoading(true);
    setInterviewsError(null);
    try {
      const res = await apiFetch(`/recruitment/applications/${id}/interviews`, {
        method: "GET",
        auth: true,
      });
      setInterviews(Array.isArray(res) ? res : []);
    } catch (e: any) {
      setInterviews([]);
      setInterviewsError(e.message || "Failed to load interviews");
    } finally {
      setInterviewsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (data?.currentStage) {
      setScheduleStage(data.currentStage);
    }
  }, [data?.currentStage]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload: any = {};

      // Only send values if they’re not empty
      if (statusInput) payload.status = statusInput;
      if (stageInput) payload.currentStage = stageInput;

      const res = await apiFetch(`/recruitment/applications/${id}`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(payload),
      });

      setData(res ?? null);
      setSuccess("Updated successfully");
    } catch (err: any) {
      setError(err.message || "Failed to update application");
    } finally {
      setSaving(false);
    }
  }

  async function onCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !data?.candidateId) return;
    if (!grossSalary.trim()) {
      setOfferError("Gross salary is required.");
      return;
    }

    setOfferSaving(true);
    setOfferError(null);
    setOfferSuccess(null);

    try {
      const payload: any = {
        applicationId: id,
        candidateId: data.candidateId,
        grossSalary: Number(grossSalary),
      };
      if (signingBonus.trim()) payload.signingBonus = Number(signingBonus);
      if (deadline.trim()) payload.deadline = deadline;
      if (offerRole.trim()) payload.role = offerRole;
      if (conditions.trim()) payload.conditions = conditions;
      if (benefits.trim()) {
        payload.benefits = benefits
          .split(",")
          .map((b) => b.trim())
          .filter(Boolean);
      }

      const res = await apiFetch(`/recruitment/offers`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });

      setOffer(res ?? null);
      setOfferSuccess("Offer created");
    } catch (err: any) {
      setOfferError(err.message || "Failed to create offer");
    } finally {
      setOfferSaving(false);
    }
  }

  async function onStartOnboarding() {
    if (!id || !data?.candidateId) return;
    setOnboardingSaving(true);
    setOnboardingError(null);
    try {
      const payload: any = {
        candidateId: data.candidateId,
        applicationId: id,
      };
      if (offer?._id) payload.offerId = offer._id;
      if ((data as any)?.updatedAt) payload.startDate = (data as any).updatedAt;

      await apiFetch(`/onboarding/start`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });

      setToast({ type: "success", message: "Onboarding started" });
      router.push(`/onboarding/${data.candidateId}`);
    } catch (err: any) {
      const message = err?.message || "Failed to start onboarding";
      setOnboardingError(message);
      setToast({ type: "error", message });
    } finally {
      setOnboardingSaving(false);
    }
  }

  const onScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setScheduleSaving(true);
    setScheduleError(null);
    try {
      const isoDate = scheduleDate ? new Date(scheduleDate).toISOString() : "";
      if (!isoDate) {
        setScheduleError("Scheduled date/time is required.");
        setScheduleSaving(false);
        return;
      }
      if (!scheduleStage) {
        setScheduleError("Stage is required.");
        setScheduleSaving(false);
        return;
      }
      if (!scheduleMethod) {
        setScheduleError("Method is required.");
        setScheduleSaving(false);
        return;
      }
      const payload: any = {
        applicationId: id,
        stage: scheduleStage,
        scheduledDate: isoDate,
        method: scheduleMethod,
      };
      if (schedulePanel.trim()) {
        payload.panelMemberIds = schedulePanel
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean);
      }
      if (scheduleCalendarEventId.trim()) {
        payload.calendarEventId = scheduleCalendarEventId;
      }
      if (scheduleVideoLink.trim()) {
        payload.videoLink = scheduleVideoLink;
      }

      await apiFetch(`/recruitment/interviews`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });

      setToast({ type: "success", message: "Interview scheduled" });
      setScheduleOpen(false);
      setScheduleDate("");
      setSchedulePanel("");
      setScheduleCalendarEventId("");
      setScheduleVideoLink("");
      await loadInterviews();
    } catch (err: any) {
      setScheduleError(err.message || "Failed to schedule interview");
      setToast({ type: "error", message: err.message || "Failed to schedule" });
    } finally {
      setScheduleSaving(false);
    }
  };

  const openRescheduleDialog = (interview: InterviewDetail) => {
    setRescheduleTarget(interview);
    setRescheduleDate(toDateTimeLocal(interview.scheduledDate));
    setRescheduleNotes("");
    setRescheduleCalendarEventId(interview.calendarEventId || "");
    setRescheduleError(null);
    setRescheduleOpen(true);
  };

  const onRescheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget?._id) return;
    setRescheduleSaving(true);
    setRescheduleError(null);
    try {
      const isoDate = rescheduleDate
        ? new Date(rescheduleDate).toISOString()
        : "";
      if (!isoDate) {
        setRescheduleError("Scheduled date/time is required.");
        setRescheduleSaving(false);
        return;
      }
      const payload: any = {
        scheduledDate: isoDate,
      };
      if (rescheduleNotes.trim()) payload.notes = rescheduleNotes;
      if (rescheduleCalendarEventId.trim()) {
        payload.calendarEventId = rescheduleCalendarEventId;
      }

      await apiFetch(
        `/recruitment/interviews/${rescheduleTarget._id}/reschedule`,
        {
          method: "PATCH",
          auth: true,
          body: JSON.stringify(payload),
        }
      );

      setToast({ type: "success", message: "Interview rescheduled" });
      setRescheduleOpen(false);
      setRescheduleTarget(null);
      await loadInterviews();
    } catch (err: any) {
      setRescheduleError(err.message || "Failed to reschedule");
      setToast({ type: "error", message: err.message || "Failed to reschedule" });
    } finally {
      setRescheduleSaving(false);
    }
  };

  const openFeedbackDialog = (interview: InterviewDetail) => {
    setFeedbackTarget(interview);
    setFeedbackRating("");
    setFeedbackComments("");
    setFeedbackError(null);
    setFeedbackOpen(true);
    if (!interview._id || interview._id.length !== 24) {
      setFeedbackError("Invalid interview id");
      setToast({ type: "error", message: "Invalid interview id" });
      return;
    }

    const cached = feedbackCache[interview._id];
    if (cached) {
      setFeedbackRating(
        cached.score !== undefined && cached.score !== null
          ? String(cached.score)
          : ""
      );
      setFeedbackComments(cached.comments || "");
      return;
    }

    setFeedbackLoading(true);
    apiFetch(`/recruitment/interviews/${interview._id}/feedback`, {
      method: "GET",
      auth: true,
    })
      .then((res) => {
        if (res) {
          const detail: FeedbackDetail = {
            score: res.score,
            comments: res.comments,
            interviewerId: res.interviewerId,
            createdAt: res.createdAt,
          };
          setFeedbackCache((prev) => ({ ...prev, [interview._id!]: detail }));
          setFeedbackRating(
            detail.score !== undefined && detail.score !== null
              ? String(detail.score)
              : ""
          );
          setFeedbackComments(detail.comments || "");
        } else {
          setFeedbackRating("");
          setFeedbackComments("");
        }
      })
      .catch((err: any) => {
        setFeedbackError(err?.message || "Failed to load feedback");
      })
      .finally(() => setFeedbackLoading(false));
  };

  const onSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget?._id) return;
    if (!userId) {
      setFeedbackError("Missing user ID for submission.");
      return;
    }
    if (!feedbackTarget._id || feedbackTarget._id.length !== 24) {
      setFeedbackError("Invalid interview id");
      setToast({ type: "error", message: "Invalid interview id" });
      return;
    }
    setFeedbackSaving(true);
    setFeedbackError(null);
    try {
      const payload: any = {
        interviewId: feedbackTarget._id,
        submittedBy: userId,
      };
      if (feedbackRating.trim()) {
        payload.overallRating = Number(feedbackRating);
      }
      if (feedbackComments.trim()) {
        payload.comments = feedbackComments;
      }

      await apiFetch(`/recruitment/interviews/${feedbackTarget._id}/feedback`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });

      setToast({ type: "success", message: "Feedback submitted" });
      setFeedbackOpen(false);
      setFeedbackTarget(null);
      setFeedbackCache((prev) => ({
        ...prev,
        [feedbackTarget._id]: {
          score: payload.overallRating,
          comments: payload.comments,
        },
      }));
      await loadInterviews();
    } catch (err: any) {
      setFeedbackError(err.message || "Failed to submit feedback");
      setToast({
        type: "error",
        message: err.message || "Failed to submit feedback",
      });
    } finally {
      setFeedbackSaving(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Application Details</CardTitle>
          <Button variant="outline" asChild>
            <Link href="/recruitment/applications">Back</Link>
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && <p className="text-sm text-red-500">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}

          {!error && loading && (
            <p className="text-sm text-muted-foreground">Loading...</p>
          )}

          {!error && !loading && data && (
            <>
              <div className="space-y-2 text-sm">
                <div>
                  <b>Application ID:</b> {data._id}
                </div>

              <div>
                <b>Requisition:</b>{" "}
                <Link
                  href={`/recruitment/job-requisitions/${data.requisitionId}/preview`}
                  className="text-blue-600 hover:underline"
                >
                  {data.requisitionTitle || data.requisitionId || "-"}
                </Link>
              </div>

              <div>
                <b>Candidate:</b>{" "}
                {data.candidateName || data.candidateEmail || data.candidateId || "-"}
                {data.candidateEmail && data.candidateName ? (
                  <span className="text-xs text-muted-foreground">
                    {" "}
                    ({data.candidateEmail})
                  </span>
                ) : null}
              </div>

                <div>
                  <b>Status / Stage:</b> {data.status || "-"}
                  {data.currentStage ? ` / ${data.currentStage}` : ""}
                </div>

                <div>
                  <b>Submitted:</b> {formatDate(data.createdAt)}
                </div>
              </div>

              <form onSubmit={onSave} className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <option value="">(no change)</option>
                    {STATUS_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {labelize(v)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Selecting ensures the exact backend value is sent.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stage">Stage</Label>
                  <select
                    id="stage"
                    value={stageInput}
                    onChange={(e) => setStageInput(e.target.value)}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <option value="">(no change)</option>
                    {STAGE_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {labelize(v)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Selecting ensures the exact backend value is sent.
                  </p>
                </div>

                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </Button>
              </form>

              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Offer</h3>
                  {offer && (
                    <span className="text-xs text-muted-foreground">
                      Offer already created
                    </span>
                  )}
                </div>

                {offerLoading ? (
                  <p className="text-sm text-muted-foreground">Checking offer...</p>
                ) : offer ? (
                  <div className="space-y-2 text-sm rounded-md border p-3">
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
                      <b>Candidate Decision:</b> {formatOfferStatus(offer)}
                    </div>
                    <div>
                      <b>Created:</b> {formatDate(offer.createdAt)}
                    </div>
                  </div>
                ) : canCreateOffer ? (
                  <form onSubmit={onCreateOffer} className="space-y-3">
                    {offerError && (
                      <p className="text-sm text-red-500">{offerError}</p>
                    )}
                    {offerSuccess && (
                      <p className="text-sm text-green-600">{offerSuccess}</p>
                    )}
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="grossSalary">Gross Salary *</Label>
                        <Input
                          id="grossSalary"
                          type="number"
                          required
                          value={grossSalary}
                          onChange={(e) => setGrossSalary(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signingBonus">Signing Bonus</Label>
                        <Input
                          id="signingBonus"
                          type="number"
                          value={signingBonus}
                          onChange={(e) => setSigningBonus(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="role">Role</Label>
                      <Input
                        id="role"
                        value={offerRole}
                        onChange={(e) => setOfferRole(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="deadline">Deadline</Label>
                      <Input
                        id="deadline"
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="conditions">Conditions</Label>
                      <Input
                        id="conditions"
                        value={conditions}
                        onChange={(e) => setConditions(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="benefits">Benefits (comma separated)</Label>
                      <Input
                        id="benefits"
                        value={benefits}
                        onChange={(e) => setBenefits(e.target.value)}
                      />
                    </div>

                    <Button type="submit" disabled={offerSaving}>
                      {offerSaving ? "Creating..." : "Create Offer"}
                    </Button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Offers can only be created by HR Manager.
                  </p>
                )}
              </div>

              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Interviews</h3>
                  {canManageInterviews && (
                    <Dialog
                      open={scheduleOpen}
                      onOpenChange={(open) => {
                        setScheduleOpen(open);
                        if (!open) {
                          setScheduleError(null);
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          onClick={() => {
                            setScheduleStage(data.currentStage || "");
                            setScheduleMethod("");
                            setScheduleDate("");
                            setSchedulePanel("");
                            setScheduleCalendarEventId("");
                            setScheduleVideoLink("");
                          }}
                        >
                          Schedule Interview
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Schedule Interview</DialogTitle>
                          <DialogDescription>
                            Send an interview using the exact backend fields.
                          </DialogDescription>
                        </DialogHeader>
                        <form className="space-y-3" onSubmit={onScheduleInterview}>
                          {scheduleError && (
                            <p className="text-sm text-red-500">{scheduleError}</p>
                          )}
                          <div className="space-y-2">
                            <Label htmlFor="schedule-stage">Stage *</Label>
                            <select
                              id="schedule-stage"
                              value={scheduleStage}
                              required
                              onChange={(e) => setScheduleStage(e.target.value)}
                              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                            >
                              <option value="">Select stage</option>
                              {STAGE_OPTIONS.map((v) => (
                                <option key={v} value={v}>
                                  {labelize(v)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="schedule-date">Scheduled Date/Time *</Label>
                            <Input
                              id="schedule-date"
                              type="datetime-local"
                              required
                              value={scheduleDate}
                              onChange={(e) => setScheduleDate(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="schedule-method">Method *</Label>
                            <select
                              id="schedule-method"
                              required
                              value={scheduleMethod}
                              onChange={(e) => setScheduleMethod(e.target.value)}
                              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                            >
                              <option value="">Select method</option>
                              {INTERVIEW_METHOD_OPTIONS.map((m) => (
                                <option key={m} value={m}>
                                  {labelize(m)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="schedule-panel">
                              Panel members (optional)
                            </Label>
                            <Input
                              id="schedule-panel"
                              value={schedulePanel}
                              onChange={(e) => setSchedulePanel(e.target.value)}
                              placeholder="id1, id2"
                            />
                            <p className="text-xs text-muted-foreground">
                              Optional: enter participant IDs if available (comma-separated).
                            </p>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="schedule-calendar">Calendar event (optional)</Label>
                            <Input
                              id="schedule-calendar"
                              value={scheduleCalendarEventId}
                              onChange={(e) =>
                                setScheduleCalendarEventId(e.target.value)
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="schedule-video">Video link (optional)</Label>
                            <Input
                              id="schedule-video"
                              value={scheduleVideoLink}
                              onChange={(e) => setScheduleVideoLink(e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">
                              Optional unless method is Video.
                            </p>
                          </div>
                          <DialogFooter>
                            <Button type="submit" disabled={scheduleSaving}>
                              {scheduleSaving ? "Scheduling..." : "Schedule"}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>

                {interviewsError && (
                  <p className="text-sm text-red-500">{interviewsError}</p>
                )}
                {interviewsLoading ? (
                  <p className="text-sm text-muted-foreground">
                    Loading interviews...
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Stage</TableHead>
                        <TableHead>Scheduled</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Feedback</TableHead>
                        {canManageInterviews && (
                          <TableHead className="text-right">Actions</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {interviews.map((interview) => (
                        <TableRow key={interview._id}>
                          <TableCell className="capitalize">
                            {interview.stage ? labelize(interview.stage) : "-"}
                          </TableCell>
                          <TableCell>{formatDate(interview.scheduledDate)}</TableCell>
                          <TableCell className="capitalize">
                            {interview.method ? labelize(interview.method) : "-"}
                            {interview.videoLink && (
                              <div className="text-xs text-muted-foreground break-all">
                                {interview.videoLink}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="capitalize">
                            {interview.status ? labelize(interview.status) : "-"}
                          </TableCell>
                          <TableCell>
                            {feedbackCache[interview._id || ""]?.score !==
                            undefined ? (
                              <span>
                                Rating: {feedbackCache[interview._id || ""]?.score}
                              </span>
                            ) : interview.candidateFeedback || interview.feedbackId ? (
                              interview.candidateFeedback || "Feedback recorded"
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          {canManageInterviews && (
                            <TableCell className="space-x-2 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openRescheduleDialog(interview)}
                              >
                                Reschedule
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openFeedbackDialog(interview)}
                              >
                                Add/Edit Feedback
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                      {interviews.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={canManageInterviews ? 6 : 5}
                            className="text-center text-sm text-muted-foreground"
                          >
                            No interviews scheduled yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </div>
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">Onboarding</h3>
                  {data?.candidateId ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/onboarding/${data.candidateId}`)}
                    >
                      View Tracker
                    </Button>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                </p>
                {onboardingError && (
                  <p className="text-sm text-red-500">{onboardingError}</p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    onClick={onStartOnboarding}
                    disabled={
                      onboardingSaving ||
                      !isHired ||
                      !data?.candidateId ||
                      !canCreateOffer
                    }
                  >
                    {onboardingSaving ? "Starting..." : "Start Onboarding"}
                  </Button>
                  {!isHired && (
                    <span className="text-xs text-muted-foreground">
                      Available when status is hired.
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={rescheduleOpen}
        onOpenChange={(open) => {
          setRescheduleOpen(open);
          if (!open) {
            setRescheduleTarget(null);
            setRescheduleError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Interview</DialogTitle>
            <DialogDescription>
              Update the scheduled date/time using existing reschedule fields.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={onRescheduleInterview}>
            {rescheduleError && (
              <p className="text-sm text-red-500">{rescheduleError}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="reschedule-date">Scheduled Date/Time *</Label>
              <Input
                id="reschedule-date"
                type="datetime-local"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reschedule-notes">Notes (optional)</Label>
              <Input
                id="reschedule-notes"
                value={rescheduleNotes}
                onChange={(e) => setRescheduleNotes(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reschedule-calendar">Calendar event (optional)</Label>
              <Input
                id="reschedule-calendar"
                value={rescheduleCalendarEventId}
                onChange={(e) => setRescheduleCalendarEventId(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={rescheduleSaving}>
                {rescheduleSaving ? "Rescheduling..." : "Reschedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={feedbackOpen}
        onOpenChange={(open) => {
          setFeedbackOpen(open);
          if (!open) {
            setFeedbackTarget(null);
            setFeedbackError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Interview Feedback</DialogTitle>
            <DialogDescription>
              Capture feedback using SubmitInterviewFeedbackDto fields.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={onSubmitFeedback}>
            {feedbackError && (
              <p className="text-sm text-red-500">{feedbackError}</p>
            )}
            {feedbackLoading ? (
              <p className="text-sm text-muted-foreground">Loading feedback...</p>
            ) : feedbackTarget?._id &&
              feedbackCache[feedbackTarget._id] &&
              (feedbackCache[feedbackTarget._id].score !== undefined ||
                feedbackCache[feedbackTarget._id].comments) ? (
              <div className="rounded-md border p-3 text-sm bg-muted/30">
                <div>
                  <b>Current Rating:</b>{" "}
                  {feedbackCache[feedbackTarget._id].score ?? "-"}
                </div>
                <div className="mt-1">
                  <b>Current Comments:</b>{" "}
                  {feedbackCache[feedbackTarget._id].comments || "-"}
                </div>
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="feedback-rating">Overall Rating</Label>
              <Input
                id="feedback-rating"
                type="number"
                value={feedbackRating}
                onChange={(e) => setFeedbackRating(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback-comments">Comments</Label>
              <textarea
                id="feedback-comments"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                value={feedbackComments}
                onChange={(e) => setFeedbackComments(e.target.value)}
                rows={4}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={feedbackSaving}>
                {feedbackSaving ? "Submitting..." : "Submit Feedback"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {toast && (
        <div
          className={`fixed bottom-4 right-4 rounded-md border px-3 py-2 text-sm shadow-lg ${
            toast.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
