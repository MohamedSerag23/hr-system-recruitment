"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type JobTemplate = {
  _id: string;
  title: string;
  department: string;
  qualifications?: string[];
  skills?: string[];
  description?: string;
};

export default function EditJobTemplatePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [qualificationsText, setQualificationsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [description, setDescription] = useState("");

  function toLines(arr?: string[]) {
    return (arr || []).join("\n");
  }
  function splitLines(text: string) {
    return text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // 1) Load existing template
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError(null);

        const tpl: JobTemplate = await apiFetch(`/recruitment/job-templates/${id}`, {
          method: "GET",
          auth: true,
        });

        setTitle(tpl.title || "");
        setDepartment(tpl.department || "");
        setQualificationsText(toLines(tpl.qualifications));
        setSkillsText(toLines(tpl.skills));
        setDescription(tpl.description || "");
      } catch (e: any) {
        setError(e.message || "Failed to load template");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // 2) Save
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const body = {
        title,
        department,
        qualifications: splitLines(qualificationsText),
        skills: splitLines(skillsText),
        description,
      };

      await apiFetch(`/recruitment/job-templates/${id}`, {
        method: "PATCH",
        auth: true,
        body: JSON.stringify(body),
      });

      router.push("/recruitment/job-templates");
      router.refresh();
    } catch (e: any) {
      setError(e.message || "Failed to update template");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading...</p>;
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Edit Job Template</CardTitle>
        <Button variant="outline" onClick={() => router.back()}>
          Back
        </Button>
      </CardHeader>

      <CardContent>
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Department</Label>
            <Input value={department} onChange={(e) => setDepartment(e.target.value)} />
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

          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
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
