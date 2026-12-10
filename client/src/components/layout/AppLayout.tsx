import {
  Bot,
  CreditCard,
  Film,
  LogOut,
  Megaphone,
  MessageSquare,
  Shield,
  Sparkles,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/chat", label: "AI Chat", icon: MessageSquare },
  { to: "/agent", label: "Browser Agent", icon: Bot },
  { to: "/media", label: "Media Studio", icon: Film },
  { to: "/ads", label: "Google Ads", icon: Megaphone },
  { to: "/billing", label: "Billing", icon: CreditCard },
];

export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="flex w-64 flex-col border-r border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-6 flex items-center gap-2 px-2">
          <Sparkles className="h-6 w-6 text-indigo-400" />
          <span className="text-lg font-bold tracking-tight">Gemini Platform</span>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}

          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                )
              }
            >
              <Shield className="h-4 w-4" />
              Admin Panel
            </NavLink>
          )}
        </nav>

        {user && (
          <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
            <div className="px-2">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium text-slate-200">{user.name}</p>
                <Badge variant="default" className="uppercase">
                  {user.plan}
                </Badge>
              </div>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-slate-400"
              onClick={() => logout.mutate()}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        )}
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
