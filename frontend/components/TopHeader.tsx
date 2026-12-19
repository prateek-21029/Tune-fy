"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  LogOut,
  Edit3,
  Palette,
  Check,
  FolderArchive,
  Download,
  Upload,
  FolderOpen,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme, THEMES, ThemeKey } from "../context/ThemeContext";
import {
  getVaultManifest,
  exportVaultToZip,
  importVaultFromFiles,
} from "../utils/localVault";
import ConfirmModal from "./ConfirmModal";

export default function TopHeader() {
  const router = useRouter();
  const { user, openAuthModal, openProfileModal, logout } = useAuth();
  const { themeKey, setTheme, currentTheme } = useTheme();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  // Backup modal state
  const [vaultSongCount, setVaultSongCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [backupStatusMsg, setBackupStatusMsg] = useState("");

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<HTMLDivElement | null>(null);
  const zipImportInputRef = useRef<HTMLInputElement | null>(null);
  const folderImportInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemePickerOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const openBackupModal = () => {
    setDropdownOpen(false);
    setBackupStatusMsg("");
    getVaultManifest().then((items) => setVaultSongCount(items.length));
    setBackupModalOpen(true);
  };

  const handleExportZip = async () => {
    setIsExporting(true);
    setBackupStatusMsg("");
    try {
      const { blob, filename, trackCount } = await exportVaultToZip();
      if (trackCount === 0) {
        setBackupStatusMsg("No local songs in TuneFy_Library yet to export.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setBackupStatusMsg(
        `Exported ${trackCount} ${
          trackCount === 1 ? "song" : "songs"
        } to ${filename}`
      );
    } catch {
      setBackupStatusMsg("Failed to create ZIP backup.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsImporting(true);
    setBackupStatusMsg("");
    try {
      const importedCount = await importVaultFromFiles(files);
      const updatedManifest = await getVaultManifest();
      setVaultSongCount(updatedManifest.length);
      window.dispatchEvent(new Event("tunefy_vault_updated"));
      setBackupStatusMsg(
        `Imported ${importedCount} ${
          importedCount === 1 ? "song" : "songs"
        } into TuneFy_Library!`
      );
    } catch {
      setBackupStatusMsg("Could not read backup archive or folder.");
    } finally {
      setIsImporting(false);
      e.target.value = "";
    }
  };

  const activeName =
    (user?.displayName || user?.username || "User").trim() || "User";
  const initial = activeName.charAt(0).toUpperCase();

  return (
    <>
      <header className="h-14 md:h-16 pt-2 px-4 flex items-center justify-end z-30 select-none bg-transparent">
        <div className="flex items-center gap-2.5">
          {/* Theme Picker */}
          <div className="relative" ref={themeRef}>
            <button
              onClick={() => {
                setThemePickerOpen((prev) => !prev);
                setDropdownOpen(false);
              }}
              className="w-9 h-9 rounded-full bg-neutral-900 border border-neutral-700/80 hover:border-neutral-500 flex items-center justify-center transition active:scale-95 shadow-sm"
              title="Choose Accent Theme Color"
            >
              <Palette
                className="w-4 h-4"
                style={{ color: currentTheme.primary }}
              />
            </button>

            <div
              className={`absolute right-0 mt-2 w-48 bg-[#222222] border border-neutral-700 rounded-xl p-2.5 shadow-2xl z-50 origin-top transform transition-all duration-200 ease-out ${
                themePickerOpen
                  ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                  : "opacity-0 -translate-y-3 scale-95 pointer-events-none"
              }`}
            >
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-2 px-1">
                Accent Color
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
                  const t = THEMES[key];
                  const isSelected = themeKey === key;
                  return (
                    <button
                      key={key}
                      onClick={() => {
                        setTheme(key);
                        setThemePickerOpen(false);
                      }}
                      className="flex flex-col items-center gap-1 p-1.5 rounded-lg hover:bg-white/10 transition group"
                      title={t.label}
                    >
                      <div
                        className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center transition-transform group-hover:scale-110 shadow-sm"
                        style={{ backgroundColor: t.primary }}
                      >
                        {isSelected && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              key === "white" ? "text-black" : "text-white"
                            }`}
                          />
                        )}
                      </div>
                      <span className="text-[9px] text-neutral-300 font-medium capitalize truncate">
                        {key}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Profile Menu */}
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => {
                  setDropdownOpen((prev) => !prev);
                  setThemePickerOpen(false);
                }}
                className="flex items-center justify-center sm:gap-2 bg-black/60 hover:bg-black/90 p-1 sm:pr-3 rounded-full border border-neutral-800 transition active:scale-95 shadow-sm"
              >
                <div
                  style={{ backgroundColor: currentTheme.primary }}
                  className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold text-black flex-shrink-0"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={activeName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initial}</span>
                  )}
                </div>
                <span className="text-xs font-bold text-white max-w-[120px] truncate pr-1 hidden sm:inline">
                  {activeName}
                </span>
              </button>

              <div
                className={`absolute right-0 mt-2 w-52 bg-[#282828] border border-neutral-700 rounded-lg p-1 shadow-2xl z-50 origin-top transform transition-all duration-200 ease-out ${
                  dropdownOpen
                    ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                    : "opacity-0 -translate-y-3 scale-95 pointer-events-none"
                }`}
              >
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    openProfileModal();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 rounded transition text-left"
                >
                  <Edit3 className="w-4 h-4 text-neutral-400" />
                  <span>Edit Profile</span>
                </button>
                <button
                  onClick={openBackupModal}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 rounded transition text-left"
                >
                  <FolderArchive className="w-4 h-4 text-neutral-400" />
                  <span>Backup (Export / Import)</span>
                </button>
                <div className="my-1 border-t border-neutral-700/60" />
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    setIsLogoutConfirmOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded transition text-left"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="flex items-center gap-2 bg-white hover:bg-neutral-200 text-black text-xs font-bold px-4 py-1.5 rounded-full hover:scale-105 active:scale-95 transition shadow-sm"
            >
              <User className="w-3.5 h-3.5" />
              <span>Log in</span>
            </button>
          )}
        </div>
      </header>

      {/* Standalone Backup Modal (Export / Import .ZIP / Import Folder) */}
      {backupModalOpen && (
        <div
          onClick={() => setBackupModalOpen(false)}
          className="fixed inset-0 z-[10000] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#282828] border border-neutral-700 rounded-2xl w-full max-w-sm p-5 relative shadow-2xl text-white space-y-4"
          >
            <button
              onClick={() => setBackupModalOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full hover:bg-neutral-700 text-neutral-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 pr-8">
              <FolderArchive
                className="w-5 h-5"
                style={{ color: currentTheme.primary }}
              />
              <h2 className="text-base font-bold">Library Backup</h2>
            </div>

            <p className="text-xs text-neutral-400 leading-relaxed">
              <span className="text-neutral-200 font-semibold">
                {vaultSongCount} {vaultSongCount === 1 ? "song" : "songs"}
              </span>{" "}
              stored locally in <span className="text-white">TuneFy_Library</span>.
              Export a <span className="text-white">.zip</span> to move to a new
              phone, or import a backup / folder of audio files.
            </p>

            {backupStatusMsg && (
              <div
                style={{
                  borderColor: `${currentTheme.primary}50`,
                  color: currentTheme.primary,
                }}
                className="p-2.5 rounded-xl bg-white/5 border text-xs font-semibold text-center"
              >
                {backupStatusMsg}
              </div>
            )}

            <input
              type="file"
              ref={zipImportInputRef}
              onChange={handleImportBackup}
              accept=".zip, application/zip"
              className="hidden"
            />
            <input
              type="file"
              ref={folderImportInputRef}
              onChange={handleImportBackup}
              {...({ webkitdirectory: "", directory: "" } as any)}
              multiple
              className="hidden"
            />

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleExportZip}
                disabled={isExporting}
                style={{ backgroundColor: currentTheme.primary }}
                className="w-full py-2.5 rounded-xl text-black font-extrabold text-xs flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isExporting ? "Zipping..." : "Export .ZIP Backup"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => zipImportInputRef.current?.click()}
                disabled={isImporting}
                className="w-full py-2.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {isImporting ? "Restoring..." : "Import .ZIP Backup"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => folderImportInputRef.current?.click()}
                disabled={isImporting}
                className="w-full py-2.5 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition disabled:opacity-50"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Import Audio Folder</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smooth Log Out Confirmation Popup */}
      <ConfirmModal
        isOpen={isLogoutConfirmOpen}
        title="Log Out?"
        description="Are you sure you want to log out of your Tune-fy account?"
        confirmLabel="Log Out"
        variant="neutral"
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          logout();
        }}
      />
    </>
  );
}