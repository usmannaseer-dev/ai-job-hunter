import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { AiProviderId } from "../services/ai/types.js";

export interface IAiProviderConfig extends Document {
  providerId: AiProviderId;
  category: "llm" | "embedding";
  enabled: boolean;
  priority: number;
  modelOverride?: string;
  accountId?: string;
  encryptedApiKey?: string;
  keyMask?: string;
  lastTestedAt?: Date;
  lastTestStatus?: "ok" | "error";
  lastTestMessage?: string;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const aiProviderConfigSchema = new Schema<IAiProviderConfig>(
  {
    providerId: {
      type: String,
      required: true,
      unique: true,
      enum: ["gemini", "groq", "openrouter", "cloudflare", "huggingface", "local-rule", "openai", "anthropic"],
    },
    category: { type: String, enum: ["llm", "embedding"], default: "llm" },
    enabled: { type: Boolean, default: false },
    priority: { type: Number, default: 50, min: 1, max: 100 },
    modelOverride: { type: String, maxlength: 120 },
    accountId: { type: String, maxlength: 120 },
    encryptedApiKey: { type: String },
    keyMask: { type: String, maxlength: 32 },
    lastTestedAt: { type: Date },
    lastTestStatus: { type: String, enum: ["ok", "error"] },
    lastTestMessage: { type: String, maxlength: 240 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export const AiProviderConfig = mongoose.model<IAiProviderConfig>(
  "AiProviderConfig",
  aiProviderConfigSchema
);
