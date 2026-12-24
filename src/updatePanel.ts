import { getVersion } from '@tauri-apps/api/app';
import { listen } from '@tauri-apps/api/event';
import { checkForUpdate, installUpdate, openReleasePage } from './api';
import { percent, t, type TranslationKey } from './i18n';
import { formatBytes } from './infoPanel';
import type { UpdateInfo, UpdateProgress } from './types';

const AUTO_KEY = 'mercek.autoUpdateCheck';
const LAST_CHECK_KEY = 'mercek.lastUpdateCheck';
const LAST_VERSION_KEY = 'mercek.lastVersion';
const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

const ERROR_KEYS: Record<string, TranslationKey> = {
  network: 'update.errNetwork',
  checksum: 'update.errChecksum',
  package: 'update.errChecksum',
  readonly: 'update.errReadonly',
  exporting: 'update.errExporting',
  unsupported: 'update.errUnsupported',
  uptodate: 'update.upToDate',
  restart: 'update.errRestart',
};

type Phase = 'idle' | 'checking' | 'current' | 'available' | 'installing' | 'error';

export interface UpdateHost {
  onToast: (msg: string, action?: { label: string; onClick: () => void }, ms?: number) => void;
  onOpenSettings: () => void;
  /** Güncelleme bulunduğunda ayarlar düğmesindeki noktayı yönetir. */
  onBadge: (visible: boolean) => void;
  getOpenPath: () => string | null;
}

function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Depolama kapalıysa yalnız bu oturum etkilenir
  }
}

