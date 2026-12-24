import { mediaUrl, thumbUrl } from './api';
import type { MediaItem } from './types';

const WIDTH = 360;
const TIMEOUT_MS = 15000;
const MAX_ACTIVE = 2;

interface Frame {
  url: string;
  duration: number | null;
}

const frames = new Map<string, Promise<Frame>>();
const waiting: (() => void)[] = [];
let active = 0;

/** Önizlemeyi yükler. FFmpeg yoksa ya da dosyayı açamazsa videonun karesi uygulamanın oynatıcısından alınır. */
export function loadThumb(
  img: HTMLImageElement,
  item: MediaItem,
  onDuration?: (secs: number) => void,
): void {
  const fail = () => {
    img.classList.add('is-hidden');
    img.parentElement?.classList.add('thumb-missing');
  };
  img.addEventListener(
    'error',
    () => {
      if (item.kind !== 'video') {
        fail();
        return;
      }
      frameOf(item.path)
        .then((frame) => {
          img.addEventListener('error', fail, { once: true });
          img.src = frame.url;
          if (frame.duration != null) onDuration?.(frame.duration);
        })
        .catch(fail);
    },
    { once: true },
  );
  img.src = thumbUrl(item.path);
}

function frameOf(path: string): Promise<Frame> {
  let frame = frames.get(path);
  if (!frame) {
    frame = queued(() => captureFrame(path));
    frame.catch(() => frames.delete(path));
    frames.set(path, frame);
  }
  return frame;
}

async function queued<T>(job: () => Promise<T>): Promise<T> {
  if (active >= MAX_ACTIVE) await new Promise<void>((next) => waiting.push(next));
  else active++;
  try {
    return await job();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}

function captureFrame(path: string): Promise<Frame> {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  return new Promise<Frame>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS);
    const stop = (reason: string) => {
      window.clearTimeout(timer);
      reject(new Error(reason));
    };
    const draw = () => {
      if (!video.videoWidth) {
        stop('no video track');
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = Math.max(1, Math.round((WIDTH * video.videoHeight) / video.videoWidth));
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const duration = Number.isFinite(video.duration) ? video.duration : null;
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            stop('empty frame');
            return;
          }
          window.clearTimeout(timer);
          resolve({ url: URL.createObjectURL(blob), duration });
        },
        'image/jpeg',
        0.82,
      );
    };
    video.addEventListener('error', () => stop('decode'), { once: true });
    video.addEventListener(
      'loadeddata',
      () => {
        const target = Number.isFinite(video.duration) ? Math.min(1, video.duration / 2) : 0;
        if (target <= 0) {
          draw();
          return;
        }
        video.addEventListener('seeked', draw, { once: true });
        video.currentTime = target;
      },
      { once: true },
    );
    video.src = mediaUrl(path);
  }).finally(() => {
    video.removeAttribute('src');
    video.load();
  });
}
