import {
  copyPngToClipboard,
  exportImage,
  exportVideo,
  mediaUrl,
  openExternal,
  pickSaveDestination,
  saveFramePng,
} from './api';
import { AdaptiveGlassEngine } from './glassEngine';
import { percent, t } from './i18n';
import { ICONS } from './icons';
import { formatBytes, formatDuration } from './infoPanel';
import { loadPosition, resumeKey, savePosition } from './resume';
import type { MediaItem } from './types';

const SPEED_STEPS = [0.5, 1, 1.25, 1.5, 2];
const WHEEL_VOLUME_PREF_KEY = 'mercek.wheelVolume';

function syncRangeVars(slider: HTMLInputElement): void {
  slider.style.setProperty('--attr-min', slider.min || '0');
  slider.style.setProperty('--attr-max', slider.max || '100');
  slider.style.setProperty('--control-value', slider.value);
}

export interface ViewerCallbacks {
  onZoomChange: (zoomLabel: string | null) => void;
  onToast: (msg: string, action?: { label: string; onClick: () => void }, ms?: number) => void;
  onUserActivity: () => void;
  onOpenCrop: () => void;
  onVideoEnded: () => void;
  onExportDone: (savedPath: string) => Promise<void>;
}

export class MediaViewer {
  private canvasEl: HTMLElement;
  private imgEl: HTMLImageElement;
  private videoEl: HTMLVideoElement;
  private previewVideoEl: HTMLVideoElement;
  private photoControlsEl: HTMLElement;
  private videoControlsEl: HTMLElement;
  private fallbackCardEl: HTMLElement;
  private zoomReadoutBtn: HTMLButtonElement;

  private playBtn: HTMLButtonElement;
  private seekSlider: HTMLInputElement;
  private scrubberWrapEl: HTMLElement;
  private scrubberPreviewEl: HTMLElement;
  private scrubberPreviewCanvas: HTMLCanvasElement;
  private scrubberPreviewCtx: CanvasRenderingContext2D | null;
  private scrubberPreviewTimeEl: HTMLElement;
  private curTimeEl: HTMLElement;
  private durTimeEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private volSlider: HTMLInputElement;
  private speedBtn: HTMLButtonElement;
  private loopBtn: HTMLButtonElement;

  private shellEl: HTMLElement;
  private stageMetaEl: HTMLButtonElement;
  private volumeHudEl: HTMLElement;
  private volumeHudIconEl: HTMLElement;
  private volumeHudFillEl: HTMLElement;
  private volumeHudPctEl: HTMLElement;
  private volumeHudTimer: number | undefined;
  private wheelVolumeEnabled = true;

  private loupeEl: HTMLElement;
  private loupeCanvas: HTMLCanvasElement;
  private loupeCtx: CanvasRenderingContext2D | null;
  private loupeBadgeEl: HTMLElement;
  private loupeZoomEl: HTMLElement;
  private loupeSepEl: HTMLElement;
  private loupeSwatchEl: HTMLElement;
  private loupeHexEl: HTMLElement;
  private lastLoupeHex: string | null = null;
  private photoLoupeBtn: HTMLButtonElement;

  private glassEngine: AdaptiveGlassEngine;
  private activeItem: MediaItem | null = null;
  private scale = 1;
  private panX = 0;
  private panY = 0;
  private rotation = 0;
  private flipH = false;
  private flipV = false;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginX = 0;
  private dragOriginY = 0;

  private savedVolume = 0.85;
  private savedMuted = false;
  private savedLoop = false;
  private speedIndex = 1;
  private isSeeking = false;
  private preloadedUrls = new Set<string>();
  private cb: ViewerCallbacks;

  private previewSeekTimer: number | undefined;
  private pendingPreviewTime: number | null = null;
  private lastPreviewRequestedAt = 0;

  private loupeActive = false;
  private loupeZoom = 3.0;
  private pointerX = window.innerWidth / 2;
  private pointerY = window.innerHeight / 2;
  private loupeRaf = 0;
  private lastCopyAt = 0;
  private lastResumeSaveAt = 0;

