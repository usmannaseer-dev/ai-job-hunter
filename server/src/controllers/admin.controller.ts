import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { Application } from "../models/Application.js";
import { AuditLog } from "../models/AuditLog.js";
import { Job } from "../models/Job.js";
import { ScanRun } from "../models/ScanRun.js";
import { User, type UserRole } from "../models/User.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toUserView } from "../views/user.view.js";

export const getAdminOverview = asyncHandler(async (_req: Request, res: Response) => {
  const [totalUsers, adminUsers, totalJobs, totalApplications, recentScans, recentAuditLogs] =
    await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "admin" }),
      Job.countDocuments({}),
      Application.countDocuments({}),
      ScanRun.find({}).sort({ startedAt: -1 }).limit(10).lean(),
      AuditLog.find({}).sort({ createdAt: -1 }).limit(25).lean(),
    ]);

  res.json({
    stats: {
      totalUsers,
      adminUsers,
      totalJobs,
      totalApplications,
      hostAiMode: env.HOST_AI_MODE,
      dailyAiLimit: env.DAILY_AI_LIMIT,
    },
    recentScans: recentScans.map((s) => ({
      id: String(s._id),
      trigger: s.trigger,
      status: s.status,
      fetchedCount: s.fetchedCount,
      insertedCount: s.insertedCount,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
    })),
    recentAuditLogs: recentAuditLogs.map((l) => ({
      id: String(l._id),
      userId: l.userId ? String(l.userId) : null,
      action: l.action,
      ip: l.ip,
      createdAt: l.createdAt,
    })),
  });
});

export const listAdminUsers = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));

  const [users, total] = await Promise.all([
    User.find({})
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments({}),
  ]);

  res.json({
    users: users.map(toUserView),
    total,
    page,
    limit,
  });
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const targetId = getParamString(req);
  const nextRole = req.body.role as UserRole;

  if (String(req.user._id) === targetId && nextRole !== "admin") {
    throw new HttpError(400, "Cannot remove your own admin role");
  }

  const target = await User.findById(targetId);
  if (!target) throw new HttpError(404, "User not found");

  const previousRole = target.role;
  target.role = nextRole;
  await target.save();

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "admin.role.updated",
    context: extractAuditContext(req),
    metadata: { targetUserId: targetId, previousRole, nextRole },
  });

  res.json({ user: toUserView(target) });
});
