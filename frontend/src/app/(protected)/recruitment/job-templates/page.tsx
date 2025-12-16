"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, getUser } from "@/lib/api";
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

type JobTemplate = {
  _id: string;
  title: string;
  department: string;
  createdAt?: string;
};

export default function JobTemplatesPage() {
  const [data, setData] = useState<JobTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isHrManager, setIsHrManager] = useState(false);

  useEffect(() => {
    const user = getUser();
    setIsHrManager(user?.role === "HR Manager");

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await apiFetch("/recruitment/job-templates", {
          method: "GET",
          auth: true,
        });

        setData(Array.isArray(res) ? res : []);
      } catch (e: any) {
        setError(e?.message || "Failed to load job templates");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Job Templates</CardTitle>

        {isHrManager && (
          <Button asChild>
            <Link href="/recruitment/job-templates/new">New Template</Link>
          </Button>
        )}
      </CardHeader>

      <CardContent>
        {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
        {error && <p className="text-sm text-red-500">{error}</p>}

        {!loading && !error && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Created</TableHead>
                {isHrManager && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>

            <TableBody>
              {data.map((t) => (
                <TableRow key={t._id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell>{t.department}</TableCell>
                  <TableCell>
                    {t.createdAt ? new Date(t.createdAt).toLocaleString() : "-"}
                  </TableCell>

                  {isHrManager && (
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/recruitment/job-templates/${t._id}/edit`}>
                          Edit
                        </Link>
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}

              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={isHrManager ? 4 : 3} className="text-muted-foreground">
                    No templates found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
