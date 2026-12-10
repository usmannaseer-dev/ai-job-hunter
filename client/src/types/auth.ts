export type UserRole = "user" | "admin";
export type PlanId = "free" | "starter" | "pro";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  plan: PlanId;
  isActive: boolean;
  createdAt: string;
}
