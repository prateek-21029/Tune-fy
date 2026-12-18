"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Pause,
  Heart,
  Music2,
  Clock,
  FolderHeart,
  CheckCircle2,
  X,
  RotateCcw,
} from "lucide-react";
import api from "../utils/api";
import TrackMenu from "../components/TrackMenu";
import UploadModal from "../components/UploadModal";
import TopHeader from "../components/TopHeader";
import { useAudio, Track } from "../context/AudioContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

interface PlaylistSummary {
  id: number;
  name: string;
  coverUrl?: string | null;
  tracks: Track[];
}

export default function Home() {
  const { currentTheme } = useTheme();
  const router = useRouter();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [showUploadToast, setShowUploadToast] = useState(false);
  const [recentTrackIds, setRecentTrackIds] = useState<string[]>([]);

  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    likedTrackIds,
    toggleLike,
  } = useAudio();
  const { user, token, openAuthModal } = useAuth() as any;

  // Real-time synchronization of Recently Played tracks
  const loadRecentTrackIds = useCallback(() => {
    try {
      const stored = localStorage.getItem("tunefy_recent_tracks");
      if (stored) {
        setRecentTrackIds(JSON.parse(stored));
      }
    } catch {
      setRecentTrackIds([]);
    }
  }, []);

  useEffect(() => {
    loadRecentTrackIds();
    window.addEventListener("storage", loadRecentTrackIds);
    return () => window.removeEventListener("storage", loadRecentTrackIds);
  }, [loadRecentTrackIds, currentTrack]);

  const fetchTracks = useCallback(async () => {
    try {
      const res = await api.get("/api/tracks");
      setTracks(res.data);
    } catch (err) {
      console.error("Failed to load tracks:", err);
    }
  }, []);

  const fetchPlaylists = useCallback(async () => {
    try {
      const res = await api.get("/api/playlists");
      setPlaylists(res.data);
    } catch (err) {
      console.error("Failed to load playlists:", err);
    }
  }, []);

  useEffect(() => {
    fetchTracks();
    fetchPlaylists();
  }, [fetchTracks, fetchPlaylists, user, token]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const activeDisplayName = user ? user.displayName || user.username : "";

  // Recently played tracks
  const recentlyPlayedTracks = useMemo(() => {
    if (!user) return tracks.slice(0, 12);
    if (recentTrackIds.length > 0) {
      const trackMap = new Map(tracks.map((t) => [t.id, t]));
      const resolved = recentTrackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is Track => t !== undefined);
      if (resolved.length > 0) return resolved.slice(0, 12);
    }
    return tracks.slice(0, 12);
  }, [user, tracks, recentTrackIds]);

  // Jump Back In: tracks not at the very top of recent history
  const jumpBackInTracks = useMemo(() => {
    const recentSet = new Set(recentlyPlayedTracks.slice(0, 3).map((t) => t.id));
    const others = tracks.filter((t) => !recentSet.has(t.id));
    return (others.length > 0 ? others : tracks).slice(0, 6);
  }, [tracks, recentlyPlayedTracks]);

  const handleUploadSuccess = () => {
    fetchTracks();
    setShowUploadToast(true);
    setTimeout(() => setShowUploadToast(false), 4500);
  };

  // Up to 2 custom playlists to complete the compact 2x2 top grid
  const topPlaylists = playlists.slice(0, 2);

  return (
    <div
      style={{
        background: `linear-gradient(to bottom, ${currentTheme.gradientFrom}28 0%, #171717 35%, #121212 100%)`,
      }}
      className="flex-1 flex flex-col min-h-0 select-none overflow-y-auto"
    >
      <TopHeader />

      {/* Upload Success Toast */}
      {showUploadToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[10002] max-w-sm w-[90%] bg-[#1e1e1e]/95 border border-white/10 backdrop-blur-md rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3 text-white animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3 overflow-hidden">
            <CheckCircle2
              className="w-5 h-5 flex-shrink-0"
              style={{ color: currentTheme.primary }}
            />
            <p className="text-xs font-medium text-neutral-200">
              Song uploaded. View in{" "}
              <button
                onClick={() => {
                  setShowUploadToast(false);
                  router.push("/playlist/uploads");
                }}
                style={{ color: currentTheme.primary }}
                className="font-bold underline"
              >
                Uploaded songs
              </button>
            </p>
          </div>
          <button
            onClick={() => setShowUploadToast(false)}
            className="p-1 rounded-full text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />

      <div
        className={`px-4 pt-1 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
          currentTrack ? "pb-44" : "pb-24"
        }`}
      >
        {/* Greeting */}
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {user ? `${greeting}, ${activeDisplayName}` : greeting}
          </h1>
          {!user && (
            <p className="text-xs text-neutral-400 mt-1">
              Log in to access your personal collection.
            </p>
          )}
        </div>

        {/* Compact 2x2 Quick-Access Grid (4 tiles total) */}
        <div className="grid grid-cols-2 gap-2">
          {/* Tile 1: Liked Songs */}
          <div
            onClick={() => {
              if (!user) {
                if (typeof openAuthModal === "function") openAuthModal();
                return;
              }
              router.push("/playlist/liked");
            }}
            className="flex items-center bg-white/10 hover:bg-white/15 active:scale-[0.98] rounded-md overflow-hidden transition cursor-pointer h-13"
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${currentTheme.gradientFrom}, #450af5)`,
              }}
              className="w-13 h-13 flex items-center justify-center flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="px-2.5 font-bold text-xs text-white line-clamp-2 leading-tight">
              Liked Songs
            </span>
          </div>

          {/* Tile 2: Uploaded Songs */}
          <div
            onClick={() => {
              if (!user) {
                if (typeof openAuthModal === "function") openAuthModal();
                return;
              }
              router.push("/playlist/uploads");
            }}
            className="flex items-center bg-white/10 hover:bg-white/15 active:scale-[0.98] rounded-md overflow-hidden transition cursor-pointer h-13"
          >
            <div
              style={{
                background: `linear-gradient(135deg, ${currentTheme.gradientFrom}, #107c41)`,
              }}
              className="w-13 h-13 flex items-center justify-center flex-shrink-0"
            >
              <FolderHeart className="w-5 h-5 text-white" />
            </div>
            <span className="px-2.5 font-bold text-xs text-white line-clamp-2 leading-tight">
              Uploads
            </span>
          </div>

          {/* Tiles 3 & 4: First 2 Custom Playlists */}
          {topPlaylists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => router.push(`/playlist/${pl.id}`)}
              className="flex items-center bg-white/10 hover:bg-white/15 active:scale-[0.98] rounded-md overflow-hidden transition cursor-pointer h-13"
            >
              <div className="w-13 h-13 bg-neutral-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
                {pl.coverUrl ? (
                  <img
                    src={pl.coverUrl}
                    alt={pl.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Music2 className="w-5 h-5 text-neutral-500" />
                )}
              </div>
              <span className="px-2.5 font-bold text-xs text-white line-clamp-2 leading-tight">
                {pl.name}
              </span>
            </div>
          ))}
        </div>

        {/* Jump Back In (compact vertical list) */}
        {jumpBackInTracks.length > 0 && (
          <section className="animate-in fade-in slide-in-from-bottom-3 duration-500">
            <div className="flex items-center gap-2 mb-3">
              <RotateCcw
                className="w-4 h-4"
                style={{ color: currentTheme.primary }}
              />
              <h2 className="text-base font-bold text-white tracking-tight">
                Jump Back In
              </h2>
            </div>
            <div className="space-y-1.5">
              {jumpBackInTracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                const isLiked = likedTrackIds.includes(track.id);
                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track, jumpBackInTracks)}
                    className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition cursor-pointer"
                  >
                    <img
                      src={track.coverUrl}
                      alt={track.title}
                      className="w-11 h-11 rounded object-cover bg-neutral-800 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-bold truncate"
                        style={{
                          color: isCurrent ? currentTheme.primary : "white",
                        }}
                      >
                        {track.title}
                      </p>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {track.artist}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!user) {
                          if (typeof openAuthModal === "function")
                            openAuthModal();
                          return;
                        }
                        toggleLike(track.id);
                      }}
                      className="p-1.5 text-neutral-400"
                    >
                      <Heart
                        className="w-4 h-4"
                        style={{
                          fill: isLiked ? currentTheme.primary : "none",
                          color: isLiked
                            ? currentTheme.primary
                            : "currentColor",
                        }}
                      />
                    </button>
                    {user && track.userId == user.id && (
                      <TrackMenu
                        trackId={track.id}
                        trackTitle={track.title}
                        trackArtist={track.artist}
                        trackCoverUrl={track.coverUrl}
                        onTrackUpdated={fetchTracks}
                        onTrackDeleted={fetchTracks}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Recently Played (compact horizontal scroll row) */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Clock
                className="w-4 h-4"
                style={{ color: currentTheme.primary }}
              />
              <h2 className="text-base font-bold text-white tracking-tight">
                Recently Played
              </h2>
            </div>
          </div>

          {recentlyPlayedTracks.length === 0 ? (
            <div className="text-neutral-400 text-xs py-8 bg-white/5 rounded-xl text-center border border-dashed border-neutral-800">
              No songs played yet. Tap Upload below to add your first song!
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
              {recentlyPlayedTracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => playTrack(track, recentlyPlayedTracks)}
                    className="w-28 flex-shrink-0 cursor-pointer group"
                  >
                    <div className="relative aspect-square w-full mb-1.5 rounded-md overflow-hidden bg-neutral-800 shadow">
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCurrent) {
                            togglePlay();
                          } else {
                            playTrack(track, recentlyPlayedTracks);
                          }
                        }}
                        style={{ backgroundColor: currentTheme.primary }}
                        className={`absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition ${
                          isCurrent && isPlaying
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-black text-black" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-black text-black translate-x-0.5" />
                        )}
                      </button>
                    </div>
                    <p
                      className="text-xs font-bold truncate"
                      style={{
                        color: isCurrent ? currentTheme.primary : "white",
                      }}
                    >
                      {track.title}
                    </p>
                    <p className="text-[11px] text-neutral-400 truncate">
                      {track.artist}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}