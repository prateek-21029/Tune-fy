"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search as SearchIcon,
  Play,
  Pause,
  Heart,
  Music,
  X,
  Sparkles,
  PlusCircle,
  CheckCircle2,
} from "lucide-react";
import TopHeader from "../../components/TopHeader";
import TrackMenu from "../../components/TrackMenu";
import UploadModal from "../../components/UploadModal";
import api from "../../utils/api";
import { useAudio, Track } from "../../context/AudioContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const GENRES = [
  { name: "Pop", color: "from-pink-600 to-rose-700" },
  { name: "Hip-Hop", color: "from-amber-600 to-orange-700" },
  { name: "Rock", color: "from-red-600 to-red-800" },
  { name: "Electronic", color: "from-blue-600 to-indigo-700" },
  { name: "Lo-Fi / Chill", color: "from-teal-600 to-emerald-700" },
  { name: "Acoustic", color: "from-purple-600 to-violet-800" },
  { name: "Synthwave", color: "from-fuchsia-600 to-purple-800" },
  { name: "Ambient", color: "from-sky-600 to-cyan-800" },
];

interface OnlineTrackCandidate {
  title: string;
  artist: string;
  coverUrl: string | null;
}

function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return "3:20";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function SearchPage() {
  const router = useRouter();
  const { currentTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [allTracks, setAllTracks] = useState<Track[]>([]);
  const [onlineResults, setOnlineResults] = useState<OnlineTrackCandidate[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  // Pre-filled Upload Modal state when clicking "Add to Tune-fy"
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] =
    useState<OnlineTrackCandidate | null>(null);
  const [showAddedToast, setShowAddedToast] = useState(false);

  const { token, user } = useAuth() as any;
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    likedTrackIds,
    toggleLike,
  } = useAudio();

  const getAuthHeaders = useCallback(() => {
    const activeToken =
      token ||
      (typeof window !== "undefined" ? localStorage.getItem("token") : null);
    return activeToken ? { Authorization: `Bearer ${activeToken}` } : {};
  }, [token]);

  const fetchTracks = useCallback(async () => {
    try {
      const res = await api.get("/api/tracks", {
        headers: getAuthHeaders(),
      });
      setAllTracks(res.data);
    } catch (err) {
      console.error("Failed to load tracks:", err);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks, user]);

  // Local library filter
  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
    );
  }, [query, allTracks]);

  // Query Spotify / iTunes candidates so user can pick the exact song
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingOnline(true);
      try {
        // Query Apple Music / iTunes directly for top 6 exact candidates
        const res = await fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            q
          )}&media=music&entity=song&limit=6`
        );
        const data = await res.json();
        if (Array.isArray(data.results)) {
          const candidates: OnlineTrackCandidate[] = data.results.map(
            (item: any) => ({
              title: item.trackName,
              artist: item.artistName,
              coverUrl: item.artworkUrl100
                ? item.artworkUrl100.replace("100x100bb", "600x600bb")
                : null,
            })
          );
          setOnlineResults(candidates);
        } else {
          setOnlineResults([]);
        }
      } catch {
        setOnlineResults([]);
      } finally {
        setIsSearchingOnline(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const handleOpenAddCandidate = (candidate: OnlineTrackCandidate) => {
    setSelectedCandidate(candidate);
    setIsUploadOpen(true);
  };

  const handleUploadComplete = () => {
    fetchTracks();
    setShowAddedToast(true);
    setTimeout(() => setShowAddedToast(false), 4500);
  };

  const topResult = filteredTracks[0] || null;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#121212] select-none overflow-y-auto">
      <TopHeader />

      {/* Upload Success Toast */}
      {showAddedToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[10002] max-w-sm sm:max-w-md w-[90%] bg-[#1e1e1e]/95 border border-white/10 backdrop-blur-md rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3 text-white select-none animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3 overflow-hidden">
            <CheckCircle2
              className="w-5 h-5 flex-shrink-0"
              style={{ color: currentTheme.primary }}
            />
            <p className="text-xs sm:text-sm font-medium text-neutral-200">
              Song uploaded Successfully. View in{" "}
              <button
                onClick={() => {
                  setShowAddedToast(false);
                  router.push("/playlist/uploads");
                }}
                style={{ color: currentTheme.primary }}
                className="font-bold underline hover:opacity-80 transition inline"
              >
                Uploaded songs
              </button>
            </p>
          </div>
          <button
            onClick={() => setShowAddedToast(false)}
            className="p-1 rounded-full text-neutral-400 hover:text-white hover:bg-white/10 transition flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Modal pre-filled with user's selected Spotify song */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => {
          setIsUploadOpen(false);
          setSelectedCandidate(null);
        }}
        onUploadSuccess={handleUploadComplete}
        initialTitle={selectedCandidate?.title}
        initialArtist={selectedCandidate?.artist}
        initialCoverUrl={selectedCandidate?.coverUrl || undefined}
      />

      <div className="p-6 md:p-8 pt-2 space-y-6">
        {/* Search Input Bar */}
        <div className="relative max-w-md">
          <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search your songs or find new tracks to add..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-[#242424] hover:bg-[#2a2a2a] focus:bg-[#2a2a2a] text-white text-xs font-medium placeholder-neutral-400 pl-10 pr-9 py-3 rounded-full border border-transparent focus:border-white/20 outline-none transition shadow-inner"
          />
          {query.trim() && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white transition"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Search Results Active */}
        {query.trim() !== "" ? (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white tracking-tight">
                Results for &quot;{query}&quot;
              </h2>
              {filteredTracks.length > 0 && (
                <span className="text-xs text-neutral-400">
                  {filteredTracks.length}{" "}
                  {filteredTracks.length === 1 ? "track" : "tracks"} in library
                </span>
              )}
            </div>

            {/* 1. Local Library Matches */}
            {filteredTracks.length === 0 ? (
              <div className="text-neutral-400 text-sm bg-white/5 border border-dashed border-neutral-800 rounded-xl p-6 text-center">
                <p className="font-semibold text-white mb-1">
                  No songs found in your library matching &quot;{query}&quot;
                </p>
                <p className="text-xs text-neutral-400">
                  Select a match below to attach your audio file and add it to Tune-fy.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {topResult && (
                  <div
                    onClick={() => playTrack(topResult, filteredTracks)}
                    className="md:col-span-5 bg-[#181818] hover:bg-[#282828] p-5 rounded-xl transition duration-300 group cursor-pointer relative flex flex-col justify-between shadow-sm"
                  >
                    <div className="relative w-24 h-24 mb-4 rounded-lg overflow-hidden shadow-lg bg-neutral-800">
                      <img
                        src={topResult.coverUrl}
                        alt={topResult.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1 block">
                        In Your Library
                      </span>
                      <h3 className="text-2xl font-black text-white truncate">
                        {topResult.title}
                      </h3>
                      <p className="text-xs text-neutral-400 mt-1 truncate">
                        Song •{" "}
                        <span className="text-white font-medium">
                          {topResult.artist}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (currentTrack?.id === topResult.id) {
                          togglePlay();
                        } else {
                          playTrack(topResult, filteredTracks);
                        }
                      }}
                      style={{ backgroundColor: currentTheme.primary }}
                      className={`absolute bottom-5 right-5 w-12 h-12 rounded-full text-black flex items-center justify-center shadow-xl transition-all duration-300 ${
                        currentTrack?.id === topResult.id && isPlaying
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
                      } hover:scale-105 active:scale-95`}
                    >
                      {currentTrack?.id === topResult.id && isPlaying ? (
                        <Pause className="w-5 h-5 fill-black text-black" />
                      ) : (
                        <Play className="w-5 h-5 fill-black text-black translate-x-0.5" />
                      )}
                    </button>
                  </div>
                )}

                <div className="md:col-span-7 space-y-1">
                  <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                    Library Tracks
                  </h4>
                  {filteredTracks.slice(0, 4).map((track) => {
                    const isCurrent = currentTrack?.id === track.id;
                    const isLiked = likedTrackIds.includes(track.id);
                    return (
                      <div
                        key={track.id}
                        onClick={() => playTrack(track, filteredTracks)}
                        className={`flex items-center justify-between p-2 rounded-md hover:bg-white/10 transition group cursor-pointer ${
                          isCurrent ? "bg-white/5" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3 overflow-hidden flex-1 mr-3">
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            className="w-10 h-10 rounded object-cover flex-shrink-0 bg-neutral-800"
                          />
                          <div className="overflow-hidden">
                            <p
                              style={{
                                color: isCurrent
                                  ? currentTheme.primary
                                  : "white",
                              }}
                              className="text-xs font-semibold truncate"
                            >
                              {track.title}
                            </p>
                            <p className="text-[11px] text-neutral-400 truncate">
                              {track.artist}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLike(track.id);
                            }}
                            className="p-1 text-neutral-400 hover:text-white transition"
                          >
                            <Heart
                              className="w-3.5 h-3.5"
                              style={{
                                fill: isLiked ? currentTheme.primary : "none",
                                color: isLiked
                                  ? currentTheme.primary
                                  : "currentColor",
                              }}
                            />
                          </button>
                          <span className="text-[11px] text-neutral-400 font-mono">
                            {formatDuration(track.duration || 0)}
                          </span>
                          {user && track.userId === user.id && (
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
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Spotify / iTunes Discovery Candidates ("Add to Tune-fy to listen") */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="w-4 h-4"
                  style={{ color: currentTheme.primary }}
                />
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Add from Spotify / Catalog
                </h3>
              </div>

              {isSearchingOnline ? (
                <p className="text-xs text-neutral-400 animate-pulse">
                  Searching catalog matches...
                </p>
              ) : onlineResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {onlineResults.map((item, idx) => (
                    <div
                      key={`${item.title}-${item.artist}-${idx}`}
                      className="bg-[#181818] hover:bg-[#222222] border border-white/5 p-3 rounded-xl flex items-center justify-between gap-3 transition"
                    >
                      <div className="flex items-center gap-3 overflow-hidden flex-1">
                        {item.coverUrl ? (
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            className="w-12 h-12 rounded-md object-cover flex-shrink-0 shadow"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md bg-neutral-800 flex items-center justify-center flex-shrink-0">
                            <Music className="w-5 h-5 text-neutral-500" />
                          </div>
                        )}
                        <div className="overflow-hidden">
                          <p className="text-xs font-bold text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-neutral-400 truncate">
                            {item.artist}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenAddCandidate(item)}
                        style={{
                          backgroundColor: `${currentTheme.primary}20`,
                          color: currentTheme.primary,
                          borderColor: `${currentTheme.primary}40`,
                        }}
                        className="px-3 py-1.5 rounded-full border text-[11px] font-bold flex items-center gap-1 hover:opacity-90 active:scale-95 transition flex-shrink-0"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Add to Tune-fy</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500">
                  No external catalog matches found for &quot;{query}&quot;.
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Browse All Genres */
          <div>
            <h2 className="text-xl font-bold text-white mb-4 tracking-tight">
              Browse all
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {GENRES.map((genre) => (
                <div
                  key={genre.name}
                  onClick={() => setQuery(genre.name.split("/")[0].trim())}
                  className={`h-28 rounded-lg p-4 bg-gradient-to-br ${genre.color} flex justify-between overflow-hidden relative cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition shadow-md group`}
                >
                  <span className="font-extrabold text-base text-white">
                    {genre.name}
                  </span>
                  <Music className="w-12 h-12 text-black/25 absolute -bottom-2 -right-2 rotate-12 group-hover:scale-110 transition" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}