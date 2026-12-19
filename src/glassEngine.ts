export class AdaptiveGlassEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private shellEl: HTMLElement;
  private lastSampleAt = 0;
  private isBright = false;

  constructor(shellEl: HTMLElement) {
    this.shellEl = shellEl;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 24;
    this.canvas.height = 24;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  public reset(): void {
    this.isBright = false;
    this.shellEl.classList.remove('glass-on-bright');
    this.shellEl.style.setProperty('--ambient-glow', 'rgba(255, 255, 255, 0.03)');
  }

  public sampleMedia(el: HTMLImageElement | HTMLVideoElement, force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSampleAt < 500) return;
    this.lastSampleAt = now;
    if (!this.ctx) return;

    const w = el instanceof HTMLVideoElement ? el.videoWidth : el.naturalWidth;
    const h = el instanceof HTMLVideoElement ? el.videoHeight : el.naturalHeight;
    if (!w || !h) return;

    try {
      this.ctx.drawImage(el, 0, 0, 24, 24);
      const data = this.ctx.getImageData(0, 0, 24, 24).data;

      let edgeLumaSum = 0;
      let edgeCount = 0;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (let y = 0; y < 24; y++) {
        const isEdgeBand = y < 4 || y >= 20;
        for (let x = 0; x < 24; x++) {
          const idx = (y * 24 + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          if (isEdgeBand) {
            edgeLumaSum += luma;
            edgeCount += 1;
          }
          rSum += r;
          gSum += g;
          bSum += b;
        }
      }

      const avgEdgeLuma = edgeCount > 0 ? edgeLumaSum / edgeCount : 0;
      if (!this.isBright && avgEdgeLuma > 0.58) {
        this.isBright = true;
      } else if (this.isBright && avgEdgeLuma < 0.46) {
        this.isBright = false;
      }
      this.shellEl.classList.toggle('glass-on-bright', this.isBright);

      const n = 24 * 24;
      const ar = Math.round(rSum / n);
      const ag = Math.round(gSum / n);
      const ab = Math.round(bSum / n);
      this.shellEl.style.setProperty('--ambient-glow', `rgba(${ar}, ${ag}, ${ab}, 0.09)`);
    } catch {
      // Cross-origin or undecodable frame
    }
  }
}
