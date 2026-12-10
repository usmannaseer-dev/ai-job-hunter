import { env } from "../config/env.js";
import { PRICING_PLANS, type PlanId, type PricingPlan } from "../config/pricing.js";
import { Subscription, type ISubscription } from "../models/Subscription.js";
import { User } from "../models/User.js";
import { verifyHmacSha256 } from "../utils/crypto.js";
import { HttpError } from "../utils/HttpError.js";
import { grantCredits } from "./credit.service.js";

export function getPlans(): PricingPlan[] {
  return Object.values(PRICING_PLANS);
}

export async function getUserSubscription(userId: string): Promise<ISubscription | null> {
  return Subscription.findOne({ userId });
}

export async function createCheckoutSession(input: {
  userId: string;
  plan: PlanId;
}): Promise<{ checkoutUrl: string; sessionId: string; plan: PricingPlan }> {
  const planConfig = PRICING_PLANS[input.plan];
  if (!planConfig || input.plan === "free") {
    throw new HttpError(400, "Select a paid plan (starter or pro) to upgrade");
  }

  const sessionId = `chk_${input.userId}_${input.plan}_${Date.now()}`;
  const checkoutUrl = env.PADDLE_API_KEY
    ? `https://checkout.paddle.com/pay/${sessionId}`
    : `${env.CLIENT_URL}/billing?checkout_session=${sessionId}&plan=${input.plan}`;

  return { checkoutUrl, sessionId, plan: planConfig };
}

export interface WebhookPayload {
  eventId: string;
  eventType: "subscription.activated" | "subscription.renewed" | "subscription.canceled";
  userId: string;
  plan: PlanId;
  externalId?: string;
}

export async function handleBillingWebhook(input: {
  rawBody: string;
  signature?: string;
  payload: WebhookPayload;
}): Promise<{ processed: boolean; subscription: ISubscription | null }> {
  if (env.PADDLE_WEBHOOK_SECRET) {
    if (
      !input.signature ||
      !verifyHmacSha256(input.rawBody, input.signature, env.PADDLE_WEBHOOK_SECRET)
    ) {
      throw new HttpError(401, "Invalid webhook signature");
    }
  }

  const { eventId, eventType, userId, plan, externalId } = input.payload;
  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(404, "User not found for billing webhook");
  }

  if (eventType === "subscription.canceled") {
    const sub = await Subscription.findOneAndUpdate(
      { userId },
      { status: "canceled", plan: "free" },
      { new: true }
    );
    await User.updateOne({ _id: userId }, { plan: "free" });
    return { processed: true, subscription: sub };
  }

  const planConfig = PRICING_PLANS[plan];
  const now = new Date();
  const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const sub = await Subscription.findOneAndUpdate(
    { userId },
    {
      userId,
      plan,
      status: "active",
      provider: env.PADDLE_API_KEY ? "paddle" : "local",
      externalId: externalId ?? eventId,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    },
    { upsert: true, new: true }
  );

  await User.updateOne({ _id: userId }, { plan });

  await grantCredits({
    userId,
    amount: planConfig.monthlyCredits,
    reason: `subscription:${plan}:${eventType}`,
    referenceId: eventId,
    idempotencyKey: `webhook:${eventId}`,
  });

  return { processed: true, subscription: sub };
}
