"use client";

import React, { useEffect, useState } from "react";
import { Music2, Sparkles, LogOut } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export interface AuthTransitionState {
  type: "login" | "logout";
  username?: string;
}

interface AuthTransitionOverlayProps {
  transition: AuthTransitionState | null;
}

export default function AuthTransitionOverlay({
  transition,
}: AuthTransitionOverlayProps) {
  const { currentTheme } = useTheme();
  const [rendered, setRendered] = useState<AuthTransitionState | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (transition) {
      setRendered(transition);
      // Wait one frame so the browser applies the initial hidden state before transitioning in
      const raf = requestAnimationFrame(() => {
        setVisible(true);
      });
      return () => cancelAnimationFrame(raf);
    } else {
      // Trigger smooth exit transition before unmounting
      setVisible(false);
      const timer = setTimeout(() => {
        setRendered(null);
      }, 420);
      return () => clearTimeout(timer);
    }
  }, [transition]);

  if (!rendered) return null;

  const isLogin = rendered.type === "login";
  const displayName = rendered.username || "there";

  return (
    <div
      style={{
        background: `radial-gradient(circle at center, ${currentTheme.gradientFrom}35 0%, #0d0d0d 55%, #000000 100%)`,
        transition:
          "opacity 400ms cubic-bezier(0.16, 1, 0.3, 1), backdrop-filter 400ms cubic-bezier(0.16, 1, 0.3, 1)",
        willChange: "opacity",
      }}
      className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center p-6 select-none ${
        visible
          ? "opacity-100 backdrop-blur-xl pointer-events-auto"
          : "opacity-0 backdrop-blur-none pointer-events-none"
      }`}
    >
      <div
        style={{
          transition:
            "transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms cubic-bezier(0.16, 1, 0.3, 1)",
          willChange: "transform, opacity",
        }}
        className={`flex flex-col items-center text-center ${
          visible
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        }`}
      >
        {/* Glowing Logo Orb */}
        <div className="relative mb-6">
          <div
            style={{ backgroundColor: currentTheme.primary }}
            className={`absolute inset-0 rounded-3xl blur-2xl transition-opacity duration-700 ${
              visible ? "opacity-40" : "opacity-0"
            }`}
          />
          <div
            style={{ backgroundColor: currentTheme.primary }}
            className="relative w-16 h-16 rounded-3xl flex items-center justify-center shadow-2xl"
          >
            {isLogin ? (
              <Music2 className="w-8 h-8 text-black" />
            ) : (
              <LogOut className="w-7 h-7 text-black" />
            )}
          </div>
        </div>

        {/* Main Greeting */}
        <div className="flex items-center gap-2 mb-1.5">
          {isLogin && (
            <Sparkles
              className="w-4 h-4"
              style={{ color: currentTheme.primary }}
            />
          )}
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            {isLogin ? `Welcome back, ${displayName}` : `Goodbye, ${displayName}`}
          </h1>
        </div>

        <p className="text-xs sm:text-sm text-neutral-400 font-medium">
          {isLogin
            ? "Loading your personal Tune-fy vault..."
            : "See you next time on Tune-fy."}
        </p>

        {/* Minimal Fluid Progress Bar */}
        <div className="w-44 h-1 bg-white/10 rounded-full overflow-hidden mt-7">
          <div
            style={{
              backgroundColor: currentTheme.primary,
              transform: visible ? "translateX(0%)" : "translateX(-100%)",
              transition: "transform 1300ms cubic-bezier(0.22, 1, 0.36, 1)",
              willChange: "transform",
            }}
            className="h-full w-full rounded-full"
          />
        </div>
      </div>
    </div>
  );
}