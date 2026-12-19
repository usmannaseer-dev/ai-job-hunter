"use client";

import { KeyRound, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import type { UserProfile } from "@/types";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [headline, setHeadline] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [minSalaryUsd, setMinSalaryUsd] = useState(100000);
  const [alertEmailEnabled, setAlertEmailEnabled] = useState(false);
  const [alertMinScore, setAlertMinScore] = useState(75);
  const [aiExternalConsent, setAiExternalConsent] = useState(false);
  const [localOnlyAiMode, setLocalOnlyAiMode] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("groq");
  const [providerKeyInput, setProviderKeyInput] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setHeadline(user.headline);
    setSkillsText(user.skills.join(", "));
    setMinSalaryUsd(user.minSalaryUsd);
    setAlertEmailEnabled(user.alertEmailEnabled);
    setAlertMinScore(user.alertMinScore);
    setAiExternalConsent(Boolean(user.aiExternalConsent));
    setLocalOnlyAiMode(Boolean(user.localOnlyAiMode));
    setResumeText(user.resumeText);
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await apiFetch<{ user: UserProfile }>("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          headline,
          skills,
          minSalaryUsd: Number(minSalaryUsd),
          alertEmailEnabled,
          alertMinScore: Number(alertMinScore),
          aiExternalConsent,
          localOnlyAiMode,
          resumeText,
        }),
      });
      setUser(data.user);
      setStatusMessage("Profile saved successfully.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveApiKey = async () => {
    if (geminiApiKey.trim().length < 10) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const data = await apiFetch<{ user: UserProfile }>("/profile", {
        method: "PATCH",
        body: JSON.stringify({ geminiApiKey: geminiApiKey.trim() }),
      });
      setUser(data.user);
      setGeminiApiKey("");
      setStatusMessage("Your personal Gemini API key was encrypted and saved (Unlimited AI enabled).");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to save API key");
    } finally {
      setSaving(false);
    }
  };

  const handleClearApiKey = async () => {
    setSaving(true);
    try {
      const data = await apiFetch<{ user: UserProfile }>("/profile", {
        method: "PATCH",
        body: JSON.stringify({ clearGeminiApiKey: true }),
      });
      setUser(data.user);
      setStatusMessage("Removed personal API key. Switched back to daily free host quota.");
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("resume", file);
    setStatusMessage("Parsing resume...");
    try {
      const data = await apiFetch<{ user: UserProfile; extractedSkills: string[] }>(
        "/profile/resume",
        { method: "POST", body: formData }
      );
      setUser(data.user);
      setResumeText(data.user.resumeText);
      setSkillsText(data.user.skills.join(", "));
      setStatusMessage(`Parsed ${file.name} and detected ${data.extractedSkills.length} skills.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Resume upload failed");
    }
  };

  const handleDeleteResume = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const data = await apiFetch<{ user: UserProfile }>("/profile/resume", {
        method: "DELETE",
      });
      setUser(data.user);
      setResumeText("");
      setStatusMessage("Deleted your CV text and uploaded file metadata.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to delete CV");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePersonalProviderKey = async () => {
    if (!providerKeyInput.trim()) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const data = await apiFetch<{ user: UserProfile }>(
        `/profile/ai-keys/${selectedProvider}`,
        {
          method: "PUT",
          body: JSON.stringify({ apiKey: providerKeyInput.trim() }),
        }
      );
      setUser(data.user);
      setProviderKeyInput("");
      setStatusMessage(`Saved encrypted personal ${selectedProvider} key.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to save personal key");
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePersonalProviderKey = async (providerId: string) => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const data = await apiFetch<{ user: UserProfile }>(`/profile/ai-keys/${providerId}`, {
        method: "DELETE",
      });
      setUser(data.user);
      setStatusMessage(`Removed personal ${providerId} key.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to remove key");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText !== "DELETE") {
      setDeleteError('Type "DELETE" in the confirmation box to proceed.');
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch("/auth/account", {
        method: "DELETE",
        body: JSON.stringify({
          password: deletePassword,
          confirmation: "DELETE",
        }),
      });
      setUser(null);
      window.location.assign("/");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Failed to delete account");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile, Resume &amp; API Key</h1>
        <p className="text-sm text-slate-400">
          Customize your Senior Engineer profile, upload your PDF resume, or bring your own free
          Google AI Studio API key.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-indigo-400" />
                Bring Your Own Gemini API Key (BYOK)
              </CardTitle>
              <CardDescription>
                Non-admin users on the shared host key are limited to{" "}
                {user?.aiQuota?.dailyLimit ?? 10} AI calls/day. Add your own free key from{" "}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-400 hover:underline"
                >
                  Google AI Studio
                </a>{" "}
                for unlimited access (encrypted at rest with AES-256-GCM).
              </CardDescription>
            </div>
            {user?.aiQuota?.isUnlimited ? (
              <Badge variant="success">
                {user.role === "admin" ? "Unlimited (Admin)" : "Unlimited (Your API Key)"}
              </Badge>
            ) : (
              <Badge variant="secondary">
                {user?.aiQuota?.usedToday ?? 0} / {user?.aiQuota?.dailyLimit ?? 10} Free AI Calls Today
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Input
            type="password"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            placeholder={
              user?.hasCustomApiKey
                ? "Personal key saved (paste a new key to replace)"
                : "Paste your Google AI Studio API key..."
            }
            className="flex-1 min-w-[240px]"
          />
          <Button
            type="button"
            onClick={handleSaveApiKey}
            disabled={saving || geminiApiKey.trim().length < 10}
          >
            Save My Key
          </Button>
          {user?.hasCustomApiKey && (
            <Button type="button" variant="outline" onClick={handleClearApiKey} disabled={saving}>
              <Trash2 className="h-4 w-4 text-rose-400" />
              Remove Key
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload Resume (PDF, DOCX, or TXT)</CardTitle>
          <CardDescription>
            Optional. Extracts text locally and merges detected technical skills into your editable
            profile below.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            <Upload className="h-4 w-4 text-indigo-600" />
            Choose Resume File
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleResumeUpload}
              className="hidden"
            />
          </label>
          {user?.resumeFileName && <Badge variant="success">Uploaded: {user.resumeFileName}</Badge>}
          {(user?.resumeText || user?.resumeFileName) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => void handleDeleteResume()}
              className="border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete my CV
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Career Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="headline">Headline</Label>
                <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="minSalary">Target Min Salary (USD)</Label>
                <Input
                  id="minSalary"
                  type="number"
                  value={minSalaryUsd}
                  onChange={(e) => setMinSalaryUsd(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skills">Skills (comma-separated)</Label>
              <Input
                id="skills"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="resumeText">Resume Text</Label>
              <Textarea
                id="resumeText"
                rows={6}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertEmailEnabled}
                  onChange={(e) => setAlertEmailEnabled(e.target.checked)}
                  className="accent-indigo-500"
                />
                Enable daily high-match alerts
              </label>
              <div className="flex items-center gap-2">
                <Label htmlFor="alertMinScore">Min Match Score:</Label>
                <Input
                  id="alertMinScore"
                  type="number"
                  min={0}
                  max={100}
                  value={alertMinScore}
                  onChange={(e) => setAlertMinScore(Number(e.target.value))}
                  className="w-20"
                />
              </div>
            </div>

            {statusMessage && <p className="text-xs text-indigo-300">{statusMessage}</p>}

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-indigo-500" />
            AI Privacy Consent &amp; Personal Provider Keys
          </CardTitle>
          <CardDescription>
            Control whether your CV text can be sent to external AI providers, or add your own
            free-tier keys (Groq, OpenRouter, Gemini, Hugging Face, etc.) encrypted with
            AES-256-GCM.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={aiExternalConsent}
                onChange={(e) => setAiExternalConsent(e.target.checked)}
                className="mt-1 accent-indigo-600"
              />
              <span>
                I consent to sending my CV/profile excerpts to configured external AI providers for
                scoring, resume tailoring, and career coaching.
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={localOnlyAiMode}
                onChange={(e) => setLocalOnlyAiMode(e.target.checked)}
                className="mt-1 accent-indigo-600"
              />
              <span>
                <strong>Local-Only Privacy Mode:</strong> Never send my CV to external AI APIs; use
                zero-key local rule-based scoring and embeddings only.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <select
              aria-label="Personal AI Provider"
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
            >
              <option value="gemini">Gemini (Free Tier)</option>
              <option value="groq">Groq (Free Tier)</option>
              <option value="openrouter">OpenRouter (:free models)</option>
              <option value="huggingface">Hugging Face</option>
              <option value="openai">OpenAI (Paid BYOK)</option>
              <option value="anthropic">Anthropic (Paid BYOK)</option>
            </select>
            <Input
              type="password"
              value={providerKeyInput}
              onChange={(e) => setProviderKeyInput(e.target.value)}
              placeholder="Paste personal API key..."
              className="max-w-xs"
            />
            <Button
              type="button"
              size="sm"
              disabled={saving || !providerKeyInput.trim()}
              onClick={() => void handleSavePersonalProviderKey()}
            >
              Save Key
            </Button>
          </div>

          {(user?.personalAiKeys?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-2">
              {user?.personalAiKeys?.map((k) => (
                <div
                  key={k.providerId}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold capitalize">{k.providerId}</span>
                  <span className="font-mono text-slate-500">{k.keyMask}</span>
                  <button
                    type="button"
                    aria-label={`Delete ${k.providerId} key`}
                    onClick={() => void handleDeletePersonalProviderKey(k.providerId)}
                    className="text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-rose-200 bg-rose-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-700">
            <Trash2 className="h-4 w-4" />
            Danger Zone — Delete Account
          </CardTitle>
          <CardDescription>
            Permanently delete your account, saved applications, match scores, chat history, and
            active sessions. This action cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleDeleteAccount} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="deleteConfirm">Type DELETE to confirm</Label>
                <Input
                  id="deleteConfirm"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deletePassword">Current Password</Label>
                <Input
                  id="deletePassword"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </div>
            </div>
            {deleteError && <p className="text-xs text-rose-600">{deleteError}</p>}
            <Button
              type="submit"
              variant="outline"
              disabled={deleting || deleteConfirmText !== "DELETE" || !deletePassword}
              className="border-rose-300 text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Deleting Account..." : "Permanently Delete Account"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
