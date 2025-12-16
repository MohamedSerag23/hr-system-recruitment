"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function NewRequisitionPage() {
  const router = useRouter();

  const [requisitionId, setRequisitionId] = useState(`REQ-${Date.now()}`);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [openings, setOpenings] = useState(1);
  const [location, setLocation] = useState("");
  const [hiringManagerId, setHiringManagerId] = useState(""); // put any valid MongoId
  const [qualificationsText, setQualificationsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");
  const [postingDate, setPostingDate] = useState("2025-12-20");
  const [expiryDate, setExpiryDate] = useState("2026-01-20");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function splitLines(text: string) {
    return text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // IMPORTANT:
      // hiringManagerId is required in your DTO, so it MUST be a valid Mongo ObjectId.
      const body = {
        requisitionId,
        title,
        department,
        openings: Number(openings),
        location,
        hiringManagerId,
        qualifications: splitLines(qualificationsText),
        skills: splitLines(skillsText),
        description,
        postingDate: postingDate ? new Date(postingDate).toISOString() : undefined,
        expiryDate: expiryDate ? new Date(expiryDate).toISOString() : undefined,
      };

      await apiFetch("/recruitment/job-requisitions", {
        method: "POST",
        auth: true,
        body: JSON.stringify(body),
      });

      router.push("/recruitment/job-requisitions");
      router.refresh();
    } catch (e: any) {
      setError(e.message || "Failed to create requisition.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>New Job Requisition</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Requisition ID</Label>
            <Input value={requisitionId} onChange={(e) => setRequisitionId(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Department</Label>
            <Input value={department} onChange={(e) => setDepartment(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Location</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Openings</Label>
            <Input
              type="number"
              value={openings}
              onChange={(e) => setOpenings(Number(e.target.value))}
              min={1}
            />
          </div>

          <div className="space-y-2">
            <Label>Hiring Manager ID (MongoId)</Label>
            <Input
              placeholder="e.g. 64f..."
              value={hiringManagerId}
              onChange={(e) => setHiringManagerId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Put any valid ObjectId from your DB. If you don’t have one, tell me and I’ll show you a quick backend endpoint workaround.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Qualifications (one per line)</Label>
            <textarea
              className="w-full min-h-[110px] rounded-md border bg-background p-3 text-sm"
              value={qualificationsText}
              onChange={(e) => setQualificationsText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Skills (one per line)</Label>
            <textarea
              className="w-full min-h-[110px] rounded-md border bg-background p-3 text-sm"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <textarea
              className="w-full min-h-[90px] rounded-md border bg-background p-3 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Posting Date</Label>
              <Input type="date" value={postingDate} onChange={(e) => setPostingDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Expiry Date</Label>
              <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.push("/recruitment/job-requisitions")}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
