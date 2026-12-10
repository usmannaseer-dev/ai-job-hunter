import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { PRICING_PLANS } from "../config/pricing.js";
import { User, type IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { grantCredits } from "./credit.service.js";

export interface JwtPayload {
  sub: string;
  role: IUser["role"];
}

export function signToken(user: IUser): string {
  const payload: JwtPayload = { sub: String(user._id), role: user.role };
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded || typeof decoded.sub !== "string") {
      throw new HttpError(401, "Invalid token");
    }
    return decoded;
  } catch {
    throw new HttpError(401, "Invalid or expired authentication token");
  }
}

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
}): Promise<{ user: IUser; token: string }> {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({
    email: input.email.toLowerCase(),
    passwordHash,
    name: input.name,
    role: "user",
    plan: "free",
    isActive: true,
  });

  await grantCredits({
    userId: String(user._id),
    amount: PRICING_PLANS.free.monthlyCredits,
    reason: "signup:free_plan",
    idempotencyKey: `signup:${String(user._id)}`,
  });

  const token = signToken(user);
  return { user, token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: IUser; token: string }> {
  const user = await User.findOne({ email: input.email.toLowerCase() });
  if (!user) {
    throw new HttpError(401, "Invalid email or password");
  }
  if (!user.isActive) {
    throw new HttpError(403, "Account is deactivated");
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new HttpError(401, "Invalid email or password");
  }

  const token = signToken(user);
  return { user, token };
}

export async function getUserById(userId: string): Promise<IUser> {
  const user = await User.findById(userId);
  if (!user) {
    throw new HttpError(404, "User not found");
  }
  if (!user.isActive) {
    throw new HttpError(403, "Account is deactivated");
  }
  return user;
}
