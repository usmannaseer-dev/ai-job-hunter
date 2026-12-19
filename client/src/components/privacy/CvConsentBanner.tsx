"use client";

import { Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { UserProfile } from "@/types";

interface CvConsentBannerProps {
  user: UserProfile;
  onUpdated: (user: UserProfile) => void;
}

export function CvConsentBanner({ user, onUpdated }: CvConsentBannerProps) {
  const [busy, setBusy] = useState(false);

  const shouldPrompt =
    Boolean(user.resumeText?.trim()) && !user.aiExternalConsent && !user.localOnlyAiMode;

  if (!shouldPrompt) return null;

  const chooseMode = async (mode: "local" | "external") => {
    setBusy(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>("/profile", {
        method: "PATCH",
        body: JSON.stringify(
          mode === "local"
            ? { localOnlyAiMode: true, aiExternalConsent: false }
            : { aiExternalConsent: true, localOnlyAiMode: false }
        ),
      });
      onUpdated(res.user);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="CV AI Privacy Consent"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-sm text-slate-800"
    >
      <div className="flex items-start gap-2.5">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <p className="text-xs leading-relaxed">
          <strong>CV Privacy Choice:</strong> Choose whether your uploaded CV stays{" "}
          <strong>100% local</strong> (zero-key rule-based + local embeddings) or may be sent to
          configured external AI providers for coaching and resume tailoring.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void chooseMode("local")}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Keep CV 100% Local
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() => void chooseMode("external")}
        >
          Allow External AI
        </Button>
      </div>
    </div>
  );
}
