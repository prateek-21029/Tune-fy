"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Heart,
  FolderHeart,
  Music2,
  LayoutGrid,
  List,
  Plus,
  MoreVertical,
  Edit3,
  Trash2,
  X,
  Camera,
} from "lucide-react";
import api from "../../utils/api";
import TopHeader from "../../components/TopHeader";
import ImageCropModal from "../../components/ImageCropModal";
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

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] =
    useState<PlaylistSummary | null>(null);
  const [playlistName, setPlaylistName] = useState("");
  const [rawCoverSrc, setRawCoverSrc] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [menuPlaylist, setMenuPlaylist] = useState<PlaylistSummary | null>(
    null
  );
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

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

  const openCreateModal = () => {
    if (!user) {
      openAuthModal?.();
      return;
    }
    setEditingPlaylist(null);
    setPlaylistName("");
    setRawCoverSrc(null);
    setCoverFile(null);
    setCoverPreview(null);
    setIsModalOpen(true);
  };

  const openEditModal = (pl: PlaylistSummary) => {
    setMenuPlaylist(null);
    setEditingPlaylist(pl);
    setPlaylistName(pl.name);
    setRawCoverSrc(null);
    setCoverFile(null);
    setCoverPreview(pl.coverUrl || null);
    setIsModalOpen(true);
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setRawCoverSrc(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const handleSavePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistName.trim()) return;
    setIsSubmitting(true);
    try {
      let targetId: number | null = editingPlaylist?.id ?? null;

      if (editingPlaylist) {
        await api.patch(`/api/playlists/${editingPlaylist.id}`, {
          name: playlistName.trim(),
        });
      } else {
        const res = await api.post("/api/playlists", {
          name: playlistName.trim(),
        });
        targetId = res.data?.id ?? null;
      }

      if (coverFile && targetId !== null) {
        const formData = new FormData();
        formData.append("file", coverFile);
        await api.post(`/api/playlists/${targetId}/cover`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      await fetchPlaylists();
      setIsModalOpen(false);
      setPlaylistName("");
      setEditingPlaylist(null);
      setCoverFile(null);
      setCoverPreview(null);
    } catch (err) {
      console.error("Failed to save playlist:", err);
      alert("Could not save playlist. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlaylist = async (pl: PlaylistSummary) => {
    setMenuPlaylist(null);
    if (!confirm(`Delete playlist "${pl.name}"?`)) return;
    try {
      await api.delete(`/api/playlists/${pl.id}`);
      await fetchPlaylists();
    } catch (err) {
      console.error("Failed to delete playlist:", err);
      alert("Could not delete playlist.");
    }
  };

  const startLongPress = (pl: PlaylistSummary) => {
    longPressTimerRef.current = setTimeout(() => {
      setMenuPlaylist(pl);
    }, 500);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <>
      <div
        style={{
          background: `linear-gradient(to bottom, ${currentTheme.gradientFrom}22 0%, #171717 30%, #121212 100%)`,
        }}
        className="flex-1 flex flex-col min-h-0 select-none overflow-y-auto"
      >
        <TopHeader />

        <div className="px-4 pb-28 pt-1 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Your Playlists
            </h1>

            <div className="flex items-center gap-2">
              <button
                onClick={openCreateModal}
                style={{ backgroundColor: currentTheme.primary }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-black shadow-md hover:opacity-90 active:scale-95 transition"
                title="Create Playlist"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>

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
          </div>

          <div
            className={
              viewMode === "grid" ? "grid grid-cols-2 gap-3" : "space-y-2"
            }
          >
            {/* Liked Songs (pulsing kept) */}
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
                className={`flex items-center justify-center flex-shrink-0 animate-pulse ${
                  viewMode === "grid"
                    ? "w-full aspect-square rounded-lg"
                    : "w-12 h-12 rounded-md"
                }`}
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

            {/* Uploaded Songs (static, no pulse) */}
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
                <p className="text-[11px] text-neutral-400">
                  Your personal tracks
                </p>
              </div>
            </div>

            {/* Custom Playlists */}
            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => router.push(`/playlist/${pl.id}`)}
                onTouchStart={() => startLongPress(pl)}
                onTouchEnd={cancelLongPress}
                onTouchMove={cancelLongPress}
                className={
                  viewMode === "grid"
                    ? "relative p-3 rounded-xl bg-white/5 hover:bg-white/10 active:scale-[0.98] transition cursor-pointer flex flex-col gap-2"
                    : "relative flex items-center gap-3 p-2 rounded-lg bg-white/5 hover:bg-white/10 active:bg-white/15 transition cursor-pointer"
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

                <div className="min-w-0 flex-1 pr-6">
                  <p className="text-sm font-bold text-white truncate">
                    {pl.name}
                  </p>
                  <p className="text-[11px] text-neutral-400">
                    {pl.tracks?.length || 0}{" "}
                    {pl.tracks?.length === 1 ? "song" : "songs"}
                  </p>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuPlaylist(pl);
                  }}
                  className={`p-1.5 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition ${
                    viewMode === "grid"
                      ? "absolute top-2 right-2 bg-black/50"
                      : ""
                  }`}
                  title="Playlist options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Action Sheet Modal (Edit / Delete Playlist) */}
        {menuPlaylist && (
          <div
            onClick={() => setMenuPlaylist(null)}
            className="fixed inset-0 z-[10000] bg-black/70 backdrop-blur-sm flex items-end justify-center p-4 animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#242424] border border-white/10 rounded-2xl p-3 space-y-1 shadow-2xl animate-in slide-in-from-bottom-6 duration-200"
            >
              <p className="text-xs font-bold text-neutral-400 px-3 py-1.5 truncate">
                {menuPlaylist.name}
              </p>
              <button
                onClick={() => openEditModal(menuPlaylist)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                <Edit3 className="w-4 h-4 text-neutral-400" />
                <span>Edit Playlist</span>
              </button>
              <button
                onClick={() => handleDeletePlaylist(menuPlaylist)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Playlist</span>
              </button>
            </div>
          </div>
        )}

        {/* Create / Edit Playlist Modal (Name + Cover Photo) */}
        {isModalOpen && (
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 z-[10001] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          >
            <form
              onSubmit={handleSavePlaylist}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-[#242424] border border-white/10 rounded-2xl p-5 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  {editingPlaylist ? "Edit Playlist" : "Create Playlist"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-full text-neutral-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                type="file"
                ref={coverInputRef}
                accept="image/*"
                onChange={handleCoverSelect}
                className="hidden"
              />

              <div className="flex items-center gap-4">
                <div
                  onClick={() => coverInputRef.current?.click()}
                  className="relative w-16 h-16 rounded-lg overflow-hidden bg-neutral-800 border border-neutral-700 flex items-center justify-center flex-shrink-0 cursor-pointer group"
                >
                  {coverPreview ? (
                    <img
                      src={coverPreview}
                      alt="Playlist cover"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Music2 className="w-6 h-6 text-neutral-500" />
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                    <Camera className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-xs text-neutral-400">
                  <p className="font-semibold text-white">Cover Photo</p>
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    style={{ color: currentTheme.primary }}
                    className="text-[11px] font-bold hover:underline mt-0.5"
                  >
                    {coverPreview ? "Change photo" : "Choose photo"}
                  </button>
                </div>
              </div>

              <input
                type="text"
                required
                autoFocus
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                placeholder="Playlist name..."
                className="w-full bg-[#161616] text-white text-sm px-3.5 py-2.5 rounded-xl border border-neutral-700 focus:border-white/40 outline-none"
              />

              <button
                type="submit"
                disabled={isSubmitting}
                style={{ backgroundColor: currentTheme.primary }}
                className="w-full py-2.5 rounded-full text-black font-extrabold text-xs hover:opacity-90 active:scale-95 transition disabled:opacity-50"
              >
                {isSubmitting
                  ? "Saving..."
                  : editingPlaylist
                  ? "Save Changes"
                  : "Create"}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Full-Screen Playlist Cover Adjuster */}
      <ImageCropModal
        isOpen={!!rawCoverSrc}
        imageSrc={rawCoverSrc}
        cropShape="rect"
        confirmLabel="Use photo"
        onCancel={() => setRawCoverSrc(null)}
        onCropComplete={(blob, previewUrl) => {
          setCoverFile(new File([blob], "cover.jpg", { type: "image/jpeg" }));
          setCoverPreview(previewUrl);
          setRawCoverSrc(null);
        }}
      />
    </>
  );
}