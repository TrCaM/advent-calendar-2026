import { useEffect, useRef } from 'react';

interface SnowfallCanvasProps {
  enabled: boolean;
  flurryActive?: boolean;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  alpha: number;
}

export function SnowfallCanvas({ enabled, flurryActive = false }: SnowfallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flurryRef = useRef(flurryActive);
  flurryRef.current = flurryActive;

  useEffect(() => {
    if (!enabled) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes: Flake[] = Array.from({ length: 90 }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: idx > 55 ? 4 : Math.random() > 0.6 ? 4 : 3,
      speedY: 0.4 + Math.random() * 0.9,
      speedX: (Math.random() - 0.5) * 0.4,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isFlurry = flurryRef.current;
      const limit = isFlurry ? flakes.length : 55;
      const speedMult = isFlurry ? 2.8 : 1;
      const swirl = isFlurry ? Math.sin(Date.now() * 0.008) * 1.4 : 0;

      for (let i = 0; i < limit; i++) {
        const f = flakes[i];
        f.y += f.speedY * speedMult;
        f.x += f.speedX * speedMult + swirl;
        if (f.y > canvas.height) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width) f.x = 0;
        if (f.x < 0) f.x = canvas.width;

        ctx.fillStyle = `rgba(255, 250, 240, ${Math.min(1, f.alpha + (isFlurry ? 0.2 : 0))})`;
        // Crisp pixel square flakes
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="snow-canvas"
    />
  );
}
