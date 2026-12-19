"use client";

import React, { useState } from "react";
import {
  Music2,
  Lock,
  Mail,
  User,
  KeyRound,
  ArrowRight,
  HelpCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import api from "../utils/api";

const PRESET_QUESTIONS = [
  "What is your pet's name?",
  "What is your favorite bike or car model?",
  "What was the name of your first school?",
  "What is your favorite childhood food?",
  "What city were you born in?",
  "What is your favorite song or artist?",
  "What was your childhood nickname?",
  "Custom question (write your own)",
];

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading, login, register } = useAuth();
  const { currentTheme } = useTheme();

  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Security Question (Registration)
  const [selectedQuestion, setSelectedQuestion] = useState(PRESET_QUESTIONS[0]);
  const [customQuestion, setCustomQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");

  // Password reset state
  const [resetQuestion, setResetQuestion] = useState("");
  const [resetAnswer, setResetAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetStep, setResetStep] = useState<1 | 2>(1);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-black flex flex-col items-center justify-center gap-4 select-none">
        <div
          style={{ backgroundColor: currentTheme.primary }}
          className="w-12 h-12 rounded-full flex items-center justify-center animate-pulse shadow-lg"
        >
          <Music2 className="w-6 h-6 text-black" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 animate-pulse">
          Loading Tune-fy...
        </p>
      </div>
    );
  }

  // If authenticated, render the full app
  if (user) {
    return <>{children}</>;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Invalid username/email or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }

    const finalQuestion =
      selectedQuestion === "Custom question (write your own)"
        ? customQuestion.trim()
        : selectedQuestion;

    if (!finalQuestion) {
      setError("Please select or write a recovery question.");
      return;
    }

    if (!securityAnswer.trim()) {
      setError("Recovery answer is required.");
      return;
    }

    setSubmitting(true);
    try {
      await register(
        username.trim(),
        email.trim(),
        password,
        finalQuestion,
        securityAnswer.trim()
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "Registration failed. Try a different username/email."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFetchQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/security-question", {
        identifier: identifier.trim(),
      });
      setResetQuestion(res.data.question);
      setResetStep(2);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Account or recovery question not found."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/api/auth/reset-password", {
        identifier: identifier.trim(),
        security_answer: resetAnswer.trim(),
        new_password: newPassword,
      });
      setSuccessMsg("Password updated! You can now log in.");
      setMode("login");
      setResetStep(1);
      setPassword("");
      setShowPassword(false);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Incorrect security answer.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderPasswordToggle = () => (
    <button
      type="button"
      onClick={() => setShowPassword((prev) => !prev)}
      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full text-neutral-400 hover:text-white hover:bg-white/10 active:scale-90 transition"
      title={showPassword ? "Hide password" : "Show password"}
      tabIndex={-1}
    >
      <span className="relative w-4 h-4 flex items-center justify-center">
        <Eye
          className={`w-4 h-4 absolute transition-all duration-200 ease-out ${
            showPassword
              ? "opacity-100 scale-100 rotate-0"
              : "opacity-0 scale-50 -rotate-45 pointer-events-none"
          }`}
        />
        <EyeOff
          className={`w-4 h-4 absolute transition-all duration-200 ease-out ${
            showPassword
              ? "opacity-0 scale-50 rotate-45 pointer-events-none"
              : "opacity-100 scale-100 rotate-0"
          }`}
        />
      </span>
    </button>
  );

  return (
    <div
      style={{
        background: `radial-gradient(circle at top, ${currentTheme.gradientFrom}30 0%, #121212 50%, #000000 100%)`,
      }}
      className="h-screen w-screen overflow-y-auto flex items-center justify-center p-4 select-none text-white"
    >
      <div className="w-full max-w-md bg-[#181818]/95 border border-white/10 backdrop-blur-xl rounded-3xl p-7 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div
            style={{ backgroundColor: currentTheme.primary }}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg mb-3"
          >
            <Music2 className="w-6 h-6 text-black" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">Tune-fy</h1>
          <p className="text-xs text-neutral-400 mt-1">
            {mode === "login"
              ? "Sign in to access your personal music vault"
              : mode === "register"
              ? "Create your private Tune-fy library"
              : "Recover your account access"}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 text-center font-medium">
            {error}
          </div>
        )}

        {successMsg && (
          <div
            style={{
              borderColor: `${currentTheme.primary}50`,
              color: currentTheme.primary,
            }}
            className="mb-4 p-3 rounded-xl bg-white/5 border text-xs text-center font-semibold"
          >
            {successMsg}
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter username or email"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white outline-none transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccessMsg("");
                    setMode("forgot");
                    setResetStep(1);
                    setShowPassword(false);
                  }}
                  style={{ color: currentTheme.primary }}
                  className="text-[11px] font-semibold hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white outline-none transition"
                />
                {renderPasswordToggle()}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: currentTheme.primary }}
              className="w-full py-3 rounded-full text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition shadow-lg disabled:opacity-50 mt-2"
            >
              <span>{submitting ? "Signing in..." : "Log In"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white outline-none transition"
                />
                {renderPasswordToggle()}
              </div>
            </div>

            {/* Recovery Question Dropdown */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Recovery Question
              </label>
              <div className="relative">
                <HelpCircle className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedQuestion}
                  onChange={(e) => setSelectedQuestion(e.target.value)}
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-3.5 py-2 text-xs text-white outline-none transition appearance-none cursor-pointer"
                >
                  {PRESET_QUESTIONS.map((q) => (
                    <option
                      key={q}
                      value={q}
                      className="bg-[#181818] text-white"
                    >
                      {q}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Question Input */}
            {selectedQuestion === "Custom question (write your own)" && (
              <input
                type="text"
                required
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder="Type your custom recovery question..."
                className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl px-3.5 py-2 text-xs text-white outline-none transition animate-in fade-in slide-in-from-top-1 duration-200"
              />
            )}

            {/* Recovery Answer (Case-Sensitive) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                  Recovery Answer
                </label>
                <span className="text-[10px] font-semibold text-amber-400">
                  Case-sensitive
                </span>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  placeholder="Your secret answer (case-sensitive)"
                  className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-3.5 py-2 text-xs text-white outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: currentTheme.primary }}
              className="w-full py-3 rounded-full text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition shadow-lg disabled:opacity-50 mt-2"
            >
              <span>{submitting ? "Creating account..." : "Sign Up"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <div className="space-y-4">
            {resetStep === 1 ? (
              <form onSubmit={handleFetchQuestion} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1.5">
                    Enter Username or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Username or email"
                    className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: currentTheme.primary }}
                  className="w-full py-3 rounded-full text-black font-extrabold text-xs hover:opacity-90 active:scale-95 transition"
                >
                  {submitting ? "Checking..." : "Find Recovery Question"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-neutral-300">
                  <span className="text-[10px] uppercase font-bold text-neutral-400 block mb-0.5">
                    Security Question
                  </span>
                  {resetQuestion}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                      Your Answer
                    </label>
                    <span className="text-[10px] font-semibold text-amber-400">
                      Case-sensitive
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={resetAnswer}
                    onChange={(e) => setResetAnswer(e.target.value)}
                    placeholder="Enter answer (case-sensitive)"
                    className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      className="w-full bg-[#121212] border border-neutral-700 focus:border-white/40 rounded-xl pl-10 pr-10 py-2.5 text-xs text-white outline-none"
                    />
                    {renderPasswordToggle()}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ backgroundColor: currentTheme.primary }}
                  className="w-full py-3 rounded-full text-black font-extrabold text-xs hover:opacity-90 active:scale-95 transition"
                >
                  {submitting ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Mode Switcher */}
        <div className="mt-6 pt-4 border-t border-white/10 text-center text-xs text-neutral-400">
          {mode === "login" ? (
            <p>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccessMsg("");
                  setMode("register");
                  setShowPassword(false);
                }}
                style={{ color: currentTheme.primary }}
                className="font-bold hover:underline"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccessMsg("");
                  setMode("login");
                  setShowPassword(false);
                }}
                style={{ color: currentTheme.primary }}
                className="font-bold hover:underline"
              >
                Log In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}