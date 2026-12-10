import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Coins } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { PlanId } from "@/types/auth";

interface PricingPlan {
  id: PlanId;
  name: string;
  priceMonthlyUsd: number;
  monthlyCredits: number;
  description: string;
}

interface LedgerEntry {
  _id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export function BillingPage() {
  const queryClient = useQueryClient();
  const [checkoutBanner, setCheckoutBanner] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ["billing", "plans"],
    queryFn: async () => (await api.get<{ plans: PricingPlan[] }>("/billing/plans")).data.plans,
  });

  const creditsQuery = useQuery({
    queryKey: ["billing", "credits"],
    queryFn: async () =>
      (await api.get<{ balance: number; plan: PlanId }>("/billing/credits")).data,
  });

  const ledgerQuery = useQuery({
    queryKey: ["billing", "ledger"],
    queryFn: async () =>
      (await api.get<{ entries: LedgerEntry[] }>("/billing/ledger")).data.entries,
  });

  const checkoutMutation = useMutation({
    mutationFn: async (plan: "starter" | "pro") =>
      (await api.post<{ checkoutUrl: string; sessionId: string }>("/billing/checkout", { plan }))
        .data,
    onSuccess: (data) => {
      setCheckoutBanner(`Checkout session ready: ${data.sessionId}`);
      queryClient.invalidateQueries({ queryKey: ["billing"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing & Credits</h1>
          <p className="text-sm text-slate-400">
            Manage your subscription plan and inspect your append-only credit ledger.
          </p>
        </div>
        <Card className="px-4 py-3">
          <div className="flex items-center gap-3">
            <Coins className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-xs text-slate-400">Available Credits</p>
              <p className="text-xl font-bold text-slate-100">
                {creditsQuery.data?.balance ?? 0}
              </p>
            </div>
            <Badge className="ml-2 uppercase">{creditsQuery.data?.plan ?? "free"}</Badge>
          </div>
        </Card>
      </div>

      {checkoutBanner && (
        <div className="rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-200">
          {checkoutBanner}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {(plansQuery.data ?? []).map((plan) => {
          const isCurrent = creditsQuery.data?.plan === plan.id;
          return (
            <Card key={plan.id} className={isCurrent ? "border-indigo-500" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {isCurrent && <Badge variant="success">Current</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <span className="text-3xl font-bold">${plan.priceMonthlyUsd}</span>
                  <span className="text-sm text-slate-400">/month</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <Check className="h-4 w-4 text-emerald-400" />
                  {plan.monthlyCredits.toLocaleString()} monthly credits
                </div>
                {plan.id !== "free" && (
                  <Button
                    className="w-full"
                    variant={isCurrent ? "outline" : "default"}
                    disabled={isCurrent || checkoutMutation.isPending}
                    onClick={() => checkoutMutation.mutate(plan.id as "starter" | "pro")}
                  >
                    {isCurrent ? "Active Plan" : `Upgrade to ${plan.name}`}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Credit Ledger</CardTitle>
          <CardDescription>Immutable record of all credit grants and consumption.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2 pr-4">Delta</th>
                  <th className="py-2 pr-4">Balance After</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {(ledgerQuery.data ?? []).map((entry) => (
                  <tr key={entry._id} className="border-b border-slate-800/60">
                    <td className="py-2 pr-4 font-mono text-xs text-slate-300">{entry.reason}</td>
                    <td
                      className={`py-2 pr-4 font-medium ${
                        entry.delta >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                    </td>
                    <td className="py-2 pr-4 text-slate-200">{entry.balanceAfter}</td>
                    <td className="py-2 text-xs text-slate-500">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {ledgerQuery.data?.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-500">
                      No ledger entries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
