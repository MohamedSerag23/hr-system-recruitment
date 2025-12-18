"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, getUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DEBUG =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_DEBUG_ONBOARDING === "true";

type OnboardingTask = {
  id: string;
  title: string;
  description?: string;
  status: string;
  dueDate?: string;
  completedAt?: string;
  responsiblePartyId?: string;
};

type OnboardingTracker = {
  onboardingId: string;
  candidateId: string;
  employeeProfileId?: string;
  startDate?: string;
  departmentId?: string;
  tasks: OnboardingTask[];
};

type OnboardingDocument = {
  id: string;
  documentType: string;
  fileUrl: string;
  uploadedAt?: string;
  verified?: boolean;
  notes?: string;
};

function formatDate(value?: string | Date) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function capitalizeStatus(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CandidateOnboardingPage() {
  const params = useParams<{ candidateId: string }>();
  const candidateId = params?.candidateId;
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);

  const [tracker, setTracker] = useState<OnboardingTracker | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missingTracker, setMissingTracker] = useState(false);
  const [completeLoading, setCompleteLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [provisioningLoading, setProvisioningLoading] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [startSaving, setStartSaving] = useState(false);

  const [documents, setDocuments] = useState<OnboardingDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docDialogOpen, setDocDialogOpen] = useState(false);
  const [docType, setDocType] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [docNotes, setDocNotes] = useState("");
  const [docSaving, setDocSaving] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState<string | null>(null);

  const [payrollAllowed, setPayrollAllowed] = useState(true);
  const [payrollDialogOpen, setPayrollDialogOpen] = useState(false);
  const [payrollStartDate, setPayrollStartDate] = useState("");
  const [payrollEffective, setPayrollEffective] = useState("");
  const [payrollCycle, setPayrollCycle] = useState("");
  const [payrollSaving, setPayrollSaving] = useState(false);

  const [bonusDialogOpen, setBonusDialogOpen] = useState(false);
  const [bonusAmount, setBonusAmount] = useState("");
  const [bonusCurrency, setBonusCurrency] = useState("");
  const [bonusContractId, setBonusContractId] = useState("");
  const [bonusSaving, setBonusSaving] = useState(false);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelSaving, setCancelSaving] = useState(false);

  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [lastAction, setLastAction] = useState<{
    name: string;
    url: string;
    body: any;
    status: string;
    response: any;
    timestamp: string;
  } | null>(null);
  const [provisioningSummary, setProvisioningSummary] = useState<string | null>(null);
  const [cancelledReason, setCancelledReason] = useState<string>("");

  useEffect(() => {
    const user = getUser();
    setUserId(user?.userId ?? null);
  }, []);

  const isCancelled = useMemo(() => {
    const tasks = tracker?.tasks || [];
    const cancellationTask = tasks.find((t) =>
      (t.title || "").toLowerCase().includes("onboarding cancelled")
    );
    if (cancellationTask?.description || cancellationTask?.notes) {
      setCancelledReason(cancellationTask.description || cancellationTask.notes || "");
    }
    const hasCancellationTask = Boolean(cancellationTask);
    const explicit = lastAction?.name === "cancel-onboarding" && lastAction.status === "success";
    return hasCancellationTask || explicit;
  }, [lastAction, tracker?.tasks]);

  const loadTracker = useCallback(async () => {
    if (!candidateId) return;
    setLoading(true);
    setError(null);
    setMissingTracker(false);
    try {
      const res = await apiFetch(`/onboarding/candidates/${candidateId}/tracker`, {
        method: "GET",
        auth: true,
      });
      setTracker(res ?? null);
      setMissingTracker(!res);
      setLastUpdated(new Date().toISOString());
      if (res) {
        setLastAction((prev) => prev ?? {
          name: "load-tracker",
          url: `/onboarding/candidates/${candidateId}/tracker`,
          body: null,
          status: "success",
          response: res,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e: any) {
      const message = e?.message || "Failed to load onboarding tracker";
      if (message.toLowerCase().includes("not found")) {
        setMissingTracker(true);
      } else {
        setError(message);
      }
      setTracker(null);
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  const loadDocuments = useCallback(async () => {
    if (!tracker?.onboardingId) return;
    setDocsLoading(true);
    setDocsError(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/documents`, {
        method: "GET",
        auth: true,
      });
      setDocuments(Array.isArray(res) ? res : []);
    } catch (e: any) {
      setDocsError(e?.message || "Failed to load documents");
      setDocuments([]);
    } finally {
      setDocsLoading(false);
    }
  }, [tracker?.onboardingId]);

  useEffect(() => {
    loadTracker();
  }, [loadTracker]);

  useEffect(() => {
    if (tracker?.onboardingId) {
      loadDocuments();
    } else {
      setDocuments([]);
    }
  }, [tracker?.onboardingId, loadDocuments]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const canComplete = useMemo(() => Boolean(userId), [userId]);

  async function onCompleteTask(taskId: string) {
    if (!tracker?.onboardingId || !userId) return;
    setCompleteLoading(taskId);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/tasks/${taskId}/complete`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ actorId: userId }),
      });
      setToast({ type: "success", message: "Task marked complete" });
      setLastAction({
        name: "complete-task",
        url: `/onboarding/${tracker.onboardingId}/tasks/${taskId}/complete`,
        body: { actorId: userId },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Failed to complete task" });
      setLastAction({
        name: "complete-task",
        url: `/onboarding/${tracker?.onboardingId}/tasks/${taskId}/complete`,
        body: { actorId: userId },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setCompleteLoading(null);
    }
  }

  async function startOnboarding() {
    if (!candidateId) return;
    setStartSaving(true);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/start`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({ candidateId }),
      });
      setToast({ type: "success", message: "Onboarding started" });
      setLastAction({
        name: "start-onboarding",
        url: `/onboarding/start`,
        body: { candidateId },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Failed to start onboarding" });
      setLastAction({
        name: "start-onboarding",
        url: `/onboarding/start`,
        body: { candidateId },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setStartSaving(false);
    }
  }

  async function onAddDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!tracker?.onboardingId || !candidateId) return;
    if (!docType.trim() || !docUrl.trim()) {
      setToast({ type: "error", message: "Document type and URL are required" });
      return;
    }
    setDocSaving(true);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/documents`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({
          candidateId,
          documentType: docType,
          fileUrl: docUrl,
          notes: docNotes || undefined,
        }),
      });
      setToast({ type: "success", message: "Document added" });
      setLastAction({
        name: "add-document",
        url: `/onboarding/${tracker.onboardingId}/documents`,
        body: { candidateId, documentType: docType, fileUrl: docUrl, notes: docNotes || undefined },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      setDocDialogOpen(false);
      setDocType("");
      setDocUrl("");
      setDocNotes("");
      await loadDocuments();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Failed to add document" });
      setLastAction({
        name: "add-document",
        url: `/onboarding/${tracker?.onboardingId}/documents`,
        body: { candidateId, documentType: docType, fileUrl: docUrl, notes: docNotes || undefined },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setDocSaving(false);
    }
  }

  async function onVerifyDocument(documentId: string) {
    if (!documentId || !userId) return;
    setVerifyLoading(documentId);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/documents/${documentId}/verify`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ hrUserId: userId }),
      });
      setToast({ type: "success", message: "Document verified" });
      setLastAction({
        name: "verify-document",
        url: `/onboarding/documents/${documentId}/verify`,
        body: { hrUserId: userId },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      await loadDocuments();
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Verification failed" });
      setLastAction({
        name: "verify-document",
        url: `/onboarding/documents/${documentId}/verify`,
        body: { hrUserId: userId },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setVerifyLoading(null);
    }
  }

  async function requestProvisioning(taskType: "IT" | "FACILITIES" | "ACCESS") {
    if (!tracker?.onboardingId || isCancelled) return;
    setProvisioningLoading(taskType);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/provisioning`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({ onboardingId: tracker.onboardingId, taskType, details: {} }),
      });
      const addedCount = Array.isArray(res) ? res.length : undefined;
      if (addedCount !== undefined) {
        setProvisioningSummary(`Added ${addedCount} tasks`);
      } else {
        setProvisioningSummary(null);
      }
      setToast({ type: "success", message: `${taskType} provisioning requested` });
      setLastAction({
        name: "request-provisioning",
        url: `/onboarding/${tracker.onboardingId}/provisioning`,
        body: { onboardingId: tracker.onboardingId, taskType },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Provisioning request failed" });
      setLastAction({
        name: "request-provisioning",
        url: `/onboarding/${tracker?.onboardingId}/provisioning`,
        body: { onboardingId: tracker?.onboardingId, taskType },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setProvisioningLoading(null);
    }
  }

  async function quickAction(
    endpoint: "provision-accounts" | "reserve-resources" | "schedule-access-revocation",
    label: string
  ) {
    if (!tracker?.onboardingId || isCancelled) return;
    setActionLoading(endpoint);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/${endpoint}`, {
        method: "POST",
        auth: true,
        body: JSON.stringify({ onboardingId: tracker.onboardingId }),
      });
      setToast({ type: "success", message: `${label} triggered` });
      setLastAction({
        name: endpoint,
        url: `/onboarding/${tracker.onboardingId}/${endpoint}`,
        body: null,
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || `${label} failed` });
      setLastAction({
        name: endpoint,
        url: `/onboarding/${tracker?.onboardingId}/${endpoint}`,
        body: null,
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setActionLoading(null);
    }
  }

  async function onInitiatePayroll(e: React.FormEvent) {
    e.preventDefault();
    if (!tracker?.onboardingId || !candidateId) return;
    setPayrollSaving(true);
    setToast(null);
    const payload: any = {
      onboardingId: tracker.onboardingId,
      candidateId: tracker.candidateId || candidateId,
    };
    try {
      if (payrollStartDate) {
        const d = new Date(payrollStartDate);
        payload.contractSigningDate = Number.isNaN(d.getTime()) ? undefined : d.toISOString();
      }
      if (payrollEffective) {
        const d = new Date(payrollEffective);
        payload.effectiveStartDate = Number.isNaN(d.getTime()) ? undefined : d.toISOString();
      }
      if (payrollCycle) payload.payrollCycle = payrollCycle;

      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/payroll/initiate`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });
      setToast({ type: "success", message: "Payroll initiated" });
      setLastAction({
        name: "payroll-initiate",
        url: `/onboarding/${tracker.onboardingId}/payroll/initiate`,
        body: payload,
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      setPayrollDialogOpen(false);
      setPayrollStartDate("");
      setPayrollEffective("");
      setPayrollCycle("");
      await loadTracker();
    } catch (e: any) {
      const message = e?.message || "Payroll initiation failed";
      setToast({ type: "error", message });
      if (message.toLowerCase().includes("forbidden") || message.includes("403")) {
        setPayrollAllowed(false);
      }
      setLastAction({
        name: "payroll-initiate",
        url: `/onboarding/${tracker?.onboardingId}/payroll/initiate`,
        body: payload,
        status: "error",
        response: message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setPayrollSaving(false);
    }
  }

  async function onTriggerBonus(e: React.FormEvent) {
    e.preventDefault();
    if (!tracker?.onboardingId || !candidateId) return;
    setBonusSaving(true);
    setToast(null);
    const payload: any = {
      onboardingId: tracker.onboardingId,
      candidateId: tracker.candidateId || candidateId,
    };
    try {
      if (bonusAmount) {
        const amt = Number(bonusAmount);
        if (!Number.isNaN(amt)) payload.signingBonusAmount = amt;
      }
      if (bonusCurrency) payload.currency = bonusCurrency;
      if (bonusContractId) payload.contractId = bonusContractId;

      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/payroll/signing-bonus`, {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });
      setToast({ type: "success", message: "Signing bonus triggered" });
      setLastAction({
        name: "payroll-signing-bonus",
        url: `/onboarding/${tracker.onboardingId}/payroll/signing-bonus`,
        body: payload,
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      setBonusDialogOpen(false);
      setBonusAmount("");
      setBonusCurrency("");
      setBonusContractId("");
      await loadTracker();
    } catch (e: any) {
      const message = e?.message || "Signing bonus trigger failed";
      setToast({ type: "error", message });
      if (message.toLowerCase().includes("forbidden") || message.includes("403")) {
        setPayrollAllowed(false);
      }
      setLastAction({
        name: "payroll-signing-bonus",
        url: `/onboarding/${tracker?.onboardingId}/payroll/signing-bonus`,
        body: payload,
        status: "error",
        response: message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setBonusSaving(false);
    }
  }

  async function onCancelOnboarding(e: React.FormEvent) {
    e.preventDefault();
    if (!tracker?.onboardingId) return;
    setCancelSaving(true);
    setToast(null);
    try {
      const res = await apiFetch(`/onboarding/${tracker.onboardingId}/cancel`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({ onboardingId: tracker.onboardingId, reason: cancelReason || undefined }),
      });
      setToast({ type: "success", message: "Onboarding cancelled" });
      setCancelledReason(cancelReason.trim());
      setLastAction({
        name: "cancel-onboarding",
        url: `/onboarding/${tracker.onboardingId}/cancel`,
        body: { onboardingId: tracker.onboardingId, reason: cancelReason || undefined },
        status: "success",
        response: res,
        timestamp: new Date().toISOString(),
      });
      setCancelDialogOpen(false);
      setCancelReason("");
      await loadTracker();
    } catch (e: any) {
      setToast({ type: "error", message: e?.message || "Failed to cancel onboarding" });
      setLastAction({
        name: "cancel-onboarding",
        url: `/onboarding/${tracker?.onboardingId}/cancel`,
        body: { onboardingId: tracker?.onboardingId, reason: cancelReason || undefined },
        status: "error",
        response: e?.message,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setCancelSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Onboarding Tracker</h1>
        <Button variant="outline" onClick={() => router.push("/onboarding")}>
          Back
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}

      {!loading && !error && missingTracker && (
        <Card>
          <CardHeader>
            <CardTitle>No onboarding found</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              No onboarding record exists for this candidate yet. Start onboarding to create tasks and provisioning items.
            </p>
            <Button onClick={startOnboarding} disabled={startSaving}>
              {startSaving ? "Starting..." : "Start Onboarding"}
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && tracker && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {isCancelled && (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-destructive">
                  <div className="font-semibold">Onboarding cancelled</div>
                  {cancelledReason && (
                    <div className="text-xs mt-1 text-destructive/90">
                      Reason: {cancelledReason}
                    </div>
                  )}
                </div>
              )}
              <div>
                <b>Status:</b>{" "}
                {isCancelled
                  ? "Cancelled"
                  : tracker.tasks?.every((t) => t.status === "completed")
                  ? "Completed"
                  : "In Progress"}
              </div>
              <div>
                <b>Onboarding ID:</b> {tracker.onboardingId}
              </div>
              <div>
                <b>Candidate ID:</b> {tracker.candidateId}
              </div>
              <div>
                <b>Employee Profile ID:</b> {tracker.employeeProfileId || "-"}
              </div>
              <div>
                <b>Department ID:</b> {tracker.departmentId || "-"}
              </div>
              <div>
                <b>Start Date:</b> {formatDate(tracker.startDate)}
              </div>
              <div>
                <b>Last updated:</b> {lastUpdated ? formatDate(lastUpdated) : "-"}
              </div>
              {lastAction && lastAction.status === "success" && (
                <div className="text-xs text-green-600">
                  Last action success: {lastAction.name} @ {formatDate(lastAction.timestamp)}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => quickAction("schedule-access-revocation", "Access revocation")}
                  disabled={
                    isCancelled ||
                    !tracker.onboardingId ||
                    actionLoading === "schedule-access-revocation"
                  }
                >
                  {actionLoading === "schedule-access-revocation" ? "Scheduling..." : "Schedule Access Revocation"}
                </Button>
                <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="destructive" size="sm">Cancel Onboarding</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Cancel Onboarding</DialogTitle>
                      <DialogDescription>Mark onboarding as cancelled and complete remaining tasks.</DialogDescription>
                    </DialogHeader>
                    <form className="space-y-3" onSubmit={onCancelOnboarding}>
                      <div className="space-y-2">
                        <Label htmlFor="cancel-reason">Reason (optional)</Label>
                        <textarea
                          id="cancel-reason"
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          rows={3}
                        />
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={cancelSaving}>
                          {cancelSaving ? "Cancelling..." : "Confirm Cancel"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Provisioning</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => requestProvisioning("IT")}
                  disabled={
                    isCancelled ||
                    !tracker.onboardingId ||
                    provisioningLoading === "IT" ||
                    actionLoading !== null
                  }
                >
                  {provisioningLoading === "IT" ? "Requesting..." : "Request IT Provisioning"}
                </Button>
                <Button
                  size="sm"
                  onClick={() => requestProvisioning("FACILITIES")}
                  disabled={
                    isCancelled ||
                    !tracker.onboardingId ||
                    provisioningLoading === "FACILITIES" ||
                    actionLoading !== null
                  }
                >
                  {provisioningLoading === "FACILITIES" ? "Requesting..." : "Request Facilities Provisioning"}
                </Button>
                <Button
                  size="sm"
                  onClick={() => requestProvisioning("ACCESS")}
                  disabled={
                    isCancelled ||
                    !tracker.onboardingId ||
                    provisioningLoading === "ACCESS" ||
                    actionLoading !== null
                  }
                >
                  {provisioningLoading === "ACCESS" ? "Requesting..." : "Request Access Provisioning"}
                </Button>
              </div>
              {provisioningSummary && (
                <p className="text-xs text-muted-foreground">Provisioning: {provisioningSummary}</p>
              )}
              {isCancelled && (
                <p className="text-xs text-muted-foreground">
                  Disabled because onboarding is cancelled.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => quickAction("provision-accounts", "Provision accounts")}
                  disabled={
                    isCancelled || !tracker.onboardingId || actionLoading === "provision-accounts"
                  }
                >
                  {actionLoading === "provision-accounts" ? "Triggering..." : "Provision Accounts"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => quickAction("reserve-resources", "Reserve resources")}
                  disabled={
                    isCancelled || !tracker.onboardingId || actionLoading === "reserve-resources"
                  }
                >
                  {actionLoading === "reserve-resources" ? "Triggering..." : "Reserve Resources"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {tracker.tasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.title || "-"}</TableCell>
                      <TableCell className="capitalize">
                        {capitalizeStatus(task.status || "-")}
                      </TableCell>
                      <TableCell>{formatDate(task.dueDate)}</TableCell>
                      <TableCell>{formatDate(task.completedAt)}</TableCell>
                      <TableCell className="max-w-[320px] whitespace-pre-line text-sm text-muted-foreground">
                        {task.description || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        {task.status !== "completed" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!canComplete || completeLoading === task.id || isCancelled}
                            onClick={() => onCompleteTask(task.id)}
                          >
                            {completeLoading === task.id ? "Completing..." : "Complete task"}
                          </Button>
                        ) : (
                          <span className="text-sm text-muted-foreground">Done</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {tracker.tasks.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                        No tasks yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              {isCancelled && (
                <p className="pt-2 text-xs text-muted-foreground">
                  Actions disabled because onboarding is cancelled.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Documents</CardTitle>
              <Dialog open={docDialogOpen} onOpenChange={setDocDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">Add Document</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Onboarding Document</DialogTitle>
                    <DialogDescription>Provide a document type and a file URL.</DialogDescription>
                  </DialogHeader>
                  <form className="space-y-3" onSubmit={onAddDocument}>
                    <div className="space-y-2">
                      <Label htmlFor="doc-type">Document Type</Label>
                      <Input
                        id="doc-type"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doc-url">File URL</Label>
                      <Input
                        id="doc-url"
                        type="url"
                        value={docUrl}
                        onChange={(e) => setDocUrl(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doc-notes">Notes</Label>
                      <textarea
                        id="doc-notes"
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                        value={docNotes}
                        onChange={(e) => setDocNotes(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={docSaving}>
                        {docSaving ? "Adding..." : "Add Document"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-3">
              {docsError && <p className="text-sm text-red-500">{docsError}</p>}
              {docsLoading ? (
                <p className="text-sm text-muted-foreground">Loading documents...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>File</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead>Verified</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => {
                      const verified = doc.verified === true;
                      return (
                        <TableRow key={doc.id}>
                          <TableCell>{doc.documentType || "-"}</TableCell>
                          <TableCell className="max-w-[260px] break-all">
                            {doc.fileUrl ? (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-600 underline"
                              >
                                {doc.fileUrl}
                              </a>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell>{formatDate(doc.uploadedAt)}</TableCell>
                          <TableCell>{verified ? "Yes" : "No"}</TableCell>
                          <TableCell className="max-w-[260px] whitespace-pre-line text-sm text-muted-foreground">
                            {doc.notes || "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            {!verified ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={verifyLoading === doc.id}
                                onClick={() => onVerifyDocument(doc.id)}
                              >
                                {verifyLoading === doc.id ? "Verifying..." : "Verify"}
                              </Button>
                            ) : (
                              <span className="text-sm text-muted-foreground">Verified</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {documents.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                          No documents yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {payrollAllowed && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Payroll</CardTitle>
                <div className="flex gap-2">
                  <Dialog open={payrollDialogOpen} onOpenChange={setPayrollDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" disabled={isCancelled}>
                        Initiate Payroll
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Initiate Payroll</DialogTitle>
                        <DialogDescription>
                          Send payroll initiation for this onboarding.
                        </DialogDescription>
                      </DialogHeader>
                      <form className="space-y-3" onSubmit={onInitiatePayroll}>
                        <div className="space-y-2">
                          <Label htmlFor="payroll-signing">Contract Signing Date *</Label>
                          <Input
                            id="payroll-signing"
                            type="date"
                            required
                            value={payrollStartDate}
                            onChange={(e) => setPayrollStartDate(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="payroll-effective">Effective Start Date</Label>
                          <Input
                            id="payroll-effective"
                            type="date"
                            value={payrollEffective}
                            onChange={(e) => setPayrollEffective(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="payroll-cycle">Payroll Cycle</Label>
                          <Input
                            id="payroll-cycle"
                            value={payrollCycle}
                            onChange={(e) => setPayrollCycle(e.target.value)}
                            placeholder="e.g., monthly"
                          />
                        </div>
                        <DialogFooter>
                          <Button type="submit" disabled={payrollSaving || isCancelled}>
                            {payrollSaving ? "Submitting..." : "Submit"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={bonusDialogOpen} onOpenChange={setBonusDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" disabled={isCancelled}>
                        Trigger Signing Bonus
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Signing Bonus</DialogTitle>
                        <DialogDescription>
                          Trigger signing bonus processing for this onboarding.
                        </DialogDescription>
                      </DialogHeader>
                      <form className="space-y-3" onSubmit={onTriggerBonus}>
                        <div className="space-y-2">
                          <Label htmlFor="bonus-amount">Signing Bonus Amount</Label>
                          <Input
                            id="bonus-amount"
                            type="number"
                            value={bonusAmount}
                            onChange={(e) => setBonusAmount(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="bonus-currency">Currency</Label>
                          <Input
                            id="bonus-currency"
                            value={bonusCurrency}
                            onChange={(e) => setBonusCurrency(e.target.value)}
                            placeholder="e.g., USD"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="bonus-contract">Contract ID</Label>
                          <Input
                            id="bonus-contract"
                            value={bonusContractId}
                            onChange={(e) => setBonusContractId(e.target.value)}
                          />
                        </div>
                        <DialogFooter>
                          <Button type="submit" disabled={bonusSaving || isCancelled}>
                            {bonusSaving ? "Submitting..." : "Submit"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              {!payrollAllowed && (
                <CardContent>
                  <p className="text-sm text-muted-foreground">You are not authorized for payroll actions.</p>
                </CardContent>
              )}
            </Card>
          )}
        </>
      )}

      {toast && (
        <div
          className={`fixed bottom-4 right-4 rounded-md border px-3 py-2 text-sm shadow-lg ${
            toast.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {toast.message}
        </div>
      )}

      {DEBUG && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-sm">Action Debug Panel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div>
              <b>Last action:</b> {lastAction?.name || "-"} at{" "}
              {lastAction?.timestamp ? formatDate(lastAction.timestamp) : "-"}
            </div>
            <div>
              <b>URL:</b> {lastAction?.url || "-"}
            </div>
            <div>
              <b>Status:</b> {lastAction?.status || "-"}
            </div>
            <div className="space-y-1">
              <div className="font-semibold">Body</div>
              <pre className="whitespace-pre-wrap rounded-md border bg-muted/50 p-2">
                {lastAction?.body ? JSON.stringify(lastAction.body, null, 2) : "-"}
              </pre>
            </div>
            <div className="space-y-1">
              <div className="font-semibold">Response / Error</div>
              <pre className="whitespace-pre-wrap rounded-md border bg-muted/50 p-2">
                {lastAction?.response ? JSON.stringify(lastAction.response, null, 2) : "-"}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
