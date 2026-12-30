import { cancelExport, exportImage, exportVideo, getVideoStrip, pickSaveDestination } from './api';
import { exportLabel, percent, t } from './i18n';
import { ICONS } from './icons';
import { formatDuration } from './infoPanel';
import type { CropRect, ExportProgress, MediaItem } from './types';

type AspectPreset = 'free' | 'original' | '1:1' | '16:9' | '9:16' | '4:3' | '4:5';
type HandleDir = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';

interface DisplayRect {
  left: number;
  top: number;
  width: number;
  height: number;
  natW: number;
  natH: number;
}

function getRenderedContentRect(
  el: HTMLImageElement | HTMLVideoElement,
  rotationDeg = 0,
): DisplayRect | null {
  const rawW = el instanceof HTMLVideoElement ? el.videoWidth : el.naturalWidth;
  const rawH = el instanceof HTMLVideoElement ? el.videoHeight : el.naturalHeight;
  if (!rawW || !rawH) return null;

  const swapped = ((rotationDeg % 180) + 180) % 180 !== 0;
  const natW = swapped ? rawH : rawW;
  const natH = swapped ? rawW : rawH;

  const box = el.getBoundingClientRect();
  if (!box.width || !box.height) return null;

  const mediaRatio = natW / natH;
  const boxRatio = box.width / box.height;

  let width = box.width;
  let height = box.height;
  let left = box.left;
  let top = box.top;

  if (mediaRatio > boxRatio) {
    height = box.width / mediaRatio;
    top = box.top + (box.height - height) / 2;
  } else {
    width = box.height * mediaRatio;
    left = box.left + (box.width - width) / 2;
  }

  return { left, top, width, height, natW, natH };
}

function formatTrimSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

function splitPathParts(fullPath: string): { dir: string; stem: string; ext: string } {
  const sepIdx = Math.max(fullPath.lastIndexOf('\\'), fullPath.lastIndexOf('/'));
  const dir = sepIdx >= 0 ? fullPath.slice(0, sepIdx) : '';
  const name = sepIdx >= 0 ? fullPath.slice(sepIdx + 1) : fullPath;
  const dotIdx = name.lastIndexOf('.');
  const stem = dotIdx > 0 ? name.slice(0, dotIdx) : name;
  const ext = dotIdx > 0 ? name.slice(dotIdx + 1).toLowerCase() : '';
  return { dir, stem, ext };
}

/** Yaygın paylaşım sınırları: Discord 10, WhatsApp 16, e-posta 25 MB. */
const TARGET_SIZES_MB = [10, 16, 25, 50];

function joinPath(dir: string, name: string): string {
  return `${dir}${dir.includes('\\') ? '\\' : '/'}${name}`;
}

class CropBoxController {
  private overlayEl: HTMLElement;
  private boxEl: HTMLElement;
  private dimBadgeEl: HTMLElement;

  private targetEl: HTMLImageElement | HTMLVideoElement | null = null;
  private rotationDeg = 0;
  private aspect: AspectPreset = 'free';
  private stageRect: DisplayRect | null = null;

  // Normalized [0..1] crop coordinates within rendered media
  private nx = 0.08;
  private ny = 0.08;
  private nw = 0.84;
  private nh = 0.84;

  private dragMode: HandleDir | null = null;
  private startX = 0;
  private startY = 0;
  private orig = { nx: 0, ny: 0, nw: 1, nh: 1 };

  constructor(overlayEl: HTMLElement) {
    this.overlayEl = overlayEl;
    this.overlayEl.innerHTML = `
      <div class="crop-box" id="crop-box">
        <div class="crop-grid-lines"></div>
        <div class="crop-dim-badge" id="crop-dim-badge"></div>
        <div class="crop-handle" data-dir="nw"></div>
        <div class="crop-handle" data-dir="n"></div>
        <div class="crop-handle" data-dir="ne"></div>
        <div class="crop-handle" data-dir="e"></div>
        <div class="crop-handle" data-dir="se"></div>
        <div class="crop-handle" data-dir="s"></div>
        <div class="crop-handle" data-dir="sw"></div>
        <div class="crop-handle" data-dir="w"></div>
      </div>
    `;
    this.boxEl = this.overlayEl.querySelector('#crop-box') as HTMLElement;
    this.dimBadgeEl = this.overlayEl.querySelector('#crop-dim-badge') as HTMLElement;
    this.bindPointer();
  }

  public show(el: HTMLImageElement | HTMLVideoElement, rotationDeg = 0, fullStart = false): void {
    this.targetEl = el;
    this.rotationDeg = rotationDeg;
    this.aspect = 'free';
    if (fullStart) {
      this.nx = 0;
      this.ny = 0;
      this.nw = 1;
      this.nh = 1;
    } else {
      this.nx = 0.08;
      this.ny = 0.08;
      this.nw = 0.84;
      this.nh = 0.84;
    }
    this.overlayEl.classList.remove('is-hidden');
    requestAnimationFrame(() => this.syncLayout());
  }