  constructor(stageEl: HTMLElement, shellEl: HTMLElement, cb: ViewerCallbacks) {
    this.cb = cb;
    this.shellEl = shellEl;
    this.glassEngine = new AdaptiveGlassEngine(shellEl);
    try {
      this.wheelVolumeEnabled = localStorage.getItem(WHEEL_VOLUME_PREF_KEY) !== 'false';
    } catch {
      this.wheelVolumeEnabled = true;
    }

    this.canvasEl = stageEl.querySelector('#media-canvas') as HTMLElement;
    this.imgEl = stageEl.querySelector('#stage-image') as HTMLImageElement;
    this.videoEl = stageEl.querySelector('#stage-video') as HTMLVideoElement;
    this.previewVideoEl = document.createElement('video');
    this.previewVideoEl.muted = true;
    this.previewVideoEl.playsInline = true;
    this.previewVideoEl.preload = 'metadata';
    this.previewVideoEl.crossOrigin = 'anonymous';

    this.photoControlsEl = stageEl.querySelector('#photo-controls') as HTMLElement;
    this.videoControlsEl = stageEl.querySelector('#video-controls') as HTMLElement;
    this.fallbackCardEl = stageEl.querySelector('#video-fallback-card') as HTMLElement;
    this.zoomReadoutBtn = stageEl.querySelector('#photo-fit-btn') as HTMLButtonElement;

    this.playBtn = stageEl.querySelector('#vc-play-btn') as HTMLButtonElement;
    this.seekSlider = stageEl.querySelector('#vc-seek') as HTMLInputElement;
    this.scrubberWrapEl = stageEl.querySelector('#vc-scrubber-wrap') as HTMLElement;
    this.scrubberPreviewEl = stageEl.querySelector('#scrubber-preview') as HTMLElement;
    this.scrubberPreviewCanvas = stageEl.querySelector(
      '#scrubber-preview-canvas',
    ) as HTMLCanvasElement;
    this.scrubberPreviewCtx = this.scrubberPreviewCanvas.getContext('2d');
    this.scrubberPreviewTimeEl = stageEl.querySelector('#scrubber-preview-time') as HTMLElement;
    this.curTimeEl = stageEl.querySelector('#vc-cur-time') as HTMLElement;
    this.durTimeEl = stageEl.querySelector('#vc-dur-time') as HTMLElement;
    this.muteBtn = stageEl.querySelector('#vc-mute-btn') as HTMLButtonElement;
    this.volSlider = stageEl.querySelector('#vc-volume') as HTMLInputElement;
    this.speedBtn = stageEl.querySelector('#vc-speed-btn') as HTMLButtonElement;
    this.loopBtn = stageEl.querySelector('#vc-loop-btn') as HTMLButtonElement;
    this.stageMetaEl = stageEl.querySelector('#stage-meta-badge') as HTMLButtonElement;
    this.volumeHudEl = stageEl.querySelector('#volume-hud') as HTMLElement;
    this.volumeHudIconEl = stageEl.querySelector('#volume-hud-icon') as HTMLElement;
    this.volumeHudFillEl = stageEl.querySelector('#volume-hud-fill') as HTMLElement;
    this.volumeHudPctEl = stageEl.querySelector('#volume-hud-pct') as HTMLElement;

    this.loupeEl = document.querySelector('#loupe-lens') as HTMLElement;
    this.loupeCanvas = this.loupeEl.querySelector('#loupe-canvas') as HTMLCanvasElement;
    this.loupeCtx = this.loupeCanvas.getContext('2d', { willReadFrequently: true });
    this.loupeBadgeEl = this.loupeEl.querySelector('#loupe-badge') as HTMLElement;
    this.loupeZoomEl = document.createElement('span');
    this.loupeZoomEl.textContent = '3.0×';
    this.loupeSepEl = document.createElement('span');
    this.loupeSepEl.className = 'loupe-sep';
    this.loupeSwatchEl = document.createElement('span');
    this.loupeSwatchEl.className = 'loupe-swatch';
    this.loupeHexEl = document.createElement('span');
    this.loupeHexEl.className = 'loupe-hex';
    this.loupeBadgeEl.replaceChildren(
      this.loupeZoomEl,
      this.loupeSepEl,
      this.loupeSwatchEl,
      this.loupeHexEl,
    );
    this.photoLoupeBtn = stageEl.querySelector('#photo-loupe-btn') as HTMLButtonElement;

    this.imgEl.crossOrigin = 'anonymous';
    this.videoEl.crossOrigin = 'anonymous';

    this.bindPointerTracking();
    this.bindPhotoEvents();
    this.bindVideoEvents(stageEl);
    this.syncAudioUi();
  }

  public getImageEl(): HTMLImageElement {
    return this.imgEl;
  }

  public getVideoEl(): HTMLVideoElement {
    return this.videoEl;
  }

  public getTransformState(): { rotation: number; flipH: boolean; flipV: boolean } {
    return { rotation: this.rotation, flipH: this.flipH, flipV: this.flipV };
  }

  public setTransformState(rotation: number, flipH: boolean, flipV: boolean): void {
    this.rotation = ((rotation % 360) + 360) % 360;
    this.flipH = flipH;
    this.flipV = flipV;
    this.applyTransform();
  }

  public showItem(item: MediaItem | null, neighbors: MediaItem[] = []): void {
    this.releaseMedia();
    this.setLoupeActive(false);
    this.activeItem = item;
    this.fallbackCardEl.classList.add('is-hidden');

    if (!item) {
      this.imgEl.style.display = 'none';
      this.videoEl.style.display = 'none';
      this.photoControlsEl.classList.add('is-hidden');
      this.videoControlsEl.classList.add('is-hidden');
      this.updateStageMeta(null, null);
      this.cb.onZoomChange(null);
      this.glassEngine.reset();
      return;
    }

    this.updateStageMeta(item.width, item.height);

    if (item.kind === 'image') {
      this.videoEl.style.display = 'none';
      this.videoControlsEl.classList.add('is-hidden');
      this.imgEl.style.display = 'block';
      this.photoControlsEl.classList.remove('is-hidden');
      this.resetTransform();
      this.imgEl.crossOrigin = 'anonymous';
      this.imgEl.src = mediaUrl(item.path);
      this.imgEl.alt = item.name;
      this.preloadNeighbors(neighbors);
    } else {
      this.imgEl.style.display = 'none';
      this.imgEl.removeAttribute('src');
      this.photoControlsEl.classList.add('is-hidden');
      this.cb.onZoomChange(null);

      this.videoEl.style.display = 'block';
      this.videoControlsEl.classList.remove('is-hidden');
      this.videoEl.volume = this.savedVolume;
      this.videoEl.muted = this.savedMuted;
      this.videoEl.loop = this.savedLoop;
      this.videoEl.playbackRate = SPEED_STEPS[this.speedIndex];
      this.seekSlider.value = '0';
      this.seekSlider.max = '100';
      syncRangeVars(this.seekSlider);
      this.curTimeEl.textContent = '0:00';
      this.durTimeEl.textContent = '0:00';

      const url = mediaUrl(item.path);
      this.videoEl.crossOrigin = 'anonymous';
      this.videoEl.src = url;
      this.videoEl.load();

      this.previewVideoEl.crossOrigin = 'anonymous';
      this.previewVideoEl.src = url;
      this.previewVideoEl.load();

      void this.videoEl.play().catch(() => {
        this.updatePlayButton();
      });
    }
  }

