"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Home, Search, Library, UploadCloud } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import UploadModal from "./UploadModal";

export default function MobileNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { currentTheme } = useTheme();
  const { user, openAuthModal } = useAuth() as any;
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const navItems = [
    { label: "Home", path: "/", icon: Home, action: "route" as const },
    { label: "Search", path: "/search", icon: Search, action: "route" as const },
    {
      label: "Playlists",
      path: "/playlists",
      icon: Library,
      requiresAuth: true,
      action: "route" as const,
    },
    {
      label: "Upload",
      path: "",
      icon: UploadCloud,
      requiresAuth: true,
      action: "upload" as const,
    },
  ];

  const handleNav = (item: (typeof navItems)[number]) => {
    if (item.requiresAuth && !user) {
      if (typeof openAuthModal === "function") openAuthModal();
      return;
    }
    if (item.action === "upload") {
      setIsUploadOpen(true);
      return;
    }
    router.push(item.path);
  };

  return (
    <>
      <nav
  style={{
    background:
      "linear-gradient(to top, rgba(0,0,0,0.99) 0%, rgba(0,0,0,0.9) 45%, rgba(0,0,0,0) 100%)",
  }}
  className="md:hidden fixed bottom-0 left-0 right-0 h-20 pt-5 flex items-center justify-around z-40 select-none px-2"
>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.action === "route" &&
            (pathname === item.path ||
              (item.label === "Playlists" && pathname.startsWith("/playlist")));
          return (
            <button
              key={item.label}
              onClick={() => handleNav(item)}
              className="flex flex-col items-center justify-center flex-1 py-1 gap-0.5 text-neutral-400 hover:text-white transition active:scale-95"
            >
              <Icon
                className="w-5 h-5 transition-transform"
                style={{
                  color: isActive ? currentTheme.primary : "currentColor",
                }}
              />
              <span
                className="text-[10px] font-semibold"
                style={{ color: isActive ? currentTheme.primary : "inherit" }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={() => {
          window.dispatchEvent(new Event("tunefy_vault_updated"));
          router.refresh();
        }}
      />
    </>
  );
}