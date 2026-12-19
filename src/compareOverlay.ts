import { mediaUrl } from './api';
import { t } from './i18n';
import { ICONS } from './icons';
import { formatBytes } from './infoPanel';
import type { MediaItem } from './types';

export type CompareMode = 'side' | 'split';

export interface CompareHost {
  workspaceEl: HTMLElement;
  shellEl: HTMLElement;
  onClosed: () => void;
  onTrashItem: (item: MediaItem, other: MediaItem) => Promise<void>;
}

export class CompareOverlay {
  private host: CompareHost;
  private rootEl: HTMLElement;
  private stageEl: HTMLElement;

  private sideGridEl: HTMLElement;
  private sidePaneA: HTMLElement;
  private sidePaneB: HTMLElement;
  private sideImgA: HTMLImageElement;
  private sideImgB: HTMLImageElement;
  private sideLabelA: HTMLElement;
  private sideLabelB: HTMLElement;

  private splitStageEl: HTMLElement;
  private splitClipA: HTMLElement;
  private splitImgA: HTMLImageElement;
  private splitImgB: HTMLImageElement;
  private splitDividerEl: HTMLElement;
  private splitLabelA: HTMLElement;
  private splitLabelB: HTMLElement;

  private modeSideBtn: HTMLButtonElement;
  private modeSplitBtn: HTMLButtonElement;
  private swapBtn: HTMLButtonElement;
  private zoomReadoutBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;

  private openFlag = false;
  private mode: CompareMode = 'side';
  private itemA: MediaItem | null = null;
  private itemB: MediaItem | null = null;
  private scale = 1;
  private panX = 0;
  private panY = 0;
  private splitPct = 50;

  private isPanning = false;
  private isDraggingSplit = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginX = 0;
  private dragOriginY = 0;

  constructor(host: CompareHost) {
    this.host = host;

    this.rootEl = document.createElement('div');
    this.rootEl.id = 'compare-overlay';
    this.rootEl.className = 'compare-overlay is-hidden';
    this.rootEl.innerHTML = `
      <div class="compare-stage" id="compare-stage">
        <div class="compare-side-grid" id="compare-side-grid">
          <div class="compare-pane" id="compare-pane-a">
            <img class="compare-img" id="compare-side-img-a" alt="" draggable="false" />
            <div class="compare-label glass-surface" id="compare-side-label-a"></div>
          </div>
          <div class="compare-pane" id="compare-pane-b">
            <img class="compare-img" id="compare-side-img-b" alt="" draggable="false" />
            <div class="compare-label glass-surface" id="compare-side-label-b"></div>
          </div>
        </div>

        <div class="compare-split-stage is-hidden" id="compare-split-stage">
          <img class="compare-img compare-split-img" id="compare-split-img-b" alt="" draggable="false" />
          <div class="compare-split-a-clip" id="compare-split-a-clip">
            <img class="compare-img compare-split-img" id="compare-split-img-a" alt="" draggable="false" />
          </div>
          <div class="compare-divider" id="compare-divider">
            <div class="compare-handle glass-surface">${ICONS.splitGrip}</div>
          </div>
          <div class="compare-label left glass-surface" id="compare-split-label-a"></div>
          <div class="compare-label right glass-surface" id="compare-split-label-b"></div>
        </div>

        <div class="compare-controls glass-surface" id="compare-controls">
          <button type="button" class="aspect-pill is-active" id="cmp-mode-side">${ICONS.compareSide}<span></span></button>
          <button type="button" class="aspect-pill" id="cmp-mode-split">${ICONS.compareSplit}<span></span></button>
          <span class="hairline-div"></span>
          <button type="button" class="ui-btn" id="cmp-swap">${ICONS.swap}</button>
          <span class="hairline-div"></span>
          <button type="button" class="ui-btn" id="cmp-zoom-out">${ICONS.zoomOut}</button>
          <button type="button" class="ui-btn zoom-readout-btn" id="cmp-zoom-fit">%100</button>
          <button type="button" class="ui-btn" id="cmp-zoom-in">${ICONS.zoomIn}</button>
          <span class="hairline-div"></span>
          <button type="button" class="ui-btn" id="cmp-close">${ICONS.close}</button>
        </div>
      </div>
    `;

    this.host.workspaceEl.appendChild(this.rootEl);

    this.stageEl = this.rootEl.querySelector('#compare-stage') as HTMLElement;
    this.sideGridEl = this.rootEl.querySelector('#compare-side-grid') as HTMLElement;
    this.sidePaneA = this.rootEl.querySelector('#compare-pane-a') as HTMLElement;
    this.sidePaneB = this.rootEl.querySelector('#compare-pane-b') as HTMLElement;
    this.sideImgA = this.rootEl.querySelector('#compare-side-img-a') as HTMLImageElement;
    this.sideImgB = this.rootEl.querySelector('#compare-side-img-b') as HTMLImageElement;
    this.sideLabelA = this.rootEl.querySelector('#compare-side-label-a') as HTMLElement;
    this.sideLabelB = this.rootEl.querySelector('#compare-side-label-b') as HTMLElement;

    this.splitStageEl = this.rootEl.querySelector('#compare-split-stage') as HTMLElement;
    this.splitClipA = this.rootEl.querySelector('#compare-split-a-clip') as HTMLElement;
    this.splitImgA = this.rootEl.querySelector('#compare-split-img-a') as HTMLImageElement;
    this.splitImgB = this.rootEl.querySelector('#compare-split-img-b') as HTMLImageElement;
    this.splitDividerEl = this.rootEl.querySelector('#compare-divider') as HTMLElement;
    this.splitLabelA = this.rootEl.querySelector('#compare-split-label-a') as HTMLElement;
    this.splitLabelB = this.rootEl.querySelector('#compare-split-label-b') as HTMLElement;

    this.modeSideBtn = this.rootEl.querySelector('#cmp-mode-side') as HTMLButtonElement;
    this.modeSplitBtn = this.rootEl.querySelector('#cmp-mode-split') as HTMLButtonElement;
    this.swapBtn = this.rootEl.querySelector('#cmp-swap') as HTMLButtonElement;
    this.zoomReadoutBtn = this.rootEl.querySelector('#cmp-zoom-fit') as HTMLButtonElement;
    this.closeBtn = this.rootEl.querySelector('#cmp-close') as HTMLButtonElement;

    this.bindEvents();
    this.applyLanguage();
  }

