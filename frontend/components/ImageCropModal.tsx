"use client";

import React, { useState, useEffect } from "react";
import Cropper from "react-easy-crop";
import { X } from "lucide-react";
import getCroppedImg, { Area } from "../utils/cropImage";

interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  cropShape?: "round" | "rect";
  confirmLabel?: string;
  onCancel: () => void;
  onCropComplete: (croppedBlob: Blob, previewUrl: string) => void;
}

export default function ImageCropModal({
  isOpen,
  imageSrc,
  cropShape = "round",
  confirmLabel = "Use photo",
  onCancel,
  onCropComplete,
}: ImageCropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Reset position & zoom whenever a new image is opened
  useEffect(() => {
    if (isOpen && imageSrc) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
    }
  }, [isOpen, imageSrc]);

  if (!isOpen || !imageSrc) return null;

  const handleUsePhoto = async () => {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const isRound = cropShape === "round";
      const croppedBlob = await getCroppedImg(
        imageSrc,
        croppedAreaPixels,
        isRound
      );
      if (croppedBlob) {
        const previewUrl = URL.createObjectURL(croppedBlob);
        onCropComplete(croppedBlob, previewUrl);
      }
    } catch (err) {
      console.error("Failed to crop image:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100001] bg-black flex flex-col select-none animate-in fade-in duration-200">
      {/* Top Bar: Close Button */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3 z-10">
        <button
          type="button"
          onClick={onCancel}
          disabled={isProcessing}
          className="p-2 -ml-2 rounded-full text-white hover:bg-white/10 active:scale-95 transition disabled:opacity-40"
          title="Cancel"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Full-Screen Drag & Pinch-to-Zoom Cropper */}
      <div className="relative flex-1 w-full bg-black overflow-hidden">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          minZoom={1}
          maxZoom={4}
          aspect={1}
          cropShape={cropShape}
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setCroppedAreaPixels(pixels)}
          style={{
            containerStyle: {
              backgroundColor: "#000000",
            },
            cropAreaStyle: {
              border: "none",
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
            },
          }}
        />
      </div>

      {/* Bottom Action Bar: Centered "Use photo" Pill */}
      <div className="px-6 pt-6 pb-10 flex items-center justify-center bg-black z-10">
        <button
          type="button"
          onClick={handleUsePhoto}
          disabled={isProcessing}
          className="px-10 py-3.5 rounded-full bg-white hover:bg-neutral-200 text-black text-sm font-extrabold tracking-tight shadow-xl active:scale-95 transition disabled:opacity-50"
        >
          {isProcessing ? "Saving..." : confirmLabel}
        </button>
      </div>
    </div>
  );
}