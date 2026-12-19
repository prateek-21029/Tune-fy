"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import api from "@/utils/api";
import AuthTransitionOverlay, {
  AuthTransitionState,
} from "../components/AuthTransitionOverlay";

export interface User {
  id: number;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  security_question?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  isProfileModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  login: (identifier: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
    security_question?: string,
    security_answer?: string
  ) => Promise<void>;
  logout: () => void;
  updateProfile: (data: {
    displayName?: string;
    username?: string;
  }) => Promise<void>;
  updateAvatar: (file: File) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [transition, setTransition] = useState<AuthTransitionState | null>(
    null
  );

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const savedToken = localStorage.getItem("token");
        const savedUser = localStorage.getItem("user");

        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));

          // Silently verify token with explicit Authorization header
          const res = await api.get("/api/auth/me", {
            headers: { Authorization: `Bearer ${savedToken}` },
          });
          setUser(res.data);
          localStorage.setItem("user", JSON.stringify(res.data));
        }
      } catch (err) {
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        // Only clear session if backend explicitly rejects token as invalid/expired (401/404)
        // Do NOT log out on network hiccups or Render cold starts
        if (status === 401 || status === 404) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setToken(null);
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);
  const openProfileModal = () => setIsProfileModalOpen(true);
  const closeProfileModal = () => setIsProfileModalOpen(false);

  const login = async (identifier: string, password: string) => {
    const res = await api.post("/api/auth/login", {
      username: identifier,
      password: password,
    });
    const { token: jwtToken, user: userData } = res.data;

    // 1. Show Welcome overlay immediately
    setTransition({
      type: "login",
      username: userData?.displayName || userData?.username || identifier,
    });

    // 2. Save to storage right away
    localStorage.setItem("token", jwtToken);
    localStorage.setItem("user", JSON.stringify(userData));

    // 3. Swap to Home screen smoothly AFTER the overlay fades in
    setTimeout(() => {
      setToken(jwtToken);
      setUser(userData);
    }, 450);

    // 4. Fade the overlay out cleanly
    setTimeout(() => {
      setTransition(null);
    }, 1550);
  };

  const register = async (
    username: string,
    email: string,
    password: string,
    security_question?: string,
    security_answer?: string
  ) => {
    const res = await api.post("/api/auth/register", {
      username,
      email,
      password,
      security_question,
      security_answer,
    });
    const { token: jwtToken, user: userData } = res.data;

    setTransition({
      type: "login",
      username: userData?.displayName || userData?.username || username,
    });

    localStorage.setItem("token", jwtToken);
    localStorage.setItem("user", JSON.stringify(userData));

    setTimeout(() => {
      setToken(jwtToken);
      setUser(userData);
    }, 450);

    setTimeout(() => {
      setTransition(null);
    }, 1550);
  };

  const logout = () => {
    const leavingName = user?.displayName || user?.username;
    setTransition({ type: "logout", username: leavingName });

    // Delay clearing session slightly so the goodbye overlay fades in smoothly first
    setTimeout(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
    }, 450);

    setTimeout(() => {
      setTransition(null);
    }, 1550);
  };

  const updateProfile = async (data: {
    displayName?: string;
    username?: string;
  }) => {
    const activeToken = token || localStorage.getItem("token");
    const res = await api.patch("/api/auth/profile", data, {
      headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
    });
    setUser(res.data);
    localStorage.setItem("user", JSON.stringify(res.data));
  };

  const updateAvatar = async (file: File) => {
    const activeToken = token || localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/api/auth/avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      },
    });
    if (res.data.avatarUrl && user) {
      const updatedUser = { ...user, avatarUrl: res.data.avatarUrl };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  const deleteAccount = async () => {
    const activeToken =
      token ||
      (typeof window !== "undefined" ? localStorage.getItem("token") : null);
    if (!activeToken) {
      logout();
      return;
    }
    try {
      await api.delete("/api/auth/account", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      console.warn("Account was already deleted remotely:", status);
    } finally {
      logout();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthModalOpen,
        isProfileModalOpen,
        openAuthModal,
        closeAuthModal,
        openProfileModal,
        closeProfileModal,
        login,
        register,
        logout,
        updateProfile,
        updateAvatar,
        deleteAccount,
      }}
    >
      {children}
      <AuthTransitionOverlay transition={transition} />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}