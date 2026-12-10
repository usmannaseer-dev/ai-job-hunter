import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DollarSign, TrendingUp, Users, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

interface AdminStats {
  totalUsers: number;
  mrrUsd: number;
  totalAiCostUsd: number;
  grossMarginUsd: number;
  usageByFeature: Array<{
    feature: string;
    count: number;
    creditsUsed: number;
    estimatedCostUsd: number;
  }>;
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  plan: string;
  isActive: boolean;
  creditBalance: number;
}

interface AuditEntry {
  _id: string;
  action: string;
  createdAt: string;
}

export function AdminPage() {
  const queryClient = useQueryClient();

  const statsQuery = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => (await api.get<AdminStats>("/admin/stats")).data,
  });

  const usersQuery = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => (await api.get<{ users: AdminUser[] }>("/admin/users")).data.users,
  });

  const auditQuery = useQuery({
    queryKey: ["admin", "audit-logs"],
    queryFn: async () =>
      (await api.get<{ logs: AuditEntry[] }>("/admin/audit-logs")).data.logs,
  });

  const updateMutation = useMutation({
    mutationFn: async (input: { id: string; body: Record<string, unknown> }) =>
      api.patch(`/admin/users/${input.id}`, input.body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admin Panel & Cost Dashboard</h1>
        <p className="text-sm text-slate-400">
          Monitor MRR, AI inference costs, gross margin, and user accounts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Monthly Recurring Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">${stats?.mrrUsd ?? 0}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Estimated AI Cost</span>
            <Zap className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">${stats?.totalAiCostUsd ?? 0}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Gross Margin</span>
            <TrendingUp className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">${stats?.grossMarginUsd ?? 0}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Total Users</span>
            <Users className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">{stats?.totalUsers ?? 0}</p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>AI Cost by Feature</CardTitle>
          <CardDescription>Aggregated from UsageLog entries.</CardDescription>
        </CardHeader>
        <CardContent>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-4">Feature</th>
                <th className="py-2 pr-4">Requests</th>
                <th className="py-2 pr-4">Credits</th>
                <th className="py-2">Est. Cost (USD)</th>
              </tr>
            </thead>
            <tbody>
              {(stats?.usageByFeature ?? []).map((row) => (
                <tr key={row.feature} className="border-b border-slate-800/60">
                  <td className="py-2 pr-4 uppercase font-medium">{row.feature}</td>
                  <td className="py-2 pr-4">{row.count}</td>
                  <td className="py-2 pr-4">{row.creditsUsed}</td>
                  <td className="py-2">${row.estimatedCostUsd}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>Grant bonus credits or toggle account status.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {(usersQuery.data ?? []).map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 p-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {u.name} <span className="text-xs text-slate-400">({u.email})</span>
                </p>
                <p className="text-xs text-slate-400">
                  Plan: {u.plan} · Credits: {u.creditBalance}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={u.isActive ? "success" : "destructive"}>
                  {u.isActive ? "active" : "disabled"}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateMutation.mutate({
                      id: u.id,
                      body: { grantCredits: 100, reason: "admin:bonus" },
                    })
                  }
                >
                  +100 Credits
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    updateMutation.mutate({ id: u.id, body: { isActive: !u.isActive } })
                  }
                >
                  {u.isActive ? "Disable" : "Enable"}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Audit Logs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-xs text-slate-400">
          {(auditQuery.data ?? []).map((log) => (
            <div key={log._id} className="flex justify-between border-b border-slate-800/50 py-1">
              <span className="font-mono text-slate-200">{log.action}</span>
              <span>{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