  public hide(): void {
    this.overlayEl.classList.add('is-hidden');
    this.targetEl = null;
    this.dragMode = null;
  }

  public setRotation(deg: number): void {
    this.rotationDeg = deg;
    requestAnimationFrame(() => this.syncLayout());
  }

  public setAspect(preset: AspectPreset): void {
    this.aspect = preset;
    this.refreshStageRect();
    if (!this.stageRect) return;
    const ratio = this.resolveAspectRatio();
    if (ratio) {
      const cx = this.nx + this.nw / 2;
      const cy = this.ny + this.nh / 2;
      const curPxW = this.nw * this.stageRect.natW;
      const curPxH = this.nh * this.stageRect.natH;
      let nextPxW = curPxW;
      let nextPxH = nextPxW / ratio;
      if (nextPxH > this.stageRect.natH) {
        nextPxH = this.stageRect.natH * 0.85;
        nextPxW = nextPxH * ratio;
      }
      if (nextPxW > this.stageRect.natW) {
        nextPxW = this.stageRect.natW * 0.85;
        nextPxH = nextPxW / ratio;
      }
      if (curPxW * curPxH < 100) {
        nextPxW = this.stageRect.natW * 0.7;
        nextPxH = nextPxW / ratio;
      }
      this.nw = Math.min(1, nextPxW / this.stageRect.natW);
      this.nh = Math.min(1, nextPxH / this.stageRect.natH);
      this.nx = Math.max(0, Math.min(1 - this.nw, cx - this.nw / 2));
      this.ny = Math.max(0, Math.min(1 - this.nh, cy - this.nh / 2));
    }
    this.renderBox();
  }

  public reset(): void {
    this.nx = 0;
    this.ny = 0;
    this.nw = 1;
    this.nh = 1;
    this.aspect = 'free';
    this.syncLayout();
  }

  public syncLayout(): void {
    this.refreshStageRect();
    this.renderBox();
  }

  public getPixelCrop(): CropRect | null {
    this.refreshStageRect();
    if (!this.stageRect) return null;
    const x = Math.round(this.nx * this.stageRect.natW);
    const y = Math.round(this.ny * this.stageRect.natH);
    const width = Math.max(2, Math.round(this.nw * this.stageRect.natW));
    const height = Math.max(2, Math.round(this.nh * this.stageRect.natH));
    if (x <= 1 && y <= 1 && width >= this.stageRect.natW - 2 && height >= this.stageRect.natH - 2) {
      return null;
    }
    return { x, y, width, height };
  }

  private refreshStageRect(): void {
    if (!this.targetEl) {
      this.stageRect = null;
      return;
    }
    this.stageRect = getRenderedContentRect(this.targetEl, this.rotationDeg);
  }

  private resolveAspectRatio(): number | null {
    if (!this.stageRect) return null;
    switch (this.aspect) {
      case 'original':
        return this.stageRect.natW / this.stageRect.natH;
      case '1:1':
        return 1;
      case '16:9':
        return 16 / 9;
      case '9:16':
        return 9 / 16;
      case '4:3':
        return 4 / 3;
      case '4:5':
        return 4 / 5;
      default:
        return null;
    }
  }

  private renderBox(): void {
    if (!this.stageRect) return;
    const overlayBox = this.overlayEl.getBoundingClientRect();
    const ox = this.stageRect.left - overlayBox.left;
    const oy = this.stageRect.top - overlayBox.top;

    this.boxEl.style.left = `${ox + this.nx * this.stageRect.width}px`;
    this.boxEl.style.top = `${oy + this.ny * this.stageRect.height}px`;
    this.boxEl.style.width = `${this.nw * this.stageRect.width}px`;
    this.boxEl.style.height = `${this.nh * this.stageRect.height}px`;

    const pxW = Math.round(this.nw * this.stageRect.natW);
    const pxH = Math.round(this.nh * this.stageRect.natH);
    this.dimBadgeEl.textContent = `${pxW} × ${pxH}`;
  }

