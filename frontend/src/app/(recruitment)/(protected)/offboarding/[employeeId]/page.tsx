"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch, getUser } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TerminationReview = {
  id: string;
  employeeId: string;
  effectiveDate?: string;
  reasonDescription: string;
  status: string;
  requestedById?: string;
};

type ResignationStatus = {
  id: string;
  employeeId: string;
  submittedAt?: string;
  proposedLastWorkingDay?: string;
  reasonDescription?: string;
  status?: string;
};

type ClearanceItem = {
  id: string;
  department: string;
  label: string;
  status: string;
  remarks?: string;
};

type ClearanceInstance = {
  id: string;
  employeeId: string;
  terminationRequestId?: string;
  overallStatus: string;
  items: ClearanceItem[];
} | null;

type SettlementPreview = {
  employeeId: string;
  terminationEffectiveDate: string;
  noticeEndDate?: string;
  remainingLeaveDays?: number;
  estimatedLeaveEncashmentAmount?: number;
  benefitsToTerminate?: { benefitName: string; terminationDate: string }[];
} | null;

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function formatErrorMessage(error: any) {
  const message = error?.message || "Something went wrong";
  if (
    typeof message === "string" &&
    (message.includes("403") || message.toLowerCase().includes("forbidden"))
  ) {
    return "Not authorized";
  }
  return message;
}

