"use client";

import JSZip from "jszip";

export interface VaultTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
  artistBio?: string;
  fileName: string;
  coverFileName?: string;
  createdAt: number;
}

const DB_NAME = "TuneFy_Library_Vault";
const DB_VERSION = 1;
const STORE_FILES = "files"; // Stores audio & cover Blobs by filename
const STORE_META = "metadata"; // Stores manifest JSON

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB not supported"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function putFileBlob(key: string, blob: Blob): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readwrite");
    tx.objectStore(STORE_FILES).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getFileBlob(key: string): Promise<Blob | undefined> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readonly");
    const req = tx.objectStore(STORE_FILES).get(key);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function getVaultManifest(): Promise<VaultTrack[]> {
  try {
    const db = await openVaultDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).get("tracks");
      req.onsuccess = () => resolve((req.result as VaultTrack[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveVaultManifest(tracks: VaultTrack[]): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readwrite");
    tx.objectStore(STORE_META).put(tracks, "tracks");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Copies an uploaded song + cover image into the dedicated local TuneFy_Library vault
 */
export async function saveTrackToLocalVault(params: {
  id: string;
  title: string;
  artist: string;
  duration: number;
  artistBio?: string;
  audioFile: File | Blob;
  originalAudioName: string;
  coverBlob?: Blob | null;
}): Promise<VaultTrack> {
  const ext = params.originalAudioName.split(".").pop() || "mp3";
  const fileName = `${params.id}.${ext}`;
  await putFileBlob(fileName, params.audioFile);

  let coverFileName: string | undefined;
  if (params.coverBlob) {
    coverFileName = `${params.id}_cover.jpg`;
    await putFileBlob(coverFileName, params.coverBlob);
  }

  const existing = await getVaultManifest();
  const newEntry: VaultTrack = {
    id: params.id,
    title: params.title,
    artist: params.artist,
    duration: params.duration,
    artistBio: params.artistBio || "",
    fileName,
    coverFileName,
    createdAt: Date.now(),
  };

  const filtered = existing.filter((t) => t.id !== params.id);
  await saveVaultManifest([newEntry, ...filtered]);

  // Also mirror to native Capacitor Documents/TuneFy_Library folder if running on Android/iOS
  try {
    const cap = (window as any)?.Capacitor;
    if (cap?.isNativePlatform?.() && cap?.Plugins?.Filesystem) {
      const { Filesystem } = cap.Plugins;
      const base64Audio = await blobToBase64(params.audioFile);
      await Filesystem.writeFile({
        path: `TuneFy_Library/${fileName}`,
        data: base64Audio,
        directory: "DOCUMENTS",
        recursive: true,
      });
    }
  } catch (e) {
    console.warn("Native filesystem mirror skipped:", e);
  }

  return newEntry;
}

/**
 * Resolves all local vault songs into playable object URLs
 */
export async function loadPlayableVaultTracks(): Promise<
  Array<{
    id: string;
    title: string;
    artist: string;
    coverUrl: string;
    audioUrl: string;
    duration: number;
    artistBio?: string;
    isLocalVault: true;
  }>
> {
  const manifest = await getVaultManifest();
  const results = [];

  for (const item of manifest) {
    const audioBlob = await getFileBlob(item.fileName);
    if (!audioBlob) continue;

    const audioUrl = URL.createObjectURL(audioBlob);
    let coverUrl =
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop";

    if (item.coverFileName) {
      const coverBlob = await getFileBlob(item.coverFileName);
      if (coverBlob) {
        coverUrl = URL.createObjectURL(coverBlob);
      }
    }

    results.push({
      id: item.id,
      title: item.title,
      artist: item.artist,
      coverUrl,
      audioUrl,
      duration: item.duration,
      artistBio: item.artistBio,
      isLocalVault: true as const,
    });
  }

  return results;
}

/**
 * Bundles the entire TuneFy_Library folder + manifest into a portable .zip file
 */
export async function exportVaultToZip(): Promise<{
  blob: Blob;
  filename: string;
  trackCount: number;
}> {
  const zip = new JSZip();
  const folder = zip.folder("TuneFy_Library");
  if (!folder) throw new Error("Failed to create ZIP directory");

  const manifest = await getVaultManifest();
  folder.file("library_manifest.json", JSON.stringify(manifest, null, 2));

  for (const track of manifest) {
    const audioBlob = await getFileBlob(track.fileName);
    if (audioBlob) {
      folder.file(track.fileName, audioBlob);
    }
    if (track.coverFileName) {
      const coverBlob = await getFileBlob(track.coverFileName);
      if (coverBlob) {
        folder.file(track.coverFileName, coverBlob);
      }
    }
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  const dateStr = new Date().toISOString().split("T")[0];
  const filename = `TuneFy_Backup_${dateStr}.zip`;

  return { blob: zipBlob, filename, trackCount: manifest.length };
}

/**
 * Imports a TuneFy_Backup_*.zip file OR a selected TuneFy_Library folder on a new phone
 */
export async function importVaultFromFiles(fileList: FileList): Promise<number> {
  const files = Array.from(fileList);
  if (files.length === 0) return 0;

  // Case A: User selected a .zip backup archive
  const zipFile = files.find((f) => f.name.toLowerCase().endsWith(".zip"));
  if (zipFile) {
    const zip = await JSZip.loadAsync(zipFile);
    let manifestFile =
      zip.file("TuneFy_Library/library_manifest.json") ||
      zip.file("library_manifest.json");

    const existingManifest = await getVaultManifest();
    const mergedMap = new Map<string, VaultTrack>(
      existingManifest.map((t) => [t.id, t])
    );

    if (manifestFile) {
      const jsonText = await manifestFile.async("string");
      const importedTracks: VaultTrack[] = JSON.parse(jsonText);

      for (const track of importedTracks) {
        const audioZipEntry =
          zip.file(`TuneFy_Library/${track.fileName}`) ||
          zip.file(track.fileName);
        if (audioZipEntry) {
          const audioBlob = await audioZipEntry.async("blob");
          await putFileBlob(track.fileName, audioBlob);
        }

        if (track.coverFileName) {
          const coverZipEntry =
            zip.file(`TuneFy_Library/${track.coverFileName}`) ||
            zip.file(track.coverFileName);
          if (coverZipEntry) {
            const coverBlob = await coverZipEntry.async("blob");
            await putFileBlob(track.coverFileName, coverBlob);
          }
        }

        mergedMap.set(track.id, track);
      }

      const finalTracks = Array.from(mergedMap.values());
      await saveVaultManifest(finalTracks);
      return importedTracks.length;
    } else {
      // Fallback: ZIP contains raw audio files without manifest
      let addedCount = 0;
      for (const [path, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        const lower = path.toLowerCase();
        if (
          lower.endsWith(".mp3") ||
          lower.endsWith(".mpeg") ||
          lower.endsWith(".mpg") ||
          lower.endsWith(".wav") ||
          lower.endsWith(".m4a")
        ) {
          const cleanBase = path.split("/").pop() || "track.mp3";
          const id = `vault_${Date.now()}_${addedCount}`;
          const ext = cleanBase.split(".").pop() || "mp3";
          const storedName = `${id}.${ext}`;
          const blob = await entry.async("blob");
          await putFileBlob(storedName, blob);

          mergedMap.set(id, {
            id,
            title: cleanBase.replace(/\.[^/.]+$/, ""),
            artist: "Imported Track",
            duration: 210,
            fileName: storedName,
            createdAt: Date.now(),
          });
          addedCount++;
        }
      }
      await saveVaultManifest(Array.from(mergedMap.values()));
      return addedCount;
    }
  }

  // Case B: User selected a folder or multiple audio files directly from device storage
  const existingManifest = await getVaultManifest();
  const mergedMap = new Map<string, VaultTrack>(
    existingManifest.map((t) => [t.id, t])
  );

  // Check if folder contains library_manifest.json
  const folderManifestFile = files.find(
    (f) => f.name === "library_manifest.json"
  );
  if (folderManifestFile) {
    const text = await folderManifestFile.text();
    const importedTracks: VaultTrack[] = JSON.parse(text);
    const fileLookup = new Map(files.map((f) => [f.name, f]));

    for (const track of importedTracks) {
      const audioFile = fileLookup.get(track.fileName);
      if (audioFile) {
        await putFileBlob(track.fileName, audioFile);
      }
      if (track.coverFileName) {
        const coverFile = fileLookup.get(track.coverFileName);
        if (coverFile) {
          await putFileBlob(track.coverFileName, coverFile);
        }
      }
      mergedMap.set(track.id, track);
    }

    await saveVaultManifest(Array.from(mergedMap.values()));
    return importedTracks.length;
  }

  // Otherwise import any audio files in the selected folder
  let importedCount = 0;
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (
      lower.endsWith(".mp3") ||
      lower.endsWith(".mpeg") ||
      lower.endsWith(".mpg") ||
      lower.endsWith(".wav") ||
      lower.endsWith(".m4a")
    ) {
      const id = `vault_${Date.now()}_${importedCount}`;
      const ext = file.name.split(".").pop() || "mp3";
      const storedName = `${id}.${ext}`;
      await putFileBlob(storedName, file);

      mergedMap.set(id, {
        id,
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: "Local Device",
        duration: 210,
        fileName: storedName,
        createdAt: Date.now(),
      });
      importedCount++;
    }
  }

  await saveVaultManifest(Array.from(mergedMap.values()));
  return importedCount;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] || "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}