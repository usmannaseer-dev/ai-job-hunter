import { OPERATION_COSTS } from "../../config/pricing.js";
import { MediaJob, type IMediaJob, type MediaType } from "../../models/MediaJob.js";
import { UsageLog } from "../../models/UsageLog.js";
import { refundCredits } from "../../services/credit.service.js";
import type { GeneratedAsset } from "../../services/gemini/image.service.js";
import { uploadMediaAsset } from "../../services/storage.service.js";

export async function runMediaProcessor(
  jobId: string,
  expectedType: MediaType,
  generator: (prompt: string) => Promise<GeneratedAsset>
): Promise<IMediaJob> {
  const mediaJob = await MediaJob.findById(jobId);
  if (!mediaJob) {
    throw new Error(`MediaJob ${jobId} not found`);
  }
  if (mediaJob.type !== expectedType) {
    throw new Error(`Expected media type ${expectedType}, got ${mediaJob.type}`);
  }

  mediaJob.status = "processing";
  await mediaJob.save();

  try {
    const asset = await generator(mediaJob.prompt);
    const key = `media/${String(mediaJob.userId)}/${String(mediaJob._id)}.${asset.extension}`;
    const outputUrl = await uploadMediaAsset({
      key,
      content: asset.buffer,
      contentType: asset.contentType,
    });

    mediaJob.status = "completed";
    mediaJob.outputUrl = outputUrl;
    mediaJob.modelName = asset.model;
    await mediaJob.save();

    await UsageLog.create({
      userId: mediaJob.userId,
      feature: expectedType,
      modelName: asset.model,
      inputTokens: 0,
      outputTokens: 0,
      creditsUsed: mediaJob.costCredits,
      estimatedCostUsd: OPERATION_COSTS[expectedType].estimatedCostUsd,
      metadata: { mediaJobId: String(mediaJob._id) },
    });

    return mediaJob;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Media generation failed";
    mediaJob.status = "failed";
    mediaJob.error = errorMessage;
    await mediaJob.save();

    await refundCredits({
      userId: String(mediaJob.userId),
      amount: mediaJob.costCredits,
      reason: `media_failed:${expectedType}`,
      referenceId: String(mediaJob._id),
      idempotencyKey: `refund:media:${String(mediaJob._id)}`,
    });

    return mediaJob;
  }
}
