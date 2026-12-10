import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AuthUser } from "@/types/auth";

export function useAuth() {
  const queryClient = useQueryClient();

  const meQuery = useQuery<AuthUser | null>({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      try {
        const res = await api.get<{ user: AuthUser }>("/auth/me");
        return res.data.user;
      } catch {
        return null;
      }
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const res = await api.post<{ user: AuthUser }>("/auth/login", input);
      return res.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["auth", "me"], user);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (input: { email: string; password: string; name: string }) => {
      const res = await api.post<{ user: AuthUser }>("/auth/register", input);
      return res.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["auth", "me"], user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.clear();
    },
  });

  return {
    user: meQuery.data ?? null,
    isLoading: meQuery.isLoading,
    login: loginMutation,
    register: registerMutation,
    logout: logoutMutation,
  };
}