  private bindPointer(): void {
    this.boxEl.addEventListener('pointerdown', (e) => {
      const target = e.target as HTMLElement;
      const dir = (target.dataset.dir as HandleDir | undefined) ?? 'move';
      e.preventDefault();
      e.stopPropagation();
      this.refreshStageRect();
      if (!this.stageRect) return;
      this.dragMode = dir;
      this.startX = e.clientX;
      this.startY = e.clientY;
      this.orig = { nx: this.nx, ny: this.ny, nw: this.nw, nh: this.nh };
      this.boxEl.classList.add('is-dragging');
      this.boxEl.setPointerCapture(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragMode || !this.stageRect) return;
      const dx = (e.clientX - this.startX) / this.stageRect.width;
      const dy = (e.clientY - this.startY) / this.stageRect.height;
      const minW = Math.max(0.03, 20 / this.stageRect.natW);
      const minH = Math.max(0.03, 20 / this.stageRect.natH);
      const ratio = this.resolveAspectRatio();

      let { nx, ny, nw, nh } = this.orig;

      if (this.dragMode === 'move') {
        nx = Math.max(0, Math.min(1 - nw, nx + dx));
        ny = Math.max(0, Math.min(1 - nh, ny + dy));
      } else {
        if (this.dragMode.includes('w')) {
          const nextX = Math.max(0, Math.min(nx + nw - minW, nx + dx));
          nw += nx - nextX;
          nx = nextX;
        }
        if (this.dragMode.includes('e')) {
          nw = Math.max(minW, Math.min(1 - nx, nw + dx));
        }
        if (this.dragMode.includes('n')) {
          const nextY = Math.max(0, Math.min(ny + nh - minH, ny + dy));
          nh += ny - nextY;
          ny = nextY;
        }
        if (this.dragMode.includes('s')) {
          nh = Math.max(minH, Math.min(1 - ny, nh + dy));
        }

        if (ratio) {
          const targetNormRatio = ratio * (this.stageRect.natH / this.stageRect.natW);
          if (this.dragMode === 'n' || this.dragMode === 's') {
            nw = Math.min(1 - nx, nh * targetNormRatio);
            nh = nw / targetNormRatio;
          } else {
            nh = Math.min(1 - ny, nw / targetNormRatio);
            nw = nh * targetNormRatio;
          }
        }
      }

      this.nx = nx;
      this.ny = ny;
      this.nw = nw;
      this.nh = nh;
      this.renderBox();
    });

    const end = () => {
      this.dragMode = null;
      this.boxEl.classList.remove('is-dragging');
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }
}

export interface EditorHost {
  shellEl: HTMLElement;
  stageEl: HTMLElement;
  getActiveItem: () => MediaItem | null;
  getImageEl: () => HTMLImageElement;
  getVideoEl: () => HTMLVideoElement;
  getTransformState: () => { rotation: number; flipH: boolean; flipV: boolean };
  setTransformState: (rotation: number, flipH: boolean, flipV: boolean) => void;
  fitImage: () => void;
  releaseVideo: () => void;
  onToast: (msg: string, action?: { label: string; onClick: () => void }, ms?: number) => void;
  onOpenSettings: () => void;
  onExportDone: (savedPath: string, reloadSameFolder: boolean) => Promise<void>;
  onClosed: () => void;
}

export class MediaEditor {
  private host: EditorHost;
  private cropOverlayEl: HTMLElement;
  private cropCtrl: CropBoxController;
  private dockEl: HTMLElement;

  private active = false;
  private busy = false;
  private mode: 'image' | 'video' = 'image';
  private aspect: AspectPreset = 'free';

  // Video trim state
  private duration = 0;
  private startSec = 0;
  private endSec = 0;
  private videoCropEnabled = false;
  private lossless = true;
  private muteAudio = false;
  private targetMb: number | null = null;
  private dragTrim: 'start' | 'end' | 'seek' | null = null;
  private stripUrl = '';
  private timeUpdateHandler: (() => void) | null = null;

  constructor(host: EditorHost) {
    this.host = host;

    this.cropOverlayEl = document.createElement('div');
    this.cropOverlayEl.className = 'crop-overlay is-hidden';
    this.host.stageEl.appendChild(this.cropOverlayEl);
    this.cropCtrl = new CropBoxController(this.cropOverlayEl);

    this.dockEl = document.createElement('div');
    this.dockEl.className = 'edit-dock glass-surface is-hidden';
    this.host.stageEl.appendChild(this.dockEl);

    window.addEventListener('resize', () => {
      if (this.active && (this.mode === 'image' || this.videoCropEnabled)) {
        this.cropCtrl.syncLayout();
      }
    });
  }

  public isOpen(): boolean {
    return this.active;
  }

