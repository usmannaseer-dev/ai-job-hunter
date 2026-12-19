import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { CSRF_COOKIE_NAME, issueCsrfToken } from "../middlewares/csrf.js";
import { ensureDemoWorkspace } from "../scripts/seedDemo.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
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

export const getCsrfToken = asyncHandler(async (_req: Request, res: Response) => {
  const csrfToken = issueCsrfToken(res);
  res.json({ csrfToken });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await registerUser(req.body, extractAuditContext(req));
  res.cookie("token", token, cookieOptions());
  issueCsrfToken(res);
  res.status(201).json({ user: toUserView(user) });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await loginUser(req.body, extractAuditContext(req));
  res.cookie("token", token, cookieOptions());
  issueCsrfToken(res);
  res.json({ user: toUserView(user) });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await recordAuditEvent({
      userId: String(req.user._id),
      action: "auth.logout",
      context: extractAuditContext(req),
    });
  }
  res.clearCookie("token", { path: "/" });
  res.clearCookie(CSRF_COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  if (!req.cookies?.[CSRF_COOKIE_NAME]) {
    issueCsrfToken(res);
  }
  res.json({ user: toUserView(req.user) });
});

export const demoLogin = asyncHandler(async (req: Request, res: Response) => {
  const user = await ensureDemoWorkspace();
  const token = signToken(user);
  res.cookie("token", token, cookieOptions());
  issueCsrfToken(res);
  await recordAuditEvent({
    userId: String(user._id),
    action: "auth.demo",
    context: extractAuditContext(req),
  });
  res.json({ user: toUserView(user) });
});
