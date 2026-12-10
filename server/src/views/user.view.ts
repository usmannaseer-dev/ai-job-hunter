import type { IUser } from "../models/User.js";

export interface UserView {
  id: string;
  email: string;
  name: string;
  role: IUser["role"];
  plan: IUser["plan"];
  isActive: boolean;
  createdAt: Date;
}

export function toUserView(user: IUser): UserView {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
