import { useEffect, useRef } from 'react';

const TILE = 128;
const TARGET_FPS = 12;
const FRAME_MS = 1000 / TARGET_FPS;

/**
 * Subtle animated film grain for hero atmosphere.
 * Canvas redraw at low FPS + soft blend — texture, not a projector gimmick.
 */
export default function FilmGrain() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;
    let visible = true;
    let running = false;
    let rafId = 0;
    let lastPaint = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const tile = document.createElement('canvas');
    tile.width = TILE;
    tile.height = TILE;
    const tileCtx = tile.getContext('2d', { alpha: false });
    if (!tileCtx) return;

    const imageData = tileCtx.createImageData(TILE, TILE);
    const pixels = imageData.data;

    const fillNoise = () => {
      for (let i = 0; i < pixels.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        pixels[i] = v;
        pixels[i + 1] = v;
        pixels[i + 2] = v;
        pixels[i + 3] = 255;
      }
      tileCtx.putImageData(imageData, 0, 0);
    };

    const paintStatic = () => {
      fillNoise();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      const pattern = ctx.createPattern(tile, 'repeat');
      if (!pattern) return;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    };

    const paintFrame = (now: number) => {
      if (now - lastPaint < FRAME_MS) return;
      lastPaint = now;

      fillNoise();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Micro drift + soft flicker — reads as aged film, not a screen saver.
      const ox = (Math.random() * 6 - 3) | 0;
      const oy = (Math.random() * 6 - 3) | 0;
      ctx.globalAlpha = 0.92 + Math.random() * 0.08;

      const pattern = ctx.createPattern(tile, 'repeat');
      if (!pattern) return;
      ctx.fillStyle = pattern;
      ctx.translate(ox, oy);
      ctx.fillRect(-6, -6, width + 12, height + 12);
    };

    const tick = (now: number) => {
      if (!running) return;
      paintFrame(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const start = () => {
      if (prefersReducedMotion || !visible || document.hidden || running) return;
      running = true;
      lastPaint = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const syncMotion = () => {
      if (prefersReducedMotion) {
        stop();
        paintStatic();
        return;
      }
      stop();
      start();
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const nextWidth = Math.max(1, parent.clientWidth);
      const nextHeight = Math.max(1, parent.clientHeight);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);

      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      if (prefersReducedMotion) {
        paintStatic();
      }
    };

    const handleReducedMotion = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      syncMotion();
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        syncMotion();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
        if (visible) syncMotion();
        else stop();
      },
      { threshold: 0.05 },
    );

    resize();
    syncMotion();
    observer.observe(canvas);
    reducedMotionQuery.addEventListener('change', handleReducedMotion);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', resize);

    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    return () => {
      stop();
      observer.disconnect();
      resizeObserver.disconnect();
      reducedMotionQuery.removeEventListener('change', handleReducedMotion);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="hero-film-grain block h-full w-full"
      />
    </div>
  );
}
