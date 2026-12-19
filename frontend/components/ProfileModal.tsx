"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Camera,
  Check,
  HelpCircle,
  KeyRound,
  UserX,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import api from "../utils/api";
import ConfirmModal from "./ConfirmModal";
import ImageCropModal from "./ImageCropModal";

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

export default function ProfileModal() {
  const router = useRouter();
  const {
    isProfileModalOpen,
    closeProfileModal,
    user,
    updateUser,
    deleteAccount,
    token,
  } = useAuth() as any;
  const { currentTheme } = useTheme();

  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [selectedQuestion, setSelectedQuestion] = useState(PRESET_QUESTIONS[0]);
  const [customQuestion, setCustomQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Confirm popup state
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  // Full-screen ImageCropModal state
  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null);
  const [croppedAvatarBlob, setCroppedAvatarBlob] = useState<Blob | null>(null);
  const [croppedAvatarPreview, setCroppedAvatarPreview] = useState<
    string | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isProfileModalOpen && user) {
      setIsRendered(true);
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    } else {
      setIsVisible(false);
      const timer = setTimeout(() => setIsRendered(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isProfileModalOpen, user]);

  useEffect(() => {
    if (user && isProfileModalOpen) {
      setDisplayName(user.displayName || user.username || "");
      setUsername(user.username || "");
      setSecurityAnswer("");
      setErrorMessage("");
      setCroppedAvatarBlob(null);
      setCroppedAvatarPreview(null);

      const fetchCurrentProfile = async () => {
        try {
          const activeToken = token || localStorage.getItem("token");
          const res = await api.get("/api/auth/me", {
            headers: activeToken
              ? { Authorization: `Bearer ${activeToken}` }
              : {},
          });
          const q =
            res.data.securityQuestion || res.data.security_question;
          if (q) {
            if (PRESET_QUESTIONS.includes(q)) {
              setSelectedQuestion(q);
            } else {
              setSelectedQuestion("Custom question (write your own)");
              setCustomQuestion(q);
            }
          }
        } catch (err) {
          console.error("Failed to load profile details:", err);
        }
      };

      fetchCurrentProfile();
    }
  }, [user, isProfileModalOpen, token]);

  const handleAnimatedClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      setRawImageSrc(null);
      setCroppedAvatarBlob(null);
      setCroppedAvatarPreview(null);
      closeProfileModal();
    }, 280);
  };

  if (!isRendered || !user) return null;

  const activeName =
    (displayName || user.displayName || user.username || "User").trim() ||
    "User";
  const initial = activeName.charAt(0).toUpperCase();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setRawImageSrc(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const handleConfirmDelete = async () => {
    setIsConfirmLoading(true);
    try {
      await deleteAccount();
      setIsDeleteConfirmOpen(false);
      handleAnimatedClose();
      router.push("/");
      router.refresh();
    } catch (err) {
      console.error("Failed to delete account:", err);
      setErrorMessage("Failed to delete account. Please try again.");
      setIsDeleteConfirmOpen(false);
    } finally {
      setIsConfirmLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim()) return;
    setIsSaving(true);
    setErrorMessage("");
    setSaveSuccess(false);

    const finalQuestion =
      selectedQuestion === "Custom question (write your own)"
        ? customQuestion.trim()
        : selectedQuestion;

    try {
      const activeToken = token || localStorage.getItem("token");
      const headers = activeToken
        ? { Authorization: `Bearer ${activeToken}` }
        : {};

      const payload: Record<string, string> = {
        displayName: displayName.trim(),
        username: username.trim(),
      };
      if (finalQuestion) payload.security_question = finalQuestion;
      if (securityAnswer.trim()) {
        payload.security_answer = securityAnswer.trim();
      }

      const res = await api.patch("/api/auth/profile", payload, { headers });
      if (typeof updateUser === "function") updateUser(res.data);

      if (croppedAvatarBlob) {
        const formData = new FormData();
        formData.append("file", croppedAvatarBlob, "avatar.png");
        const avatarRes = await api.post("/api/auth/avatar", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
            ...(activeToken
              ? { Authorization: `Bearer ${activeToken}` }
              : {}),
          },
        });
        if (typeof updateUser === "function") {
          updateUser({ avatarUrl: avatarRes.data.avatarUrl });
        }
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        handleAnimatedClose();
      }, 600);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setErrorMessage(
        typeof detail === "string" ? detail : "Failed to update profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const displayAvatar = croppedAvatarPreview || user.avatarUrl;

  return (
    <>
      <div
        onClick={handleAnimatedClose}
        className={`fixed inset-0 z-[10000] bg-black/80 flex items-start sm:items-center justify-center p-4 pt-6 sm:pt-4 backdrop-blur-sm select-none overflow-y-auto transition-opacity duration-300 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`bg-[#282828] border border-neutral-700 rounded-2xl w-full max-w-lg p-6 relative shadow-2xl text-white max-h-[88vh] overflow-y-auto transform transition-all duration-300 ease-out ${
            isVisible
              ? "translate-y-0 opacity-100"
              : "-translate-y-16 opacity-0"
          }`}
        >
          <button
            onClick={handleAnimatedClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-700 text-neutral-400 hover:text-white transition"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <h2 className="text-xl font-bold mb-4 pr-8">Edit Profile</h2>

          {errorMessage && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 text-center font-medium">
              {errorMessage}
            </div>
          )}

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center gap-6 mb-4">
            <div className="flex flex-col items-center gap-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="relative w-28 h-28 rounded-full overflow-hidden bg-neutral-800 shadow-xl flex-shrink-0 border-2 border-neutral-600 cursor-pointer group"
              >
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={activeName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: currentTheme.primary }}
                    className="w-full h-full flex items-center justify-center text-4xl font-extrabold text-black"
                  >
                    {initial}
                  </div>
                )}

                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 transition">
                  <Camera className="w-5 h-5 text-white" />
                  <span className="text-[10px] font-bold text-white">
                    Choose photo
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 w-full space-y-3">
              <div>
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-[#3e3e3e] text-white text-xs px-3 py-2.5 rounded-md border border-transparent focus:border-white/40 outline-none transition"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#3e3e3e] text-white text-xs px-3 py-2.5 rounded-md border border-transparent focus:border-white/40 outline-none transition"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Email
                </label>
                <input
                  type="text"
                  disabled
                  value={user.email}
                  className="w-full bg-[#1e1e1e] text-neutral-500 text-xs px-3 py-2 rounded-md border border-neutral-800 cursor-not-allowed"
                />
              </div>

              <div className="pt-2 border-t border-neutral-700/60">
                <label
                  style={{ color: currentTheme.primary }}
                  className="text-[11px] font-bold uppercase tracking-wider block mb-1"
                >
                  Security Question (Account Recovery)
                </label>
                <div className="relative">
                  <HelpCircle className="w-4 h-4 text-neutral-400 absolute left-3 top-3 pointer-events-none" />
                  <select
                    value={selectedQuestion}
                    onChange={(e) => setSelectedQuestion(e.target.value)}
                    className="w-full bg-[#3e3e3e] text-white text-xs pl-9 pr-3 py-2.5 rounded-md border border-transparent focus:border-white/40 outline-none transition appearance-none cursor-pointer"
                  >
                    {PRESET_QUESTIONS.map((q) => (
                      <option
                        key={q}
                        value={q}
                        className="bg-[#282828] text-white"
                      >
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedQuestion === "Custom question (write your own)" && (
                <input
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder="Type your custom security question..."
                  className="w-full bg-[#3e3e3e] text-white text-xs px-3 py-2 rounded-md border border-transparent focus:border-white/40 outline-none transition"
                />
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                    New Security Answer
                  </label>
                  <span className="text-[10px] font-semibold text-amber-400">
                    Case-sensitive
                  </span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={securityAnswer}
                    onChange={(e) => setSecurityAnswer(e.target.value)}
                    placeholder="Leave blank to keep existing"
                    className="w-full bg-[#3e3e3e] text-white text-xs pl-9 pr-3 py-2.5 rounded-md border border-transparent focus:border-white/40 outline-none transition"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 py-2 bg-neutral-700 hover:bg-neutral-600 text-white font-bold text-xs rounded-full transition"
                >
                  Change Photo
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{ backgroundColor: currentTheme.primary }}
                  className="flex-1 py-2 text-black font-extrabold text-xs rounded-full transition shadow-md flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50 hover:opacity-90"
                >
                  {saveSuccess ? (
                    <>
                      <Check className="w-4 h-4 text-black" />
                      <span>Saved!</span>
                    </>
                  ) : isSaving ? (
                    "Saving..."
                  ) : (
                    "Save Profile"
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Danger Zone: Delete Account */}
          <div className="pt-4 mt-2 border-t border-neutral-700/80">
            <button
              type="button"
              onClick={() => setIsDeleteConfirmOpen(true)}
              className="w-full py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95"
            >
              <UserX className="w-4 h-4" />
              <span>Delete Account</span>
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Profile Picture Adjuster */}
      <ImageCropModal
        isOpen={!!rawImageSrc}
        imageSrc={rawImageSrc}
        cropShape="round"
        confirmLabel="Use photo"
        onCancel={() => setRawImageSrc(null)}
        onCropComplete={(blob, previewUrl) => {
          setCroppedAvatarBlob(blob);
          setCroppedAvatarPreview(previewUrl);
          setRawImageSrc(null);
        }}
      />

      {/* Delete Account Confirmation Popup */}
      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title="Delete Account?"
        description="Are you sure? This will permanently delete your account, uploaded songs, and playlists from Tune-fy. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        isLoading={isConfirmLoading}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}