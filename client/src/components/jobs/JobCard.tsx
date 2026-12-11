"use client";

import { BookmarkPlus, ExternalLink, FileText, Sparkles } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import type { JobDTO, MatchScoreDTO } from "@/types";

interface JobCardProps {
  job: JobDTO;
  onScore: (jobId: string) => Promise<MatchScoreDTO>;
  onSave: (jobId: string) => Promise<void>;
}

export function JobCard({ job, onScore, onSave }: JobCardProps) {
  const [scoring, setScoring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [matchDetail, setMatchDetail] = useState<MatchScoreDTO | null>(null);
  const [bullets, setBullets] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleScore = async () => {
    setScoring(true);
    setErr(null);
    try {
      const detail = await onScore(job.id);
      setMatchDetail(detail);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "AI scoring failed");
    } finally {
      setScoring(false);
    }
  };

  const handleTailorBullets = async () => {
    setTailoring(true);
    setErr(null);
    try {
      const res = await apiFetch<{ bullets: string[] }>(`/match/${job.id}/tailor-bullets`, {
        method: "POST",
      });
      setBullets(res.bullets);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not tailor resume bullets");
    } finally {
      setTailoring(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(job.id);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const displayScore = matchDetail?.score ?? job.matchScore;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{job.title}</CardTitle>
            <CardDescription>
              {job.company} · {job.location}
              {job.salaryText ? ` · ${job.salaryText}` : ""}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="uppercase">
              {job.source}
            </Badge>
            <Badge variant="secondary">{job.remoteRegion}</Badge>
            {displayScore !== null && displayScore !== undefined && (
              <Badge variant={displayScore >= 80 ? "success" : "default"}>
                {displayScore}% Match
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {job.tags.slice(0, 8).map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>

        {matchDetail && (
          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs space-y-1">
            <p className="font-medium text-indigo-200">{matchDetail.summary}</p>
            {matchDetail.missingSkills.length > 0 && (
              <p className="text-amber-300">
                Missing skills: {matchDetail.missingSkills.join(", ")}
              </p>
            )}
            {matchDetail.tailoredPitch && (
              <p className="text-slate-300">Pitch: {matchDetail.tailoredPitch}</p>
            )}
          </div>
        )}

        {bullets.length > 0 && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
            <p className="font-semibold text-emerald-300">ATS-Aligned Resume Bullets</p>
            <ul className="list-disc pl-4 space-y-1 text-slate-200">
              {bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        )}

        {err && <p className="text-xs text-rose-400">{err}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="sm" onClick={handleScore} disabled={scoring}>
            <Sparkles className="h-3.5 w-3.5" />
            {scoring ? "Scoring..." : "AI Match Score"}
          </Button>
          <Button size="sm" variant="outline" onClick={handleTailorBullets} disabled={tailoring}>
            <FileText className="h-3.5 w-3.5" />
            {tailoring ? "Tailoring..." : "Tailor Resume Bullets"}
          </Button>
          <Button size="sm" variant="secondary" onClick={handleSave} disabled={saving || saved}>
            <BookmarkPlus className="h-3.5 w-3.5" />
            {saved ? "Saved" : "Track"}
          </Button>
          <a
            href={job.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Apply <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
