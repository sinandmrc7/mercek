import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import type {
  FolderPayload,
  ImageEditRequest,
  MediaDetails,
  MediaKind,
  SortMode,
  VideoEditRequest,
  VideoStripPayload,
} from './types';

let protocolOrigin = 'http://mercek.localhost';

export async function initProtocolOrigin(): Promise<string> {
  try {
    protocolOrigin = await invoke<string>('get_protocol_origin');
  } catch {
    protocolOrigin = 'http://mercek.localhost';
  }
  return protocolOrigin;
}

export function mediaUrl(path: string): string {
  return `${protocolOrigin}/media?path=${encodeURIComponent(path)}`;
}

export function thumbUrl(path: string): string {
  return `${protocolOrigin}/thumb?path=${encodeURIComponent(path)}`;
}

export async function getInitialTarget(): Promise<string | null> {
  return invoke<string | null>('get_initial_target');
}

export async function openPath(path: string, sort: SortMode): Promise<FolderPayload> {
  return invoke<FolderPayload>('open_path', { path, sort });
}

export async function getMediaDetails(path: string): Promise<MediaDetails> {
  return invoke<MediaDetails>('get_media_details', { path });
}

export async function probeVideoDurations(paths: string[]): Promise<Record<string, number>> {
  if (paths.length === 0) return {};
  return invoke<Record<string, number>>('probe_video_durations', { paths });
}

export async function moveToTrash(path: string): Promise<void> {
  return invoke<void>('move_to_trash', { path });
}

export async function revealInExplorer(path: string): Promise<void> {
  return invoke<void>('reveal_in_explorer', { path });
}

export async function openExternal(path: string): Promise<void> {
  return invoke<void>('open_external', { path });
}

export async function copyPngToClipboard(pngBytes: Uint8Array): Promise<void> {
  return invoke<void>('copy_png_to_clipboard', { pngBytes: Array.from(pngBytes) });
}

export async function saveFramePng(
  sourcePath: string,
  suffix: string,
  pngBytes: Uint8Array,
): Promise<string> {
  return invoke<string>('save_frame_png', {
    sourcePath,
    suffix,
    pngBytes: Array.from(pngBytes),
  });
}

export async function exportImage(req: ImageEditRequest): Promise<string> {
  return invoke<string>('export_image', { req });
}

export async function exportVideo(req: VideoEditRequest): Promise<string> {
  return invoke<string>('export_video', { req });
}

export async function cancelExport(): Promise<void> {
  return invoke<void>('cancel_export');
}

export async function getVideoStrip(path: string, cols = 10): Promise<VideoStripPayload> {
  return invoke<VideoStripPayload>('get_video_strip', { path, cols });
}

export async function renameFile(path: string, newName: string): Promise<string> {
  return invoke<string>('rename_file', { path, newName });
}

export interface DefaultAppStatus {
  supported: boolean;
  registered: boolean;
  pathMatches: boolean;
}

export async function getDefaultAppStatus(): Promise<DefaultAppStatus> {
  return invoke<DefaultAppStatus>('get_default_app_status');
}

export async function checkFfmpegAvailable(): Promise<boolean> {
  return invoke<boolean>('check_ffmpeg_available');
}

export async function registerDefaultApp(): Promise<string> {
  return invoke<string>('register_default_app');
}

export async function unregisterDefaultApp(): Promise<void> {
  return invoke<void>('unregister_default_app');
}

export async function pickFolder(): Promise<string | null> {
  const result = await open({
    directory: true,
    multiple: false,
    title: 'Galeri klasörü seç',
  });
  return typeof result === 'string' ? result : null;
}

export async function pickMediaFile(): Promise<string | null> {
  const result = await open({
    directory: false,
    multiple: false,
    title: 'Fotoğraf veya video aç',
    filters: [
      {
        name: 'Medya Dosyaları',
        extensions: [
          'jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif', 'svg', 'ico', 'jfif',
          'mp4', 'webm', 'mov', 'm4v', 'mkv', 'ogv',
        ],
      },
    ],
  });
  return typeof result === 'string' ? result : null;
}

export async function pickSaveDestination(
  defaultPath: string,
  kind: MediaKind,
): Promise<string | null> {
  const filters =
    kind === 'image'
      ? [
          { name: 'PNG Görsel', extensions: ['png'] },
          { name: 'JPEG Görsel', extensions: ['jpg', 'jpeg'] },
          { name: 'WebP Görsel', extensions: ['webp'] },
          { name: 'BMP / TIFF', extensions: ['bmp', 'tiff'] },
        ]
      : [
          { name: 'MP4 Video', extensions: ['mp4'] },
          { name: 'MKV Video', extensions: ['mkv'] },
          { name: 'WebM Video', extensions: ['webm'] },
          { name: 'MOV Video', extensions: ['mov'] },
          { name: 'GIF Animasyon', extensions: ['gif'] },
        ];

  const result = await save({
    title: 'Farklı Kaydet',
    defaultPath,
    filters,
  });
  return typeof result === 'string' ? result : null;
}