  /** Uzun videolarda kalınan yeri saklar. */
  public rememberPosition(): void {
    const item = this.activeItem;
    if (item?.kind !== 'video' || !this.videoEl.hasAttribute('src')) return;
    savePosition(resumeKey(item.path, item.size), this.videoEl.currentTime, this.videoEl.duration);
  }

  private resumePosition(): void {
    const item = this.activeItem;
    if (item?.kind !== 'video') return;
    const at = loadPosition(resumeKey(item.path, item.size), this.videoEl.duration);
    if (at == null) return;
    this.videoEl.currentTime = at;
    this.cb.onToast(t('resume.from', { time: formatDuration(at) }), {
      label: t('resume.restart'),
      onClick: () => {
        if (this.activeItem === item) this.videoEl.currentTime = 0;
      },
    });
  }

  public releaseMedia(): void {
    this.rememberPosition();
    this.scrubberPreviewEl.classList.remove('is-visible');
    window.clearTimeout(this.previewSeekTimer);
    this.pendingPreviewTime = null;

    if (!this.videoEl.paused) {
      this.videoEl.pause();
    }
    if (this.videoEl.hasAttribute('src')) {
      this.videoEl.removeAttribute('src');
      this.videoEl.load();
    }
    if (this.previewVideoEl.hasAttribute('src')) {
      this.previewVideoEl.removeAttribute('src');
      this.previewVideoEl.load();
    }
  }

  public isVideoActive(): boolean {
    return this.activeItem?.kind === 'video';
  }

  public hasActiveMedia(): boolean {
    return this.activeItem !== null;
  }

  public togglePlayPause(): void {
    if (!this.isVideoActive()) return;
    if (this.videoEl.paused) {
      void this.videoEl.play();
    } else {
      this.videoEl.pause();
    }
    this.cb.onUserActivity();
  }

  public seekBy(deltaSecs: number): void {
    if (!this.isVideoActive() || !Number.isFinite(this.videoEl.duration)) return;
    const next = Math.max(0, Math.min(this.videoEl.duration, this.videoEl.currentTime + deltaSecs));
    this.videoEl.currentTime = next;
    this.cb.onUserActivity();
  }

  public stepFrame(dir: -1 | 1): void {
    if (!this.isVideoActive() || !Number.isFinite(this.videoEl.duration)) return;
    if (!this.videoEl.paused) {
      this.videoEl.pause();
    }
    const next = Math.max(
      0,
      Math.min(this.videoEl.duration, this.videoEl.currentTime + dir * (1 / 30)),
    );
    this.videoEl.currentTime = next;
    this.cb.onUserActivity();
  }

  public isWheelVolumeEnabled(): boolean {
    return this.wheelVolumeEnabled;
  }

