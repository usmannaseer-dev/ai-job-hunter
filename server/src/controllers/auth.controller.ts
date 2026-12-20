import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";
import { CSRF_COOKIE_NAME, issueCsrfToken } from "../middlewares/csrf.js";
import { ensureDemoWorkspace } from "../scripts/seedDemo.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import {
  ACCESS_TOKEN_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  createRefreshSession,
  deleteUserAccount,
  loginUser,
  logoutAllDevices,
  registerUser,
  requestPasswordReset,
  resetPasswordWithCode,
  revokeRefreshToken,
  rotateRefreshToken,
  signToken,
} from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { toUserView } from "../views/user.view.js";

export const REFRESH_COOKIE_NAME = "refresh_token";

function accessCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: ACCESS_TOKEN_TTL_MS,
    path: "/",
  };
}

function refreshCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: REFRESH_TOKEN_TTL_MS,
    path: "/api/auth",
  };
}

function setSessionCookies(res: Response, accessToken: string, refreshToken: string): void {
  res.cookie("token", accessToken, accessCookieOptions());
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  issueCsrfToken(res);
}

function clearSessionCookies(res: Response): void {
  res.clearCookie("token", { path: "/" });
  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
  res.clearCookie(CSRF_COOKIE_NAME, { path: "/" });
}

export const getCsrfToken = asyncHandler(async (_req: Request, res: Response) => {
  const csrfToken = issueCsrfToken(res);
  res.json({ csrfToken });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token, refreshToken } = await registerUser(req.body, extractAuditContext(req));
  setSessionCookies(res, token, refreshToken);
  res.status(201).json({ user: toUserView(user) });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token, refreshToken } = await loginUser(req.body, extractAuditContext(req));
  setSessionCookies(res, token, refreshToken);
  res.json({ user: toUserView(user) });
});

export const refreshSession = asyncHandler(async (req: Request, res: Response) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (!rawRefresh) {
    clearSessionCookies(res);
    throw new HttpError(401, "Refresh token missing");
  }
  try {
    const { user, accessToken, refreshToken } = await rotateRefreshToken(
      rawRefresh,
      extractAuditContext(req)
    );
    setSessionCookies(res, accessToken, refreshToken);
    res.json({ user: toUserView(user) });
  } catch (err) {
    clearSessionCookies(res);
    throw err;
  }
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await revokeRefreshToken(rawRefresh);
  if (req.user) {
    await recordAuditEvent({
      userId: String(req.user._id),
      action: "auth.logout",
      context: extractAuditContext(req),
    });
  }
  clearSessionCookies(res);
  res.json({ ok: true });
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  await logoutAllDevices(String(req.user._id), extractAuditContext(req));
  clearSessionCookies(res);
  res.json({ ok: true });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  await deleteUserAccount(req.user, req.body.password as string, extractAuditContext(req));
  clearSessionCookies(res);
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
  const auditCtx = extractAuditContext(req);
  const token = signToken(user);
  const session = await createRefreshSession(user, auditCtx);
  setSessionCookies(res, token, session.rawToken);
  await recordAuditEvent({
    userId: String(user._id),
    action: "auth.demo",
    context: auditCtx,
  });
  res.json({ user: toUserView(user) });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await requestPasswordReset(req.body.email as string, extractAuditContext(req));
  res.json({
    ok: true,
    message:
      "If an account with that email exists, a 6-digit verification code has been sent. It expires in 15 minutes.",
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await resetPasswordWithCode(
    {
      email: req.body.email as string,
      code: req.body.code as string,
      newPassword: req.body.newPassword as string,
    },
    extractAuditContext(req)
  );
  clearSessionCookies(res);
  res.json({
    ok: true,
    message: "Password updated successfully. You can now sign in with your new password.",
  });
});
