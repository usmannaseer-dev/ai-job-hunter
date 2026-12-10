import mongoose, { Schema, type Document, type Types } from "mongoose";

export type AgentTaskStatus =
  | "queued"
  | "running"
  | "awaiting_approval"
  | "approved"
  | "rejected"
  | "completed"
  | "failed";

export interface AgentStep {
  action: string;
  description: string;
  requiresApproval: boolean;
  approved?: boolean;
  screenshotUrl?: string;
  createdAt: Date;
}

export interface PendingAgentAction {
  action: string;
  selector?: string;
  value?: string;
  description: string;
}

export interface IAgentTask extends Document {
  userId: Types.ObjectId;
  goal: string;
  targetUrl: string;
  status: AgentTaskStatus;
  steps: AgentStep[];
  pendingAction?: PendingAgentAction;
  result?: string;
  costCredits: number;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const agentStepSchema = new Schema<AgentStep>(
  {
    action: { type: String, required: true },
    description: { type: String, required: true },
    requiresApproval: { type: Boolean, default: false },
    approved: { type: Boolean },
    screenshotUrl: { type: String },
    createdAt: { type: Date, default: () => new Date() },
  },
  { _id: false }
);

const pendingActionSchema = new Schema<PendingAgentAction>(
  {
    action: { type: String, required: true },
    selector: { type: String },
    value: { type: String },
    description: { type: String, required: true },
  },
  { _id: false }
);

const agentTaskSchema = new Schema<IAgentTask>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    goal: { type: String, required: true, trim: true },
    targetUrl: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["queued", "running", "awaiting_approval", "approved", "rejected", "completed", "failed"],
      default: "queued",
      required: true,
    },
    steps: { type: [agentStepSchema], default: [] },
    pendingAction: { type: pendingActionSchema },
    result: { type: String },
    costCredits: { type: Number, required: true, min: 0 },
    error: { type: String },
  },
  { timestamps: true }
);

agentTaskSchema.index({ userId: 1, createdAt: -1 });

export const AgentTask = mongoose.model<IAgentTask>("AgentTask", agentTaskSchema);
