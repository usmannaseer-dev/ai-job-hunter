import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { PlanId } from "../config/pricing.js";

export type SubscriptionStatus = "active" | "canceled" | "past_due";

export interface ISubscription extends Document {
  userId: Types.ObjectId;
  plan: PlanId;
  status: SubscriptionStatus;
  provider: "paddle" | "local";
  externalId?: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    plan: { type: String, enum: ["free", "starter", "pro"], required: true, default: "free" },
    status: {
      type: String,
      enum: ["active", "canceled", "past_due"],
      required: true,
      default: "active",
    },
    provider: { type: String, enum: ["paddle", "local"], required: true, default: "local" },
    externalId: { type: String },
    currentPeriodStart: { type: Date, required: true, default: () => new Date() },
    currentPeriodEnd: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

export const Subscription = mongoose.model<ISubscription>("Subscription", subscriptionSchema);
