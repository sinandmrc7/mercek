export type MediaKind = 'image' | 'video';
export type SortMode = 'name' | 'date_desc' | 'date_asc' | 'size_desc';
export type FilterMode = 'all' | 'image' | 'video' | 'similar';
export type ViewMode = 'viewer' | 'grid';

export interface MediaItem {
  path: string;
  name: string;
  ext: string;
  kind: MediaKind;
  size: number;
  modifiedMs: number;
  width: number | null;
  height: number | null;
}

export interface FolderPayload {
  folder: string;
  items: MediaItem[];
  selectedIndex: number | null;
}

export interface ExifData {
  camera?: string | null;
  lens?: string | null;
  focalLength?: string | null;
  aperture?: string | null;
  shutterSpeed?: string | null;
  iso?: number | null;
  takenAt?: string | null;
}

export interface MediaDetails {
  path: string;
  name: string;
  kind: MediaKind;
  mime: string;
  size: number;
  modifiedMs: number;
  width: number | null;
  height: number | null;
  durationSecs: number | null;
  codec: string | null;
  fps: string | null;
  exif?: ExifData | null;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageEditRequest {
  sourcePath: string;
  outputPath: string;
  rotateDeg: number;
  flipH: boolean;
  flipV: boolean;
  crop: CropRect | null;
  keepExisting?: boolean;
}

export interface VideoEditRequest {
  sourcePath: string;
  outputPath: string;
  startSecs: number | null;
  endSecs: number | null;
  crop: CropRect | null;
  lossless: boolean;
  muteAudio?: boolean;
  keepExisting?: boolean;
  targetMb?: number | null;
}

export interface UpdateInfo {
  current: string;
  latest: string;
  available: boolean;
  canInstall: boolean;
  size: number;
  notes: string;
  pageUrl: string;
}

export interface UpdateProgress {
  percent: number;
  stage: 'download' | 'verify' | 'install';
}

export interface SimilarProgress {
  done: number;
  total: number;
}

export interface FolderChangedEvent {
  folder: string;
  addedNames: string[];
  removedNames: string[];
}

export interface VideoStripPayload {
  sheetDataUrl: string;
  cols: number;
  durationSecs: number;
}

export interface ExportProgress {
  percent: number;
  currentSecs: number;
  totalSecs: number;
  label: string;
}
