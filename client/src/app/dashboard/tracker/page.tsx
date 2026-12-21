"use client";

import { Bell, Mail, Save, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { TrackerBoard } from "@/components/tracker/TrackerBoard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import type { ApplicationDTO, ApplicationStatus, InterviewPrepBrief } from "@/types";

export default function TrackerPage() {
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");
  const [recruiterName, setRecruiterName] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [reminderNote, setReminderNote] = useState("");
  const [nextFollowUpAt, setNextFollowUpAt] = useState("");
  const [followUpDraft, setFollowUpDraft] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ applications: ApplicationDTO[] }>("/tracker");
      setApplications(data.applications);
      if (data.applications.length > 0) {
        const first = data.applications[0];
        setSelectedId((prev) => prev || first.id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = applications.find((a) => a.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return;
    setRecruiterName(selected.recruiterName ?? "");
    setRecruiterEmail(selected.recruiterEmail ?? "");
    setReminderNote(selected.reminderNote ?? "");
    setNextFollowUpAt(selected.nextFollowUpAt ? selected.nextFollowUpAt.slice(0, 10) : "");
    setFollowUpDraft(selected.followUpDraft ?? "");
  }, [selected]);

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
    if (selectedId === id) setSelectedId("");
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingMeta(true);
    setToast(null);
    try {
      const res = await apiFetch<{ application: Partial<ApplicationDTO> }>(
        `/tracker/${selected.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            recruiterName,
            recruiterEmail,
            reminderNote,
            nextFollowUpAt: nextFollowUpAt ? new Date(nextFollowUpAt).toISOString() : null,
            followUpDraft,
          }),
        }
      );
      setApplications((prev) =>
        prev.map((a) => (a.id === selected.id ? { ...a, ...res.application } : a))
      );
      setToast("Recruiter details and reminder saved.");
    } finally {
      setSavingMeta(false);
    }
  };

  const handleGenerateFollowUp = async () => {
    if (!selected) return;
    setDrafting(true);
    setToast(null);
    try {
      const res = await apiFetch<{ followUpDraft: string }>(`/tracker/${selected.id}/follow-up`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setFollowUpDraft(res.followUpDraft);
      setApplications((prev) =>
        prev.map((a) =>
          a.id === selected.id ? { ...a, followUpDraft: res.followUpDraft } : a
        )
      );
      setToast("Grounded follow-up email draft generated.");
    } finally {
      setDrafting(false);
    }
  };

  const upcomingCount = applications.filter((a) => Boolean(a.nextFollowUpAt)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Application Tracker</h1>
          <p className="text-sm text-slate-400">
            Move roles to Interview to auto-generate a technical &amp; system design prep brief.
          </p>
        </div>
        {upcomingCount > 0 && (
          <Badge variant="default">
            <Bell className="mr-1 h-3 w-3" />
            {upcomingCount} active follow-up reminder{upcomingCount === 1 ? "" : "s"}
          </Badge>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading applications...</p>
      ) : applications.length === 0 ? (
        <p className="text-sm text-slate-500">
          No tracked applications yet. Save roles from the Job Feed to start tracking.
        </p>
      ) : (
        <>
          <TrackerBoard
            applications={applications}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />

          {/* Smart Application Details, Recruiter Contacts & Follow-Up Drafts */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Mail className="h-4 w-4 text-indigo-600" />
                    Smart Application Details &amp; Follow-Up
                  </CardTitle>
                  <CardDescription>
                    Store recruiter contacts, set follow-up dates, and draft grounded check-ins.
                  </CardDescription>
                </div>
                <select
                  aria-label="Select application for details"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                >
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.job?.title ?? "Role"} @ {a.job?.company ?? "Company"} ({a.status})
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>
            {selected && (
              <CardContent>
                <form onSubmit={handleSaveDetails} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="recruiter-name">Recruiter Name</Label>
                      <Input
                        id="recruiter-name"
                        value={recruiterName}
                        onChange={(e) => setRecruiterName(e.target.value)}
                        placeholder="e.g. Sarah Chen"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="recruiter-email">Recruiter Email</Label>
                      <Input
                        id="recruiter-email"
                        type="email"
                        value={recruiterEmail}
                        onChange={(e) => setRecruiterEmail(e.target.value)}
                        placeholder="recruiter@company.com"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="next-followup">Next Follow-Up Date</Label>
                      <Input
                        id="next-followup"
                        type="date"
                        value={nextFollowUpAt}
                        onChange={(e) => setNextFollowUpAt(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="reminder-note">Reminder / Interview Note</Label>
                    <Input
                      id="reminder-note"
                      value={reminderNote}
                      onChange={(e) => setReminderNote(e.target.value)}
                      placeholder="e.g. Send architecture case study before technical screen"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="followup-draft">Follow-Up Email Draft</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleGenerateFollowUp}
                        disabled={drafting}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {drafting ? "Drafting..." : "Generate Grounded Follow-Up"}
                      </Button>
                    </div>
                    <textarea
                      id="followup-draft"
                      rows={4}
                      value={followUpDraft}
                      onChange={(e) => setFollowUpDraft(e.target.value)}
                      placeholder="Click 'Generate Grounded Follow-Up' or write your own message..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>

                  {toast && (
                    <p className="text-xs font-medium text-emerald-600">{toast}</p>
                  )}

                  <Button type="submit" size="sm" disabled={savingMeta}>
                    <Save className="h-3.5 w-3.5" />
                    {savingMeta ? "Saving..." : "Save Application Details"}
                  </Button>
                </form>
              </CardContent>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
