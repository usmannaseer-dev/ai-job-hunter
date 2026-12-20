import mongoose, { Schema, type Document, type Types } from "mongoose";

export type AuditAction =
  | "auth.register"
  | "auth.login.success"
  | "auth.login.failed"
  | "auth.login.locked"
  | "auth.logout"
  | "auth.logout_all"
  | "auth.refresh"
  | "auth.refresh.reuse_detected"
  | "auth.demo"
  | "auth.account.deleted"
  | "auth.account.delete_failed"
  | "auth.password_reset.requested"
  | "auth.password_reset.requested_unknown"
  | "auth.password_reset.invalid_code"
  | "auth.password_reset.completed"
  | "profile.byok.updated"
  | "profile.byok.cleared"
  | "profile.cv.deleted"
  | "admin.role.updated"
  | "admin.ai_provider.updated"
  | "admin.ai_provider.tested"
  | "admin.ai_killswitch.updated"
  | "security.csrf.rejected"
  | "security.rbac.denied";

export interface IAuditLog extends Document {
  userId?: Types.ObjectId;
  action: AuditAction;
  ip: string;
  userAgent: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: Date;
}

const AUDIT_TTL_SECONDS = 90 * 24 * 60 * 60; // 90 days (Atlas M0 storage guard)

const auditLogSchema = new Schema<IAuditLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    action: { type: String, required: true, index: true },
    ip: { type: String, default: "unknown", maxlength: 100 },
    userAgent: { type: String, default: "unknown", maxlength: 300 },
    metadata: { type: Schema.Types.Mixed },
    createdAt: { type: Date, default: Date.now, index: { expireAfterSeconds: AUDIT_TTL_SECONDS } },
  },
  { timestamps: false }
);

auditLogSchema.index({ userId: 1, createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