  public isOpen(): boolean {
    return this.openFlag;
  }

  public getMode(): CompareMode {
    return this.mode;
  }

  public open(itemA: MediaItem, itemB: MediaItem): void {
    this.itemA = itemA;
    this.itemB = itemB;
    this.openFlag = true;
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    this.splitPct = 50;

    this.loadImages();
    this.syncModeUi();
    this.applyTransform();
    this.applySplit();

    this.rootEl.classList.remove('is-hidden');
    this.host.shellEl.classList.add('is-comparing');
  }

  public close(): void {
    if (!this.openFlag) return;
    this.openFlag = false;
    this.isPanning = false;
    this.isDraggingSplit = false;
    this.rootEl.classList.add('is-hidden');
    this.host.shellEl.classList.remove('is-comparing');
    this.sideImgA.removeAttribute('src');
    this.sideImgB.removeAttribute('src');
    this.splitImgA.removeAttribute('src');
    this.splitImgB.removeAttribute('src');
    this.itemA = null;
    this.itemB = null;
    this.host.onClosed();
  }

  public setMode(mode: CompareMode): void {
    this.mode = mode;
    this.syncModeUi();
    this.applyTransform();
    this.applySplit();
  }

  public toggleMode(): void {
    this.setMode(this.mode === 'side' ? 'split' : 'side');
  }

  public swap(): void {
    if (!this.itemA || !this.itemB) return;
    const tmp = this.itemA;
    this.itemA = this.itemB;
    this.itemB = tmp;
    this.loadImages();
    this.applyTransform();
  }

  public fitToWindow(): void {
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }

  public actualSize(): void {
    const img = this.mode === 'side' ? this.sideImgA : this.splitImgA;
    const natW = img.naturalWidth;
    const rect = img.getBoundingClientRect();
    if (!natW || !rect.width) {
      this.scale = 2;
      this.panX = 0;
      this.panY = 0;
      this.applyTransform();
      return;
    }
    const baseFitScale = rect.width / this.scale / natW;
    if (baseFitScale > 0) {
      this.scale = Math.max(0.5, Math.min(12, 1 / baseFitScale));
      this.panX = 0;
      this.panY = 0;
      this.applyTransform();
    }
  }

