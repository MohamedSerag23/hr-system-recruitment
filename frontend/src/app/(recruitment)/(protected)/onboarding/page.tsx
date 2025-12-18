"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function OnboardingHomePage() {
  const router = useRouter();
  const [candidateId, setCandidateId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = candidateId.trim();
    if (!trimmed) {
      setError("Candidate ID is required.");
      return;
    }
    setError(null);
    router.push(`/onboarding/${trimmed}`);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Onboarding</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          Use this page to open an onboarding tracker for a candidate. You can also
          start onboarding directly from a hired application and you will be redirected
          here automatically.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="candidate-id">Candidate ID</Label>
            <Input
              id="candidate-id"
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
              placeholder="Enter candidate ID"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit">View Tracker</Button>
        </form>
      </CardContent>
    </Card>
  );
}
