import type { Request, Response } from "express";
import { PRICING_PLANS, type PlanId } from "../config/pricing.js";
import { AuditLog } from "../models/AuditLog.js";
import { Subscription } from "../models/Subscription.js";
import { UsageLog } from "../models/UsageLog.js";
import { User } from "../models/User.js";
import { getBalance, grantCredits } from "../services/credit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toUserView } from "../views/user.view.js";

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const [totalUsers, activeSubs, usageSummary] = await Promise.all([
    User.countDocuments({}),
    Subscription.find({ status: "active" }).lean(),
    UsageLog.aggregate<{
      _id: string;
      count: number;
      creditsUsed: number;
      estimatedCostUsd: number;
    }>([
      {
        $group: {
          _id: "$feature",
          count: { $sum: 1 },
          creditsUsed: { $sum: "$creditsUsed" },
          estimatedCostUsd: { $sum: "$estimatedCostUsd" },
        },
      },
      { $sort: { estimatedCostUsd: -1 } },
    ]),
  ]);

  const subscriptionsByPlan: Record<PlanId, number> = { free: 0, starter: 0, pro: 0 };
  let mrrUsd = 0;

  for (const sub of activeSubs) {
    const plan = sub.plan as PlanId;
    subscriptionsByPlan[plan] = (subscriptionsByPlan[plan] ?? 0) + 1;
    mrrUsd += PRICING_PLANS[plan]?.priceMonthlyUsd ?? 0;
  }

  const totalAiCostUsd = usageSummary.reduce((sum, item) => sum + item.estimatedCostUsd, 0);
  const totalCreditsUsed = usageSummary.reduce((sum, item) => sum + item.creditsUsed, 0);

  res.json({
    totalUsers,
    subscriptionsByPlan,
    mrrUsd: Number(mrrUsd.toFixed(2)),
    totalAiCostUsd: Number(totalAiCostUsd.toFixed(4)),
    grossMarginUsd: Number((mrrUsd - totalAiCostUsd).toFixed(4)),
    totalCreditsUsed,
    usageByFeature: usageSummary.map((item) => ({
      feature: item._id,
      count: item.count,
      creditsUsed: item.creditsUsed,
      estimatedCostUsd: Number(item.estimatedCostUsd.toFixed(4)),
    })),
  });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)));
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments({}),
  ]);

  const usersWithBalance = await Promise.all(
    users.map(async (u) => ({
      ...toUserView(u),
      creditBalance: await getBalance(String(u._id)),
    }))
  );

  res.json({ users: usersWithBalance, total, page, limit });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const targetId = getParamString(req);
  const target = await User.findById(targetId);
  if (!target) throw new HttpError(404, "User not found");

  if (req.body.role !== undefined) target.role = req.body.role;
  if (req.body.isActive !== undefined) target.isActive = req.body.isActive;
  await target.save();

  if (typeof req.body.grantCredits === "number" && req.body.grantCredits > 0) {
    await grantCredits({
      userId: targetId,
      amount: req.body.grantCredits,
      reason: req.body.reason || "admin:adjustment",
      referenceId: String(req.user._id),
    });
  }

  await AuditLog.create({
    actorId: req.user._id,
    targetUserId: target._id,
    action: "admin.user.update",
    details: req.body,
  });

  const creditBalance = await getBalance(targetId);
  res.json({ user: { ...toUserView(target), creditBalance } });
});

export const getAuditLogs = asyncHandler(async (_req: Request, res: Response) => {
  const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ logs });
});
