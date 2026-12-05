'use client';

import { useEffect, useRef } from 'react';
import type { SceneKey } from '@/data/services';

type Props = { scene: SceneKey; label: string };

/** Seconds into its loop at which a scene is frozen for reduced motion. */
const STILL_AT: Record<SceneKey, number> = {
  reservoir: 3,
  flood: 8,
  culvert: 3,
  survey: 14,
  reuse: 9,
  siting: 10,
  farmland: 8,
  climate: 8,
  inventory: 12,
  platform: 10,
  automation: 6,
  training: 4,
};

/**
 * One live 3D scene. three.js is loaded only here, on demand, so no other page
 * pays for it; the scene draws only while on screen, and holds a single still
 * frame for visitors who ask for less motion.
 */
export function Scene3DView({ scene, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};

    void import('@/lib/scenes3d').then((scenes) => {
      if (disposed) return;
      const live = scenes[scene](canvas);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const steps = STILL_AT[scene] * 10;
        for (let i = 0; i < steps; i += 1) live.step(0.1);
        cleanup = () => live.dispose();
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? live.start() : live.stop()),
        { threshold: 0.05 },
      );
      observer.observe(canvas);
      cleanup = () => {
        observer.disconnect();
        live.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [scene]);

  return <canvas ref={canvasRef} role="img" aria-label={label} style={{ width: '100%', height: '100%', display: 'block' }} />;
}
