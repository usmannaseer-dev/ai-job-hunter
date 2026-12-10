import { CreditLedger, type ICreditLedger } from "../models/CreditLedger.js";
import { HttpError } from "../utils/HttpError.js";

export async function getBalance(userId: string): Promise<number> {
  const latest = await CreditLedger.findOne({ userId }).sort({ createdAt: -1, _id: -1 }).lean();
  return latest ? latest.balanceAfter : 0;
}

export async function getLedger(userId: string, limit = 50): Promise<ICreditLedger[]> {
  return CreditLedger.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(limit);
}

export async function grantCredits(input: {
  userId: string;
  amount: number;
  reason: string;
  referenceId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}): Promise<ICreditLedger> {
  if (input.amount <= 0) {
    throw new HttpError(400, "Grant amount must be positive");
  }

  if (input.idempotencyKey) {
    const existing = await CreditLedger.findOne({ idempotencyKey: input.idempotencyKey });
    if (existing) {
      return existing;
    }
  }

  const currentBalance = await getBalance(input.userId);
  const balanceAfter = currentBalance + input.amount;

  return CreditLedger.create({
    userId: input.userId,
    delta: input.amount,
    balanceAfter,
    reason: input.reason,
    referenceId: input.referenceId,
    idempotencyKey: input.idempotencyKey,
    metadata: input.metadata,
  });
}

export async function consumeCredits(input: {
  userId: string;
  amount: number;
  reason: string;
  referenceId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}): Promise<ICreditLedger> {
  if (input.amount <= 0) {
    throw new HttpError(400, "Consume amount must be positive");
  }

  if (input.idempotencyKey) {
    const existing = await CreditLedger.findOne({ idempotencyKey: input.idempotencyKey });
    if (existing) {
      return existing;
    }
  }

  const currentBalance = await getBalance(input.userId);
  if (currentBalance < input.amount) {
    throw new HttpError(
      402,
      `Insufficient credits. Required ${input.amount}, available ${currentBalance}.`
    );
  }

  const balanceAfter = currentBalance - input.amount;

  return CreditLedger.create({
    userId: input.userId,
    delta: -input.amount,
    balanceAfter,
    reason: input.reason,
    referenceId: input.referenceId,
    idempotencyKey: input.idempotencyKey,
    metadata: input.metadata,
  });
}

export async function refundCredits(input: {
  userId: string;
  amount: number;
  reason: string;
  referenceId?: string;
  idempotencyKey?: string;
}): Promise<ICreditLedger> {
  return grantCredits({
    userId: input.userId,
    amount: input.amount,
    reason: `refund:${input.reason}`,
    referenceId: input.referenceId,
    idempotencyKey: input.idempotencyKey,
  });
}
