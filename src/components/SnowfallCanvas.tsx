import { useEffect, useRef } from 'react';

interface SnowfallCanvasProps {
  enabled: boolean;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  alpha: number;
}

export function SnowfallCanvas({ enabled }: SnowfallCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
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

    const flakes: Flake[] = Array.from({ length: 55 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() > 0.6 ? 4 : 3,
      speedY: 0.4 + Math.random() * 0.9,
      speedX: (Math.random() - 0.5) * 0.4,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.speedY;
        f.x += f.speedX;
        if (f.y > canvas.height) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width) f.x = 0;
        if (f.x < 0) f.x = canvas.width;

        ctx.fillStyle = `rgba(255, 250, 240, ${f.alpha})`;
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
