import { getGeminiClient, getModelId } from "../../config/gemini.js";
import { OPERATION_COSTS } from "../../config/pricing.js";
import { AgentTask, type IAgentTask, type PendingAgentAction } from "../../models/AgentTask.js";
import { UsageLog } from "../../models/UsageLog.js";
import { HttpError } from "../../utils/HttpError.js";
import { uploadMediaAsset } from "../storage.service.js";
import { createPlaywrightDriver, type BrowserDriver } from "./playwright.driver.js";

export type { BrowserDriver };

export interface AgentPlannedAction {
  type: "navigate" | "click" | "type" | "complete";
  selector?: string;
  value?: string;
  description: string;
  requiresApproval: boolean;
  result?: string;
}

export type AgentPlanner = (input: {
  model: string;
  goal: string;
  targetUrl: string;
  pageSummary: string;
  completedSteps: number;
}) => Promise<AgentPlannedAction>;

const defaultPlanner: AgentPlanner = async ({ model, goal, targetUrl, pageSummary }) => {
  const ai = getGeminiClient();
  const prompt = `Goal: ${goal}\nURL: ${targetUrl}\nPage: ${pageSummary}\nReturn JSON with {type, selector, value, description, requiresApproval, result}.`;
  const res = await ai.models.generateContent({ model, contents: prompt });
  return JSON.parse(res.text ?? "{}") as AgentPlannedAction;
};

let driverFactory: () => Promise<BrowserDriver> = createPlaywrightDriver;
let activePlanner: AgentPlanner = defaultPlanner;

export function setBrowserDriverFactory(factory: () => Promise<BrowserDriver>): void {
  driverFactory = factory;
}
export function resetBrowserDriverFactory(): void {
  driverFactory = createPlaywrightDriver;
}
export function setAgentPlanner(planner: AgentPlanner): void {
  activePlanner = planner;
}
export function resetAgentPlanner(): void {
  activePlanner = defaultPlanner;
}

async function runStep(driver: BrowserDriver, task: IAgentTask, action: PendingAgentAction, approved?: boolean) {
  if (action.action === "navigate") await driver.goto(action.value || task.targetUrl);
  else if (action.action === "click" && action.selector) await driver.click(action.selector);
  else if (action.action === "type" && action.selector) await driver.type(action.selector, action.value ?? "");

  const shot = await driver.screenshot();
  const screenshotUrl = await uploadMediaAsset({
    key: `agent/${String(task._id)}/step-${task.steps.length + 1}.png`,
    content: shot,
    contentType: "image/png",
  });
  task.steps.push({
    action: action.action,
    description: action.description,
    requiresApproval: Boolean(approved),
    approved,
    screenshotUrl,
    createdAt: new Date(),
  });
}

export async function runAgentTask(taskId: string, approvedPending = false): Promise<IAgentTask> {
  const task = await AgentTask.findById(taskId);
  if (!task) throw new HttpError(404, "Agent task not found");

  const model = getModelId("GEMINI_AGENT_MODEL");
  const driver = await driverFactory();

  try {
    task.status = "running";
    await task.save();
    await driver.goto(task.targetUrl);

    if (approvedPending && task.pendingAction) {
      await runStep(driver, task, task.pendingAction, true);
      task.pendingAction = undefined;
      await task.save();
    }

    for (let i = 0; i < 10; i++) {
      const pageSummary = await driver.getSummary();
      const planned = await activePlanner({
        model,
        goal: task.goal,
        targetUrl: task.targetUrl,
        pageSummary,
        completedSteps: task.steps.length,
      });

      if (planned.type === "complete") {
        task.status = "completed";
        task.result = planned.result || planned.description;
        await task.save();
        await UsageLog.create({
          userId: task.userId,
          feature: "agent",
          modelName: model,
          creditsUsed: task.costCredits,
          estimatedCostUsd: OPERATION_COSTS.agent.estimatedCostUsd,
          metadata: { taskId: String(task._id) },
        });
        return task;
      }

      if (planned.requiresApproval) {
        task.status = "awaiting_approval";
        task.pendingAction = {
          action: planned.type,
          selector: planned.selector,
          value: planned.value,
          description: planned.description,
        };
        await task.save();
        return task;
      }

      await runStep(driver, task, {
        action: planned.type,
        selector: planned.selector,
        value: planned.value,
        description: planned.description,
      });
      await task.save();
    }

    task.status = "completed";
    task.result = "Reached maximum step limit";
    await task.save();
    return task;
  } catch (err) {
    task.status = "failed";
    task.error = err instanceof Error ? err.message : "Agent execution error";
    await task.save();
    return task;
  } finally {
    await driver.close();
  }
}