  public open(): void {
    const item = this.host.getActiveItem();
    if (!item) return;

    this.active = true;
    this.busy = false;
    this.aspect = 'free';
    this.host.shellEl.classList.add('is-editing');

    if (item.kind === 'image') {
      this.mode = 'image';
      this.host.shellEl.classList.remove('is-video-editing');
      this.host.fitImage();
      this.renderImageDock();
      const tr = this.host.getTransformState();
      this.cropCtrl.show(this.host.getImageEl(), tr.rotation, false);
    } else {
      this.mode = 'video';
      this.host.shellEl.classList.add('is-video-editing');
      const video = this.host.getVideoEl();
      this.duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
      this.startSec = 0;
      this.endSec = this.duration;
      this.videoCropEnabled = false;
      this.lossless = true;
      this.muteAudio = false;
      this.targetMb = null;
      this.stripUrl = '';
      this.cropCtrl.hide();
      this.renderVideoDock();
      this.attachVideoTrimLoop(video);
      void this.loadFilmstrip(item.path);
    }
  }

  public close(): void {
    if (!this.active) return;
    this.active = false;
    this.busy = false;
    this.dragTrim = null;
    this.host.shellEl.classList.remove('is-editing', 'is-video-editing');
    this.cropCtrl.hide();
    this.dockEl.classList.add('is-hidden');
    this.detachVideoTrimLoop();
    this.host.onClosed();
  }

  public updateProgress(p: ExportProgress): void {
    if (!this.active || !this.busy) return;
    const row = this.dockEl.querySelector('#ed-progress-row') as HTMLElement | null;
    const labelEl = this.dockEl.querySelector('#ed-progress-label') as HTMLElement | null;
    const pctEl = this.dockEl.querySelector('#ed-progress-pct') as HTMLElement | null;
    const fillEl = this.dockEl.querySelector('#ed-progress-fill') as HTMLElement | null;
    if (!row || !labelEl || !pctEl || !fillEl) return;

    row.classList.remove('is-hidden');
    const pct = Math.max(0, Math.min(100, Math.round(p.percent)));
    labelEl.textContent = `${exportLabel(p.label)}… ${formatDuration(p.currentSecs)} / ${formatDuration(p.totalSecs)}`;
    pctEl.textContent = percent(pct);
    fillEl.style.width = `${p.percent.toFixed(1)}%`;
  }

  public setTrimInFromPlayhead(): void {
    if (!this.active || this.mode !== 'video') return;
    const t = this.host.getVideoEl().currentTime;
    this.startSec = Math.max(0, Math.min(this.endSec - 0.15, t));
    this.syncTrimUi();
  }

  public setTrimOutFromPlayhead(): void {
    if (!this.active || this.mode !== 'video') return;
    const t = this.host.getVideoEl().currentTime;
    this.endSec = Math.min(this.duration, Math.max(this.startSec + 0.15, t));
    this.syncTrimUi();
  }

