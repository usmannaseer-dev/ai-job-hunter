import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { ensureDemoWorkspace } from "../scripts/seedDemo.js";
import { loginUser, registerUser, signToken } from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { toUserView } from "../views/user.view.js";

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await registerUser(req.body);
  res.cookie("token", token, cookieOptions());
  res.status(201).json({ user: toUserView(user) });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await loginUser(req.body);
  res.cookie("token", token, cookieOptions());
  res.json({ user: toUserView(user) });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie("token", { path: "/" });
  res.json({ ok: true });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  res.json({ user: toUserView(req.user) });
});

export const demoLogin = asyncHandler(async (_req: Request, res: Response) => {
  const user = await ensureDemoWorkspace();
  const token = signToken(user);
  res.cookie("token", token, cookieOptions());
  res.json({ user: toUserView(user) });
});
