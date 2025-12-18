"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type StageCount = { stage: string; count: number };
type PositionAnalytics = {
  requisitionId: string;
  title?: string;
  department?: string;
  totalApplications: number;
  applicationsByStage: StageCount[];
  totalInterviewsScheduled: number;
  totalInterviewsCompleted: number;
  totalOffersMade: number;
  totalOffersAccepted: number;
  totalOffersRejected: number;
  averageTimeToHireDays?: number;
  totalHires: number;
};

type RecruitmentOverview = {
  totalOpenRequisitions: number;
  totalApplications: number;
  totalInterviewsScheduled: number;
  totalOffersMade: number;
  totalHires: number;
  averageTimeToHireDays?: number;
  positions: PositionAnalytics[];
};

function formatNumber(value?: number) {
  if (value === null || value === undefined) return "-";
  return Number.isFinite(value) ? value.toLocaleString() : "-";
}

export default function RecruitmentAnalyticsPage() {
  const [data, setData] = useState<RecruitmentOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch("/recruitment/analytics/overview", {
          method: "GET",
          auth: true,
        });
        setData(res ?? null);
      } catch (e: any) {
        setError(e?.message || "Failed to load analytics");
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const overviewCards = useMemo(
    () => [
      { label: "Open Requisitions", value: formatNumber(data?.totalOpenRequisitions) },
      { label: "Total Applications", value: formatNumber(data?.totalApplications) },
      { label: "Interviews Scheduled", value: formatNumber(data?.totalInterviewsScheduled) },
      { label: "Offers Made", value: formatNumber(data?.totalOffersMade) },
      { label: "Hires", value: formatNumber(data?.totalHires) },
      {
        label: "Avg Time to Hire (days)",
        value: data?.averageTimeToHireDays !== undefined
          ? formatNumber(Math.round(data.averageTimeToHireDays))
          : "-",
      },
    ],
    [data]
  );

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>Recruitment Analytics</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/recruitment/job-requisitions">Job Requisitions</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/recruitment/applications">Applications</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-red-500">{error}</p>}
        {!error && loading && (
          <p className="text-sm text-muted-foreground">Loading analytics...</p>
        )}

        {!error && !loading && data && (
          <>
            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
              {overviewCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-md border bg-muted/30 p-3 text-sm"
                >
                  <div className="text-xs uppercase text-muted-foreground">
                    {card.label}
                  </div>
                  <div className="text-lg font-semibold">{card.value}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Positions</h3>
                <span className="text-xs text-muted-foreground">
                  {data.positions?.length || 0} requisitions
                </span>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Requisition</TableHead>
                    <TableHead>Applications</TableHead>
                    <TableHead>Stages</TableHead>
                    <TableHead>Interviews</TableHead>
                    <TableHead>Offers</TableHead>
                    <TableHead>Hires</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.positions?.map((pos) => {
                    const stageSummary =
                      pos.applicationsByStage?.length > 0
                        ? pos.applicationsByStage
                            .map((s) => `${s.stage}: ${s.count}`)
                            .join(" • ")
                        : "-";
                    return (
                      <TableRow key={pos.requisitionId}>
                        <TableCell>
                          <div className="font-medium">
                            {pos.title || pos.requisitionId}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {pos.department || "—"} · {pos.requisitionId}
                          </div>
                          <div className="text-xs mt-1">
                            <Link
                              className="text-blue-600 hover:underline"
                              href={`/recruitment/job-requisitions/${pos.requisitionId}/preview`}
                            >
                              View requisition
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>{formatNumber(pos.totalApplications)}</TableCell>
                        <TableCell className="max-w-[260px] text-xs">
                          {stageSummary}
                        </TableCell>
                        <TableCell className="text-sm">
                          Scheduled: {formatNumber(pos.totalInterviewsScheduled)}
                          <br />
                          Completed: {formatNumber(pos.totalInterviewsCompleted)}
                        </TableCell>
                        <TableCell className="text-sm">
                          Made: {formatNumber(pos.totalOffersMade)}
                          <br />
                          Accepted: {formatNumber(pos.totalOffersAccepted)}
                          <br />
                          Rejected: {formatNumber(pos.totalOffersRejected)}
                        </TableCell>
                        <TableCell>
                          {formatNumber(pos.totalHires)}
                          {pos.averageTimeToHireDays !== undefined && (
                            <div className="text-xs text-muted-foreground">
                              Avg time: {formatNumber(Math.round(pos.averageTimeToHireDays))} days
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {(!data.positions || data.positions.length === 0) && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-sm text-muted-foreground"
                      >
                        No position analytics available.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
