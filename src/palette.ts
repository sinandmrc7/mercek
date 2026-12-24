import { thumbUrl } from './api';

const SAMPLE = 72;
const COLORS = 6;
const CLUSTERS = 16;

type Rgb = [number, number, number];

function toHex(c: Rgb): string {
  return `#${c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/** Parlaklığı geri, renk farkını öne alan basit uzay: soluk bir pembe, aynı parlaklıktaki griden ayrılır. */
function feature(c: Rgb): Rgb {
  const light = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  return [light * 0.8, (c[0] - c[1]) * 1.7, (c[2] - (c[0] + c[1]) / 2) * 1.3];
}

function distance(a: Rgb, b: Rgb): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

/**
 * Önce çok sayıda küme (k-ortalama), sonra aralarından birbirine benzemeyenler seçilir.
 * Canlı renkler küçük alan kaplasa da kahverengi ve gri tonların altında kaybolmaz.
 */
export function dominantColors(pixels: Rgb[], count = COLORS): string[] {
  if (pixels.length === 0) return [];
  const points = pixels.map(feature);
  const centers: Rgb[] = [points[Math.floor(points.length / 2)]];
  const nearestDist = points.map((p) => distance(p, centers[0]));
  while (centers.length < CLUSTERS) {
    let far = 0;
    nearestDist.forEach((d, i) => {
      if (d > nearestDist[far]) far = i;
    });
    if (nearestDist[far] < 60) break;
    const next = points[far];
    centers.push(next);
    points.forEach((p, i) => {
      nearestDist[i] = Math.min(nearestDist[i], distance(p, next));
    });
  }

  let sums: number[][] = [];
  for (let round = 0; round < 8; round += 1) {
    sums = centers.map(() => [0, 0, 0, 0, 0, 0, 0]);
    points.forEach((p, i) => {
      let nearest = 0;
      let best = Infinity;
      centers.forEach((c, k) => {
        const d = distance(p, c);
        if (d < best) {
          best = d;
          nearest = k;
        }
      });
      const s = sums[nearest];
      for (let k = 0; k < 3; k += 1) {
        s[k] += p[k];
        s[k + 3] += pixels[i][k];
      }
      s[6] += 1;
    });
    sums.forEach((s, k) => {
      if (s[6]) centers[k] = [s[0] / s[6], s[1] / s[6], s[2] / s[6]];
    });
  }

  const minSize = pixels.length * 0.004;
  const pool = sums
    .map((s, k) => ({
      size: s[6],
      point: centers[k],
      color: [s[3] / s[6], s[4] / s[6], s[5] / s[6]] as Rgb,
      chroma: Math.hypot(centers[k][1], centers[k][2]),
    }))
    .filter((c) => c.size > minSize);

  const chosen: typeof pool = [];
  while (chosen.length < count && pool.length > 0) {
    const score = (c: (typeof pool)[number]): number => {
      const apart = Math.min(1, ...chosen.map((o) => Math.sqrt(distance(c.point, o.point)) / 70));
      return Math.sqrt(c.size) * (0.35 + c.chroma / 80) * apart ** 1.5;
    };
    pool.sort((a, b) => score(b) - score(a));
    const next = pool.shift();
    if (!next) break;
    if (chosen.some((o) => distance(next.point, o.point) < 90)) continue;
    chosen.push(next);
  }
  return chosen.sort((a, b) => b.size - a.size).map((c) => toHex(c.color));
}

export async function paletteFor(path: string): Promise<string[]> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = thumbUrl(path);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE;
  canvas.height = SAMPLE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, SAMPLE, SAMPLE);
  const { data } = ctx.getImageData(0, 0, SAMPLE, SAMPLE);
  const pixels: Rgb[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 128) pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  return dominantColors(pixels);
}