  private renderImageDock(): void {
    const presets: Array<{ id: AspectPreset; label: string }> = [
      { id: 'free', label: t('editor.free') },
      { id: 'original', label: t('editor.original') },
      { id: '1:1', label: '1:1' },
      { id: '16:9', label: '16:9' },
      { id: '9:16', label: '9:16' },
      { id: '4:3', label: '4:3' },
      { id: '4:5', label: '4:5' },
    ];

    this.dockEl.innerHTML = `
      <div class="edit-row">
        <div class="edit-group">
          ${presets
            .map(
              (p) =>
                `<button type="button" class="aspect-pill${this.aspect === p.id ? ' is-active' : ''}" data-aspect="${p.id}">${p.label}</button>`,
            )
            .join('')}
        </div>
        <div class="edit-group">
          <button type="button" class="ui-btn" id="ed-rot-l" title="${t('editor.rotLeft')}">${ICONS.rotateLeft}</button>
          <button type="button" class="ui-btn" id="ed-rot-r" title="${t('editor.rotRight')}">${ICONS.rotateRight}</button>
          <button type="button" class="ui-btn" id="ed-flip-h" title="${t('editor.flipH')}">${ICONS.flipH}</button>
          <button type="button" class="ui-btn" id="ed-flip-v" title="${t('editor.flipV')}">${ICONS.flipV}</button>
          <button type="button" class="ui-btn" id="ed-reset" title="${t('editor.reset')}">${ICONS.undo}</button>
        </div>
      </div>
      <div class="edit-row">
        <div class="trim-meta-readout">${t('editor.cropHint')}</div>
        <div class="edit-group">
          <button type="button" class="action-btn" id="ed-cancel">${t('editor.cancel')}</button>
          <button type="button" class="action-btn" id="ed-save-as">${t('editor.saveAs')}</button>
          <button type="button" class="action-btn primary" id="ed-save-copy">${ICONS.check}<span>${t('editor.saveCopy')}</span></button>
        </div>
      </div>
    `;
    this.dockEl.classList.remove('is-hidden');

    this.dockEl.querySelectorAll<HTMLButtonElement>('[data-aspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.aspect = (btn.dataset.aspect as AspectPreset) || 'free';
        this.dockEl
          .querySelectorAll<HTMLButtonElement>('[data-aspect]')
          .forEach((b) => b.classList.toggle('is-active', b === btn));
        this.cropCtrl.setAspect(this.aspect);
      });
    });

    this.dockEl.querySelector('#ed-rot-l')?.addEventListener('click', () => {
      const tr = this.host.getTransformState();
      const nextRot = (tr.rotation + 270) % 360;
      this.host.setTransformState(nextRot, tr.flipH, tr.flipV);
      this.cropCtrl.setRotation(nextRot);
    });
    this.dockEl.querySelector('#ed-rot-r')?.addEventListener('click', () => {
      const tr = this.host.getTransformState();
      const nextRot = (tr.rotation + 90) % 360;
      this.host.setTransformState(nextRot, tr.flipH, tr.flipV);
      this.cropCtrl.setRotation(nextRot);
    });
    this.dockEl.querySelector('#ed-flip-h')?.addEventListener('click', () => {
      const tr = this.host.getTransformState();
      this.host.setTransformState(tr.rotation, !tr.flipH, tr.flipV);
    });
    this.dockEl.querySelector('#ed-flip-v')?.addEventListener('click', () => {
      const tr = this.host.getTransformState();
      this.host.setTransformState(tr.rotation, tr.flipH, !tr.flipV);
    });
    this.dockEl.querySelector('#ed-reset')?.addEventListener('click', () => {
      this.host.setTransformState(0, false, false);
      this.aspect = 'free';
      this.dockEl
        .querySelectorAll<HTMLButtonElement>('[data-aspect]')
        .forEach((b) => b.classList.toggle('is-active', b.dataset.aspect === 'free'));
      this.cropCtrl.setRotation(0);
      this.cropCtrl.reset();
    });

    this.dockEl.querySelector('#ed-cancel')?.addEventListener('click', () => this.close());
    this.dockEl
      .querySelector('#ed-save-as')
      ?.addEventListener('click', () => void this.commitImageEdit(true));
    this.dockEl
      .querySelector('#ed-save-copy')
      ?.addEventListener('click', () => void this.commitImageEdit(false));
  }

  private renderVideoDock(): void {
    const presets: Array<{ id: AspectPreset; label: string }> = [
      { id: 'free', label: t('editor.free') },
      { id: '16:9', label: '16:9' },
      { id: '9:16', label: '9:16' },
      { id: '1:1', label: '1:1' },
      { id: '4:5', label: '4:5' },
    ];

    this.dockEl.innerHTML = `
      <div class="trim-track" id="trim-track">
        <img class="trim-strip-bg is-hidden" id="trim-strip-bg" alt="" />
        <div class="trim-dim-left" id="trim-dim-left"></div>
        <div class="trim-dim-right" id="trim-dim-right"></div>
        <div class="trim-active-window" id="trim-active-window"></div>
        <div class="trim-playhead" id="trim-playhead"></div>
        <div class="trim-handle" id="trim-handle-start" title="${t('editor.trimStart')}"><div class="trim-handle-bar"></div></div>
        <div class="trim-handle" id="trim-handle-end" title="${t('editor.trimEnd')}"><div class="trim-handle-bar"></div></div>
      </div>

      <div class="edit-row">
        <div class="edit-group">
          <button type="button" class="ui-btn" id="vt-play" title="${t('editor.previewPlayPause')}">${ICONS.play}</button>
          <span class="trim-meta-readout" id="vt-readout"></span>
        </div>
        <div class="edit-group">
          <button type="button" class="aspect-pill" id="vt-toggle-crop">${ICONS.crop}<span>${t('editor.cropFrame')}</span></button>
          <button type="button" class="aspect-pill" id="vt-mute-audio" title="${t('editor.removeAudioTitle')}">${ICONS.volumeMute}<span>${t('editor.removeAudio')}</span></button>
          <button type="button" class="aspect-pill is-active" id="vt-lossless" title="${t('editor.losslessTitle')}">${t('editor.losslessFast')}</button>
        </div>
      </div>

      <div class="edit-row">
        <div class="edit-group" role="group" aria-label="${t('editor.targetSize')}">
          <span class="trim-meta-readout">${t('editor.targetSize')}</span>
          ${TARGET_SIZES_MB.map(
            (mb) =>
              `<button type="button" class="aspect-pill" data-target-mb="${mb}" title="${t('editor.targetTitle')}" aria-pressed="false">${mb} MB</button>`,
          ).join('')}
        </div>
        <span class="trim-meta-readout is-hidden" id="vt-target-note">${t('editor.targetNote')}</span>
      </div>

      <div class="edit-row is-hidden" id="vt-crop-presets-row">
        <div class="edit-group">
          ${presets
            .map(
              (p) =>
                `<button type="button" class="aspect-pill${this.aspect === p.id ? ' is-active' : ''}" data-vaspect="${p.id}">${p.label}</button>`,
            )
            .join('')}
        </div>
        <span class="trim-meta-readout">${t('editor.cropReencodeNote')}</span>
      </div>

      <div class="export-progress-row is-hidden" id="ed-progress-row">
        <div class="export-progress-head">
          <span id="ed-progress-label">${t('editor.preparing')}</span>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span id="ed-progress-pct">${percent(0)}</span>
            <button type="button" class="aspect-pill" id="ed-abort-btn">${t('editor.abort')}</button>
          </div>
        </div>
        <div class="export-progress-track">
          <div class="export-progress-fill" id="ed-progress-fill"></div>
        </div>
      </div>

      <div class="edit-row" id="vt-actions-row">
        <div class="trim-meta-readout">${t('editor.inOutHint')}</div>
        <div class="edit-group">
          <button type="button" class="action-btn" id="vt-cancel">${t('editor.cancel')}</button>
          <button type="button" class="action-btn" id="vt-save-as">${t('editor.saveAs')}</button>
          <button type="button" class="action-btn primary" id="vt-save-copy">${ICONS.check}<span>${t('editor.saveCopy')}</span></button>
        </div>
      </div>
    `;
    this.dockEl.classList.remove('is-hidden');

    const track = this.dockEl.querySelector('#trim-track') as HTMLElement;
    const hStart = this.dockEl.querySelector('#trim-handle-start') as HTMLElement;
    const hEnd = this.dockEl.querySelector('#trim-handle-end') as HTMLElement;
    const toggleCropBtn = this.dockEl.querySelector('#vt-toggle-crop') as HTMLButtonElement;
    const muteAudioBtn = this.dockEl.querySelector('#vt-mute-audio') as HTMLButtonElement;
    const losslessBtn = this.dockEl.querySelector('#vt-lossless') as HTMLButtonElement;
    const cropRow = this.dockEl.querySelector('#vt-crop-presets-row') as HTMLElement;

    const handleTrimPointer = (clientX: number) => {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const t = ratio * this.duration;
      const video = this.host.getVideoEl();

      if (this.dragTrim === 'start') {
        this.startSec = Math.min(t, this.endSec - 0.15);
        video.currentTime = this.startSec;
      } else if (this.dragTrim === 'end') {
        this.endSec = Math.max(t, this.startSec + 0.15);
        video.currentTime = this.endSec;
      } else if (this.dragTrim === 'seek') {
        video.currentTime = Math.max(this.startSec, Math.min(this.endSec, t));
      }
      this.syncTrimUi();
    };

    hStart.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dragTrim = 'start';
      hStart.setPointerCapture(e.pointerId);
    });
    hEnd.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dragTrim = 'end';
      hEnd.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.dragTrim = 'seek';
      handleTrimPointer(e.clientX);
    });
    window.addEventListener('pointermove', (e) => {
      if (this.dragTrim && this.active && this.mode === 'video') {
        handleTrimPointer(e.clientX);
      }
    });
    window.addEventListener('pointerup', () => {
      this.dragTrim = null;
    });

    this.dockEl.querySelector('#vt-play')?.addEventListener('click', () => {
      const video = this.host.getVideoEl();
      if (video.paused) {
        if (video.currentTime < this.startSec || video.currentTime >= this.endSec - 0.05) {
          video.currentTime = this.startSec;
        }
        void video.play();
      } else {
        video.pause();
      }
      this.syncTrimPlayBtn();
    });

    toggleCropBtn.addEventListener('click', () => {
      this.videoCropEnabled = !this.videoCropEnabled;
      toggleCropBtn.classList.toggle('is-active', this.videoCropEnabled);
      cropRow.classList.toggle('is-hidden', !this.videoCropEnabled);
      if (this.videoCropEnabled) {
        this.lossless = false;
        losslessBtn.classList.remove('is-active');
        this.cropCtrl.show(this.host.getVideoEl(), 0, false);
        requestAnimationFrame(() => this.cropCtrl.syncLayout());
      } else {
        this.cropCtrl.hide();
      }
    });

    muteAudioBtn.addEventListener('click', () => {
      this.muteAudio = !this.muteAudio;
      muteAudioBtn.classList.toggle('is-active', this.muteAudio);
    });

    losslessBtn.addEventListener('click', () => {
      if (this.videoCropEnabled) {
        this.host.onToast(t('editor.losslessCropBlocked'));
        return;
      }
      this.lossless = !this.lossless;
      losslessBtn.classList.toggle('is-active', this.lossless);
      if (this.lossless) setTarget(null);
    });

    const targetBtns = this.dockEl.querySelectorAll<HTMLButtonElement>('[data-target-mb]');
    const setTarget = (mb: number | null) => {
      this.targetMb = mb;
      targetBtns.forEach((b) => {
        const on = Number(b.dataset.targetMb) === mb;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      this.dockEl.querySelector('#vt-target-note')?.classList.toggle('is-hidden', mb === null);
    };
    targetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mb = Number(btn.dataset.targetMb);
        setTarget(this.targetMb === mb ? null : mb);
        // Boyuta sığdırmak yeniden kodlama ister; kayıpsız kopya ile birlikte olamaz
        this.lossless = this.targetMb === null && !this.videoCropEnabled;
        losslessBtn.classList.toggle('is-active', this.lossless);
      });
    });

    this.dockEl.querySelectorAll<HTMLButtonElement>('[data-vaspect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.aspect = (btn.dataset.vaspect as AspectPreset) || 'free';
        this.dockEl
          .querySelectorAll<HTMLButtonElement>('[data-vaspect]')
          .forEach((b) => b.classList.toggle('is-active', b === btn));
        this.cropCtrl.setAspect(this.aspect);
      });
    });

    this.dockEl.querySelector('#vt-cancel')?.addEventListener('click', () => this.close());
    this.dockEl.querySelector('#ed-abort-btn')?.addEventListener('click', () => {
      void cancelExport();
    });
    this.dockEl
      .querySelector('#vt-save-as')
      ?.addEventListener('click', () => void this.commitVideoEdit(true));
    this.dockEl
      .querySelector('#vt-save-copy')
      ?.addEventListener('click', () => void this.commitVideoEdit(false));

    this.syncTrimUi();
    this.syncTrimPlayBtn();
  }

  private async loadFilmstrip(path: string): Promise<void> {
    try {
      const strip = await getVideoStrip(path, 10);
      if (!this.active || this.mode !== 'video') return;
      this.stripUrl = strip.sheetDataUrl;
      const img = this.dockEl.querySelector('#trim-strip-bg') as HTMLImageElement | null;
      if (img && this.stripUrl) {
        img.src = this.stripUrl;
        img.classList.remove('is-hidden');
      }
    } catch {
      // Optional filmstrip background; track still works cleanly without it
    }
  }

  private attachVideoTrimLoop(video: HTMLVideoElement): void {
    this.detachVideoTrimLoop();
    this.timeUpdateHandler = () => {
      if (!this.active || this.mode !== 'video') return;
      if (!this.dragTrim && video.currentTime >= this.endSec) {
        video.currentTime = this.startSec;
      }
      this.syncTrimUi();
      this.syncTrimPlayBtn();
    };
    video.addEventListener('timeupdate', this.timeUpdateHandler);
  }

  private detachVideoTrimLoop(): void {
    if (this.timeUpdateHandler) {
      this.host.getVideoEl().removeEventListener('timeupdate', this.timeUpdateHandler);
      this.timeUpdateHandler = null;
    }
  }

  private syncTrimPlayBtn(): void {
    const btn = this.dockEl.querySelector('#vt-play');
    if (!btn) return;
    btn.innerHTML = this.host.getVideoEl().paused ? ICONS.play : ICONS.pause;
  }

  private syncTrimUi(): void {
    const dur = Math.max(0.1, this.duration);
    const startPct = (this.startSec / dur) * 100;
    const endPct = (this.endSec / dur) * 100;
    const curPct = Math.max(0, Math.min(100, (this.host.getVideoEl().currentTime / dur) * 100));

    const dimL = this.dockEl.querySelector('#trim-dim-left') as HTMLElement | null;
    const dimR = this.dockEl.querySelector('#trim-dim-right') as HTMLElement | null;
    const win = this.dockEl.querySelector('#trim-active-window') as HTMLElement | null;
    const head = this.dockEl.querySelector('#trim-playhead') as HTMLElement | null;
    const hStart = this.dockEl.querySelector('#trim-handle-start') as HTMLElement | null;
    const hEnd = this.dockEl.querySelector('#trim-handle-end') as HTMLElement | null;
    const readout = this.dockEl.querySelector('#vt-readout') as HTMLElement | null;

    if (dimL) dimL.style.width = `${startPct}%`;
    if (dimR) dimR.style.width = `${100 - endPct}%`;
    if (win) {
      win.style.left = `${startPct}%`;
      win.style.width = `${Math.max(0, endPct - startPct)}%`;
    }
    if (head) head.style.left = `${curPct}%`;
    if (hStart) hStart.style.left = `${startPct}%`;
    if (hEnd) hEnd.style.left = `${endPct}%`;
    if (readout) {
      const span = Math.max(0, this.endSec - this.startSec);
      readout.textContent = `${formatTrimSec(this.startSec)} → ${formatTrimSec(this.endSec)} (${span.toFixed(1)} ${t('editor.secUnit')})`;
    }
  }

  private setBusy(flag: boolean): void {
    this.busy = flag;
    this.dockEl.querySelectorAll('button').forEach((b) => {
      if (b.id === 'ed-abort-btn') {
        b.disabled = false;
      } else {
        b.disabled = flag;
      }
    });
    const row = this.dockEl.querySelector('#ed-progress-row') as HTMLElement | null;
    if (row) {
      row.classList.toggle('is-hidden', !flag);
    }
    const actionsRow = this.dockEl.querySelector('#vt-actions-row') as HTMLElement | null;
    if (actionsRow) {
      actionsRow.classList.toggle('is-hidden', flag);
    }
  }

  private async commitImageEdit(saveAs: boolean): Promise<void> {
    if (this.busy) return;
    const item = this.host.getActiveItem();
    if (!item) return;

    const { dir, stem, ext } = splitPathParts(item.path);
    const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'tiff'].includes(ext) ? ext : 'png';
    const defaultOut = joinPath(dir, `${stem}_kirp.${safeExt}`);

    let outputPath = defaultOut;
    if (saveAs) {
      const picked = await pickSaveDestination(defaultOut, 'image');
      if (!picked) return;
      outputPath = picked;
    }

    const tr = this.host.getTransformState();
    const crop = this.cropCtrl.getPixelCrop();

    this.setBusy(true);
    this.host.onToast(t('editor.processingImage'));
    try {
      const saved = await exportImage({
        sourcePath: item.path,
        outputPath,
        rotateDeg: tr.rotation,
        flipH: tr.flipH,
        flipV: tr.flipV,
        crop,
        keepExisting: !saveAs,
      });
      this.close();
      await this.host.onExportDone(saved, true);
      this.host.onToast(t('editor.saved', { name: `${splitPathParts(saved).stem}.${splitPathParts(saved).ext}` }));
    } catch (err) {
      this.setBusy(false);
      this.host.onToast(err instanceof Error ? err.message : String(err));
    }
  }

  private async commitVideoEdit(saveAs: boolean): Promise<void> {
    if (this.busy) return;
    const item = this.host.getActiveItem();
    if (!item) return;

    const { dir, stem, ext } = splitPathParts(item.path);
    const keepExts = this.targetMb ? ['mp4', 'mkv', 'mov', 'm4v'] : ['mp4', 'mkv', 'webm', 'mov', 'm4v'];
    const safeExt = keepExts.includes(ext) ? ext : 'mp4';
    const suffix = this.targetMb ? `${this.targetMb}mb` : 'kesim';
    const defaultOut = joinPath(dir, `${stem}_${suffix}.${safeExt}`);

    let outputPath = defaultOut;
    if (saveAs) {
      const picked = await pickSaveDestination(defaultOut, 'video');
      if (!picked) return;
      outputPath = picked;
    }

    const crop = this.videoCropEnabled ? this.cropCtrl.getPixelCrop() : null;
    const trimmed = this.startSec > 0.05 || this.endSec < this.duration - 0.05;

    this.setBusy(true);
    const labelEl = this.dockEl.querySelector('#ed-progress-label') as HTMLElement | null;
    const pctEl = this.dockEl.querySelector('#ed-progress-pct') as HTMLElement | null;
    const fillEl = this.dockEl.querySelector('#ed-progress-fill') as HTMLElement | null;
    if (labelEl) {
      labelEl.textContent =
        crop || !this.lossless ? t('editor.processingVideo') : t('editor.trimmingLossless');
    }
    if (pctEl) pctEl.textContent = percent(0);
    if (fillEl) fillEl.style.width = '0%';

    // Keep current video frame visible instead of turning screen pitch black!
    // Only release file lock if overwriting the exact same source file.
    if (outputPath.toLowerCase() === item.path.toLowerCase()) {
      this.host.releaseVideo();
    } else {
      this.host.getVideoEl().pause();
    }

    try {
      const saved = await exportVideo({
        sourcePath: item.path,
        outputPath,
        startSecs: trimmed ? this.startSec : null,
        endSecs: trimmed ? this.endSec : null,
        crop,
        lossless: this.lossless && !crop,
        muteAudio: this.muteAudio,
        keepExisting: !saveAs,
        targetMb: this.targetMb,
      });
      this.close();
      await this.host.onExportDone(saved, true);
      this.host.onToast(t('editor.saved', { name: `${splitPathParts(saved).stem}.${splitPathParts(saved).ext}` }));
    } catch (err) {
      this.setBusy(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'ffmpeg-missing') {
        this.host.onToast(
          t('editor.ffmpegMissing'),
          { label: t('editor.ffmpegMissingAction'), onClick: () => this.host.onOpenSettings() },
          9000,
        );
      } else {
        this.host.onToast(msg);
      }
    }
  }
}
