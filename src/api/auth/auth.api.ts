import { apiRequest } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { setTokens } from "@/lib/auth/token-storage";
import type { TokenResponse } from "@/types/auth.types";
import type { User } from "@/types/users.types";

export const authApi = {
  async login(email: string, password: string): Promise<void> {
    const tokens = await apiRequest<TokenResponse>(endpoints.auth.login, {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    setTokens(tokens.access_token, tokens.refresh_token);
  },

  async me(): Promise<User> {
    return apiRequest<User>(endpoints.auth.me);
  }
};
