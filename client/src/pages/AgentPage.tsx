import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";

interface AgentStep {
  action: string;
  description: string;
  requiresApproval: boolean;
  approved?: boolean;
  screenshotUrl?: string;
}

interface AgentTask {
  id: string;
  goal: string;
  targetUrl: string;
  status: string;
  steps: AgentStep[];
  pendingAction: { action: string; selector?: string; description: string } | null;
  result?: string;
  error?: string;
}

export function AgentPage() {
  const queryClient = useQueryClient();
  const [targetUrl, setTargetUrl] = useState("https://example.com");
  const [goal, setGoal] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ["agent", "tasks"],
    queryFn: async () => (await api.get<{ tasks: AgentTask[] }>("/agent/tasks")).data.tasks,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ task: AgentTask }>("/agent/tasks", { targetUrl, goal })).data.task,
    onSuccess: () => {
      setGoal("");
      setErr(null);
      queryClient.invalidateQueries({ queryKey: ["agent", "tasks"] });
      queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    },
    onError: (e: unknown) => setErr(e instanceof Error ? e.message : "Failed to launch agent"),
  });

  const decisionMutation = useMutation({
    mutationFn: async (input: { id: string; decision: "approve" | "reject" }) =>
      (await api.post<{ task: AgentTask }>(`/agent/tasks/${input.id}/${input.decision}`)).data.task,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agent", "tasks"] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || !targetUrl.trim()) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Browser Agent</h1>
        <p className="text-sm text-slate-400">
          Run sandboxed browser tasks with human-in-the-loop approval for sensitive actions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Launch Browser Task (25 credits)</CardTitle>
          <CardDescription>Describe the goal and target URL.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="targetUrl">Target URL</Label>
              <Input
                id="targetUrl"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="goal">Goal</Label>
              <Textarea
                id="goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Navigate to pricing page and summarize tiers..."
              />
            </div>
            {err && <p className="text-xs text-rose-400">{err}</p>}
            <Button type="submit" disabled={createMutation.isPending || goal.trim().length < 5}>
              <Bot className="h-4 w-4" />
              {createMutation.isPending ? "Starting..." : "Start Agent Task"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {(tasksQuery.data ?? []).map((task) => (
          <Card key={task.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{task.goal}</CardTitle>
                  <CardDescription>{task.targetUrl}</CardDescription>
                </div>
                <Badge
                  variant={
                    task.status === "completed"
                      ? "success"
                      : task.status === "awaiting_approval"
                        ? "warning"
                        : task.status === "rejected" || task.status === "failed"
                          ? "destructive"
                          : "secondary"
                  }
                >
                  {task.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {task.status === "awaiting_approval" && task.pendingAction && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-2 text-sm text-amber-200">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>Approval required: {task.pendingAction.description}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => decisionMutation.mutate({ id: task.id, decision: "approve" })}
                      disabled={decisionMutation.isPending}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => decisionMutation.mutate({ id: task.id, decision: "reject" })}
                      disabled={decisionMutation.isPending}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              )}

              {task.steps.length > 0 && (
                <ol className="space-y-1.5 text-xs text-slate-300">
                  {task.steps.map((s, idx) => (
                    <li key={idx} className="rounded bg-slate-800/60 px-3 py-1.5">
                      <span className="font-semibold uppercase text-indigo-300">{s.action}:</span>{" "}
                      {s.description}
                    </li>
                  ))}
                </ol>
              )}

              {task.result && <p className="text-sm text-emerald-300">Result: {task.result}</p>}
              {task.error && <p className="text-sm text-rose-400">Error: {task.error}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
