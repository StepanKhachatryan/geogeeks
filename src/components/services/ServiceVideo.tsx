'use client';

import { useEffect, useRef } from 'react';

type Props = { src: string; poster: string; label: string };

/**
 * A looping, silent video in place of a 3D scene, served from the site itself
 * so no player chrome or branding shows. Nothing is downloaded until the row
 * nears the screen, and it plays only while visible; visitors who ask for less
 * motion see the still frame with controls and start it themselves.
 */
export function ServiceVideo({ src, poster, label }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.src = src;
      video.controls = true;
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!video.getAttribute('src')) video.src = src;
          void video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);

  return (
    <video
      ref={videoRef}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
    />
  );
}