export default function OffboardingDetailPage() {
  const params = useParams<{ employeeId: string }>();
  const employeeId = params?.employeeId;

  const [termination, setTermination] = useState<TerminationReview | null>(null);
  const [resignation, setResignation] = useState<ResignationStatus | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [clearance, setClearance] = useState<ClearanceInstance>(null);
  const [clearanceLoading, setClearanceLoading] = useState(true);
  const [clearanceError, setClearanceError] = useState<string | null>(null);
  const [clearanceActionLoading, setClearanceActionLoading] = useState(false);

  const [settlement, setSettlement] = useState<SettlementPreview>(null);
  const [settlementLoading, setSettlementLoading] = useState(true);
  const [settlementError, setSettlementError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClearanceItem | null>(null);
  const [statusInput, setStatusInput] = useState("");
  const [remarksInput, setRemarksInput] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const [accessDate, setAccessDate] = useState("");
  const [accessReasons, setAccessReasons] = useState("");
  const [accessError, setAccessError] = useState<string | null>(null);
  const [accessAction, setAccessAction] = useState<{
    timestamp: Date;
    request: { employeeId: string; terminationEffectiveDate: string; reasons?: string };
    response: any;
  } | null>(null);
  const [accessLoading, setAccessLoading] = useState(false);

  const [payrollResult, setPayrollResult] = useState<{
    timestamp: Date;
    payload: any;
  } | null>(null);
  const [payrollLoading, setPayrollLoading] = useState(false);
  const [payrollError, setPayrollError] = useState<string | null>(null);

  const [terminationDialogOpen, setTerminationDialogOpen] = useState(false);
  const [terminationError, setTerminationError] = useState<string | null>(null);
  const [terminationSaving, setTerminationSaving] = useState(false);
  const [showTerminationOptional, setShowTerminationOptional] = useState(false);
  const [terminationForm, setTerminationForm] = useState({
    employeeId: "",
    requestedById: "",
    effectiveDate: "",
    contractId: "",
    reasonDescription: "",
    reasonCode: "",
    performanceRecordId: "",
    initiator: "",
  });

  const [resignationDialogOpen, setResignationDialogOpen] = useState(false);
  const [resignationError, setResignationError] = useState<string | null>(null);
  const [resignationSaving, setResignationSaving] = useState(false);
  const [resignationForm, setResignationForm] = useState({
    employeeId: "",
    proposedLastWorkingDay: "",
    contractId: "",
    reasonDescription: "",
    reasonCode: "",
  });

  const summaryType = useMemo(() => {
    if (termination) return "Termination review";
    if (resignation) return "Resignation request";
    return null;
  }, [termination, resignation]);

  const terminationId = useMemo(
    () => termination?.id || resignation?.id || null,
    [termination?.id, resignation?.id]
  );

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Cleared" },
  { value: "rejected", label: "Blocked" },
];

  const showToast = (next: { type: "success" | "error"; message: string }) => {
    setToast(next);
    setTimeout(() => setToast(null), 3200);
  };

  const markUpdated = () => setLastUpdated(new Date());

  useEffect(() => {
    const user = getUser();
    setTerminationForm((prev) => ({
      ...prev,
      employeeId: employeeId ?? "",
      requestedById: user?.userId ?? "",
    }));
    setResignationForm((prev) => ({
      ...prev,
      employeeId: employeeId ?? "",
    }));
  }, [employeeId]);

  const fetchSummary = async () => {
    if (!employeeId) return;
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const [terminationList, resignationList] = await Promise.all([
        apiFetch("/offboarding/termination-reviews?status=pending"),
        apiFetch(`/offboarding/employees/${employeeId}/resignations`),
      ]);

      const matchedTermination = Array.isArray(terminationList)
        ? terminationList.find(
            (item: TerminationReview) => item.employeeId === employeeId
          ) || null
        : null;
      setTermination(matchedTermination);

      const matchedResignation =
        Array.isArray(resignationList) && resignationList.length > 0
          ? (resignationList[0] as ResignationStatus)
          : null;
      setResignation(matchedResignation);
    } catch (e: any) {
      setSummaryError(formatErrorMessage(e));
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  const fetchClearance = async () => {
    if (!employeeId) return;
    setClearanceLoading(true);
    setClearanceError(null);
    try {
      const data = await apiFetch(`/offboarding/clearance/employee/${employeeId}`);
      setClearance(data ?? null);
    } catch (e: any) {
      setClearanceError(formatErrorMessage(e));
    } finally {
      setClearanceLoading(false);
    }
  };

  useEffect(() => {
    fetchClearance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) return;
    const loadSettlement = async () => {
      setSettlementLoading(true);
      setSettlementError(null);
      try {
        const data = await apiFetch(
          `/offboarding/settlements/${employeeId}/preview`
        );
        setSettlement(data ?? null);
      } catch (e: any) {
        setSettlementError(formatErrorMessage(e));
      } finally {
        setSettlementLoading(false);
      }
    };

    loadSettlement();
  }, [employeeId]);

  const handleCreateClearance = async () => {
    if (!terminationId || !employeeId) return;
    setClearanceActionLoading(true);
    setClearanceError(null);
    try {
      await apiFetch(`/offboarding/termination/${terminationId}/clearance`, {
        method: "POST",
        body: JSON.stringify({ employeeId }),
      });
      showToast({ type: "success", message: "Clearance checklist created" });
      markUpdated();
      await fetchClearance();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      setClearanceError(message.includes("404") ? "Checklist not found" : message);
      showToast({ type: "error", message });
    } finally {
      setClearanceActionLoading(false);
    }
  };

  const openEditDialog = (item: ClearanceItem) => {
    setEditingItem(item);
    setStatusInput(item.status || "");
    setRemarksInput(item.remarks || "");
    setEditError(null);
    setEditOpen(true);
  };

  const handleSaveItem = async () => {
    if (!editingItem || !clearance) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await apiFetch(
        `/offboarding/clearance/${clearance.id}/items/${editingItem.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: statusInput,
            remarks: remarksInput || undefined,
          }),
        }
      );
      showToast({ type: "success", message: "Clearance item updated" });
      markUpdated();
      setEditOpen(false);
      await fetchClearance();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      const friendly =
        message.includes("404") && e?.message?.toLowerCase?.().includes("item")
          ? "Item not found"
          : message.includes("404")
            ? "Checklist not found"
            : message;
      setEditError(friendly);
      showToast({ type: "error", message: friendly });
    } finally {
      setEditSaving(false);
    }
  };

  const handleAccessRevocation = async () => {
    if (!employeeId || !accessDate) {
      setAccessError("Termination effective date is required.");
      return;
    }
    setAccessLoading(true);
    setAccessError(null);
    const payload = {
      employeeId,
      terminationEffectiveDate: accessDate,
      reasons: accessReasons || undefined,
    };
    try {
      const res = await apiFetch("/offboarding/access-revocation", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAccessAction({
        timestamp: new Date(),
        request: payload,
        response: res,
      });
      showToast({ type: "success", message: "Access revocation triggered" });
      markUpdated();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      setAccessError(message);
      showToast({ type: "error", message });
    } finally {
      setAccessLoading(false);
    }
  };

  const handleNotifyPayroll = async () => {
    if (!employeeId) return;
    setPayrollLoading(true);
    setPayrollError(null);
    try {
      const res = await apiFetch(
        `/offboarding/settlements/${employeeId}/notify-payroll`,
        { method: "POST" }
      );
      setPayrollResult({ timestamp: new Date(), payload: res });
      showToast({ type: "success", message: "Payroll notified" });
      markUpdated();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      const friendly = message.includes("403")
        ? "Not authorized (MANAGE_PAYROLL required)"
        : message;
      setPayrollError(friendly);
      showToast({ type: "error", message: friendly });
    } finally {
      setPayrollLoading(false);
    }
  };

  const handleSubmitTermination = async () => {
    if (!employeeId) return;
    if (!terminationForm.effectiveDate || !terminationForm.reasonDescription) {
      setTerminationError("effectiveDate and reasonDescription are required.");
      return;
    }
    setTerminationSaving(true);
    setTerminationError(null);
    const payload: any = {
      employeeId: terminationForm.employeeId,
      requestedById: terminationForm.requestedById,
      effectiveDate: terminationForm.effectiveDate,
      reasonDescription: terminationForm.reasonDescription,
      contractId: terminationForm.contractId,
      reasonCode: terminationForm.reasonCode || undefined,
      performanceRecordId: terminationForm.performanceRecordId || undefined,
      initiator: terminationForm.initiator || undefined,
    };
    if (!payload.contractId || payload.contractId.trim() === "") {
      delete payload.contractId;
    }
    try {
      await apiFetch("/offboarding/termination-reviews", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      showToast({ type: "success", message: "Termination review created" });
      setTerminationDialogOpen(false);
      markUpdated();
      await fetchSummary();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      setTerminationError(message);
      showToast({ type: "error", message });
    } finally {
      setTerminationSaving(false);
    }
  };

  const handleSubmitResignation = async () => {
    if (!employeeId) return;
    if (!resignationForm.proposedLastWorkingDay || !resignationForm.contractId || !resignationForm.reasonDescription) {
      setResignationError("proposedLastWorkingDay, contractId, and reasonDescription are required.");
      return;
    }
    setResignationSaving(true);
    setResignationError(null);
    const payload = {
      employeeId: resignationForm.employeeId,
      proposedLastWorkingDay: resignationForm.proposedLastWorkingDay,
      reasonDescription: resignationForm.reasonDescription,
      contractId: resignationForm.contractId,
      reasonCode: resignationForm.reasonCode || undefined,
    };
    try {
      await apiFetch("/offboarding/resignations", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      showToast({ type: "success", message: "Resignation request submitted" });
      setResignationDialogOpen(false);
      markUpdated();
      await fetchSummary();
    } catch (e: any) {
      const message = formatErrorMessage(e);
      setResignationError(message);
      showToast({ type: "error", message });
    } finally {
      setResignationSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Offboarding Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          {toast && (
            <div
              className={[
                "rounded-md border px-3 py-2 text-sm",
                toast.type === "success"
                  ? "border-green-500 text-green-700"
                  : "border-red-500 text-red-700",
              ].join(" ")}
            >
              {toast.message}
            </div>
          )}
          <div>
            <span className="font-semibold text-foreground">Employee ID:</span>{" "}
            {employeeId}
          </div>
          <div>
            <span className="font-semibold text-foreground">Last updated:</span>{" "}
            {lastUpdated ? lastUpdated.toLocaleString() : "Not updated yet"}
          </div>
          <div>
            View the current termination or resignation context, clearance
            checklist, and settlement preview.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Offboarding Requests</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setTerminationDialogOpen(true)}>
            Initiate Termination Review
          </Button>
          <Button variant="outline" onClick={() => setResignationDialogOpen(true)}>
            Submit Resignation Request
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Termination / Resignation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {summaryError && (
            <p className="text-sm text-red-500">{summaryError}</p>
          )}
          {summaryLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : summaryType && (termination || resignation) ? (
            <div className="text-sm space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">{summaryType}</span>
                <Badge variant="outline">
                  {termination?.status || resignation?.status || "pending"}
                </Badge>
              </div>
              {termination ? (
                <ul className="text-muted-foreground space-y-1">
                  <li>
                    <span className="text-foreground">Reason:</span>{" "}
                    {termination.reasonDescription || "-"}
                  </li>
                  <li>
                    <span className="text-foreground">Effective date:</span>{" "}
                    {formatDate(termination.effectiveDate)}
                  </li>
                  <li>
                    <span className="text-foreground">Requested by:</span>{" "}
                    {termination.requestedById || "-"}
                  </li>
                </ul>
              ) : (
                <ul className="text-muted-foreground space-y-1">
                  <li>
                    <span className="text-foreground">Reason:</span>{" "}
                    {resignation?.reasonDescription || "-"}
                  </li>
                  <li>
                    <span className="text-foreground">Proposed last day:</span>{" "}
                    {formatDate(resignation?.proposedLastWorkingDay)}
                  </li>
                  <li>
                    <span className="text-foreground">Submitted at:</span>{" "}
                    {formatDate(resignation?.submittedAt)}
                  </li>
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No termination or resignation found for this employee.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clearance Checklist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {clearanceError && (
            <p className="text-sm text-red-500">{clearanceError}</p>
          )}
          {clearanceLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : clearance ? (
            <>
              <div className="text-sm text-muted-foreground">
                Overall status:{" "}
                <Badge variant="outline">{clearance.overallStatus}</Badge>
              </div>
              {clearance.items?.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Department</TableHead>
                      <TableHead>Label</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Remarks</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clearance.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-sm">
                          {item.department || "-"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {item.label || "-"}
                        </TableCell>
                        <TableCell className="text-sm">
                          <Badge variant="secondary">
                            {STATUS_OPTIONS.find((o) => o.value === item.status)?.label ||
                              item.status ||
                              "-"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {item.remarks || "-"}
                        </TableCell>
                        <TableCell className="text-sm">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(item)}
                          >
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No clearance items available.
                </p>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                No clearance checklist found for this employee.
              </p>
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleCreateClearance}
                  disabled={!terminationId || clearanceActionLoading}
                >
                  Create Clearance Checklist
                </Button>
                {!terminationId && (
                  <p className="text-sm text-muted-foreground">
                    Cannot create clearance checklist without a termination request.
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Exit Settlement Preview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {settlementError && (
            <p className="text-sm text-red-500">{settlementError}</p>
          )}
          {settlementLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : settlement ? (
            <div className="space-y-2 text-sm text-muted-foreground">
              <div>
                <span className="text-foreground">Termination effective date:</span>{" "}
                {formatDate(settlement.terminationEffectiveDate)}
              </div>
              <div>
                <span className="text-foreground">Notice end date:</span>{" "}
                {formatDate(settlement.noticeEndDate)}
              </div>
              <div>
                <span className="text-foreground">Remaining leave days:</span>{" "}
                {settlement.remainingLeaveDays ?? "-"}
              </div>
              <div>
                <span className="text-foreground">
                  Estimated leave encashment:
                </span>{" "}
                {settlement.estimatedLeaveEncashmentAmount ?? "-"}
              </div>
              <div>
                <span className="text-foreground">Benefits to terminate:</span>{" "}
                {settlement.benefitsToTerminate?.length ? (
                  <ul className="list-disc pl-4">
                    {settlement.benefitsToTerminate.map((item, idx) => (
                      <li key={idx}>
                        {item.benefitName} — {formatDate(item.terminationDate)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "-"
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No settlement data available.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Access Revocation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {accessError && <p className="text-sm text-red-500">{accessError}</p>}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="termination-date">Termination effective date</Label>
              <Input
                id="termination-date"
                type="date"
                value={accessDate}
                onChange={(e) => setAccessDate(e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="reasons">Reasons (optional)</Label>
              <Textarea
                id="reasons"
                value={accessReasons}
                onChange={(e) => setAccessReasons(e.target.value)}
                placeholder="Add context for access revocation"
              />
            </div>
          </div>
          <Button onClick={handleAccessRevocation} disabled={accessLoading || !accessDate}>
            {accessLoading ? "Triggering..." : "Trigger Access Revocation"}
          </Button>
          <div className="rounded-md border bg-muted/40 p-3 text-sm">
            <div className="font-medium text-foreground mb-1">Last action result</div>
            {accessAction ? (
              <div className="space-y-1 text-muted-foreground">
                <div>Timestamp: {accessAction.timestamp.toLocaleString()}</div>
                <div>
                  Request: {accessAction.request.employeeId} — {accessAction.request.terminationEffectiveDate}
                </div>
                <div className="break-words">
                  Response: {JSON.stringify(accessAction.response) || "No response body"}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">No action triggered yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payroll Notification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {payrollError && <p className="text-sm text-red-500">{payrollError}</p>}
          <Button onClick={handleNotifyPayroll} disabled={payrollLoading}>
            {payrollLoading ? "Notifying..." : "Notify Payroll"}
          </Button>
          <div className="rounded-md border bg-muted/40 p-3 text-sm space-y-2">
            <div className="font-medium text-foreground">Last action result</div>
            {payrollResult ? (
              <>
                <div className="text-muted-foreground">
                  Timestamp: {payrollResult.timestamp.toLocaleString()}
                </div>
                <pre className="whitespace-pre-wrap text-xs bg-background p-3 rounded border">
{`${JSON.stringify(payrollResult.payload, null, 2)}`}
                </pre>
              </>
            ) : (
              <p className="text-muted-foreground">No notification sent yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Clearance Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <select
                id="status"
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="">Select status</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Allowed: {STATUS_OPTIONS.map((o) => o.value).join(", ")}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea
                id="remarks"
                value={remarksInput}
                onChange={(e) => setRemarksInput(e.target.value)}
                placeholder="Add remarks"
              />
            </div>
            {editError && <p className="text-sm text-red-500">{editError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={editSaving}>
              Cancel
            </Button>
            <Button onClick={handleSaveItem} disabled={editSaving || !statusInput.trim()}>
              {editSaving ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={terminationDialogOpen} onOpenChange={setTerminationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Initiate Termination Review</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="tr-employee">Employee ID</Label>
                <Input id="tr-employee" value={terminationForm.employeeId} readOnly />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tr-requestedBy">Requested By</Label>
                <Input id="tr-requestedBy" value={terminationForm.requestedById} readOnly />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tr-effective">Effective Date</Label>
                <Input
                  id="tr-effective"
                  type="date"
                  value={terminationForm.effectiveDate}
                  onChange={(e) =>
                    setTerminationForm((prev) => ({ ...prev, effectiveDate: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tr-contract">Contract ID</Label>
                <Input
                  id="tr-contract"
                  value={terminationForm.contractId}
                  onChange={(e) =>
                    setTerminationForm((prev) => ({ ...prev, contractId: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="tr-reason">Reason Description</Label>
              <Textarea
                id="tr-reason"
                value={terminationForm.reasonDescription}
                onChange={(e) =>
                  setTerminationForm((prev) => ({ ...prev, reasonDescription: e.target.value }))
                }
                placeholder="Provide termination reason"
              />
            </div>
            <button
              type="button"
              className="text-sm text-blue-600"
              onClick={() => setShowTerminationOptional((v) => !v)}
            >
              {showTerminationOptional ? "Hide optional fields" : "Show optional fields"}
            </button>
            {showTerminationOptional && (
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="tr-reasonCode">Reason Code (optional)</Label>
                  <Input
                    id="tr-reasonCode"
                    value={terminationForm.reasonCode}
                    onChange={(e) =>
                      setTerminationForm((prev) => ({ ...prev, reasonCode: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tr-performance">Performance Record ID (optional)</Label>
                  <Input
                    id="tr-performance"
                    value={terminationForm.performanceRecordId}
                    onChange={(e) =>
                      setTerminationForm((prev) => ({
                        ...prev,
                        performanceRecordId: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tr-initiator">Initiator (optional)</Label>
                  <Input
                    id="tr-initiator"
                    value={terminationForm.initiator}
                    onChange={(e) =>
                      setTerminationForm((prev) => ({ ...prev, initiator: e.target.value }))
                    }
                    placeholder="hr / manager / employee"
                  />
                </div>
              </div>
            )}
            {terminationError && <p className="text-sm text-red-500">{terminationError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTerminationDialogOpen(false)} disabled={terminationSaving}>
              Cancel
            </Button>
            <Button onClick={handleSubmitTermination} disabled={terminationSaving}>
              {terminationSaving ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resignationDialogOpen} onOpenChange={setResignationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Resignation Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="rr-employee">Employee ID</Label>
                <Input id="rr-employee" value={resignationForm.employeeId} readOnly />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rr-date">Proposed Last Working Day</Label>
                <Input
                  id="rr-date"
                  type="date"
                  value={resignationForm.proposedLastWorkingDay}
                  onChange={(e) =>
                    setResignationForm((prev) => ({
                      ...prev,
                      proposedLastWorkingDay: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rr-contract">Contract ID</Label>
                <Input
                  id="rr-contract"
                  value={resignationForm.contractId}
                  onChange={(e) =>
                    setResignationForm((prev) => ({ ...prev, contractId: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="rr-reason">Reason Description</Label>
              <Textarea
                id="rr-reason"
                value={resignationForm.reasonDescription}
                onChange={(e) =>
                  setResignationForm((prev) => ({ ...prev, reasonDescription: e.target.value }))
                }
                placeholder="Provide resignation reason"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="rr-code">Reason Code (optional)</Label>
              <Input
                id="rr-code"
                value={resignationForm.reasonCode}
                onChange={(e) =>
                  setResignationForm((prev) => ({ ...prev, reasonCode: e.target.value }))
                }
              />
            </div>
            {resignationError && <p className="text-sm text-red-500">{resignationError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResignationDialogOpen(false)} disabled={resignationSaving}>
              Cancel
            </Button>
            <Button onClick={handleSubmitResignation} disabled={resignationSaving}>
              {resignationSaving ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
