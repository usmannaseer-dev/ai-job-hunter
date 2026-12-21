"use client";

import {
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderGit2,
  GraduationCap,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

interface ExperienceItem {
  company: string;
  role: string;
  period: string;
  highlights: string[];
}

interface ProjectItem {
  name: string;
  summary: string;
  techStack: string[];
  url?: string;
}

interface EducationItem {
  institution: string;
  degree: string;
  year?: string;
}

interface CareerDnaState {
  experience: ExperienceItem[];
  projects: ProjectItem[];
  achievements: string[];
  education: EducationItem[];
  certifications: string[];
  careerGoals: string;
  preferredRegions: string[];
  workAuthorization: string;
}

interface CareerDnaResponse {
  careerDna: CareerDnaState;
  completenessScore: number;
  missingSections: string[];
}

const REGIONS = ["Worldwide", "US", "EMEA", "APAC"] as const;

export default function CareerDnaPage() {
  const [dna, setDna] = useState<CareerDnaState>({
    experience: [],
    projects: [],
    achievements: [],
    education: [],
    certifications: [],
    careerGoals: "",
    preferredRegions: ["Worldwide"],
    workAuthorization: "",
  });
  const [completeness, setCompleteness] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick-add form states
  const [expCompany, setExpCompany] = useState("");
  const [expRole, setExpRole] = useState("");
  const [expPeriod, setExpPeriod] = useState("");
  const [expHighlight, setExpHighlight] = useState("");

  const [projName, setProjName] = useState("");
  const [projSummary, setProjSummary] = useState("");
  const [projStack, setProjStack] = useState("");

  const [achievementInput, setAchievementInput] = useState("");
  const [certInput, setCertInput] = useState("");
  const [eduInst, setEduInst] = useState("");
  const [eduDegree, setEduDegree] = useState("");
  const [eduYear, setEduYear] = useState("");

  useEffect(() => {
    apiFetch<CareerDnaResponse>("/profile/career-dna")
      .then((res) => {
        setDna(res.careerDna);
        setCompleteness(res.completenessScore);
        setMissing(res.missingSections);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load Career DNA");
      })
      .finally(() => setLoading(false));
  }, []);

  const persist = async (next: CareerDnaState) => {
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await apiFetch<CareerDnaResponse>("/profile/career-dna", {
        method: "PATCH",
        body: JSON.stringify(next),
      });
      setDna(res.careerDna);
      setCompleteness(res.completenessScore);
      setMissing(res.missingSections);
      setFeedback("Career DNA saved and synced with job matching.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save Career DNA");
    } finally {
      setSaving(false);
    }
  };

  const addExperience = () => {
    if (!expCompany.trim() || !expRole.trim()) return;
    const next: CareerDnaState = {
      ...dna,
      experience: [
        ...dna.experience,
        {
          company: expCompany.trim(),
          role: expRole.trim(),
          period: expPeriod.trim(),
          highlights: expHighlight.trim() ? [expHighlight.trim()] : [],
        },
      ],
    };
    setExpCompany("");
    setExpRole("");
    setExpPeriod("");
    setExpHighlight("");
    void persist(next);
  };

  const addProject = () => {
    if (!projName.trim()) return;
    const next: CareerDnaState = {
      ...dna,
      projects: [
        ...dna.projects,
        {
          name: projName.trim(),
          summary: projSummary.trim(),
          techStack: projStack
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      ],
    };
    setProjName("");
    setProjSummary("");
    setProjStack("");
    void persist(next);
  };

  const toggleRegion = (region: string) => {
    const exists = dna.preferredRegions.includes(region);
    const nextRegions = exists
      ? dna.preferredRegions.filter((r) => r !== region)
      : [...dna.preferredRegions, region];
    setDna({ ...dna, preferredRegions: nextRegions.length ? nextRegions : ["Worldwide"] });
  };

  return (
    <DashboardShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Career DNA</h1>
            <p className="text-sm text-slate-500">
              Your single verified source of truth for explainable job matching, resume tailoring,
              and interview prep — zero fabricated claims.
            </p>
          </div>
          <Button onClick={() => void persist(dna)} disabled={saving || loading}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Career DNA"}
          </Button>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {feedback}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Career DNA Completeness</CardTitle>
              <CardDescription>
                {missing.length === 0
                  ? "Your verified career profile is 100% complete."
                  : `Add ${missing.slice(0, 3).join(", ")} to improve match accuracy.`}
              </CardDescription>
            </div>
            <Badge variant={completeness >= 80 ? "success" : "default"}>{completeness}%</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${completeness}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
            <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Verified Experience */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase className="h-4 w-4 text-indigo-600" />
                  Verified Experience
                </CardTitle>
                <CardDescription>Roles and measurable impact you have actually shipped.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Company (e.g. Stripe)"
                    value={expCompany}
                    onChange={(e) => setExpCompany(e.target.value)}
                  />
                  <Input
                    placeholder="Role (e.g. Senior SWE)"
                    value={expRole}
                    onChange={(e) => setExpRole(e.target.value)}
                  />
                  <Input
                    placeholder="Period (e.g. 2022–Present)"
                    value={expPeriod}
                    onChange={(e) => setExpPeriod(e.target.value)}
                  />
                  <Input
                    placeholder="Key impact highlight"
                    value={expHighlight}
                    onChange={(e) => setExpHighlight(e.target.value)}
                  />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addExperience}>
                  <Plus className="h-3.5 w-3.5" /> Add Experience
                </Button>

                <div className="space-y-2.5">
                  {dna.experience.length === 0 ? (
                    <p className="text-xs text-slate-500">No verified roles added yet.</p>
                  ) : (
                    dna.experience.map((item, idx) => (
                      <div
                        key={`${item.company}-${idx}`}
                        className="flex items-start justify-between rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-900">
                            {item.role} · {item.company}
                          </p>
                          {item.period && <p className="text-slate-500">{item.period}</p>}
                          {item.highlights[0] && (
                            <p className="text-slate-600">{item.highlights[0]}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.role}`}
                          onClick={() =>
                            void persist({
                              ...dna,
                              experience: dna.experience.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Key Projects */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FolderGit2 className="h-4 w-4 text-indigo-600" />
                  Key Projects
                </CardTitle>
                <CardDescription>Portfolio or production systems with verified tech stacks.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Input
                    placeholder="Project Name"
                    value={projName}
                    onChange={(e) => setProjName(e.target.value)}
                  />
                  <Input
                    placeholder="Short outcome summary"
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                  />
                  <Input
                    placeholder="Tech stack (comma-separated: Next.js, Node.js, MongoDB)"
                    value={projStack}
                    onChange={(e) => setProjStack(e.target.value)}
                  />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addProject}>
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </Button>

                <div className="space-y-2.5">
                  {dna.projects.length === 0 ? (
                    <p className="text-xs text-slate-500">No projects added yet.</p>
                  ) : (
                    dna.projects.map((p, idx) => (
                      <div
                        key={`${p.name}-${idx}`}
                        className="flex items-start justify-between rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          {p.summary && <p className="text-slate-600">{p.summary}</p>}
                          <div className="flex flex-wrap gap-1">
                            {p.techStack.map((t) => (
                              <Badge key={t} variant="secondary">
                                {t}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${p.name}`}
                          onClick={() =>
                            void persist({
                              ...dna,
                              projects: dna.projects.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Achievements & Certifications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-4 w-4 text-indigo-600" />
                  Achievements &amp; Certifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add measurable achievement..."
                    value={achievementInput}
                    onChange={(e) => setAchievementInput(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!achievementInput.trim()) return;
                      const next = {
                        ...dna,
                        achievements: [...dna.achievements, achievementInput.trim()],
                      };
                      setAchievementInput("");
                      void persist(next);
                    }}
                  >
                    Add
                  </Button>
                </div>
                <ul className="space-y-1.5 text-xs">
                  {dna.achievements.map((a, i) => (
                    <li
                      key={`${a}-${i}`}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        {a}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void persist({
                            ...dna,
                            achievements: dna.achievements.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-200 pt-3 space-y-2">
                  <Label>Certifications</Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. AWS Solutions Architect"
                      value={certInput}
                      onChange={(e) => setCertInput(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!certInput.trim()) return;
                        const next = {
                          ...dna,
                          certifications: [...dna.certifications, certInput.trim()],
                        };
                        setCertInput("");
                        void persist(next);
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {dna.certifications.map((c, i) => (
                      <Badge key={`${c}-${i}`} variant="secondary" className="gap-1.5">
                        {c}
                        <button
                          type="button"
                          aria-label={`Remove ${c}`}
                          onClick={() =>
                            void persist({
                              ...dna,
                              certifications: dna.certifications.filter((_, idx) => idx !== i),
                            })
                          }
                          className="hover:text-rose-600 cursor-pointer"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Education & Career Goals */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Compass className="h-4 w-4 text-indigo-600" />
                  Goals, Regions &amp; Education
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="career-goals">Career Goals</Label>
                  <textarea
                    id="career-goals"
                    rows={3}
                    value={dna.careerGoals}
                    onChange={(e) => setDna({ ...dna, careerGoals: e.target.value })}
                    placeholder="Target Staff/Principal remote full-stack or AI engineering roles..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Preferred Remote Regions</Label>
                  <div className="flex flex-wrap gap-2">
                    {REGIONS.map((region) => {
                      const active = dna.preferredRegions.includes(region);
                      return (
                        <button
                          key={region}
                          type="button"
                          onClick={() => toggleRegion(region)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            active
                              ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {region}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="work-auth">Work Authorization / Timezone</Label>
                  <Input
                    id="work-auth"
                    value={dna.workAuthorization}
                    onChange={(e) => setDna({ ...dna, workAuthorization: e.target.value })}
                    placeholder="e.g. Remote Worldwide Contractor · UTC+5 (EU/US overlap)"
                  />
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-indigo-600" /> Education
                  </Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Input
                      placeholder="University"
                      value={eduInst}
                      onChange={(e) => setEduInst(e.target.value)}
                    />
                    <Input
                      placeholder="Degree"
                      value={eduDegree}
                      onChange={(e) => setEduDegree(e.target.value)}
                    />
                    <Input
                      placeholder="Year"
                      value={eduYear}
                      onChange={(e) => setEduYear(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!eduInst.trim() || !eduDegree.trim()) return;
                      const next = {
                        ...dna,
                        education: [
                          ...dna.education,
                          {
                            institution: eduInst.trim(),
                            degree: eduDegree.trim(),
                            year: eduYear.trim() || undefined,
                          },
                        ],
                      };
                      setEduInst("");
                      setEduDegree("");
                      setEduYear("");
                      void persist(next);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Education
                  </Button>
                  {dna.education.map((ed, i) => (
                    <div
                      key={`${ed.institution}-${i}`}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span>
                        <strong>{ed.degree}</strong> — {ed.institution}{" "}
                        {ed.year ? `(${ed.year})` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void persist({
                            ...dna,
                            education: dna.education.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
