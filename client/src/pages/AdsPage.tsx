import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, Megaphone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

interface WeeklyReport {
  impressions: number;
  clicks: number;
  conversions: number;
  spendUsd: number;
  ctr: number;
}

interface AdsAccount {
  id: string;
  customerId: string;
  accountName: string;
  status: string;
  lastReport: WeeklyReport | null;
}

export function AdsPage() {
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState("");
  const [accountName, setAccountName] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [productName, setProductName] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("professional");
  const [copyResult, setCopyResult] = useState<{ headlines: string[]; descriptions: string[] } | null>(
    null
  );

  const accountsQuery = useQuery({
    queryKey: ["ads", "accounts"],
    queryFn: async () => (await api.get<{ accounts: AdsAccount[] }>("/ads/accounts")).data.accounts,
  });

  const connectMutation = useMutation({
    mutationFn: async () =>
      (await api.post("/ads/accounts", { customerId, accountName, refreshToken })).data,
    onSuccess: () => {
      setCustomerId("");
      setAccountName("");
      setRefreshToken("");
      queryClient.invalidateQueries({ queryKey: ["ads", "accounts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/ads/accounts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ads", "accounts"] }),
  });

  const reportMutation = useMutation({
    mutationFn: async (id: string) => api.get(`/ads/accounts/${id}/report`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ads", "accounts"] }),
  });

  const copyMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ copy: { headlines: string[]; descriptions: string[] } }>("/ads/copy", {
          productName,
          audience,
          tone,
        })
      ).data.copy,
    onSuccess: (copy) => {
      setCopyResult(copy);
      queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Google Ads Module</h1>
        <p className="text-sm text-slate-400">
          Connect Google Ads accounts, generate AI ad copy, and review weekly reports.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Connect Google Ads Account</CardTitle>
            <CardDescription>Refresh tokens are encrypted at rest with AES-256-GCM.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="customerId">Customer ID</Label>
              <Input
                id="customerId"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                placeholder="123-456-7890"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="accountName">Account Name</Label>
              <Input
                id="accountName"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Acme Marketing"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="refreshToken">OAuth Refresh Token</Label>
              <Input
                id="refreshToken"
                type="password"
                value={refreshToken}
                onChange={(e) => setRefreshToken(e.target.value)}
                placeholder="1//0g..."
              />
            </div>
            <Button onClick={() => connectMutation.mutate()} disabled={connectMutation.isPending}>
              <Plus className="h-4 w-4" />
              Connect Account
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Ad Copy Generator (10 credits)</CardTitle>
            <CardDescription>Generate high-converting headlines and descriptions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="productName">Product / Offer</Label>
              <Input
                id="productName"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Gemini AI Studio"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="audience">Target Audience</Label>
              <Input
                id="audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Marketing teams & startups"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tone">Tone</Label>
              <Input id="tone" value={tone} onChange={(e) => setTone(e.target.value)} />
            </div>
            <Button onClick={() => copyMutation.mutate()} disabled={copyMutation.isPending}>
              <Megaphone className="h-4 w-4" />
              Generate Ad Copy
            </Button>
            {copyResult && (
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs space-y-2">
                <p className="font-semibold text-indigo-300">Headlines</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {copyResult.headlines.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
                <p className="font-semibold text-indigo-300">Descriptions</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {copyResult.descriptions.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(accountsQuery.data ?? []).map((acc) => (
          <Card key={acc.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">{acc.accountName}</CardTitle>
                  <CardDescription>{acc.customerId}</CardDescription>
                </div>
                <Badge variant="success">{acc.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {acc.lastReport && (
                <div className="grid grid-cols-4 gap-2 rounded-lg bg-slate-950 p-3 text-center text-xs">
                  <div>
                    <p className="text-slate-400">Impr.</p>
                    <p className="font-semibold">{acc.lastReport.impressions}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Clicks</p>
                    <p className="font-semibold">{acc.lastReport.clicks}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Conv.</p>
                    <p className="font-semibold">{acc.lastReport.conversions}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Spend</p>
                    <p className="font-semibold">${acc.lastReport.spendUsd}</p>
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => reportMutation.mutate(acc.id)}>
                  <BarChart3 className="h-4 w-4" />
                  Refresh Weekly Report
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(acc.id)}>
                  <Trash2 className="h-4 w-4 text-rose-400" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
