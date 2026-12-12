import { probeVideoDurations, thumbUrl } from './api';
import { ICONS } from './icons';
import { escapeHtml, formatDuration } from './infoPanel';
import type { FilterMode, MediaItem, SortMode } from './types';

export interface GridCallbacks {
  onSelect: (indexInAll: number) => void;
  onSortChange: (sort: SortMode) => void;
  onContextMenu: (indexInAll: number, x: number, y: number) => void;
}

const SORT_LABELS: Record<SortMode, string> = {
  name: 'Ada göre',
  date_desc: 'En yeni',
  date_asc: 'En eski',
  size_desc: 'Boyuta göre',
};

export class GridView {
  private gridEl: HTMLElement;
  private filterBtns: NodeListOf<HTMLButtonElement>;
  private searchInput: HTMLInputElement;
  private sortTrigger: HTMLButtonElement;
  private sortLabelEl: HTMLElement;
  private sortPopover: HTMLElement;
  private sortOptions: NodeListOf<HTMLButtonElement>;
  private countEl: HTMLElement;

  private allItems: MediaItem[] = [];
  private activePath: string | null = null;
  private filter: FilterMode = 'all';
  private searchQuery = '';
  private currentSort: SortMode = 'name';
  private durations = new Map<string, number>();
  private cardByPath = new Map<string, HTMLElement>();
  private probeToken = 0;
  private cb: GridCallbacks;

  constructor(root: HTMLElement, cb: GridCallbacks) {
    this.cb = cb;
    this.gridEl = root.querySelector('#media-grid') as HTMLElement;
    this.filterBtns = root.querySelectorAll<HTMLButtonElement>('.filter-pill');
    this.searchInput = root.querySelector('#grid-search-input') as HTMLInputElement;
    this.sortTrigger = root.querySelector('#grid-sort-trigger') as HTMLButtonElement;
    this.sortLabelEl = root.querySelector('#grid-sort-label') as HTMLElement;
    this.sortPopover = root.querySelector('#grid-sort-popover') as HTMLElement;
    this.sortOptions = root.querySelectorAll<HTMLButtonElement>('.sort-option');
    this.countEl = root.querySelector('#grid-count') as HTMLElement;

    this.filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = (btn.dataset.filter as FilterMode) || 'all';
        this.filter = next;
        this.filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        this.render();
      });
    });

    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.render();
    });

    this.sortTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = this.sortPopover.classList.contains('is-hidden');
      this.sortPopover.classList.toggle('is-hidden', !open);
      this.sortTrigger.setAttribute('aria-expanded', String(open));
    });

    this.sortOptions.forEach((opt) => {
      opt.addEventListener('click', () => {
        const next = (opt.dataset.sort as SortMode) || 'name';
        this.currentSort = next;
        this.syncSortUi();
        this.closeSortMenu();
        this.cb.onSortChange(next);
      });
    });

    window.addEventListener('click', (e) => {
      if (!this.sortPopover.contains(e.target as Node) && e.target !== this.sortTrigger) {
        this.closeSortMenu();
      }
    });
  }

  public focusSearch(): void {
    this.searchInput.focus();
    this.searchInput.select();
  }

  public setData(items: MediaItem[], activePath: string | null, sort: SortMode): void {
    this.allItems = items;
    this.activePath = activePath;
    this.currentSort = sort;
    this.syncSortUi();
    this.render();
    void this.populateVideoDurations();
  }

  public setActivePath(path: string | null): void {
    if (this.activePath && this.cardByPath.has(this.activePath)) {
      this.cardByPath.get(this.activePath)?.classList.remove('is-active');
    }
    this.activePath = path;
    if (path && this.cardByPath.has(path)) {
      this.cardByPath.get(path)!.classList.add('is-active');
    }
  }

  public closeSortMenu(): void {
    this.sortPopover.classList.add('is-hidden');
    this.sortTrigger.setAttribute('aria-expanded', 'false');
  }

  private syncSortUi(): void {
    this.sortLabelEl.textContent = SORT_LABELS[this.currentSort];
    this.sortOptions.forEach((opt) => {
      opt.classList.toggle('is-active', opt.dataset.sort === this.currentSort);
    });
  }

  public render(): void {
    this.cardByPath.clear();
    const filtered = this.allItems
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (this.filter !== 'all' && item.kind !== this.filter) return false;
        if (this.searchQuery && !item.name.toLowerCase().includes(this.searchQuery)) return false;
        return true;
      });

    this.countEl.textContent = `${filtered.length} öğe`;

    if (filtered.length === 0) {
      this.gridEl.innerHTML =
        '<div style="color: var(--text-muted); padding: 24px;">Eşleşen dosya yok.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    filtered.forEach(({ item, idx }, visualIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'grid-card';
      if (visualIdx >= 24) {
        btn.classList.add('is-deferred');
      }
      if (item.path === this.activePath) {
        btn.classList.add('is-active');
      }
      btn.title = item.name;

      let badgeHtml = '';
      if (item.kind === 'video') {
        const dur = this.durations.get(item.path);
        const label = dur != null ? formatDuration(dur) : 'Video';
        badgeHtml = `<span class="grid-badge" data-badge>${ICONS.playMini}<span>${label}</span></span>`;
      }

      btn.innerHTML = `
        <img src="${thumbUrl(item.path)}" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" />
        ${badgeHtml}
        <div class="grid-caption-overlay">${escapeHtml(item.name)}</div>
      `;

      btn.addEventListener('click', () => this.cb.onSelect(idx));
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.cb.onContextMenu(idx, e.clientX, e.clientY);
      });
      this.cardByPath.set(item.path, btn);
      frag.appendChild(btn);
    });

    this.gridEl.innerHTML = '';
    this.gridEl.appendChild(frag);
  }

  private async populateVideoDurations(): Promise<void> {
    const token = ++this.probeToken;
    const unprobed = this.allItems
      .filter((i) => i.kind === 'video' && !this.durations.has(i.path))
      .map((i) => i.path);

    for (let i = 0; i < unprobed.length; i += 24) {
      if (token !== this.probeToken) return;
      const chunk = unprobed.slice(i, i + 24);
      try {
        const result = await probeVideoDurations(chunk);
        if (token !== this.probeToken) return;
        for (const [path, secs] of Object.entries(result)) {
          this.durations.set(path, secs);
          const card = this.cardByPath.get(path);
          const span = card?.querySelector('[data-badge] span');
          if (span) {
            span.textContent = formatDuration(secs);
          }
        }
      } catch {
        // Ignore probe failures
      }
    }
  }
}
