"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "./api";
import type { LoginResponse, Role } from "./types";

interface AuthUser {
  userId: number;
  username: string;
  email: string;
  roles: Role[];
  /** Effective permission names (e.g. "Student.View") granted via the user's role(s). Refetched from the server on login and on every app load, so an Admin editing a role's permissions takes effect without the affected user re-logging in. */
  permissions: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (role: Role) => boolean;
  /** Whether the current user's effective permissions include this permission name. Prefer this over hasRole for gating a specific action/screen, so access follows whatever an Admin has configured on /admin/roles rather than a hardcoded role check. */
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = "schoolerp.session";
const TOKEN_KEY = "schoolerp.token";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const refreshPermissions = async (base: {
    userId: number;
    username: string;
    email: string;
  }) => {
    try {
      const profile = await api.currentUser.profile();
      const authUser: AuthUser = {
        ...base,
        roles: profile.roles as Role[],
        permissions: profile.permissions,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
      setUser(authUser);
    } catch {
      // Token may be stale/expired — leave whatever was cached in localStorage
      // in place rather than blanking the session; api.ts's 401 handling
      // will redirect to /login if the token has actually expired.
    }
  };

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const cached = JSON.parse(raw) as AuthUser;
        // Sessions cached before `permissions` existed on AuthUser won't
        // have the field at all — normalize so hasPermission() never sees
        // `undefined` in the gap before refreshPermissions resolves below.
        setUser({ ...cached, permissions: cached.permissions ?? [] });
        // Re-fetch permissions in the background so a role/permission change
        // made by an Admin since this session started takes effect now,
        // without the user needing to log out and back in.
        void refreshPermissions(cached);
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const persistSession = async (response: LoginResponse) => {
    const base = {
      userId: response.userId,
      username: response.username,
      email: response.email,
    };
    window.localStorage.setItem(TOKEN_KEY, response.token);
    // Store immediately with the roles the login response gave us, then
    // enrich with permissions right after — avoids a blank gap before the
    // permissions call resolves.
    const authUser: AuthUser = { ...base, roles: response.roles as Role[], permissions: [] };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
    setUser(authUser);
    await refreshPermissions(base);
  };

  const login = async (usernameOrEmail: string, password: string) => {
    const response = await api.auth.login({ usernameOrEmail, password });
    await persistSession(response);
  };

  const logout = () => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    router.push("/login");
  };

  const hasRole = (role: Role) => user?.roles?.includes(role) ?? false;
  const hasPermission = (permission: string) => user?.permissions?.includes(permission) ?? false;

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, hasRole, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

export { ApiError };

