import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import { openUrl } from '@tauri-apps/plugin-opener';
import { t } from './i18n';
import type {
  FolderPayload,
  ImageEditRequest,
  MediaDetails,
  MediaKind,
  SortMode,
  UpdateInfo,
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

export async function checkForUpdate(): Promise<UpdateInfo> {
  return invoke<UpdateInfo>('check_for_update');
}

/** Başarılı olursa uygulama yeni sürümle yeniden başlar, bu çağrı geri dönmez. */
export async function installUpdate(reopen: string | null): Promise<void> {
  return invoke<void>('install_update', { reopen });
}

export async function openReleasePage(): Promise<void> {
  await openUrl('https://github.com/sinandmrc7/mercek/releases/latest');
}

export async function findSimilarPhotos(paths: string[]): Promise<string[][]> {
  if (paths.length < 2) return [];
  return invoke<string[][]>('find_similar_photos', { paths });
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

export async function trashFiles(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  return invoke<string[]>('trash_files', { paths });
}

export async function transferFiles(
  paths: string[],
  destDir: string,
  mode: 'move' | 'copy',
): Promise<string[]> {
  if (paths.length === 0) return [];
  return invoke<string[]>('transfer_files', { paths, destDir, mode });
}

export async function restoreFromTrash(paths: string[]): Promise<string[]> {
  return invoke<string[]>('restore_from_trash', { paths });
}

export async function setWatchedFolder(folder: string | null): Promise<void> {
  return invoke<void>('set_watched_folder', { folder });
}

export async function filterExistingDirs(paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  return invoke<string[]>('filter_existing_dirs', { paths });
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
    title: t('dialog.pickFolder'),
  });
  return typeof result === 'string' ? result : null;
}

export async function pickDestinationFolder(mode: 'move' | 'copy'): Promise<string | null> {
  const result = await open({
    directory: true,
    multiple: false,
    title: t(mode === 'move' ? 'dialog.pickMoveDest' : 'dialog.pickCopyDest'),
  });
  return typeof result === 'string' ? result : null;
}

export async function pickMediaFile(): Promise<string | null> {
  const result = await open({
    directory: false,
    multiple: false,
    title: t('dialog.pickMedia'),
    filters: [
      {
        name: t('dialog.mediaFiles'),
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
          { name: t('dialog.pngImage'), extensions: ['png'] },
          { name: t('dialog.jpegImage'), extensions: ['jpg', 'jpeg'] },
          { name: t('dialog.webpImage'), extensions: ['webp'] },
          { name: t('dialog.bmpTiff'), extensions: ['bmp', 'tiff'] },
        ]
      : [
          { name: t('dialog.mp4Video'), extensions: ['mp4'] },
          { name: t('dialog.mkvVideo'), extensions: ['mkv'] },
          { name: t('dialog.webmVideo'), extensions: ['webm'] },
          { name: t('dialog.movVideo'), extensions: ['mov'] },
          { name: t('dialog.gifAnim'), extensions: ['gif'] },
        ];

  const result = await save({
    title: t('dialog.saveAs'),
    defaultPath,
    filters,
  });
  return typeof result === 'string' ? result : null;
}
