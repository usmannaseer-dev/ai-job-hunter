"use client";

import { useCallback, useEffect, useState } from "react";
import { TrackerBoard } from "@/components/tracker/TrackerBoard";
import { apiFetch } from "@/lib/api";
import type { ApplicationDTO, ApplicationStatus, InterviewPrepBrief } from "@/types";

export default function TrackerPage() {
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ applications: ApplicationDTO[] }>("/tracker");
      setApplications(data.applications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStatusChange = async (id: string, status: ApplicationStatus) => {
    const res = await apiFetch<{
      application: { status: ApplicationStatus; interviewPrep?: InterviewPrepBrief | null };
    }>(`/tracker/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setApplications((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: res.application.status,
              interviewPrep: res.application.interviewPrep ?? a.interviewPrep,
            }
          : a
      )
    );
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/tracker/${id}`, { method: "DELETE" });
    setApplications((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Application Tracker</h1>
        <p className="text-sm text-slate-400">
          Move roles to Interview to auto-generate a technical &amp; system design prep brief.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading applications...</p>
      ) : applications.length === 0 ? (
        <p className="text-sm text-slate-500">
          No tracked applications yet. Save roles from the Job Feed to start tracking.
        </p>
      ) : (
        <TrackerBoard
          applications={applications}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
