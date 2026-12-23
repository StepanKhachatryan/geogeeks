'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import styles from './FloatingSocials.module.css';

type Social = { label: string; href: string; color: string; x: number; y: number; icon: ReactNode };

const SOCIALS: Social[] = [
  {
    label: 'Facebook',
    href: 'https://www.facebook.com/GeoGeeksLLC',
    color: '#1877f2',
    x: 18,
    y: 34,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z"
        />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/73023299/',
    color: '#0a66c2',
    x: 50,
    y: 66,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M5 8.8h3.1V19H5V8.8zm1.6-5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM10 8.8h3v1.4h.1c.4-.8 1.4-1.7 3-1.7 3.2 0 3.8 2.1 3.8 4.8V19h-3.1v-5c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6V19H10V8.8z"
        />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/geogeeksllc/',
    color: '#d62976',
    x: 82,
    y: 32,
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
];

/**
 * The social links drift slowly, each on its own path, within a few pixels of
 * their place. The path is a sum of slow sine waves with random rates and
 * phases, so it never visibly repeats. Visitors who ask for less motion get
 * the icons standing still; a click opens the page in a new tab either way.
 */
export function FloatingSocials() {
  const items = useRef<(HTMLAnchorElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const waves = SOCIALS.map(() =>
      Array.from({ length: 3 }, () => ({
        fx: 0.05 + Math.random() * 0.09,
        fy: 0.05 + Math.random() * 0.09,
        px: Math.random() * Math.PI * 2,
        py: Math.random() * Math.PI * 2,
      })),
    );
    const AMPLITUDE = 14;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      waves.forEach((set, i) => {
        const el = items.current[i];
        if (!el) return;
        let dx = 0;
        let dy = 0;
        for (const w of set) {
          dx += Math.sin(t * w.fx * Math.PI * 2 + w.px);
          dy += Math.sin(t * w.fy * Math.PI * 2 + w.py);
        }
        el.style.transform = `translate(calc(-50% + ${(dx / set.length) * AMPLITUDE}px), calc(-50% + ${(dy / set.length) * AMPLITUDE}px))`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={styles.field}>
      {SOCIALS.map((social, i) => (
        <a
          key={social.label}
          ref={(el) => {
            items.current[i] = el;
          }}
          href={social.href}
          target="_blank"
          rel="noreferrer"
          aria-label={social.label}
          className={styles.item}
          style={{ left: `${social.x}%`, top: `${social.y}%` }}
        >
          <span className={styles.bubble} style={{ color: social.color }}>
            {social.icon}
          </span>
          <span className={styles.name}>{social.label}</span>
        </a>
      ))}
    </div>
  );
}
