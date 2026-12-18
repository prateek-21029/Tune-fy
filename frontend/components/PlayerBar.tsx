"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Volume1,
  Heart,
  Mic2,
  ListMusic,
  NotebookPen,
  Laptop2,
  ChevronDown,
  Check,
} from "lucide-react";
import api from "../utils/api";
import TrackMenu from "./TrackMenu";
import { useAudio } from "../context/AudioContext";
import { useTheme } from "../context/ThemeContext";

function formatTime(secs: number): string {
  if (isNaN(secs) || secs < 0) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function PlayerBar() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    likedTrackIds,
    isShuffle,
    repeatMode,
    isLyricsOpen,
    isQueueOpen,
    isNowPlayingOpen,
    isDevicesOpen,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    toggleLyrics,
    toggleQueue,
    toggleNowPlaying,
    toggleDevices,
    toggleLike,
    updateTrackBio,
  } = useAudio();
  const { currentTheme } = useTheme();

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const [prevVolume, setPrevVolume] = useState<number>(0.8);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  // Mobile inline scroll-down Note Box state
  const [noteText, setNoteText] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSavedSuccess, setNoteSavedSuccess] = useState(false);

  useEffect(() => {
    if (!isScrubbing) {
      setScrubTime(currentTime);
    }
  }, [currentTime, isScrubbing]);

  useEffect(() => {
    if (currentTrack) {
      setNoteText(currentTrack.artistBio || "");
      setNoteSavedSuccess(false);
    }
  }, [currentTrack?.id, currentTrack?.artistBio]);

  if (!currentTrack) return null;

  const isLiked = likedTrackIds.includes(currentTrack.id);
  const activeTime = isScrubbing ? scrubTime : currentTime;
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (activeTime / duration) * 100)) : 0;
  const volumePercent = Math.min(100, Math.max(0, volume * 100));

  const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScrubTime(parseFloat(e.target.value));
  };

  const handleScrubCommit = () => {
    seek(scrubTime);
    setIsScrubbing(false);
  };

  const handleMuteToggle = () => {
    if (volume > 0) {
      setPrevVolume(volume);
      setVolume(0);
    } else {
      setVolume(prevVolume || 0.8);
    }
  };

  const handleSaveMobileNote = async () => {
    if (!currentTrack) return;
    setIsSavingNote(true);
    setNoteSavedSuccess(false);
    try {
      const formData = new FormData();
      formData.append("artist_bio", noteText.trim());
      await api.patch(`/api/tracks/${currentTrack.id}`, formData);
      if (updateTrackBio) {
        updateTrackBio(currentTrack.id, noteText.trim());
      }
      setNoteSavedSuccess(true);
      setTimeout(() => setNoteSavedSuccess(false), 2000);
    } catch (err) {
      console.error("Failed to save note:", err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const renderVolumeIcon = () => {
    if (volume === 0)
      return <VolumeX className="w-4 h-4 text-neutral-400 hover:text-white" />;
    if (volume < 0.5)
      return <Volume1 className="w-4 h-4 text-neutral-400 hover:text-white" />;
    return <Volume2 className="w-4 h-4 text-neutral-400 hover:text-white" />;
  };

  return (
    <>
      {/* 1. MOBILE COMPACT DOCK BAR (< 768px) */}
      <div className="md:hidden fixed bottom-[62px] left-2 right-2 z-30 bg-[#181818]/95 backdrop-blur-md border border-white/10 rounded-xl shadow-2xl overflow-hidden select-none animate-in slide-in-from-bottom-6 fade-in duration-300 ease-out">
        <div className="w-full h-1 bg-white/10">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: currentTheme.primary,
            }}
          />
        </div>
        <div className="px-3 py-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div
              onClick={() => setIsMobileExpanded(true)}
              className="flex items-center gap-2.5 overflow-hidden flex-1 cursor-pointer"
            >
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-10 h-10 rounded-md object-cover flex-shrink-0 shadow"
              />
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">
                  {currentTrack.title}
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 truncate">
                  <span className="truncate">{currentTrack.artist}</span>
                  <span>•</span>
                  <span className="font-mono text-neutral-300">
                    {formatTime(activeTime)} / {formatTime(duration)}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => toggleLike(currentTrack.id)}
              className="p-1.5 text-neutral-400 hover:text-white transition flex-shrink-0 active:scale-90"
            >
              <Heart
                className="w-4 h-4"
                style={{
                  fill: isLiked ? currentTheme.primary : "none",
                  color: isLiked ? currentTheme.primary : "currentColor",
                }}
              />
            </button>
          </div>
          <div className="flex items-center justify-around pt-1 border-t border-white/5">
            <button
              onClick={toggleShuffle}
              className="p-1.5 transition active:scale-90"
              style={{ color: isShuffle ? currentTheme.primary : "#9ca3af" }}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              onClick={prevTrack}
              className="p-1.5 text-neutral-200 hover:text-white active:scale-90 transition"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={togglePlay}
              style={{ backgroundColor: currentTheme.primary }}
              className="w-9 h-9 rounded-full text-black flex items-center justify-center shadow-lg active:scale-90 transition"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black text-black" />
              ) : (
                <Play className="w-4 h-4 fill-black text-black translate-x-0.5" />
              )}
            </button>
            <button
              onClick={nextTrack}
              className="p-1.5 text-neutral-200 hover:text-white active:scale-90 transition"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={toggleRepeat}
              className="p-1.5 transition active:scale-90"
              style={{
                color: repeatMode !== "off" ? currentTheme.primary : "#9ca3af",
              }}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. MOBILE FULL-SCREEN SCROLLABLE VIEW (Player + Scroll-Down Note Box) */}
      {isMobileExpanded && (
        <div className="md:hidden fixed inset-0 z-[9000] bg-gradient-to-b from-[#1a1a1a] via-[#121212] to-black overflow-y-auto select-none animate-in slide-in-from-bottom duration-300">
          {/* Primary Full-Viewport Player Section */}
          <div className="min-h-[100dvh] px-6 pt-4 pb-8 flex flex-col justify-between">
            {/* Header with Collapse & 3-Dots Menu */}
            <div className="flex items-center justify-between text-neutral-400 flex-shrink-0 h-10">
              <button
                onClick={() => setIsMobileExpanded(false)}
                className="p-2 -ml-2 rounded-full hover:bg-white/10 text-white transition active:scale-90"
              >
                <ChevronDown className="w-6 h-6" />
              </button>
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-300">
                Now Playing
              </span>
              <TrackMenu
                trackId={currentTrack.id}
                trackTitle={currentTrack.title}
                trackArtist={currentTrack.artist}
                trackCoverUrl={currentTrack.coverUrl}
                onTrackUpdated={() => {
                  window.dispatchEvent(new Event("storage"));
                }}
                onTrackDeleted={() => {
                  setIsMobileExpanded(false);
                  window.dispatchEvent(new Event("storage"));
                }}
              />
            </div>

            {/* Artwork & Track Details */}
            <div className="flex flex-col items-center justify-center my-auto py-3">
              <div className="w-[54vw] max-w-[230px] max-h-[28vh] aspect-square rounded-2xl overflow-hidden shadow-2xl bg-neutral-900 border border-white/10 mb-4">
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-full flex items-center justify-between px-1">
                <div className="overflow-hidden pr-2">
                  <h2 className="text-lg font-black text-white truncate">
                    {currentTrack.title}
                  </h2>
                  <p className="text-xs font-medium text-neutral-400 truncate mt-0.5">
                    {currentTrack.artist}
                  </p>
                </div>
                <button
                  onClick={() => toggleLike(currentTrack.id)}
                  className="p-2 transition active:scale-90 flex-shrink-0"
                >
                  <Heart
                    className="w-5 h-5"
                    style={{
                      fill: isLiked ? currentTheme.primary : "none",
                      color: isLiked ? currentTheme.primary : "white",
                    }}
                  />
                </button>
              </div>
            </div>

            {/* Controls & Utility Bar */}
            <div className="w-full space-y-3.5 flex-shrink-0">
              <div>
                <div className="relative flex items-center py-1">
                  <input
                    type="range"
                    min="0"
                    max={duration || 100}
                    step="0.1"
                    value={activeTime}
                    onMouseDown={() => setIsScrubbing(true)}
                    onTouchStart={() => setIsScrubbing(true)}
                    onChange={handleScrubChange}
                    onMouseUp={handleScrubCommit}
                    onTouchEnd={handleScrubCommit}
                    style={{
                      background: `linear-gradient(to right, ${currentTheme.gradientFrom} 0%, ${currentTheme.gradientTo} ${progressPercent}%, #333333 ${progressPercent}%, #333333 100%)`,
                    }}
                    className="w-full h-1.5 bg-transparent rounded-lg appearance-none cursor-pointer outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                  <span>{formatTime(activeTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between px-2">
                <button
                  onClick={toggleShuffle}
                  className="p-2 transition active:scale-90"
                  style={{ color: isShuffle ? currentTheme.primary : "#9ca3af" }}
                >
                  <Shuffle className="w-5 h-5" />
                </button>
                <button
                  onClick={prevTrack}
                  className="p-2 text-white active:scale-90 transition"
                >
                  <SkipBack className="w-6 h-6 fill-white" />
                </button>
                <button
                  onClick={togglePlay}
                  style={{ backgroundColor: currentTheme.primary }}
                  className="w-14 h-14 rounded-full text-black flex items-center justify-center shadow-xl active:scale-95 transition"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 fill-black text-black" />
                  ) : (
                    <Play className="w-6 h-6 fill-black text-black translate-x-0.5" />
                  )}
                </button>
                <button
                  onClick={nextTrack}
                  className="p-2 text-white active:scale-90 transition"
                >
                  <SkipForward className="w-6 h-6 fill-white" />
                </button>
                <button
                  onClick={toggleRepeat}
                  className="p-2 transition active:scale-90"
                  style={{
                    color:
                      repeatMode !== "off" ? currentTheme.primary : "#9ca3af",
                  }}
                >
                  {repeatMode === "one" ? (
                    <Repeat1 className="w-5 h-5" />
                  ) : (
                    <Repeat className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* Action Row: Devices, Lyrics & Queue */}
              <div className="flex items-center justify-around pt-2.5 border-t border-white/10 text-neutral-400">
                <button
                  onClick={toggleDevices}
                  className="p-2 rounded-lg flex items-center gap-1.5 transition active:scale-95"
                  style={{
                    color: isDevicesOpen ? currentTheme.primary : "#a3a3a3",
                  }}
                >
                  <Laptop2 className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Devices</span>
                </button>
                <button
                  onClick={toggleLyrics}
                  className="p-2 rounded-lg flex items-center gap-1.5 transition active:scale-95"
                  style={{
                    color: isLyricsOpen ? currentTheme.primary : "#a3a3a3",
                  }}
                >
                  <Mic2 className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Lyrics</span>
                </button>
                <button
                  onClick={toggleQueue}
                  className="p-2 rounded-lg flex items-center gap-1.5 transition active:scale-95"
                  style={{
                    color: isQueueOpen ? currentTheme.primary : "#a3a3a3",
                  }}
                >
                  <ListMusic className="w-4 h-4" />
                  <span className="text-[11px] font-semibold">Queue</span>
                </button>
              </div>
            </div>
          </div>

          {/* Scroll-Down Song Notebook Section */}
          <div className="px-6 pb-12">
            <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl p-4 shadow-xl">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <NotebookPen
                    className="w-4 h-4"
                    style={{ color: currentTheme.primary }}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                    Song Notes
                  </span>
                </div>
                {noteSavedSuccess && (
                  <span
                    style={{ color: currentTheme.primary }}
                    className="text-xs font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Saved
                  </span>
                )}
              </div>
              <textarea
                rows={4}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write notes, lyrics thoughts, or memories for this song..."
                className="w-full bg-[#121212] text-xs text-neutral-200 p-3 rounded-xl border border-neutral-700 focus:border-white/40 outline-none resize-none"
              />
              <button
                onClick={handleSaveMobileNote}
                disabled={isSavingNote}
                style={{ backgroundColor: currentTheme.primary }}
                className="w-full mt-3 py-2.5 text-black font-extrabold text-xs rounded-full hover:opacity-90 active:scale-95 transition disabled:opacity-50"
              >
                {isSavingNote ? "Saving Note..." : "Save Note"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. DESKTOP BAR (>= 768px) */}
      <footer className="hidden md:flex h-20 bg-black border-t border-neutral-800 px-4 items-center justify-between select-none z-30 fixed bottom-0 left-0 right-0">
        <div className="flex items-center gap-3 w-[30%] min-w-[180px] max-w-[340px]">
          <div
            onClick={toggleNowPlaying}
            className="w-14 h-14 rounded-md overflow-hidden bg-neutral-800 flex-shrink-0 shadow-md cursor-pointer hover:opacity-90 transition"
          >
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="overflow-hidden pr-2">
            <p
              onClick={toggleNowPlaying}
              className="text-xs font-bold text-white truncate hover:underline cursor-pointer"
            >
              {currentTrack.title}
            </p>
            <p
              onClick={toggleNowPlaying}
              className="text-[11px] text-neutral-400 truncate hover:underline cursor-pointer mt-0.5"
            >
              {currentTrack.artist}
            </p>
          </div>
          <button
            onClick={() => toggleLike(currentTrack.id)}
            className="text-neutral-400 hover:text-white transition flex-shrink-0 p-1"
          >
            <Heart
              className="w-4 h-4"
              style={{
                fill: isLiked ? currentTheme.primary : "none",
                color: isLiked ? currentTheme.primary : "currentColor",
              }}
            />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1.5 w-[40%] max-w-2xl px-2">
          <div className="flex items-center gap-5">
            <button
              onClick={toggleShuffle}
              className="transition relative p-1"
              style={{ color: isShuffle ? currentTheme.primary : "#a3a3a3" }}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              onClick={prevTrack}
              className="text-neutral-300 hover:text-white transition p-1"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-white hover:scale-105 active:scale-95 text-black flex items-center justify-center transition shadow-md"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black text-black" />
              ) : (
                <Play className="w-4 h-4 fill-black text-black translate-x-0.5" />
              )}
            </button>
            <button
              onClick={nextTrack}
              className="text-neutral-300 hover:text-white transition p-1"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={toggleRepeat}
              className="transition relative p-1"
              style={{
                color: repeatMode !== "off" ? currentTheme.primary : "#a3a3a3",
              }}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="w-full flex items-center gap-2">
            <span className="text-[11px] text-neutral-400 tabular-nums w-8 text-right font-medium font-mono">
              {formatTime(activeTime)}
            </span>
            <div className="relative flex-1 flex items-center group py-2">
              <input
                type="range"
                min="0"
                max={duration || 100}
                step="0.1"
                value={activeTime}
                onMouseDown={() => setIsScrubbing(true)}
                onTouchStart={() => setIsScrubbing(true)}
                onChange={handleScrubChange}
                onMouseUp={handleScrubCommit}
                onTouchEnd={handleScrubCommit}
                style={{
                  background: `linear-gradient(to right, ${currentTheme.gradientFrom} 0%, ${currentTheme.gradientTo} ${progressPercent}%, #333333 ${progressPercent}%, #333333 100%)`,
                }}
                className="w-full h-1 bg-transparent rounded-lg appearance-none cursor-pointer outline-none transition-all group-hover:h-1.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
              />
            </div>
            <span className="text-[11px] text-neutral-400 tabular-nums w-8 font-medium font-mono">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 w-[30%] min-w-[200px]">
          <button
            onClick={toggleNowPlaying}
            className="p-1 transition rounded"
            style={{
              color: isNowPlayingOpen ? currentTheme.primary : "#a3a3a3",
            }}
            title="Song Notes"
          >
            <NotebookPen className="w-4 h-4" />
          </button>
          <button
            onClick={toggleLyrics}
            className="p-1 transition rounded"
            style={{
              color: isLyricsOpen ? currentTheme.primary : "#a3a3a3",
            }}
            title="Lyrics"
          >
            <Mic2 className="w-4 h-4" />
          </button>
          <button
            onClick={toggleQueue}
            className="p-1 transition rounded"
            style={{
              color: isQueueOpen ? currentTheme.primary : "#a3a3a3",
            }}
            title="Queue"
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <button
            onClick={toggleDevices}
            className="p-1 transition rounded"
            style={{
              color: isDevicesOpen ? currentTheme.primary : "#a3a3a3",
            }}
            title="Connected devices"
          >
            <Laptop2 className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 group w-28 pl-1">
            <button onClick={handleMuteToggle} className="p-0.5 transition">
              {renderVolumeIcon()}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              style={{
                background: `linear-gradient(to right, ${currentTheme.gradientFrom} 0%, ${currentTheme.gradientTo} ${volumePercent}%, #333333 ${volumePercent}%, #333333 100%)`,
              }}
              className="w-full h-1 bg-transparent rounded-lg appearance-none cursor-pointer outline-none transition-all group-hover:h-1.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
            />
          </div>
        </div>
      </footer>
    </>
  );
}