/** Sürüm notundaki markdown satırlarını düz, kısa maddelere indirger. */
function noteLines(notes: string): string[] {
  return notes
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*] /.test(line))
    .map((line) => {
      const plain = line.slice(2).replace(/[*`]/g, '');
      const title = /^(.{3,70}?):(\s|$)/.exec(plain);
      return title ? title[1] : plain;
    })
    .slice(0, 6);
}

export class UpdatePanel {
  private host: UpdateHost;
  private badgeEl: HTMLElement;
  private hintEl: HTMLElement;
  private notesEl: HTMLElement;
  private actionBtn: HTMLButtonElement;
  private pageBtn: HTMLButtonElement;
  private progressEl: HTMLElement;
  private progressLabelEl: HTMLElement;
  private progressPctEl: HTMLElement;
  private progressFillEl: HTMLElement;
  private autoSwitch: HTMLButtonElement;

  private phase: Phase = 'idle';
  private info: UpdateInfo | null = null;
  private errorCode = '';

  constructor(root: HTMLElement, host: UpdateHost) {
    this.host = host;
    const q = <T extends HTMLElement>(id: string) => root.querySelector(`#${id}`) as T;
    this.badgeEl = q('settings-update-badge');
    this.hintEl = q('settings-update-hint');
    this.notesEl = q('settings-update-notes');
    this.actionBtn = q<HTMLButtonElement>('settings-update-btn');
    this.pageBtn = q<HTMLButtonElement>('settings-update-page-btn');
    this.progressEl = q('settings-update-progress');
    this.progressLabelEl = q('settings-update-progress-label');
    this.progressPctEl = q('settings-update-progress-pct');
    this.progressFillEl = q('settings-update-progress-fill');
    this.autoSwitch = q<HTMLButtonElement>('settings-update-auto-switch');

    this.actionBtn.addEventListener('click', () => {
      if (this.phase === 'available' && this.info?.canInstall) void this.install();
      else if (this.phase === 'available') void openReleasePage();
      else void this.check(false);
    });
    this.pageBtn.addEventListener('click', () => void openReleasePage());
    this.autoSwitch.addEventListener('click', () => {
      writePref(AUTO_KEY, this.isAutoEnabled() ? 'false' : 'true');
      this.sync();
    });
    this.sync();
  }

  public async start(): Promise<void> {
    await listen<UpdateProgress>('mercek://update-progress', (event) => {
      this.showProgress(event.payload);
    });
    const version = await getVersion().catch(() => '');
    const previous = readPref(LAST_VERSION_KEY);
    if (version) writePref(LAST_VERSION_KEY, version);
    if (version && previous && previous !== version) {
      this.host.onToast(
        t('update.updated', { version }),
        { label: t('update.whatsNew'), onClick: () => void openReleasePage() },
        8000,
      );
    }

    const last = Number(readPref(LAST_CHECK_KEY) ?? 0);
    if (this.isAutoEnabled() && Date.now() - last > CHECK_INTERVAL_MS) {
      window.setTimeout(() => void this.check(true), 4000);
    }
  }

  public applyLanguage(): void {
    this.sync();
  }

  private isAutoEnabled(): boolean {
    return readPref(AUTO_KEY) !== 'false';
  }

  private setPhase(phase: Phase): void {
    this.phase = phase;
    this.host.onBadge(phase === 'available' || phase === 'installing');
    this.sync();
  }

  private async check(silent: boolean): Promise<void> {
    if (this.phase === 'checking' || this.phase === 'installing') return;
    this.setPhase('checking');
    try {
      this.info = await checkForUpdate();
      writePref(LAST_CHECK_KEY, String(Date.now()));
      this.setPhase(this.info.available ? 'available' : 'current');
      if (silent && this.info.available) {
        this.host.onToast(
          t('update.toastAvailable', { version: this.info.latest }),
          { label: t('update.show'), onClick: () => this.host.onOpenSettings() },
          9000,
        );
      }
    } catch (err) {
      // Arka plandaki denetim internetsiz bir bilgisayarda kullanıcıyı rahatsız etmez
      if (silent) this.setPhase('idle');
      else this.fail(err);
    }
  }

  private async install(): Promise<void> {
    this.setPhase('installing');
    this.showProgress({ percent: 0, stage: 'download' });
    try {
      await installUpdate(this.host.getOpenPath());
    } catch (err) {
      this.fail(err);
    }
  }

  private fail(err: unknown): void {
    this.errorCode = err instanceof Error ? err.message : String(err);
    this.setPhase('error');
  }

  private showProgress(p: UpdateProgress): void {
    if (this.phase !== 'installing') return;
    const pct = Math.max(0, Math.min(100, Math.round(p.percent)));
    this.progressLabelEl.textContent = t(
      p.stage === 'download'
        ? 'update.downloading'
        : p.stage === 'verify'
          ? 'update.verifying'
          : 'update.installing',
    );
    this.progressPctEl.textContent = percent(pct);
    this.progressFillEl.style.width = `${pct}%`;
  }

  private sync(): void {
    const { phase, info } = this;
    const label = this.actionBtn.querySelector('span') as HTMLElement;

    const badge: Record<Phase, TranslationKey> = {
      idle: 'update.notChecked',
      checking: 'settings.checking',
      current: 'update.upToDate',
      available: 'update.available',
      installing: 'update.installing',
      error: 'update.failed',
    };
    this.badgeEl.textContent = t(badge[phase]);
    this.badgeEl.classList.toggle('is-ok', phase === 'current');
    this.badgeEl.classList.toggle('is-warn', phase === 'available' || phase === 'error');

    if (phase === 'available' && info) {
      this.hintEl.textContent = info.canInstall
        ? t('update.hintInstall', {
            current: info.current,
            latest: info.latest,
            size: formatBytes(info.size),
          })
        : t('update.hintManual', { latest: info.latest });
    } else if (phase === 'error') {
      this.hintEl.textContent = t(ERROR_KEYS[this.errorCode] ?? 'update.errNetwork');
    } else {
      this.hintEl.textContent = t('update.hint');
    }

    const lines = phase === 'available' && info ? noteLines(info.notes) : [];
    this.notesEl.classList.toggle('is-hidden', lines.length === 0);
    this.notesEl.replaceChildren(
      ...lines.map((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        return li;
      }),
    );

    label.textContent = t(
      phase === 'available'
        ? info?.canInstall
          ? 'update.installBtn'
          : 'update.pageBtn'
        : phase === 'error'
          ? 'update.retryBtn'
          : 'update.checkBtn',
    );
    this.actionBtn.disabled = phase === 'checking' || phase === 'installing';
    this.actionBtn.classList.toggle('primary', phase === 'available');
    this.actionBtn.parentElement?.classList.toggle('is-hidden', phase === 'installing');
    this.pageBtn.classList.toggle(
      'is-hidden',
      !(phase === 'error' || (phase === 'available' && info?.canInstall)),
    );
    this.progressEl.classList.toggle('is-hidden', phase !== 'installing');

    const auto = this.isAutoEnabled();
    this.autoSwitch.setAttribute('aria-checked', String(auto));
    this.autoSwitch.classList.toggle('is-checked', auto);
  }
}