  public zoomStep(factor: number): void {
    this.scale = Math.max(0.5, Math.min(12, this.scale * factor));
    if (this.scale <= 1.01) {
      this.panX = 0;
      this.panY = 0;
    }
    this.applyTransform();
  }

  public nudgeSplit(deltaPct: number): void {
    if (!this.openFlag || this.mode !== 'split') return;
    this.splitPct = Math.max(2, Math.min(98, this.splitPct + deltaPct));
    this.applySplit();
  }

  public applyLanguage(): void {
    const sideSpan = this.modeSideBtn.querySelector('span');
    if (sideSpan) sideSpan.textContent = t('compare.sideBySide');
    const splitSpan = this.modeSplitBtn.querySelector('span');
    if (splitSpan) splitSpan.textContent = t('compare.split');
    this.swapBtn.title = t('compare.swap');
    this.zoomReadoutBtn.title = t('compare.fit');
    this.closeBtn.title = t('compare.close');
    this.rootEl.querySelector('#cmp-zoom-out')?.setAttribute('title', t('photo.zoomOut'));
    this.rootEl.querySelector('#cmp-zoom-in')?.setAttribute('title', t('photo.zoomIn'));
    this.renderLabels();
  }

  private loadImages(): void {
    if (!this.itemA || !this.itemB) return;
    const urlA = mediaUrl(this.itemA.path);
    const urlB = mediaUrl(this.itemB.path);

    this.sideImgA.src = urlA;
    this.sideImgB.src = urlB;
    this.splitImgA.src = urlA;
    this.splitImgB.src = urlB;
    this.renderLabels();
  }

  private renderLabels(): void {
    if (!this.itemA || !this.itemB) return;
    this.fillLabel(this.sideLabelA, 'A', this.itemA, this.itemB, this.sideImgA);
    this.fillLabel(this.sideLabelB, 'B', this.itemB, this.itemA, this.sideImgB);
    this.fillLabel(this.splitLabelA, 'A', this.itemA, this.itemB, this.splitImgA);
    this.fillLabel(this.splitLabelB, 'B', this.itemB, this.itemA, this.splitImgB);
  }

