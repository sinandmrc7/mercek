import { getMediaDetails, moveToTrash, revealInExplorer } from './api';
import { ICONS } from './icons';
import type { MediaDetails, MediaItem } from './types';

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
    return new Intl.DateTimeFormat('tr-TR', {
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

  constructor(
    root: HTMLElement,
    onClose: () => void,
    onTrash: (item: MediaItem) => Promise<void>,
  ) {
    this.el = root;
    this.onTrash = onTrash;
    this.el.innerHTML = `
      <div class="info-header">
        <span class="info-title">Dosya Bilgisi</span>
        <button type="button" class="ui-btn" id="info-close-btn" title="Kapat (I)">${ICONS.close}</button>
      </div>
      <div class="info-body scroller" id="info-body"></div>
      <div class="info-actions">
        <button type="button" class="action-btn" id="info-reveal-btn">${ICONS.folder}<span>Gezgin'de Göster</span></button>
        <button type="button" class="action-btn danger" id="info-trash-btn">${ICONS.trash}<span>Geri Dönüşüm Kutusu'na Taşı</span></button>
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

  public updateItem(item: MediaItem | null): void {
    this.activeItem = item;
    if (!item) {
      this.currentPath = null;
      this.contentEl.innerHTML = '<p style="color: var(--text-muted);">Seçili dosya yok.</p>';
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

    try {
      const details = await getMediaDetails(item.path);
      if (req !== this.requestId) return;
      this.renderDetails(details);
    } catch {
      // Keep basic metadata
    }
  }

  private renderBasic(item: MediaItem): void {
    const dim =
      item.width && item.height ? `${item.width} × ${item.height}` : 'Hesaplanıyor…';
    this.contentEl.innerHTML = `
      <div class="info-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
      <div class="info-badge-row">
        <span class="pill">${item.kind === 'video' ? 'Video' : 'Fotoğraf'}</span>
        <span class="pill muted">${escapeHtml(item.ext.toUpperCase())}</span>
      </div>
      <dl class="info-list">
        <div><dt>Boyut</dt><dd>${formatBytes(item.size)}</dd></div>
        <div><dt>Çözünürlük</dt><dd>${dim}</dd></div>
        <div><dt>Değiştirilme</dt><dd>${formatDate(item.modifiedMs)}</dd></div>
        <div><dt>Konum</dt><dd class="mono-path">${escapeHtml(item.path)}</dd></div>
      </dl>
    `;
  }

  private renderDetails(d: MediaDetails): void {
    const dim = d.width && d.height ? `${d.width} × ${d.height}` : '—';
    const extraRows =
      d.kind === 'video'
        ? `
        <div><dt>Süre</dt><dd>${formatDuration(d.durationSecs)}</dd></div>
        <div><dt>Kodek</dt><dd>${escapeHtml(d.codec ?? '—')}</dd></div>
        <div><dt>Kare Hızı</dt><dd>${escapeHtml(d.fps ?? '—')}</dd></div>
      `
        : '';

    this.contentEl.innerHTML = `
      <div class="info-name" title="${escapeHtml(d.name)}">${escapeHtml(d.name)}</div>
      <div class="info-badge-row">
        <span class="pill">${d.kind === 'video' ? 'Video' : 'Fotoğraf'}</span>
        <span class="pill muted">${escapeHtml(d.mime)}</span>
      </div>
      <dl class="info-list">
        <div><dt>Boyut</dt><dd>${formatBytes(d.size)}</dd></div>
        <div><dt>Çözünürlük</dt><dd>${dim}</dd></div>
        ${extraRows}
        <div><dt>Değiştirilme</dt><dd>${formatDate(d.modifiedMs)}</dd></div>
        <div><dt>Konum</dt><dd class="mono-path">${escapeHtml(d.path)}</dd></div>
      </dl>
    `;
  }

  public async trashDirect(path: string): Promise<void> {
    await moveToTrash(path);
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
