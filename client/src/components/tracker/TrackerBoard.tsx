"use client";

import { ExternalLink, GraduationCap, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApplicationDTO, ApplicationStatus } from "@/types";

const STAGES: ApplicationStatus[] = [
  "saved",
  "applied",
  "screening",
  "interview",
  "offer",
  "rejected",
];

interface TrackerBoardProps {
  applications: ApplicationDTO[];
  onStatusChange: (id: string, status: ApplicationStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function TrackerBoard({ applications, onStatusChange, onDelete }: TrackerBoardProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {applications.map((app) => (
        <Card key={app.id}>
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{app.job?.title ?? "Tracked Role"}</CardTitle>
                <CardDescription>
                  {app.job?.company ?? "Company"} · {app.job?.location ?? "Remote"}
                </CardDescription>
              </div>
              <Badge
                variant={
                  app.status === "offer"
                    ? "success"
                    : app.status === "interview"
                      ? "default"
                      : app.status === "rejected"
                        ? "destructive"
                        : "secondary"
                }
              >
                {app.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {app.notes && <p className="text-xs text-slate-300">{app.notes}</p>}

            {app.interviewPrep && (
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Interview Prep Brief
                </div>
                <p className="text-slate-200">{app.interviewPrep.summary}</p>
                {app.interviewPrep.technicalTopics.length > 0 && (
                  <p className="text-slate-400">
                    Topics: {app.interviewPrep.technicalTopics.join(", ")}
                  </p>
                )}
                {app.interviewPrep.systemDesignPrompts[0] && (
                  <p className="text-amber-200">
                    System Design: {app.interviewPrep.systemDesignPrompts[0]}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <select
                aria-label={`Stage for ${app.job?.title ?? "application"}`}
                value={app.status}
                onChange={(e) => onStatusChange(app.id, e.target.value as ApplicationStatus)}
                className="h-8 rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
              >
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1">
                {app.job?.url && (
                  <a
                    href={app.job.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center rounded-lg border border-slate-700 px-2 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <Button size="sm" variant="ghost" onClick={() => onDelete(app.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
