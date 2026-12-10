import type { IAgentTask } from "../../models/AgentTask.js";
import { runAgentTask } from "../../services/gemini/agent.service.js";

export async function processAgentJob(
  taskId: string,
  approvedPending = false
): Promise<IAgentTask> {
  return runAgentTask(taskId, approvedPending);
}
