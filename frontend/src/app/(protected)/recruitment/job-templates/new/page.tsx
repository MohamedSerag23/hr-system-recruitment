"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function NewJobTemplatePage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [qualificationsText, setQualificationsText] = useState(
    ""
  );
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");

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
      const body = {
        title,
        department,
        qualifications: splitLines(qualificationsText),
        skills: splitLines(skillsText),
        description,
      };

      await apiFetch("/recruitment/job-templates", {
        method: "POST",
        auth: true,
        body: JSON.stringify(body),
      });

      router.push("/recruitment/job-templates");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to create template.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>New Job Template</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Department</Label>
            <Input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Qualifications (one per line)</Label>
            <textarea
              className="w-full min-h-[120px] rounded-md border bg-background p-3 text-sm"
              value={qualificationsText}
              onChange={(e) => setQualificationsText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Skills (one per line)</Label>
            <textarea
              className="w-full min-h-[120px] rounded-md border bg-background p-3 text-sm"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <textarea
              className="w-full min-h-[100px] rounded-md border bg-background p-3 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/recruitment/job-templates")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
