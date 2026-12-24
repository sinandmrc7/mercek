import { getMediaDetails, moveToTrash, revealInExplorer } from './api';
import { getLang, t } from './i18n';
import { ICONS } from './icons';
import { paletteFor } from './palette';
import type { ExifData, MediaDetails, MediaItem } from './types';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

export function formatDuration(secs: number | null | undefined): string {
  if (secs == null || !Number.isFinite(secs) || secs < 0) return '0:00';
  const total = Math.floor(secs);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDate(ms: number): string {
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat(getLang() === 'tr' ? 'tr-TR' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '—';
  }
}

export class InfoPanel {
  private el: HTMLElement;
  private contentEl: HTMLElement;
  private isOpen = false;
  private currentPath: string | null = null;
  private requestId = 0;
  private onTrash: (item: MediaItem) => Promise<void>;
  private activeItem: MediaItem | null = null;
  private lastDetails: MediaDetails | null = null;
  private palette: { path: string; colors: string[] } | null = null;
  private onToast: (msg: string) => void;

  constructor(
    root: HTMLElement,
    onClose: () => void,
    onTrash: (item: MediaItem) => Promise<void>,
    onToast: (msg: string) => void,
  ) {
    this.onToast = onToast;
    this.el = root;
    this.onTrash = onTrash;
    this.el.innerHTML = `
      <div class="info-header">
        <span class="info-title" id="info-panel-title">${t('info.title')}</span>
        <button type="button" class="ui-btn" id="info-close-btn" title="${t('info.close')}">${ICONS.close}</button>
      </div>
      <div class="info-body scroller" id="info-body"></div>
      <div class="info-actions">
        <button type="button" class="action-btn" id="info-reveal-btn">${ICONS.folder}<span>${t('info.reveal')}</span></button>
        <button type="button" class="action-btn danger" id="info-trash-btn">${ICONS.trash}<span>${t('info.trash')}</span></button>
      </div>
    `;
    this.contentEl = this.el.querySelector('#info-body') as HTMLElement;

    this.el.querySelector('#info-close-btn')?.addEventListener('click', onClose);
    this.el.querySelector('#info-reveal-btn')?.addEventListener('click', async () => {
      if (!this.activeItem) return;
      await revealInExplorer(this.activeItem.path);
    });
    this.el.querySelector('#info-trash-btn')?.addEventListener('click', async () => {
      if (!this.activeItem) return;
      await this.onTrash(this.activeItem);
    });
  }

  public setOpen(open: boolean): void {
    this.isOpen = open;
    this.el.classList.toggle('is-open', open);
    this.el.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (open && this.activeItem) {
      void this.refresh(this.activeItem);
    }
  }

  public getOpen(): boolean {
    return this.isOpen;
  }

  public applyLanguage(): void {
    const titleEl = this.el.querySelector('#info-panel-title');
    if (titleEl) titleEl.textContent = t('info.title');
    const closeBtn = this.el.querySelector('#info-close-btn');
    if (closeBtn) closeBtn.setAttribute('title', t('info.close'));
    const revealSpan = this.el.querySelector('#info-reveal-btn span');
    if (revealSpan) revealSpan.textContent = t('info.reveal');
    const trashSpan = this.el.querySelector('#info-trash-btn span');
    if (trashSpan) trashSpan.textContent = t('info.trash');

    if (this.lastDetails && this.activeItem && this.lastDetails.path === this.activeItem.path) {
      this.renderDetails(this.lastDetails);
    } else if (this.activeItem) {
      this.renderBasic(this.activeItem);
    } else {
      this.contentEl.innerHTML = `<p style="color: var(--text-muted);">${t('info.noFile')}</p>`;
    }
  }

  public updateItem(item: MediaItem | null): void {
    this.activeItem = item;
    this.lastDetails = null;
    if (!item) {
      this.currentPath = null;
      this.contentEl.innerHTML = `<p style="color: var(--text-muted);">${t('info.noFile')}</p>`;
      return;
    }
    if (this.isOpen && this.currentPath !== item.path) {
      void this.refresh(item);
    }
  }

  private async refresh(item: MediaItem): Promise<void> {
    this.currentPath = item.path;
    const req = ++this.requestId;
    this.renderBasic(item);
    void this.loadPalette(item.path);

    try {
      const details = await getMediaDetails(item.path);
      if (req !== this.requestId) return;
      this.lastDetails = details;
      this.renderDetails(details);
    } catch {
      // Keep basic metadata
    }
  }

  private async loadPalette(path: string): Promise<void> {
    if (this.palette?.path !== path) {
      this.palette = null;
      try {
        const colors = await paletteFor(path);
        if (this.currentPath !== path) return;
        this.palette = { path, colors };
      } catch {
        return;
      }
    }
    this.renderPalette();
  }

  private renderPalette(): void {
    this.contentEl.querySelector('.info-palette')?.remove();
    if (!this.palette || this.palette.path !== this.currentPath || !this.palette.colors.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'info-palette';
    const title = document.createElement('div');
    title.className = 'info-palette-title';
    title.textContent = t('info.palette');
    const row = document.createElement('div');
    row.className = 'info-palette-row';
    for (const hex of this.palette.colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'info-swatch';
      btn.style.background = hex;
      btn.title = t('info.paletteCopy', { hex });
      btn.setAttribute('aria-label', btn.title);
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(hex);
          this.onToast(t('toast.colorCopied', { hex }));
        } catch {
          this.onToast(t('toast.colorCopyFailed'));
        }
      });
      row.appendChild(btn);
    }
    wrap.append(title, row);
    this.contentEl.querySelector('.info-badge-row')?.after(wrap);
  }

  private renderBasic(item: MediaItem): void {
    const dim =
      item.width && item.height ? `${item.width} × ${item.height}` : t('info.calculating');
    this.contentEl.innerHTML = `
      <div class="info-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
      <div class="info-badge-row">
        <span class="pill">${item.kind === 'video' ? t('info.kindVideo') : t('info.kindPhoto')}</span>
        <span class="pill muted">${escapeHtml(item.ext.toUpperCase())}</span>
      </div>
      <dl class="info-list">
        <div><dt>${t('info.size')}</dt><dd>${formatBytes(item.size)}</dd></div>
        <div><dt>${t('info.resolution')}</dt><dd>${dim}</dd></div>
        <div><dt>${t('info.modified')}</dt><dd>${formatDate(item.modifiedMs)}</dd></div>
        <div><dt>${t('info.path')}</dt><dd class="mono-path">${formatReadablePath(item.path)}</dd></div>
      </dl>
    `;
    this.renderPalette();
  }

  private buildExifRows(exif: ExifData | null | undefined): string {
    if (!exif) return '';
    const rows: Array<[string, string]> = [];
    if (exif.camera) rows.push([t('info.exifCamera'), exif.camera]);
    if (exif.lens) rows.push([t('info.exifLens'), exif.lens]);
    if (exif.focalLength) rows.push([t('info.exifFocal'), exif.focalLength]);
    if (exif.aperture) rows.push([t('info.exifAperture'), exif.aperture]);
    if (exif.shutterSpeed) rows.push([t('info.exifShutter'), exif.shutterSpeed]);
    if (exif.iso != null) rows.push([t('info.exifIso'), String(exif.iso)]);
    if (exif.takenAt) rows.push([t('info.exifTaken'), exif.takenAt]);
    if (rows.length === 0) return '';

    return `
      <div class="info-exif-sep"></div>
      ${rows.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}
    `;
  }

  private renderDetails(d: MediaDetails): void {
    const dim = d.width && d.height ? `${d.width} × ${d.height}` : '—';
    const extraRows =
      d.kind === 'video'
        ? `
        <div><dt>${t('info.duration')}</dt><dd>${formatDuration(d.durationSecs)}</dd></div>
        <div><dt>${t('info.codec')}</dt><dd>${escapeHtml(d.codec ?? '—')}</dd></div>
        <div><dt>${t('info.fps')}</dt><dd>${escapeHtml(d.fps ?? '—')}</dd></div>
      `
        : this.buildExifRows(d.exif);

    this.contentEl.innerHTML = `
      <div class="info-name" title="${escapeHtml(d.name)}">${escapeHtml(d.name)}</div>
      <div class="info-badge-row">
        <span class="pill">${d.kind === 'video' ? t('info.kindVideo') : t('info.kindPhoto')}</span>
        <span class="pill muted">${escapeHtml(d.mime)}</span>
      </div>
      <dl class="info-list">
        <div><dt>${t('info.size')}</dt><dd>${formatBytes(d.size)}</dd></div>
        <div><dt>${t('info.resolution')}</dt><dd>${dim}</dd></div>
        ${extraRows}
        <div><dt>${t('info.modified')}</dt><dd>${formatDate(d.modifiedMs)}</dd></div>
        <div><dt>${t('info.path')}</dt><dd class="mono-path">${formatReadablePath(d.path)}</dd></div>
      </dl>
    `;
    this.renderPalette();
  }

  public async trashDirect(path: string): Promise<void> {
    await moveToTrash(path);
  }
}

export function formatReadablePath(path: string): string {
  return escapeHtml(path).replace(/([\\/])/g, '$1<wbr>');
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
