"use client";

import { ArrowLeft, Shield, ShieldAlert, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AiProvidersPanel } from "@/components/admin/AiProvidersPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import type { UserProfile } from "@/types";

interface AdminOverview {
  stats: {
    totalUsers: number;
    adminUsers: number;
    totalJobs: number;
    totalApplications: number;
    hostAiMode: string;
    dailyAiLimit: number;
  };
  recentAuditLogs: Array<{
    id: string;
    userId: string | null;
    action: string;
    ip: string;
    createdAt: string;
  }>;
}

export default function AdminPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    try {
      setError(null);
      const [ov, usr] = await Promise.all([
        apiFetch<AdminOverview>("/admin/overview"),
        apiFetch<{ users: UserProfile[] }>("/admin/users?limit=25"),
      ]);
      setOverview(ov);
      setUsers(usr.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin console");
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (user?.role === "admin") {
      void loadAdminData();
    }
  }, [user, loadAdminData]);

  const toggleRole = async (target: UserProfile) => {
    const nextRole = target.role === "admin" ? "user" : "admin";
    setUpdatingId(target.id);
    setError(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>(`/admin/users/${target.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole }),
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role");
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf9] text-slate-500">
        Loading admin console...
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf9] p-6">
        <Card className="max-w-md border-rose-200 bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-rose-700">
              <ShieldAlert className="h-5 w-5" />
              Admin Access Required
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>Your account does not have administrator privileges to view this page.</p>
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafaf9] p-6 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Console</h1>
              <p className="text-sm text-slate-500">
                RBAC management, platform health, and security audit trail
              </p>
            </div>
          </div>
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {overview && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Total Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{overview.stats.totalUsers}</p>
                <p className="text-xs text-slate-500">{overview.stats.adminUsers} admin(s)</p>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Indexed Jobs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">{overview.stats.totalJobs}</p>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Tracked Applications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-slate-900">
                  {overview.stats.totalApplications}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Host AI Mode
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2">
                <Badge variant="secondary">{overview.stats.hostAiMode}</Badge>
                <span className="text-xs text-slate-500">
                  Limit: {overview.stats.dailyAiLimit}/day
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        <AiProvidersPanel />

        <Card className="bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-indigo-600" />
              Users &amp; Roles
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">BYOK</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === user.id;
                  return (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                          {u.role ?? "user"}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">
                        {u.hasCustomApiKey ? "Custom key" : "None"}
                      </td>
                      <td className="py-2.5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isSelf || updatingId === u.id}
                          onClick={() => void toggleRole(u)}
                        >
                          {u.role === "admin" ? "Demote to user" : "Promote to admin"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {overview && (
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="text-base">Recent Security Audit Events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {overview.recentAuditLogs.length === 0 ? (
                <p className="text-slate-500">No audit events recorded yet.</p>
              ) : (
                overview.recentAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    <span className="font-mono font-medium text-slate-800">{log.action}</span>
                    <span className="text-slate-500">
                      {log.ip} · {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
