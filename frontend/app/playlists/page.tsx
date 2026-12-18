"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Heart,
  FolderHeart,
  Music2,
  LayoutGrid,
  List,
} from "lucide-react";
import api from "../../utils/api";
import TopHeader from "../../components/TopHeader";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

interface PlaylistSummary {
  id: number;
  name: string;
  coverUrl?: string | null;
  tracks: any[];
}

export default function PlaylistsPage() {
  const router = useRouter();
  const { currentTheme } = useTheme();
  const { user, token, openAuthModal } = useAuth() as any;
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  useEffect(() => {
    const saved = localStorage.getItem("tunefy_playlists_view");
    if (saved === "grid" || saved === "list") setViewMode(saved);
  }, []);

  const toggleViewMode = (mode: "list" | "grid") => {
    setViewMode(mode);
    localStorage.setItem("tunefy_playlists_view", mode);
  };

  const fetchPlaylists = useCallback(async () => {
    try {
      const res = await api.get("/api/playlists");
      setPlaylists(res.data);
    } catch (err) {
      console.error("Failed to load playlists:", err);
    }
  }, []);

  useEffect(() => {
    if (user) fetchPlaylists();
  }, [fetchPlaylists, user, token]);

  return (
    <div
      style={{
        background: `linear-gradient(to bottom, ${currentTheme.gradientFrom}22 0%, #171717 30%, #121212 100%)`,
      }}
      className="flex-1 flex flex-col min-h-0 select-none overflow-y-auto"
    >
      <TopHeader />

      <div className="px-4 pb-24 pt-1 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Your Playlists
          </h1>

          {/* List / Grid Toggle */}
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-full p-0.5">
            <button
              onClick={() => toggleViewMode("list")}
              className={`p-1.5 rounded-full transition ${
                viewMode === "list"
                  ? "bg-white/15 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleViewMode("grid")}
              className={`p-1.5 rounded-full transition ${
                viewMode === "grid"
                  ? "bg-white/15 text-white"
                  : "text-neutral-400 hover:text-white"
              }`}
              title="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          className={
            viewMode === "grid" ? "grid grid-cols-2 gap-3" : "space-y-2"
          }
        >
          {/* Liked Songs */}
          <div
            onClick={() => {
              if (!user) {
                openAuthModal?.();
                return;
              }
              router.push("/playlist/liked");
            }}
            className={
              viewMode === "grid"
                ? "p-3 rounded-xl bg-white/5 hover:bg-white/10 active:scale-[0.98] transition cursor-pointer flex flex-col gap-2"
                : "flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/15 transition cursor-pointer"
            }
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${currentTheme.gradientFrom}, #450af5)`,
              }}
              className={
                viewMode === "grid"
                  ? "w-full aspect-square rounded-lg flex items-center justify-center"
                  : "w-12 h-12 rounded-md flex items-center justify-center flex-shrink-0"
              }
            >
              <Heart
                className={
                  viewMode === "grid"
                    ? "w-10 h-10 text-white fill-white"
                    : "w-6 h-6 text-white fill-white"
                }
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                Liked Songs
              </p>
              <p className="text-[11px] text-neutral-400">Auto collection</p>
            </div>
          </div>

          {/* Uploaded Songs */}
          <div
            onClick={() => {
              if (!user) {
                openAuthModal?.();
                return;
              }
              router.push("/playlist/uploads");
            }}
            className={
              viewMode === "grid"
                ? "p-3 rounded-xl bg-white/5 hover:bg-white/10 active:scale-[0.98] transition cursor-pointer flex flex-col gap-2"
                : "flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/15 transition cursor-pointer"
            }
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${currentTheme.gradientFrom}, #107c41)`,
              }}
              className={
                viewMode === "grid"
                  ? "w-full aspect-square rounded-lg flex items-center justify-center"
                  : "w-12 h-12 rounded-md flex items-center justify-center flex-shrink-0"
              }
            >
              <FolderHeart
                className={
                  viewMode === "grid"
                    ? "w-10 h-10 text-white"
                    : "w-6 h-6 text-white"
                }
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                Uploaded Songs
              </p>
              <p className="text-[11px] text-neutral-400">Your personal tracks</p>
            </div>
          </div>

          {/* Custom Playlists */}
          {playlists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => router.push(`/playlist/${pl.id}`)}
              className={
                viewMode === "grid"
                  ? "p-3 rounded-xl bg-white/5 hover:bg-white/10 active:scale-[0.98] transition cursor-pointer flex flex-col gap-2"
                  : "flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/15 transition cursor-pointer"
              }
            >
              <div
                className={
                  viewMode === "grid"
                    ? "w-full aspect-square rounded-lg bg-neutral-800 flex items-center justify-center overflow-hidden"
                    : "w-12 h-12 rounded-md bg-neutral-800 flex items-center justify-center flex-shrink-0 overflow-hidden"
                }
              >
                {pl.coverUrl ? (
                  <img
                    src={pl.coverUrl}
                    alt={pl.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Music2 className="w-6 h-6 text-neutral-500" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  {pl.name}
                </p>
                <p className="text-[11px] text-neutral-400">
                  {pl.tracks?.length || 0}{" "}
                  {pl.tracks?.length === 1 ? "song" : "songs"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}