"use client";

import { Check, Copy, Download, FileStack, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

interface ResumeVersionDTO {
  id: string;
  label: string;
  jobId: string | null;
  jobTitle: string | null;
  company: string | null;
  summary: string;
  bullets: string[];
  skillsSnapshot: string[];
  citations: string[];
  createdAt: string;
}

export default function ResumesPage() {
  const [versions, setVersions] = useState<ResumeVersionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("");
  const [bulletInput, setBulletInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ versions: ResumeVersionDTO[] }>("/resumes")
      .then((res) => setVersions(res.versions))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load resume versions"))
      .finally(() => setLoading(false));
  }, []);

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const bullets = bulletInput
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const res = await apiFetch<{ version: ResumeVersionDTO }>("/resumes", {
        method: "POST",
        body: JSON.stringify({ label: label.trim(), bullets }),
      });
      setVersions((prev) => [res.version, ...prev]);
      setLabel("");
      setBulletInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save resume snapshot");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/resumes/${id}`, { method: "DELETE" });
      setVersions((prev) => prev.filter((v) => v.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete version");
    }
  };

  const toMarkdown = (v: ResumeVersionDTO) =>
    [
      `# ${v.label}`,
      v.summary ? `\n${v.summary}` : "",
      v.skillsSnapshot.length ? `\n## Core Skills\n${v.skillsSnapshot.join(", ")}` : "",
      v.bullets.length
        ? `\n## Grounded Impact Bullets\n${v.bullets.map((b) => `- ${b}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

  const handleCopy = async (v: ResumeVersionDTO) => {
    try {
      await navigator.clipboard.writeText(toMarkdown(v));
      setCopiedId(v.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (v: ResumeVersionDTO) => {
    const blob = new Blob([toMarkdown(v)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${v.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Resume Version Manager</h1>
            <p className="text-sm text-slate-500">
              Manage job-specific tailored resume snapshots grounded in your uploaded CV.
            </p>
          </div>
          <Link
            href="/dashboard/settings"
            className="inline-flex h-10 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Upload / Update Base CV
          </Link>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Resume Snapshot</CardTitle>
            <CardDescription>
              Save a named version for a specific role family (e.g. Staff Frontend, Platform Node.js).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSnapshot} className="space-y-3">
              <Input
                placeholder="Version label (e.g. Senior Full-Stack · Next.js & Node.js)"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
              <textarea
                rows={3}
                placeholder="Paste verified impact bullets (one per line)..."
                value={bulletInput}
                onChange={(e) => setBulletInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
              <Button type="submit" disabled={saving || !label.trim()}>
                <Plus className="h-4 w-4" />
                {saving ? "Saving..." : "Save Version"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {loading ? (
          <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
        ) : versions.length === 0 ? (
          <Card className="p-8 text-center space-y-2">
            <FileStack className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">No saved resume versions yet</p>
            <p className="text-xs text-slate-500">
              Create a snapshot above or tailor your resume to any role in the Job Feed.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {versions.map((v) => (
              <Card key={v.id} className="flex flex-col justify-between p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{v.label}</h2>
                      <p className="text-xs text-slate-500">
                        Saved {new Date(v.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {v.citations.length > 0 && (
                      <Badge variant="success">{v.citations.length} CV citations</Badge>
                    )}
                  </div>
                  {v.summary && <p className="text-xs text-slate-600">{v.summary}</p>}
                  {v.bullets.length > 0 && (
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                      {v.bullets.slice(0, 4).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => void handleCopy(v)}>
                      {copiedId === v.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId === v.id ? "Copied" : "Copy MD"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => handleDownload(v)}>
                      <Download className="h-3.5 w-3.5" /> Export
                    </Button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${v.label}`}
                    onClick={() => void handleDelete(v.id)}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
