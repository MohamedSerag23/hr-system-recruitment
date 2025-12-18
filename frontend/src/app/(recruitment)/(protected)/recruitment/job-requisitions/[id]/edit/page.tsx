"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type JobRequisition = {
  _id: string;
  requisitionId?: string;
  title?: string;
  department?: string;
  openings?: number;
  location?: string;
  hiringManagerId?: string | { _id?: string };
  qualifications?: string[];
  skills?: string[];
  description?: string;
  postingDate?: string;
  expiryDate?: string;
  publishStatus?: string;
};

export default function EditRequisitionPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [publishStatus, setPublishStatus] = useState<string>("draft");

  const [requisitionId, setRequisitionId] = useState("");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [openings, setOpenings] = useState<number>(1);
  const [location, setLocation] = useState("");
  const [hiringManagerId, setHiringManagerId] = useState("");
  const [qualificationsText, setQualificationsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");
  const [postingDate, setPostingDate] = useState<string>("");
  const [expiryDate, setExpiryDate] = useState<string>("");

  function toLines(arr?: string[]) {
    return (arr || []).join("\n");
  }

  function splitLines(text: string) {
    return text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function toDateInput(value?: string) {
    if (!value) return "";
    return new Date(value).toISOString().slice(0, 10);
  }

  function normalizeId(v: any): string {
    if (!v) return "";
    if (typeof v === "string") return v;
    if (typeof v === "object" && v._id) return String(v._id);
    return "";
  }

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);

        const data: JobRequisition = await apiFetch(
          `/recruitment/job-requisitions/${id}`,
          { method: "GET", auth: true }
        );

        setPublishStatus(data.publishStatus ?? "draft");

        setRequisitionId(data.requisitionId || "");
        setTitle(data.title || "");
        setDepartment(data.department || "");
        setOpenings(Number(data.openings ?? 1));
        setLocation(data.location || "");
        setHiringManagerId(normalizeId(data.hiringManagerId));
        setQualificationsText(toLines(data.qualifications));
        setSkillsText(toLines(data.skills));
        setDescription(data.description || "");
        setPostingDate(toDateInput(data.postingDate));
        setExpiryDate(toDateInput(data.expiryDate));
      } catch (e: any) {
        setError(e.message || "Failed to load requisition");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    // backend rule: only draft requisitions can be updated
    if (publishStatus !== "draft") {
      setError("Only draft requisitions can be edited. Unpublish it first.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // ✅ Build body with ONLY allowed DTO fields
      // ✅ Do NOT send empty strings for @IsNotEmpty() fields
      const body: any = {};

      const t = title.trim();
      if (t) body.title = t;

      const d = department.trim();
      if (d) body.department = d;

      const loc = location.trim();
      if (loc) body.location = loc;

      const open = Number(openings);
      if (!Number.isNaN(open)) body.openings = open;

      const hm = hiringManagerId.trim();
      if (hm) body.hiringManagerId = hm;

      // If textarea is empty => allow clearing by sending []
      if (qualificationsText.trim() === "") body.qualifications = [];
      else body.qualifications = splitLines(qualificationsText);

      if (skillsText.trim() === "") body.skills = [];
      else body.skills = splitLines(skillsText);

      // description is optional and doesn’t have IsNotEmpty => safe to send even if empty
      body.description = description;

      // Dates: send only if chosen (avoid null)
      if (postingDate) body.postingDate = new Date(postingDate).toISOString();
      if (expiryDate) body.expiryDate = new Date(expiryDate).toISOString();

      await apiFetch(`/recruitment/job-requisitions/${id}`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(body),
      });

      router.push("/recruitment/job-requisitions");
      router.refresh();
    } catch (e: any) {
      setError(e.message || "Failed to update requisition");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const canEdit = publishStatus === "draft";

  return (
    <Card className="max-w-2xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Edit Job Requisition</CardTitle>
        <Button variant="outline" onClick={() => router.back()}>
          Back
        </Button>
      </CardHeader>

      <CardContent>
        {!canEdit && (
          <p className="text-sm text-amber-600 mb-3">
            This requisition is <b>{publishStatus}</b>. Only <b>draft</b> requisitions can be edited.
            Unpublish it first.
          </p>
        )}

        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Requisition ID</Label>
            <Input value={requisitionId} readOnly disabled />
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} disabled={!canEdit} />
          </div>

          <div className="space-y-2">
            <Label>Department</Label>
            <Input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label>Location</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} disabled={!canEdit} />
          </div>

          <div className="space-y-2">
            <Label>Openings</Label>
            <Input
              type="number"
              min={1}
              value={openings}
              onChange={(e) => setOpenings(Number(e.target.value))}
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label>Hiring Manager ID</Label>
            <Input
              value={hiringManagerId}
              onChange={(e) => setHiringManagerId(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label>Qualifications (one per line)</Label>
            <textarea
              className="w-full min-h-[110px] rounded-md border bg-background p-3 text-sm"
              value={qualificationsText}
              onChange={(e) => setQualificationsText(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label>Skills (one per line)</Label>
            <textarea
              className="w-full min-h-[110px] rounded-md border bg-background p-3 text-sm"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <textarea
              className="w-full min-h-[90px] rounded-md border bg-background p-3 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!canEdit}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Posting Date</Label>
              <Input
                type="date"
                value={postingDate}
                onChange={(e) => setPostingDate(e.target.value)}
                disabled={!canEdit}
              />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                disabled={!canEdit}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={saving || !canEdit}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/recruitment/job-requisitions")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
