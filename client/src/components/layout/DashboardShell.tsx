"use client";

import {
  BarChart3,
  Briefcase,
  Dna,
  FileStack,
  Kanban,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Radar,
  Settings,
  Shield,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { CvConsentBanner } from "@/components/privacy/CvConsentBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/career-dna", label: "Career DNA", icon: Dna },
  { href: "/dashboard/jobs", label: "Job Feed", icon: Briefcase },
  { href: "/dashboard/resumes", label: "Resume Manager", icon: FileStack },
  { href: "/dashboard/tracker", label: "Tracker", icon: Kanban },
  { href: "/dashboard/insights", label: "Market Insights", icon: BarChart3 },
  { href: "/dashboard/ai-studio", label: "AI Career Studio", icon: Sparkles },
  { href: "/dashboard/chat", label: "Career Coach AI", icon: MessageSquare },
  { href: "/dashboard/settings", label: "Profile & Resume", icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, setUser, isLoading, logout, logoutAll } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf9] text-slate-500">
        Loading AI Job Hunter...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-[#fafaf9] text-slate-900">
      <aside className="flex w-64 flex-col border-r border-slate-200 bg-white p-4">
        <Link href="/dashboard" className="mb-4 flex items-center gap-2.5 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Radar className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">AI Job Hunter</span>
        </Link>

        <CommandPalette />

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          {user.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                pathname === "/admin"
                  ? "border border-indigo-200 bg-indigo-50 text-indigo-700 font-semibold"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Shield className="h-4 w-4" />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
          <div className="px-2">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.headline}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-slate-600"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-xs text-slate-500 hover:text-rose-600"
            onClick={async () => {
              await logoutAll();
              router.push("/login");
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out all devices
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        <CvConsentBanner user={user} onUpdated={setUser} />
        {children}
      </main>
    </div>
  );
}