  public setWheelVolumeEnabled(enabled: boolean): void {
    this.wheelVolumeEnabled = enabled;
    try {
      localStorage.setItem(WHEEL_VOLUME_PREF_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage errors
    }
  }

  public adjustVolumeBy(delta: number): void {
    if (!this.isVideoActive()) return;
    const base = this.savedMuted ? 0 : this.savedVolume;
    const next = Math.max(0, Math.min(1, Math.round((base + delta) * 100) / 100));
    if (next <= 0) {
      this.savedMuted = true;
      this.videoEl.muted = true;
    } else {
      this.savedVolume = next;
      this.savedMuted = false;
      this.videoEl.volume = next;
      this.videoEl.muted = false;
    }
    this.syncAudioUi();
    this.showVolumeHud();
  }

  public toggleMute(): void {
    if (!this.isVideoActive()) return;
    this.savedMuted = !this.savedMuted;
    this.videoEl.muted = this.savedMuted;
    this.syncAudioUi();
    this.cb.onToast(this.savedMuted ? t('toast.muted') : t('toast.unmuted'));
  }

  public toggleLoop(): void {
    if (!this.isVideoActive()) return;
    this.savedLoop = !this.savedLoop;
    this.videoEl.loop = this.savedLoop;
    this.loopBtn.classList.toggle('is-active', this.savedLoop);
    this.cb.onToast(this.savedLoop ? t('toast.loopOn') : t('toast.loopOff'));
  }

  public cycleSpeed(): void {
    if (!this.isVideoActive()) return;
    this.speedIndex = (this.speedIndex + 1) % SPEED_STEPS.length;
    const rate = SPEED_STEPS[this.speedIndex];
    this.videoEl.playbackRate = rate;
    this.speedBtn.textContent = `${rate}×`;
    this.cb.onToast(t('toast.speed', { rate }));
  }

  public applyLanguage(): void {
    this.updatePlayButton();
  }

  public rotate90(): void {
    if (this.activeItem?.kind !== 'image') return;
    this.rotation = (this.rotation + 90) % 360;
    this.applyTransform();
  }

  public rotateLeft90(): void {
    if (this.activeItem?.kind !== 'image') return;
    this.rotation = (this.rotation + 270) % 360;
    this.applyTransform();
  }

  public flipHorizontal(): void {
    if (this.activeItem?.kind !== 'image') return;
    this.flipH = !this.flipH;
    this.applyTransform();
  }

  public flipVertical(): void {
    if (this.activeItem?.kind !== 'image') return;
    this.flipV = !this.flipV;
    this.applyTransform();
  }

  public fitToWindow(): void {
    if (this.activeItem?.kind !== 'image') return;
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }

  public actualSize(): void {
    if (this.activeItem?.kind !== 'image') return;
    const natW = this.imgEl.naturalWidth;
    const rect = this.imgEl.getBoundingClientRect();
    if (!natW || !rect.width) return;
    const baseFitScale = rect.width / this.scale / natW;
    if (baseFitScale > 0) {
      this.scale = Math.max(0.2, Math.min(12, 1 / baseFitScale));
      this.panX = 0;
      this.panY = 0;
      this.applyTransform();
    }
  }

  public zoomStep(factor: number): void {
    if (this.activeItem?.kind !== 'image') return;
    this.scale = Math.max(0.2, Math.min(12, this.scale * factor));
    if (this.scale <= 1.01) {
      this.panX = 0;
      this.panY = 0;
    }
    this.applyTransform();
  }

  public setLoupeActive(active: boolean): void {
    if (!this.activeItem) active = false;
    if (this.loupeActive === active) return;
    this.loupeActive = active;
    this.loupeEl.classList.toggle('is-visible', active);
    this.photoLoupeBtn.classList.toggle('is-active', active);

    if (active) {
      this.startLoupeLoop();
    } else {
      this.lastLoupeHex = null;
      if (this.loupeRaf) {
        cancelAnimationFrame(this.loupeRaf);
        this.loupeRaf = 0;
      }
    }
  }

  public async saveAsCurrent(): Promise<void> {
    if (!this.activeItem) return;
    const dest = await pickSaveDestination(this.activeItem.path, this.activeItem.kind);
    if (!dest) return;

    try {
      let saved: string;
      if (this.activeItem.kind === 'image') {
        this.cb.onToast(t('toast.savingImage'));
        saved = await exportImage({
          sourcePath: this.activeItem.path,
          outputPath: dest,
          rotateDeg: this.rotation,
          flipH: this.flipH,
          flipV: this.flipV,
          crop: null,
        });
      } else {
        this.cb.onToast(t('toast.savingVideo'));
        if (dest.toLowerCase() === this.activeItem.path.toLowerCase()) {
          this.releaseMedia();
        } else {
          this.videoEl.pause();
        }
        saved = await exportVideo({
          sourcePath: this.activeItem.path,
          outputPath: dest,
          startSecs: null,
          endSecs: null,
          crop: null,
          lossless: true,
        });
      }
      await this.cb.onExportDone(saved);
      const fname = saved.split(/[\\/]/).pop() ?? saved;
      this.cb.onToast(t('editor.saved', { name: fname }));
    } catch (err) {
      this.cb.onToast(err instanceof Error ? err.message : String(err));
    } finally {
      window.dispatchEvent(new CustomEvent('mercek-export-ended'));
    }
  }

  public async copyCurrentFrame(): Promise<void> {
    if (!this.activeItem) return;
    const now = performance.now();
    if (now - this.lastCopyAt < 250) return;
    this.lastCopyAt = now;

    const blob = await this.captureCurrentPngBlob();
    if (!blob) {
      this.cb.onToast(t('toast.frameCaptureFailed'));
      return;
    }

    const label =
      this.activeItem.kind === 'video' ? t('toast.frameCopied') : t('toast.photoCopied');

    try {
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        this.cb.onToast(label);
        return;
      }
    } catch {
      // Fallback to native Windows clipboard helper below
    }

    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      await copyPngToClipboard(buf);
      this.cb.onToast(label);
    } catch (err) {
      this.cb.onToast(err instanceof Error ? err.message : t('toast.clipboardFailed'));
    }
  }

  public async saveCurrentFrame(): Promise<void> {
    if (!this.activeItem) return;
    const blob = await this.captureCurrentPngBlob();
    if (!blob) {
      this.cb.onToast(t('toast.frameSaveFailed'));
      return;
    }

    let suffix = 'kare';
    if (this.activeItem.kind === 'video') {
      const secs = Math.floor(this.videoEl.currentTime || 0);
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      suffix = `kare_${String(m).padStart(2, '0')}m${String(s).padStart(2, '0')}s`;
    }

    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const savedName = await saveFramePng(this.activeItem.path, suffix, buf);
      this.cb.onToast(t('toast.frameSaved', { name: savedName }));
    } catch (err) {
      this.cb.onToast(err instanceof Error ? err.message : t('toast.saveFailed'));
    }
  }

  private async captureCurrentPngBlob(): Promise<Blob | null> {
    if (!this.activeItem) return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (this.activeItem.kind === 'image') {
      const natW = this.imgEl.naturalWidth;
      const natH = this.imgEl.naturalHeight;
      if (!natW || !natH) return null;

      const rad = (this.rotation * Math.PI) / 180;
      const swap = this.rotation === 90 || this.rotation === 270;
      canvas.width = swap ? natH : natW;
      canvas.height = swap ? natW : natH;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.scale(this.flipH ? -1 : 1, this.flipV ? -1 : 1);
      ctx.rotate(rad);
      ctx.drawImage(this.imgEl, -natW / 2, -natH / 2, natW, natH);
    } else {
      const vw = this.videoEl.videoWidth;
      const vh = this.videoEl.videoHeight;
      if (!vw || !vh) return null;
      canvas.width = vw;
      canvas.height = vh;
      ctx.drawImage(this.videoEl, 0, 0, vw, vh);
    }

    return new Promise((resolve) => {
      try {
        canvas.toBlob((b) => resolve(b), 'image/png');
      } catch {
        resolve(null);
      }
    });
  }

  private resetTransform(): void {
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    this.rotation = 0;
    this.flipH = false;
    this.flipV = false;
    this.applyTransform();
  }

  private applyTransform(): void {
    const sx = this.scale * (this.flipH ? -1 : 1);
    const sy = this.scale * (this.flipV ? -1 : 1);
    this.imgEl.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) rotate(${this.rotation}deg) scale(${sx}, ${sy})`;
    const canPan = this.scale > 1.02;
    this.canvasEl.classList.toggle('can-pan', canPan);
    const pct = `${Math.round(this.scale * 100)}%`;
    this.zoomReadoutBtn.textContent = pct;
    this.cb.onZoomChange(
      this.scale !== 1 || this.rotation !== 0 || this.flipH || this.flipV ? pct : null,
    );
  }

  private preloadNeighbors(neighbors: MediaItem[]): void {
    for (const n of neighbors) {
      if (n.kind !== 'image') continue;
      const url = mediaUrl(n.path);
      if (this.preloadedUrls.has(url)) continue;
      if (this.preloadedUrls.size > 40) {
        this.preloadedUrls.clear();
      }
      this.preloadedUrls.add(url);
      const preload = new Image();
      preload.crossOrigin = 'anonymous';
      preload.src = url;
    }
  }

  private bindPointerTracking(): void {
    window.addEventListener('pointermove', (e) => {
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
    });
  }

  private startLoupeLoop(): void {
    const draw = () => {
      if (!this.loupeActive) return;
      this.renderLoupeFrame();
      this.loupeRaf = requestAnimationFrame(draw);
    };
    this.loupeRaf = requestAnimationFrame(draw);
  }

  private renderLoupeFrame(): void {
    if (!this.activeItem || !this.loupeCtx) return;

    const size = 220;
    const half = size / 2;
    this.loupeEl.style.transform = `translate3d(${this.pointerX - half}px, ${this.pointerY - half}px, 0)`;
    this.loupeZoomEl.textContent = `${this.loupeZoom.toFixed(1)}×`;

    const isImg = this.activeItem.kind === 'image';
    const mediaEl = isImg ? this.imgEl : this.videoEl;
    const natW = isImg ? this.imgEl.naturalWidth : this.videoEl.videoWidth;
    const natH = isImg ? this.imgEl.naturalHeight : this.videoEl.videoHeight;
    if (!natW || !natH) {
      this.lastLoupeHex = null;
      this.loupeHexEl.textContent = '';
      this.loupeSwatchEl.style.display = 'none';
      this.loupeSepEl.style.display = 'none';
      return;
    }

    const box = mediaEl.getBoundingClientRect();
    if (!box.width || !box.height) return;

    const mediaRatio = natW / natH;
    const boxRatio = box.width / box.height;
    let drawW = box.width;
    let drawH = box.height;
    let offX = 0;
    let offY = 0;

    if (mediaRatio > boxRatio) {
      drawH = box.width / mediaRatio;
      offY = (box.height - drawH) / 2;
    } else {
      drawW = box.height * mediaRatio;
      offX = (box.width - drawW) / 2;
    }

    const normX = (this.pointerX - (box.left + offX)) / drawW;
    const normY = (this.pointerY - (box.top + offY)) / drawH;

    const ctx = this.loupeCtx;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, size, size);

    if (normX < -0.1 || normX > 1.1 || normY < -0.1 || normY > 1.1) {
      this.lastLoupeHex = null;
      this.loupeHexEl.textContent = '';
      this.loupeSwatchEl.style.display = 'none';
      this.loupeSepEl.style.display = 'none';
      return;
    }

    const srcSpanW = (size / drawW) * (natW / this.loupeZoom);
    const srcSpanH = (size / drawH) * (natH / this.loupeZoom);
    const sx = normX * natW - srcSpanW / 2;
    const sy = normY * natH - srcSpanH / 2;

    try {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(mediaEl, sx, sy, srcSpanW, srcSpanH, 0, 0, size, size);
      const px = ctx.getImageData(half, half, 1, 1).data;
      const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
      const hex = `#${toHex(px[0])}${toHex(px[1])}${toHex(px[2])}`;
      this.lastLoupeHex = hex;
      this.loupeSepEl.style.display = 'inline-block';
      this.loupeSwatchEl.style.display = 'inline-block';
      this.loupeSwatchEl.style.background = hex;
      this.loupeHexEl.textContent = hex;
    } catch {
      this.lastLoupeHex = null;
      this.loupeHexEl.textContent = '';
      this.loupeSwatchEl.style.display = 'none';
      this.loupeSepEl.style.display = 'none';
    }
  }

  private bindPhotoEvents(): void {
    this.imgEl.addEventListener('load', () => {
      this.glassEngine.sampleMedia(this.imgEl, true);
      this.updateStageMeta(this.imgEl.naturalWidth, this.imgEl.naturalHeight);
    });

    this.canvasEl.addEventListener(
      'wheel',
      (e) => {
        if (this.loupeActive) {
          e.preventDefault();
          const next = this.loupeZoom + (e.deltaY < 0 ? 0.5 : -0.5);
          this.loupeZoom = Math.max(2.0, Math.min(6.0, next));
          return;
        }
        if (this.activeItem?.kind === 'video') {
          if (!this.wheelVolumeEnabled || this.shellEl.classList.contains('is-editing')) return;
          e.preventDefault();
          this.cb.onUserActivity();
          this.adjustVolumeBy(e.deltaY < 0 ? 0.05 : -0.05);
          return;
        }
        if (this.activeItem?.kind !== 'image') return;
        e.preventDefault();
        this.cb.onUserActivity();

        const rect = this.canvasEl.getBoundingClientRect();
        const cx = e.clientX - (rect.left + rect.width / 2);
        const cy = e.clientY - (rect.top + rect.height / 2);

        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        const nextScale = Math.max(0.25, Math.min(12, this.scale * factor));
        const ratio = nextScale / this.scale;

        if (nextScale <= 1.02) {
          this.scale = nextScale < 1 ? nextScale : 1;
          this.panX = 0;
          this.panY = 0;
        } else {
          this.panX = cx - (cx - this.panX) * ratio;
          this.panY = cy - (cy - this.panY) * ratio;
          this.scale = nextScale;
        }
        this.applyTransform();
      },
      { passive: false },
    );

    this.canvasEl.addEventListener('dblclick', () => {
      if (this.activeItem?.kind !== 'image') return;
      if (this.scale > 1.05) {
        this.fitToWindow();
      } else {
        this.scale = 2.0;
        this.panX = 0;
        this.panY = 0;
        this.applyTransform();
      }
    });

    this.canvasEl.addEventListener('pointerdown', (e) => {
      if (this.loupeActive && this.lastLoupeHex && e.button === 0) {
        e.preventDefault();
        e.stopPropagation();
        const hex = this.lastLoupeHex;
        void navigator.clipboard
          ?.writeText(hex)
          .then(() => this.cb.onToast(t('toast.colorCopied', { hex })))
          .catch(() => this.cb.onToast(t('toast.colorCopyFailed')));
        return;
      }
      if (this.activeItem?.kind !== 'image' || this.scale <= 1.02 || e.button !== 0) return;
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragOriginX = this.panX;
      this.dragOriginY = this.panY;
      this.canvasEl.classList.add('is-panning');
      this.canvasEl.setPointerCapture(e.pointerId);
    });

    this.canvasEl.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      this.panX = this.dragOriginX + (e.clientX - this.dragStartX);
      this.panY = this.dragOriginY + (e.clientY - this.dragStartY);
      this.applyTransform();
    });

    const endDrag = () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvasEl.classList.remove('is-panning');
    };
    this.canvasEl.addEventListener('pointerup', endDrag);
    this.canvasEl.addEventListener('pointercancel', endDrag);

    this.photoControlsEl
      .querySelector('#photo-zoom-out')
      ?.addEventListener('click', () => this.zoomStep(1 / 1.25));
    this.photoControlsEl
      .querySelector('#photo-zoom-in')
      ?.addEventListener('click', () => this.zoomStep(1.25));
    this.zoomReadoutBtn.addEventListener('click', () => this.fitToWindow());
    this.photoControlsEl
      .querySelector('#photo-rot-left-btn')
      ?.addEventListener('click', () => this.rotateLeft90());
    this.photoControlsEl
      .querySelector('#photo-rotate-btn')
      ?.addEventListener('click', () => this.rotate90());
    this.photoControlsEl
      .querySelector('#photo-flip-h-btn')
      ?.addEventListener('click', () => this.flipHorizontal());
    this.photoControlsEl
      .querySelector('#photo-crop-btn')
      ?.addEventListener('click', () => this.cb.onOpenCrop());
    this.photoLoupeBtn.addEventListener('click', () => this.setLoupeActive(!this.loupeActive));
    this.photoControlsEl
      .querySelector('#photo-copy-btn')
      ?.addEventListener('click', () => void this.copyCurrentFrame());
    this.photoControlsEl
      .querySelector('#photo-save-as-btn')
      ?.addEventListener('click', () => void this.saveAsCurrent());
  }

  private bindVideoEvents(stageEl: HTMLElement): void {
    this.videoEl.addEventListener('click', () => {
      if (this.loupeActive) return;
      this.togglePlayPause();
    });
    this.videoEl.addEventListener('play', () => this.updatePlayButton());
    this.videoEl.addEventListener('pause', () => this.updatePlayButton());
    this.videoEl.addEventListener('ended', () => {
      this.updatePlayButton();
      if (!this.savedLoop) {
        this.cb.onVideoEnded();
      }
    });

    this.videoEl.addEventListener('loadeddata', () => {
      this.glassEngine.sampleMedia(this.videoEl, true);
    });

    this.videoEl.addEventListener('loadedmetadata', () => {
      const dur = this.videoEl.duration;
      if (Number.isFinite(dur) && dur > 0) {
        this.seekSlider.max = String(dur);
        this.durTimeEl.textContent = formatDuration(dur);
        syncRangeVars(this.seekSlider);
      }
      if (this.videoEl.videoWidth && this.videoEl.videoHeight) {
        this.syncPreviewCanvasSize(this.videoEl.videoWidth, this.videoEl.videoHeight);
        this.updateStageMeta(this.videoEl.videoWidth, this.videoEl.videoHeight);
      }
      this.resumePosition();
    });

    this.videoEl.addEventListener('timeupdate', () => {
      const now = performance.now();
      if (now - this.lastResumeSaveAt > 5000) {
        this.lastResumeSaveAt = now;
        this.rememberPosition();
      }
      if (!this.isSeeking) {
        const cur = this.videoEl.currentTime;
        const dur = this.videoEl.duration;
        this.curTimeEl.textContent = formatDuration(cur);
        if (Number.isFinite(dur) && dur > 0) {
          this.seekSlider.max = String(dur);
          this.seekSlider.value = String(cur);
          this.seekSlider.setAttribute(
            'aria-valuetext',
            `${formatDuration(cur)} / ${formatDuration(dur)}`,
          );
          syncRangeVars(this.seekSlider);
        }
      }
      this.glassEngine.sampleMedia(this.videoEl, false);
    });

    this.videoEl.addEventListener('error', () => {
      if (!this.activeItem || this.activeItem.kind !== 'video' || !this.videoEl.hasAttribute('src')) {
        return;
      }
      this.fallbackCardEl.classList.remove('is-hidden');
    });

    this.previewVideoEl.addEventListener('loadedmetadata', () => {
      if (this.previewVideoEl.videoWidth && this.previewVideoEl.videoHeight) {
        this.syncPreviewCanvasSize(this.previewVideoEl.videoWidth, this.previewVideoEl.videoHeight);
      }
    });

    this.previewVideoEl.addEventListener('seeked', () => {
      if (!this.scrubberPreviewCtx || !this.previewVideoEl.videoWidth) return;
      this.syncPreviewCanvasSize(this.previewVideoEl.videoWidth, this.previewVideoEl.videoHeight);
      const cw = this.scrubberPreviewCanvas.width;
      const ch = this.scrubberPreviewCanvas.height;
      try {
        this.scrubberPreviewCtx.drawImage(this.previewVideoEl, 0, 0, cw, ch);
      } catch {
        // Ignore transient frame errors
      }
    });

    this.seekSlider.addEventListener('pointermove', (e) => {
      const dur = this.videoEl.duration;
      if (!Number.isFinite(dur) || dur <= 0) return;

      const rect = this.scrubberWrapEl.getBoundingClientRect();
      if (rect.width <= 0) return;

      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const hoverTime = ratio * dur;
      const halfW = Math.min(rect.width / 2, (this.scrubberPreviewEl.offsetWidth || 120) / 2);
      const clampedX = Math.max(halfW, Math.min(rect.width - halfW, ratio * rect.width));

      this.scrubberPreviewEl.style.left = `${clampedX}px`;
      this.scrubberPreviewTimeEl.textContent = formatDuration(hoverTime);
      this.scrubberPreviewEl.classList.add('is-visible');
      this.schedulePreviewSeek(hoverTime);
    });

    this.seekSlider.addEventListener('pointerleave', () => {
      this.scrubberPreviewEl.classList.remove('is-visible');
    });

    stageEl
      .querySelector('#video-open-external-btn')
      ?.addEventListener('click', () => {
        if (this.activeItem) void openExternal(this.activeItem.path);
      });

    this.playBtn.addEventListener('click', () => this.togglePlayPause());
    stageEl.querySelector('#vc-back-btn')?.addEventListener('click', () => this.seekBy(-5));
    stageEl.querySelector('#vc-fwd-btn')?.addEventListener('click', () => this.seekBy(5));
    stageEl.querySelector('#vc-frame-prev')?.addEventListener('click', () => this.stepFrame(-1));
    stageEl.querySelector('#vc-frame-next')?.addEventListener('click', () => this.stepFrame(1));
    stageEl.querySelector('#vc-trim-btn')?.addEventListener('click', () => this.cb.onOpenCrop());
    stageEl
      .querySelector('#vc-copy-btn')
      ?.addEventListener('click', () => void this.copyCurrentFrame());
    stageEl
      .querySelector('#vc-save-as-btn')
      ?.addEventListener('click', () => void this.saveAsCurrent());
    this.muteBtn.addEventListener('click', () => this.toggleMute());
    this.speedBtn.addEventListener('click', () => this.cycleSpeed());
    this.loopBtn.addEventListener('click', () => this.toggleLoop());

    this.seekSlider.addEventListener('pointerdown', () => {
      this.isSeeking = true;
    });
    this.seekSlider.addEventListener('input', () => {
      const val = Number(this.seekSlider.value);
      this.curTimeEl.textContent = formatDuration(val);
      syncRangeVars(this.seekSlider);
      if (Number.isFinite(val)) {
        this.videoEl.currentTime = val;
      }
    });
    const finishSeek = () => {
      this.isSeeking = false;
    };
    this.seekSlider.addEventListener('pointerup', finishSeek);
    this.seekSlider.addEventListener('change', finishSeek);

    this.volSlider.addEventListener('input', () => {
      const val = Number(this.volSlider.value);
      this.savedVolume = val;
      this.savedMuted = val === 0;
      this.videoEl.volume = val;
      this.videoEl.muted = this.savedMuted;
      this.syncAudioUi();
    });
  }

  private syncPreviewCanvasSize(vw: number, vh: number): void {
    if (!vw || !vh) return;
    const scale = Math.min(192 / vw, 164 / vh);
    const cssW = Math.max(64, Math.round(vw * scale));
    const cssH = Math.max(48, Math.round(vh * scale));
    const backingW = cssW * 2;
    const backingH = cssH * 2;

    if (
      this.scrubberPreviewCanvas.width !== backingW ||
      this.scrubberPreviewCanvas.height !== backingH
    ) {
      this.scrubberPreviewCanvas.width = backingW;
      this.scrubberPreviewCanvas.height = backingH;
    }
    this.scrubberPreviewCanvas.style.width = `${cssW}px`;
    this.scrubberPreviewCanvas.style.height = `${cssH}px`;
  }

  private schedulePreviewSeek(targetTime: number): void {
    const now = performance.now();
    this.pendingPreviewTime = targetTime;

    const applySeek = () => {
      if (this.pendingPreviewTime == null || this.previewVideoEl.readyState < 1) return;
      const t = this.pendingPreviewTime;
      this.pendingPreviewTime = null;
      this.lastPreviewRequestedAt = performance.now();
      try {
        this.previewVideoEl.currentTime = t;
      } catch {
        // Ignore invalid seek
      }
    };

    if (now - this.lastPreviewRequestedAt >= 75) {
      applySeek();
    } else {
      window.clearTimeout(this.previewSeekTimer);
      this.previewSeekTimer = window.setTimeout(applySeek, 75);
    }
  }

  private updatePlayButton(): void {
    const playing = !this.videoEl.paused && !this.videoEl.ended;
    this.playBtn.innerHTML = playing ? ICONS.pause : ICONS.play;
    this.playBtn.title = playing ? t('video.pause') : t('video.play');
  }

  private syncAudioUi(): void {
    const effective = this.savedMuted ? 0 : this.savedVolume;
    this.volSlider.value = String(effective);
    this.volSlider.setAttribute('aria-valuetext', percent(Math.round(effective * 100)));
    syncRangeVars(this.volSlider);
    this.muteBtn.innerHTML =
      this.savedMuted || effective === 0 ? ICONS.volumeMute : ICONS.volumeHigh;
    this.muteBtn.classList.toggle('is-active', this.savedMuted);
    this.loopBtn.classList.toggle('is-active', this.savedLoop);
    this.speedBtn.textContent = `${SPEED_STEPS[this.speedIndex]}×`;
  }

  private showVolumeHud(): void {
    const pct = this.savedMuted ? 0 : Math.round(this.savedVolume * 100);
    this.volumeHudIconEl.innerHTML = pct === 0 ? ICONS.volumeMute : ICONS.volumeHigh;
    this.volumeHudFillEl.style.width = `${pct}%`;
    this.volumeHudPctEl.textContent = percent(pct);
    this.volumeHudEl.classList.remove('is-hidden');
    window.clearTimeout(this.volumeHudTimer);
    this.volumeHudTimer = window.setTimeout(() => {
      this.volumeHudEl.classList.add('is-hidden');
    }, 1050);
  }

  private updateStageMeta(width?: number | null, height?: number | null): void {
    if (!this.activeItem) {
      this.stageMetaEl.replaceChildren();
      this.stageMetaEl.classList.add('is-hidden');
      return;
    }

    const w = width && width > 0 ? width : this.activeItem.width;
    const h = height && height > 0 ? height : this.activeItem.height;
    const parts: HTMLElement[] = [];

    const extSpan = document.createElement('span');
    extSpan.className = 'meta-ext';
    extSpan.textContent = this.activeItem.ext.toUpperCase();
    parts.push(extSpan);

    const addSep = () => {
      const sep = document.createElement('span');
      sep.className = 'meta-sep';
      sep.textContent = '·';
      parts.push(sep);
    };

    if (w && h) {
      addSep();
      const dimSpan = document.createElement('span');
      dimSpan.textContent = `${w} × ${h}`;
      parts.push(dimSpan);
    }

    addSep();
    const sizeSpan = document.createElement('span');
    sizeSpan.textContent = formatBytes(this.activeItem.size);
    parts.push(sizeSpan);

    this.stageMetaEl.replaceChildren(...parts);
    this.stageMetaEl.classList.remove('is-hidden');
  }
}
