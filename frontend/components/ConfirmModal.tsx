"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, LogOut, X } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "neutral";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "neutral",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(false), 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!rendered) return null;

  const isDanger = variant === "danger";

  return (
    <div
      onClick={() => !isLoading && onCancel()}
      style={{
        transition: "opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={`fixed inset-0 z-[100000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 select-none ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          transition:
            "transform 260ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        className={`w-full max-w-xs bg-[#202020] border border-white/10 rounded-2xl p-5 shadow-2xl text-white relative ${
          visible
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-3"
        }`}
      >
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="absolute top-3.5 right-3.5 p-1 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition disabled:opacity-40"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Icon */}
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-3.5 ${
            isDanger
              ? "bg-red-500/15 text-red-400 border border-red-500/25"
              : "bg-white/10 text-white border border-white/10"
          }`}
        >
          {isDanger ? (
            <AlertTriangle className="w-5 h-5" />
          ) : (
            <LogOut className="w-5 h-5" />
          )}
        </div>

        {/* Text */}
        <h3 className="text-base font-extrabold tracking-tight">{title}</h3>
        <p className="text-xs text-neutral-400 leading-relaxed mt-1.5">
          {description}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2.5 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition active:scale-95 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition active:scale-95 disabled:opacity-50 ${
              isDanger
                ? "bg-red-500 hover:bg-red-400 text-white"
                : "bg-white hover:bg-neutral-200 text-black"
            }`}
          >
            {isLoading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}