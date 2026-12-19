"use client";

import React from "react";
import { useRouter } from "next/navigation";
import TopHeader from "../../components/TopHeader";
import UploadModal from "../../components/UploadModal";
import { useTheme } from "../../context/ThemeContext";
import { useAudio } from "../../context/AudioContext";

export default function UploadPage() {
  const router = useRouter();
  const { currentTheme } = useTheme();
  const { currentTrack } = useAudio();

  return (
    <div
      style={{
        background: `linear-gradient(to bottom, ${currentTheme.gradientFrom}22 0%, #171717 30%, #121212 100%)`,
      }}
      className="flex-1 flex flex-col min-h-0 select-none overflow-y-auto"
    >
      <TopHeader />

      <div
        className={`px-4 pt-1 animate-in fade-in slide-in-from-bottom-3 duration-300 ${
          currentTrack ? "pb-44" : "pb-24"
        }`}
      >
        <UploadModal
          isOpen={true}
          inline={true}
          onClose={() => router.back()}
          onUploadSuccess={() => {
            window.dispatchEvent(new Event("storage"));
            router.push("/playlist/uploads");
          }}
        />
      </div>
    </div>
  );
}