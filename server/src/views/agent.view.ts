import type { IAgentTask } from "../models/AgentTask.js";

export function toAgentTaskView(task: IAgentTask) {
  return {
    id: String(task._id),
    userId: String(task.userId),
    goal: task.goal,
    targetUrl: task.targetUrl,
    status: task.status,
    steps: task.steps,
    pendingAction: task.pendingAction ?? null,
    result: task.result,
    costCredits: task.costCredits,
    error: task.error,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}
