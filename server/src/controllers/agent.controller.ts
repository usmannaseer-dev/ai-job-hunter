import type { Request, Response } from "express";
import { getModelId } from "../config/gemini.js";
import { OPERATION_COSTS } from "../config/pricing.js";
import { enqueueJob } from "../jobs/queues.js";
import { AgentTask } from "../models/AgentTask.js";
import { consumeCredits } from "../services/credit.service.js";
import { runAgentTask } from "../services/gemini/agent.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toAgentTaskView } from "../views/agent.view.js";

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  getModelId("GEMINI_AGENT_MODEL");

  const userId = String(req.user._id);
  const costCredits = OPERATION_COSTS.agent.credits;

  const task = await AgentTask.create({
    userId,
    goal: req.body.goal,
    targetUrl: req.body.targetUrl,
    status: "queued",
    costCredits,
  });

  await consumeCredits({
    userId,
    amount: costCredits,
    reason: "usage:agent",
    referenceId: String(task._id),
    idempotencyKey: `agent:${String(task._id)}`,
  });

  await enqueueJob("browser-agent", { taskId: String(task._id), approvedPending: false });
  res.status(202).json({ task: toAgentTaskView(task) });
});

export const listTasks = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const tasks = await AgentTask.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ tasks: tasks.map(toAgentTaskView) });
});

export const getTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const task = await AgentTask.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!task) throw new HttpError(404, "Agent task not found");
  res.json({ task: toAgentTaskView(task) });
});

export const approveTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const task = await AgentTask.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!task) throw new HttpError(404, "Agent task not found");
  if (task.status !== "awaiting_approval") {
    throw new HttpError(400, "Task is not awaiting approval");
  }
  task.status = "approved";
  await task.save();

  const updated = await runAgentTask(String(task._id), true);
  res.json({ task: toAgentTaskView(updated) });
});

export const rejectTask = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const task = await AgentTask.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!task) throw new HttpError(404, "Agent task not found");
  if (task.status !== "awaiting_approval") {
    throw new HttpError(400, "Task is not awaiting approval");
  }
  if (task.pendingAction) {
    task.steps.push({
      action: task.pendingAction.action,
      description: task.pendingAction.description,
      requiresApproval: true,
      approved: false,
      createdAt: new Date(),
    });
    task.pendingAction = undefined;
  }
  task.status = "rejected";
  task.result = "Action rejected by user";
  await task.save();
  res.json({ task: toAgentTaskView(task) });
});
