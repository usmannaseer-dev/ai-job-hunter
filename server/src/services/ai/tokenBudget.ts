import type { AiTaskType, AiTextRequest } from "./types.js";

export type ModelTier = "fast" | "strong";

export function selectModelTier(task?: AiTaskType): ModelTier {
  if (task === "classify" || task === "extract" || task === "score") {
    return "fast";
  }
  return "strong";
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Trims history (oldest first) and prompt text if needed so input tokens plus
 * reserved output tokens fit safely within the provider's maxInputTokens limit.
 */
export function fitToTokenBudget(
  req: AiTextRequest,
  maxInputTokens: number,
  reserveOutputTokens = 1024
): { req: AiTextRequest; estimatedInputTokens: number; wasTrimmed: boolean } {
  const budget = Math.max(512, maxInputTokens - reserveOutputTokens);
  const systemTokens = estimateTokens(req.system ?? "");
  let prompt = req.prompt;
  const history = [...(req.history ?? [])];
  let wasTrimmed = false;

  const totalTokens = () =>
    systemTokens +
    estimateTokens(prompt) +
    history.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0);

  while (history.length > 0 && totalTokens() > budget) {
    history.shift();
    wasTrimmed = true;
  }

  if (totalTokens() > budget) {
    const remainingTokens = Math.max(128, budget - systemTokens);
    const maxChars = remainingTokens * 4;
    prompt = `${prompt.slice(0, maxChars)}\n[trimmed to fit model context]`;
    wasTrimmed = true;
  }

  return {
    req: { ...req, prompt, history },
    estimatedInputTokens: totalTokens(),
    wasTrimmed,
  };
}
