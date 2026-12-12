export type MediaKind = 'image' | 'video';
export type SortMode = 'name' | 'date_desc' | 'date_asc' | 'size_desc';
export type FilterMode = 'all' | 'image' | 'video';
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
}

export interface VideoEditRequest {
  sourcePath: string;
  outputPath: string;
  startSecs: number | null;
  endSecs: number | null;
  crop: CropRect | null;
  lossless: boolean;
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
