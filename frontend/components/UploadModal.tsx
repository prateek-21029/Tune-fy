"use client";

import React, { useState, useEffect } from "react";
import api from "../utils/api";
import {
  X,
  UploadCloud,
  Search,
  Image as ImageIcon,
  LogIn,
  Check,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { saveTrackToLocalVault } from "../utils/localVault";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
  initialTitle?: string;
  initialArtist?: string;
  initialCoverUrl?: string;
}

interface SearchCandidate {
  title: string;
  artist: string;
  coverUrl: string | null;
}

export default function UploadModal({
  isOpen,
  onClose,
  onUploadSuccess,
  initialTitle,
  initialArtist,
  initialCoverUrl,
}: UploadModalProps) {
  const { user, token, openAuthModal } = useAuth() as any;
  const { currentTheme } = useTheme();

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [fetchedCoverUrl, setFetchedCoverUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [detectedDuration, setDetectedDuration] = useState<number>(210);

  // Two modes: "auto" (auto-fetch best match) | "manual" (separate search box to override)
  const [matchMode, setMatchMode] = useState<"auto" | "manual">("auto");
  const [manualQuery, setManualQuery] = useState("");
  const [searchCandidates, setSearchCandidates] = useState<SearchCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [autoFetchNote, setAutoFetchNote] = useState("");

  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  // Sync pre-filled candidate data when opened from Search -> "Add to Tune-fy"
  useEffect(() => {
    if (isOpen) {
      if (initialTitle) setTitle(initialTitle);
      if (initialArtist) setArtist(initialArtist);
      if (initialCoverUrl) {
        setFetchedCoverUrl(initialCoverUrl);
        setCoverFile(null);
      }
      setSearchCandidates([]);
      setAutoFetchNote("");
      setManualQuery("");
    }
  }, [isOpen, initialTitle, initialArtist, initialCoverUrl]);

  if (!isOpen) return null;

  const resetForm = () => {
    setAudioFile(null);
    setCoverFile(null);
    setFetchedCoverUrl(null);
    setTitle("");
    setArtist("");
    setManualQuery("");
    setMatchMode("auto");
    setSearchCandidates([]);
    setAutoFetchNote("");
    setErrorMsg("");
    setShowLoginPrompt(false);
  };

  // Helper: fetch catalog candidates from iTunes/Spotify metadata API
  const fetchCatalogMatches = async (
    query: string,
    limit = 6
  ): Promise<SearchCandidate[]> => {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(
        query
      )}&media=music&entity=song&limit=${limit}`
    );
    const data = await res.json();
    if (!Array.isArray(data.results)) return [];
    return data.results.map((item: any) => ({
      title: item.trackName,
      artist: item.artistName,
      coverUrl: item.artworkUrl100
        ? item.artworkUrl100.replace("100x100bb", "600x600bb")
        : null,
    }));
  };

  // Mode 1: Auto-Fetch single best match and apply immediately
  const handleAutoFetch = async (overrideQuery?: string) => {
    const query = (overrideQuery ?? `${title} ${artist}`).trim();
    if (!query) return;

    setIsSearching(true);
    setErrorMsg("");
    setAutoFetchNote("");
    try {
      const results = await fetchCatalogMatches(query, 1);
      if (results.length > 0) {
        const best = results[0];
        setTitle(best.title);
        setArtist(best.artist);
        if (best.coverUrl) {
          setFetchedCoverUrl(best.coverUrl);
          setCoverFile(null);
        }
        setAutoFetchNote(`Auto-matched: ${best.title} — ${best.artist}`);
      } else {
        setAutoFetchNote("No automatic match found. Try Manual Search.");
      }
    } catch {
      setErrorMsg("Could not auto-fetch metadata.");
    } finally {
      setIsSearching(false);
    }
  };

  // Mode 2: Manual Search with separate query (can be a totally different song!)
  const handleManualSearch = async () => {
    const q = manualQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setErrorMsg("");
    setSearchCandidates([]);
    try {
      const results = await fetchCatalogMatches(q, 6);
      setSearchCandidates(results);
      if (results.length === 0) {
        setErrorMsg(`No matches found for "${q}".`);
      }
    } catch {
      setErrorMsg("Could not fetch search suggestions.");
    } finally {
      setIsSearching(false);
    }
  };

  // Clicking a manual result overrides Title, Artist, and Cover with the chosen song
  const handleSelectCandidate = (cand: SearchCandidate) => {
    setTitle(cand.title);
    setArtist(cand.artist);
    if (cand.coverUrl) {
      setFetchedCoverUrl(cand.coverUrl);
      setCoverFile(null);
    }
    setAutoFetchNote(`Overridden with: ${cand.title} — ${cand.artist}`);
    setSearchCandidates([]);
  };

  const handleAudioSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAudioFile(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, "");

    // Only fill title if not already pre-filled
    if (!title.trim()) {
      setTitle(cleanName);
    }

    // Read duration
    const tempAudio = new Audio();
    tempAudio.src = URL.createObjectURL(file);
    tempAudio.onloadedmetadata = () => {
      if (tempAudio.duration && !isNaN(tempAudio.duration)) {
        setDetectedDuration(Math.round(tempAudio.duration));
      }
      URL.revokeObjectURL(tempAudio.src);
    };
    tempAudio.onerror = () => setDetectedDuration(210);

    // If user is in Auto-Fetch mode and didn't pre-fill from Search, auto-fetch now
    if (matchMode === "auto" && !initialTitle) {
      handleAutoFetch(cleanName);
    }
  };

  const handleManualCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setFetchedCoverUrl(URL.createObjectURL(file));
    }
  };

  const handleOpenLogin = () => {
    onClose();
    if (typeof openAuthModal === "function") {
      openAuthModal();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setShowLoginPrompt(true);
      return;
    }
    if (!audioFile) {
      setErrorMsg("Please select an audio file from your device.");
      return;
    }
    if (!title.trim() || !artist.trim()) {
      setErrorMsg("Title and Artist are required.");
      return;
    }

    setIsUploading(true);
    setErrorMsg("");

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("artist", artist.trim());
    formData.append("audio", audioFile);
    formData.append("duration", detectedDuration.toString());

    if (coverFile) {
      formData.append("cover", coverFile);
    } else if (fetchedCoverUrl) {
      formData.append("cover_url_str", fetchedCoverUrl);
    }

    try {
      const activeToken =
        token ||
        (typeof window !== "undefined" ? localStorage.getItem("token") : null);

      const headers: Record<string, string> = {
        "Content-Type": "multipart/form-data",
      };
      if (activeToken) {
        headers["Authorization"] = `Bearer ${activeToken}`;
      }

      const uploadRes = await api.post("/api/tracks/upload", formData, {
        headers,
      });
      const createdTrackId = uploadRes?.data?.id || `local_${Date.now()}`;

      // Copy song & artwork into local device TuneFy_Library vault
      let coverBlobToSave: Blob | null = coverFile;
      if (!coverBlobToSave && fetchedCoverUrl) {
        try {
          const imgResp = await fetch(fetchedCoverUrl);
          if (imgResp.ok) coverBlobToSave = await imgResp.blob();
        } catch {}
      }

      await saveTrackToLocalVault({
        id: createdTrackId,
        title: title.trim(),
        artist: artist.trim(),
        duration: detectedDuration,
        audioFile,
        originalAudioName: audioFile.name,
        coverBlob: coverBlobToSave,
      });

      window.dispatchEvent(new Event("tunefy_vault_updated"));

      onUploadSuccess();
      resetForm();
      onClose();
    } catch (err: any) {
      if (err.response?.status === 401) {
        setShowLoginPrompt(true);
      } else {
        const detail = err.response?.data?.detail;
        setErrorMsg(
          typeof detail === "string"
            ? detail
            : "Failed to upload track. Please try again."
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm select-none animate-in fade-in duration-200">
      <div className="bg-[#282828] border border-neutral-700 rounded-2xl w-full max-w-md p-6 relative shadow-2xl text-white max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => {
            resetForm();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-700 text-neutral-400 hover:text-white transition"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-xl font-bold mb-1">Add Song to Tune-fy</h2>
        <p className="text-xs text-neutral-400 mb-4">
          Pick your audio file, then auto-fetch or manually override its song info.
        </p>

        {(!user || showLoginPrompt) && (
          <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-blue-400">
            <span className="font-semibold leading-relaxed">
              Kindly log in to add songs to your personal library.
            </span>
            <button
              type="button"
              onClick={handleOpenLogin}
              style={{ backgroundColor: currentTheme.primary }}
              className="px-3 py-1.5 text-black font-extrabold rounded-full flex items-center gap-1.5 transition flex-shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Log In</span>
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 text-center font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Audio File Selector */}
          <div>
            <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              1. Choose Audio File (.mp3, .mpeg, .wav, .m4a)*
            </label>
            <div className="flex items-center gap-3">
              <label
                style={{ backgroundColor: currentTheme.primary }}
                className="px-3.5 py-2 text-black font-bold text-xs rounded cursor-pointer transition hover:opacity-90 flex-shrink-0"
              >
                Select File
                <input
                  type="file"
                  accept="audio/*,.mp3,.mpeg,.mpg,.wav,.m4a,audio/mpeg,video/mpeg,audio/wav,audio/x-m4a"
                  onChange={handleAudioSelect}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-neutral-300 truncate">
                {audioFile ? audioFile.name : "No audio file selected"}
              </span>
            </div>
          </div>

          {/* 2. Metadata Source Toggle: Auto-Fetch vs Manual Search Override */}
          <div>
              <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                2. Match Song Info (Auto or Manual)
              </label>
              <div className="bg-[#1b1b1b] border border-neutral-700/70 rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-2 gap-1.5 bg-[#121212] p-1 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMatchMode("auto");
                  setSearchCandidates([]);
                  setErrorMsg("");
                }}
                style={
                  matchMode === "auto"
                    ? { backgroundColor: currentTheme.primary, color: "#000" }
                    : undefined
                }
                className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                  matchMode === "auto"
                    ? "shadow"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto-Fetch</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMatchMode("manual");
                  setAutoFetchNote("");
                  setErrorMsg("");
                }}
                style={
                  matchMode === "manual"
                    ? { backgroundColor: currentTheme.primary, color: "#000" }
                    : undefined
                }
                className={`py-1.5 px-2 rounded-md text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                  matchMode === "manual"
                    ? "shadow"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>Manual Search</span>
              </button>
            </div>

            {matchMode === "auto" ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-neutral-400 leading-snug">
                  Automatically matches the uploaded song name from Spotify /
                  catalog.
                </p>
                <button
                  type="button"
                  onClick={() => handleAutoFetch()}
                  disabled={isSearching || (!title.trim() && !audioFile)}
                  style={{ color: currentTheme.primary }}
                  className="text-[11px] font-bold hover:underline flex-shrink-0 disabled:opacity-50"
                >
                  {isSearching ? "Fetching..." : "Auto-Fetch Now"}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-neutral-400 leading-snug">
                  Search <strong className="text-neutral-200">any song</strong>{" "}
                  to override the title, artist, and cover on your audio file.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleManualSearch();
                      }
                    }}
                    placeholder="Type a different song to search..."
                    className="flex-1 bg-[#121212] text-white text-xs px-3 py-2 rounded-md border border-neutral-700 outline-none focus:border-white/40 transition"
                  />
                  <button
                    type="button"
                    onClick={handleManualSearch}
                    disabled={isSearching || !manualQuery.trim()}
                    style={{ backgroundColor: currentTheme.primary }}
                    className="px-3 py-2 text-black text-xs font-extrabold rounded-md hover:opacity-90 active:scale-95 transition disabled:opacity-50 flex-shrink-0"
                  >
                    {isSearching ? "..." : "Search"}
                  </button>
                </div>

                {/* Selectable candidates to override song metadata */}
                {searchCandidates.length > 0 && (
                  <div className="bg-[#121212] border border-neutral-700 rounded-lg p-1.5 space-y-1 max-h-44 overflow-y-auto">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 px-2 py-0.5">
                      Tap a song to override:
                    </p>
                    {searchCandidates.map((cand, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectCandidate(cand)}
                        className="w-full flex items-center justify-between gap-2.5 p-2 rounded-md hover:bg-white/10 text-left transition"
                      >
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          {cand.coverUrl && (
                            <img
                              src={cand.coverUrl}
                              alt={cand.title}
                              className="w-9 h-9 rounded object-cover flex-shrink-0"
                            />
                          )}
                          <div className="overflow-hidden">
                            <p className="text-xs font-bold text-white truncate">
                              {cand.title}
                            </p>
                            <p className="text-[11px] text-neutral-400 truncate">
                              {cand.artist}
                            </p>
                          </div>
                        </div>
                        <Check
                          className="w-4 h-4 flex-shrink-0"
                          style={{ color: currentTheme.primary }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {autoFetchNote && (
              <p
                style={{ color: currentTheme.primary }}
                className="text-[11px] font-semibold truncate"
              >
                {autoFetchNote}
              </p>
            )}
          </div>
        </div>

          {/* 3. Final Song Title */}
          <div>
            <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              3. Song Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Moonlight"
              className="w-full bg-[#181818] text-white text-xs px-3 py-2.5 rounded-md border border-neutral-700 outline-none transition focus:border-white/40"
            />
          </div>
        

          {/* 4. Final Artist Name */}
          <div>
            <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              4. Artist Name
            </label>
            <input
              type="text"
              required
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="e.g. Dhruv"
              className="w-full bg-[#181818] text-white text-xs px-3 py-2.5 rounded-md border border-neutral-700 outline-none transition focus:border-white/40"
            />
          </div>

          {/* 5. Cover Artwork */}
          <div>
            <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
              5. Cover Artwork
            </label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-md overflow-hidden bg-neutral-900 border border-neutral-700 flex items-center justify-center flex-shrink-0">
                {fetchedCoverUrl ? (
                  <img
                    src={fetchedCoverUrl}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-neutral-600" />
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="w-fit px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 text-white font-semibold text-xs rounded cursor-pointer transition">
                  Choose Custom Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleManualCoverSelect}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-neutral-400">
                  {coverFile
                    ? coverFile.name
                    : fetchedCoverUrl
                    ? "Selected cover ready"
                    : "Optional"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isUploading}
            style={{ backgroundColor: currentTheme.primary }}
            className="w-full py-2.5 text-black font-extrabold text-xs rounded-full transition shadow-md flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 mt-2 hover:opacity-90"
          >
            <UploadCloud className="w-4 h-4" />
            <span>
              {isUploading ? "Saving to Library..." : "Add to Tune-fy"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}