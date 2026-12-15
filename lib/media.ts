import * as THREE from 'three';
import { getState, useStore, type MediaItem } from '@/lib/store';
import { toast } from '@/lib/toast';

export const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv|avi|mkv)$/i;
export const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i;

const textureCache = new Map<string, THREE.Texture>();

/** Returns the loaded texture for a media item, or null if not ready. */
export function getCachedTexture(item: MediaItem): THREE.Texture | null {
  return textureCache.get(item.id) ?? null;
}

export function isVideoFile(name: string): boolean {
  return VIDEO_EXT.test(name);
}

export function isImageFile(name: string): boolean {
  return IMAGE_EXT.test(name);
}

/** Loads all textures for items not yet loaded; bumps userImages ref when each finishes. */
export function ensureTextures(): void {
  const items = getState().userImages;
  for (const item of items) {
    if (textureCache.has(item.id)) continue;
    if (item.kind === 'video') loadVideoTexture(item);
    else loadImageTexture(item);
  }
}

function markReady(id: string): void {
  useStore.setState((s) => ({
    userImages: s.userImages.map((it) => (it.id === id ? { ...it, textureReady: true } : it)),
  }));
}

function loadImageTexture(item: MediaItem): void {
  new THREE.TextureLoader().load(
    item.url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      textureCache.set(item.id, tex);
      markReady(item.id);
    },
    undefined,
    () => toast.warn(`Failed to load "${item.name}"`),
  );
}

function loadVideoTexture(item: MediaItem): void {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.autoplay = true;
  video.crossOrigin = 'anonymous';
  video.src = item.url;
  video.play().catch(() => undefined);
  const tex = new THREE.VideoTexture(video);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(item.id, tex);
  markReady(item.id);
}

/** Adds files from an input/drop, loading images and videos. Mirrors source behavior. */
export function addMediaFiles(files: File[]): void {
  const media = files.filter((f) => isImageFile(f.name) || isVideoFile(f.name));
  if (media.length === 0) {
    toast.warn('Please select image or video files.');
    return;
  }
  const items: MediaItem[] = media.map((f) => ({
    id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 9)}`,
    kind: isVideoFile(f.name) ? 'video' : 'image',
    url: URL.createObjectURL(f),
    objectUrl: URL.createObjectURL(f),
    name: f.name,
    textureReady: false,
  }));
  useStore.setState((s) => ({ userImages: [...s.userImages, ...items] }));
  ensureTextures();
  toast.success(`Loaded ${items.length} item${items.length === 1 ? '' : 's'}`);
}

/** Disposes all user media textures + object URLs and restores sample cards. */
export function clearMedia(): void {
  for (const item of getState().userImages) {
    const tex = textureCache.get(item.id);
    if (tex) tex.dispose();
    textureCache.delete(item.id);
    if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
  }
  useStore.setState({ userImages: [] });
  toast.info('Restored built-in sample cards');
}