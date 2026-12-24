import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { subscribeUnauthorized } from '../services/api/axiosInstance';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { clearWarmupState, triggerLoginWarmup } from '../services/warmupService';
import type { AuthSession, LoginRequest, RegisterRequest, UserRole } from '../types/auth.types';
import type { UserResponse } from '../types/user.types';
import {
  clearStoredSession,
  getStoredSession,
  isTokenExpired,
  setStoredSession,
} from '../utils/storage';

export interface AuthContextValue {
  session: AuthSession | null;
  userProfile: UserResponse | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (credentials: LoginRequest) => Promise<AuthSession>;
  register: (role: UserRole, payload: RegisterRequest) => Promise<UserResponse>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    const stored = getStoredSession();
    if (stored && !isTokenExpired(stored.token)) {
      return stored;
    }
    clearStoredSession();
    return null;
  });
  const [userProfile, setUserProfile] = useState<UserResponse | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(Boolean(session));

  const logout = useCallback(() => {
    clearStoredSession();
    clearWarmupState();
    setSession(null);
    setUserProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session) {
      setUserProfile(null);
      return;
    }
    try {
      const profile = await userService.getUserById(session.userId);
      setUserProfile(profile);
    } catch {
      setUserProfile(null);
    }
  }, [session]);

  useEffect(() => {
    const unsubscribe = subscribeUnauthorized(() => {
      setSession(null);
      setUserProfile(null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!session) {
        if (active) setIsInitializing(false);
        return;
      }
      try {
        const profile = await userService.getUserById(session.userId);
        if (active) setUserProfile(profile);
      } catch {
        if (active) setUserProfile(null);
      }
      if (active) setIsInitializing(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [session]);

  const login = useCallback(async (credentials: LoginRequest): Promise<AuthSession> => {
    const response = await authService.login(credentials);
    const nextSession: AuthSession = {
      token: response.token,
      tokenType: response.tokenType || 'Bearer',
      userId: response.userId,
      email: response.email,
      role: response.role,
    };
    setStoredSession(nextSession);
    setSession(nextSession);
    triggerLoginWarmup(nextSession);
    return nextSession;
  }, []);

  const register = useCallback(
    async (role: UserRole, payload: RegisterRequest): Promise<UserResponse> => {
      if (role === 'RESTAURANT') {
        return authService.registerRestaurantOwner(payload);
      }
      if (role === 'DELIVERY_PARTNER') {
        return authService.registerDeliveryPartner(payload);
      }
      return authService.registerCustomer(payload);
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      userProfile,
      isAuthenticated: Boolean(session?.token),
      isInitializing,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [session, userProfile, isInitializing, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
