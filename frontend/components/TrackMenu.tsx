"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  MoreHorizontal,
  Plus,
  Trash2,
  Check,
  ChevronRight,
  ChevronLeft,
  Edit2,
  X,
  Camera,
  Music2,
} from "lucide-react";
import api from "../utils/api";
import { useTheme } from "../context/ThemeContext";

interface PlaylistSummary {
  id: number;
  name: string;
  coverUrl?: string | null;
}

interface TrackMenuProps {
  trackId: string;
  trackTitle: string;
  trackArtist?: string;
  trackCoverUrl?: string;
  onTrackUpdated?: () => void;
  onTrackDeleted?: () => void;
  dropDirection?: "up" | "down";
}

export default function TrackMenu({
  trackId,
  trackTitle,
  trackArtist = "",
  trackCoverUrl = "",
  onTrackUpdated,
  onTrackDeleted,
  dropDirection = "down",
}: TrackMenuProps) {
  const { currentTheme } = useTheme();

  // Smooth open/close animation state
  const [isOpen, setIsOpen] = useState(false);
  const [isMenuRendered, setIsMenuRendered] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);

  // In-place submenu: "main" | "playlists"
  const [menuView, setMenuView] = useState<"main" | "playlists">("main");
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [addedPlaylistId, setAddedPlaylistId] = useState<number | null>(null);

  // Edit Modal States
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(trackTitle);
  const [editArtist, setEditArtist] = useState(trackArtist);
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null);
  const [previewCover, setPreviewCover] = useState<string>(trackCoverUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const menuRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Smooth mount/unmount animation for the dropdown
  useEffect(() => {
    if (isOpen) {
      setIsMenuRendered(true);
      const raf = requestAnimationFrame(() => setIsMenuVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setIsMenuVisible(false);
      const timer = setTimeout(() => {
        setIsMenuRendered(false);
        setMenuView("main");
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const fetchPlaylists = async () => {
    setLoadingPlaylists(true);
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await api.get("/api/playlists", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setPlaylists(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch playlists:", err);
      setPlaylists([]);
    } finally {
      setLoadingPlaylists(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchPlaylists();
    }
  }, [isOpen]);

  useEffect(() => {
    setEditTitle(trackTitle);
    setEditArtist(trackArtist);
    setPreviewCover(trackCoverUrl);
  }, [trackTitle, trackArtist, trackCoverUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddToPlaylist = async (
    playlistId: number,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await api.post(
        `/api/playlists/${playlistId}/tracks/${trackId}`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      setAddedPlaylistId(playlistId);
      setTimeout(() => {
        setAddedPlaylistId(null);
        setIsOpen(false);
      }, 700);
    } catch (err) {
      console.error("Failed to add track to playlist:", err);
    }
  };

  const handleDeleteTrack = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Permanently delete "${trackTitle}"?`)) return;
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await api.delete(`/api/tracks/${trackId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setIsOpen(false);
      if (onTrackDeleted) onTrackDeleted();
    } catch (err) {
      console.error("Failed to delete track:", err);
    }
  };

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditCoverFile(file);
      setPreviewCover(URL.createObjectURL(file));
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editArtist.trim()) {
      setErrorMessage("Title and Artist cannot be blank.");
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    const formData = new FormData();
    formData.append("title", editTitle.trim());
    formData.append("artist", editArtist.trim());
    if (editCoverFile) {
      formData.append("cover", editCoverFile);
    }
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await api.patch(`/api/tracks/${trackId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      setIsEditOpen(false);
      setIsOpen(false);
      if (onTrackUpdated) onTrackUpdated();
    } catch {
      setErrorMessage("Failed to update track details.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className="p-1 text-neutral-400 hover:text-white transition active:scale-90"
        title="More options"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {/* Smooth Animated Dropdown Menu */}
      {isMenuRendered && (
        <div
          style={{
            transition:
              "opacity 200ms cubic-bezier(0.16, 1, 0.3, 1), transform 200ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className={`absolute right-0 w-52 bg-[#262626] border border-white/10 rounded-xl shadow-2xl p-1.5 z-[10005] overflow-hidden ${
            dropDirection === "up"
              ? `bottom-full mb-2 origin-bottom-right ${
                  isMenuVisible
                    ? "opacity-100 scale-100 translate-y-0"
                    : "opacity-0 scale-95 translate-y-2 pointer-events-none"
                }`
              : `top-full mt-2 origin-top-right ${
                  isMenuVisible
                    ? "opacity-100 scale-100 translate-y-0"
                    : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
                }`
          }`}
        >
          {menuView === "main" ? (
            <div className="space-y-0.5 animate-in fade-in slide-in-from-left-2 duration-150">
              {/* Edit Song Option */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  setIsEditOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-neutral-200 hover:bg-white/10 hover:text-white transition text-left"
              >
                <Edit2 className="w-3.5 h-3.5 text-neutral-400" />
                <span>Edit details</span>
              </button>

              {/* Open In-Place Playlists View */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuView("playlists");
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-neutral-200 hover:bg-white/10 hover:text-white transition text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Plus className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Add to playlist</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>

              <div className="my-1 border-t border-white/10" />

              {/* Delete Track */}
              <button
                type="button"
                onClick={handleDeleteTrack}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-500/10 transition text-left"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete from library</span>
              </button>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-right-2 duration-150">
              {/* Back Header */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuView("main");
                }}
                className="w-full flex items-center gap-1.5 px-2 py-1.5 mb-1 border-b border-white/10 text-[11px] font-bold text-neutral-400 hover:text-white transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              {/* Playlists List */}
              <div className="max-h-48 overflow-y-auto space-y-0.5">
                {loadingPlaylists ? (
                  <div className="px-3 py-3 text-[11px] text-neutral-400 text-center">
                    Loading...
                  </div>
                ) : playlists.length === 0 ? (
                  <div className="px-3 py-3 text-[11px] text-neutral-400 text-center">
                    No playlists created yet
                  </div>
                ) : (
                  playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={(e) => handleAddToPlaylist(pl.id, e)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white transition text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded bg-neutral-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {pl.coverUrl ? (
                            <img
                              src={pl.coverUrl}
                              alt={pl.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Music2 className="w-3 h-3 text-neutral-500" />
                          )}
                        </div>
                        <span className="truncate">{pl.name}</span>
                      </div>
                      {addedPlaylistId === pl.id && (
                        <Check
                          className="w-3.5 h-3.5 flex-shrink-0"
                          style={{ color: currentTheme.primary }}
                        />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Track Modal */}
      {isEditOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setIsEditOpen(false);
          }}
          className="fixed inset-0 z-[100000] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#242424] border border-neutral-700 rounded-2xl w-full max-w-md p-6 relative shadow-2xl text-white animate-in zoom-in-95 duration-200"
          >
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-700 text-neutral-400 hover:text-white transition"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold mb-4 pr-8">Edit Track Details</h3>

            {errorMessage && (
              <div className="mb-4 p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleCoverSelect}
                className="hidden"
              />

              {/* Cover Preview & Change */}
              <div className="flex items-center gap-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-20 h-20 rounded-md overflow-hidden bg-neutral-800 border border-neutral-700 group cursor-pointer flex-shrink-0"
                >
                  {previewCover ? (
                    <img
                      src={previewCover}
                      alt={editTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 transition">
                    <Camera className="w-5 h-5 text-white" />
                    <span className="text-[10px] font-semibold text-white">
                      Change
                    </span>
                  </div>
                </div>
                <div className="text-xs text-neutral-400">
                  <p className="font-semibold text-white">Cover Artwork</p>
                  <p className="text-[11px] mt-0.5">
                    Click preview image to upload a new cover.
                  </p>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-[#181818] text-white text-xs px-3 py-2.5 rounded-md border border-neutral-700 focus:border-white/40 outline-none"
                />
              </div>

              {/* Artist */}
              <div>
                <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Artist
                </label>
                <input
                  type="text"
                  required
                  value={editArtist}
                  onChange={(e) => setEditArtist(e.target.value)}
                  className="w-full bg-[#181818] text-white text-xs px-3 py-2.5 rounded-md border border-neutral-700 focus:border-white/40 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex-1 py-2.5 bg-neutral-700 hover:bg-neutral-600 rounded-full text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{ backgroundColor: currentTheme.primary }}
                  className="flex-1 py-2.5 hover:opacity-90 active:scale-95 text-black rounded-full text-xs font-extrabold flex items-center justify-center disabled:opacity-50 transition"
                >
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}