  private fillLabel(
    container: HTMLElement,
    slot: 'A' | 'B',
    item: MediaItem,
    other: MediaItem,
    imgEl: HTMLImageElement,
  ): void {
    const slotSpan = document.createElement('span');
    slotSpan.className = 'compare-slot-badge';
    slotSpan.textContent = slot;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'compare-label-name';
    nameSpan.textContent = item.name;
    nameSpan.title = item.path;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'compare-label-meta';
    const w = imgEl.naturalWidth || item.width;
    const h = imgEl.naturalHeight || item.height;
    metaSpan.textContent = w && h ? `${w}×${h} · ${formatBytes(item.size)}` : formatBytes(item.size);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'compare-del-btn';
    delBtn.title = t('compare.deletePane');
    delBtn.innerHTML = ICONS.trash;
    delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.host.onTrashItem(item, other);
    });

    container.replaceChildren(slotSpan, nameSpan, metaSpan, delBtn);
  }

  private syncModeUi(): void {
    const isSide = this.mode === 'side';
    this.sideGridEl.classList.toggle('is-hidden', !isSide);
    this.splitStageEl.classList.toggle('is-hidden', isSide);
    this.modeSideBtn.classList.toggle('is-active', isSide);
    this.modeSplitBtn.classList.toggle('is-active', !isSide);
  }

  private applyTransform(): void {
    const tf = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.scale})`;
    this.sideImgA.style.transform = tf;
    this.sideImgB.style.transform = tf;
    this.splitImgA.style.transform = tf;
    this.splitImgB.style.transform = tf;
    this.zoomReadoutBtn.textContent = `${Math.round(this.scale * 100)}%`;

    const canPan = this.scale > 1.02;
    this.stageEl.classList.toggle('can-pan', canPan);
  }

  private applySplit(): void {
    this.splitClipA.style.clipPath = `inset(0 ${100 - this.splitPct}% 0 0)`;
    this.splitDividerEl.style.left = `${this.splitPct}%`;
  }

  private bindEvents(): void {
    [this.sideImgA, this.sideImgB, this.splitImgA, this.splitImgB].forEach((img) => {
      img.addEventListener('load', () => {
        if (this.openFlag) this.renderLabels();
      });
    });

    this.modeSideBtn.addEventListener('click', () => this.setMode('side'));
    this.modeSplitBtn.addEventListener('click', () => this.setMode('split'));
    this.swapBtn.addEventListener('click', () => this.swap());
    this.rootEl
      .querySelector('#cmp-zoom-out')
      ?.addEventListener('click', () => this.zoomStep(1 / 1.25));
    this.rootEl
      .querySelector('#cmp-zoom-in')
      ?.addEventListener('click', () => this.zoomStep(1.25));
    this.zoomReadoutBtn.addEventListener('click', () => this.fitToWindow());
    this.closeBtn.addEventListener('click', () => this.close());

    const handleWheel = (e: WheelEvent, refEl: HTMLElement) => {
      if (!this.openFlag) return;
      e.preventDefault();
      const rect = refEl.getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);

      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nextScale = Math.max(0.5, Math.min(12, this.scale * factor));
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
    };

    this.sidePaneA.addEventListener('wheel', (e) => handleWheel(e, this.sidePaneA), {
      passive: false,
    });
    this.sidePaneB.addEventListener('wheel', (e) => handleWheel(e, this.sidePaneB), {
      passive: false,
    });
    this.splitStageEl.addEventListener('wheel', (e) => handleWheel(e, this.splitStageEl), {
      passive: false,
    });

    const handleDblClick = () => {
      if (!this.openFlag) return;
      if (this.scale > 1.05) {
        this.fitToWindow();
      } else {
        this.scale = 2.0;
        this.panX = 0;
        this.panY = 0;
        this.applyTransform();
      }
    };
    this.sideGridEl.addEventListener('dblclick', handleDblClick);
    this.splitStageEl.addEventListener('dblclick', handleDblClick);

    const updateSplitFromX = (clientX: number) => {
      const rect = this.splitStageEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      this.splitPct = Math.max(2, Math.min(98, pct));
      this.applySplit();
    };

    this.splitDividerEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      this.isDraggingSplit = true;
      this.splitDividerEl.setPointerCapture(e.pointerId);
      updateSplitFromX(e.clientX);
    });

    this.splitDividerEl.addEventListener('pointermove', (e) => {
      if (!this.isDraggingSplit) return;
      updateSplitFromX(e.clientX);
    });

    const endSplitDrag = () => {
      this.isDraggingSplit = false;
    };
    this.splitDividerEl.addEventListener('pointerup', endSplitDrag);
    this.splitDividerEl.addEventListener('pointercancel', endSplitDrag);
    this.splitDividerEl.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.splitPct = 50;
      this.applySplit();
    });

    const beginPan = (e: PointerEvent, captureEl: HTMLElement) => {
      if (!this.openFlag || this.isDraggingSplit || this.scale <= 1.02 || e.button !== 0) return;
      if ((e.target as HTMLElement).closest('.compare-label')) return;
      this.isPanning = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragOriginX = this.panX;
      this.dragOriginY = this.panY;
      this.stageEl.classList.add('is-panning');
      captureEl.setPointerCapture(e.pointerId);
    };

    const movePan = (e: PointerEvent) => {
      if (!this.isPanning) return;
      this.panX = this.dragOriginX + (e.clientX - this.dragStartX);
      this.panY = this.dragOriginY + (e.clientY - this.dragStartY);
      this.applyTransform();
    };

    const endPan = () => {
      if (!this.isPanning) return;
      this.isPanning = false;
      this.stageEl.classList.remove('is-panning');
    };

    [this.sideGridEl, this.splitStageEl].forEach((el) => {
      el.addEventListener('pointerdown', (e) => beginPan(e, el));
      el.addEventListener('pointermove', movePan);
      el.addEventListener('pointerup', endPan);
      el.addEventListener('pointercancel', endPan);
    });
  }
}
