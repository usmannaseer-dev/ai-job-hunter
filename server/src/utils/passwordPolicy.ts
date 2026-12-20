import { z } from "zod";

const BLOCKED_PASSWORDS = new Set([
  "1234567890",
  "1234567890!",
  "qwertyuiop",
  "qwerty1234!",
  "password12",
  "password123",
  "admin12345!",
  "letmein123!",
  "welcome123!",
]);

export const strongPasswordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters long")
  .max(128, "Password must be at most 128 characters long")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character (e.g. !@#$%)")
  .refine(
    (val) => !BLOCKED_PASSWORDS.has(val.toLowerCase()),
    "This password is too common. Please choose a stronger, unique password"
  );
