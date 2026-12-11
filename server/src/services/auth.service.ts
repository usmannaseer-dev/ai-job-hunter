import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, type IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

export interface JwtPayload {
  sub: string;
}

export function signToken(user: IUser): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign({ sub: String(user._id) }, env.JWT_SECRET, options);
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
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await User.create({ email, passwordHash, name: input.name });
  return { user, token: signToken(user) };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: IUser; token: string }> {
  const user = await User.findOne({ email: input.email.toLowerCase() });
  if (!user) throw new HttpError(401, "Invalid email or password");
  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw new HttpError(401, "Invalid email or password");
  return { user, token: signToken(user) };
}

export async function getUserById(id: string): Promise<IUser> {
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "User not found");
  return user;
}
