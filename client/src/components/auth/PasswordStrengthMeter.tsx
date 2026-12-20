"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { evaluatePasswordRules } from "@/lib/validators";

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { rules, score } = evaluatePasswordRules(password);
  const strengthLabel =
    score <= 2 ? "Weak" : score <= 4 ? "Almost there" : "Strong password";
  const barColor =
    score <= 2 ? "bg-rose-500" : score <= 4 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-700">Password strength</span>
        <span
          className={
            score === 5
              ? "font-semibold text-emerald-600"
              : score >= 3
                ? "font-semibold text-amber-600"
                : "font-semibold text-rose-600"
          }
        >
          {password.length === 0 ? "Required" : strengthLabel}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              step <= score ? barColor : "bg-slate-200"
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={`flex items-center gap-1.5 ${
              rule.met ? "text-emerald-700 font-medium" : "text-slate-500"
            }`}
          >
            {rule.met ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
