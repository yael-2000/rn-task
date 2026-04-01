import { create } from "zustand";

import { authService } from "../services/auth.service";

type AuthStatus = "bootstrapping" | "authenticated" | "unauthenticated";

type AuthState = {
  status: AuthStatus;
  token: string | null;
  userEmail: string | null;
  tokenExpiresAt: number | null;
  error: string | null;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: "bootstrapping",
  token: null,
  userEmail: null,
  tokenExpiresAt: null,
  error: null,

  bootstrap: async () => {
    try {
      const result = await authService.bootstrap();
      if (result.status === "authenticated") {
        set({
          status: "authenticated",
          token: result.session.token,
          userEmail: result.session.payload.sub,
          tokenExpiresAt: result.session.payload.exp,
          error: null,
        });
        return;
      }
      set({
        status: "unauthenticated",
        token: null,
        userEmail: null,
        tokenExpiresAt: null,
        error: null,
      });
    } catch {
      set({
        status: "unauthenticated",
        token: null,
        userEmail: null,
        tokenExpiresAt: null,
        error: null,
      });
    }
  },

  login: async (email, password) => {
    try {
      const session = await authService.login(email.trim(), password);
      set({
        status: "authenticated",
        token: session.token,
        userEmail: session.payload.sub,
        tokenExpiresAt: session.payload.exp,
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      set({
        status: "unauthenticated",
        token: null,
        userEmail: null,
        tokenExpiresAt: null,
        error: message,
      });
      throw error;
    }
  },

  logout: async () => {
    await authService.logout();
    set({
      status: "unauthenticated",
      token: null,
      userEmail: null,
      tokenExpiresAt: null,
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));
