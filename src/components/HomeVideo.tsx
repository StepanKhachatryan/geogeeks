'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageProvider';
import styles from './HomeVideo.module.css';

/** The "About us" film, hosted on YouTube so the repository stays light. */
const VIDEO_ID = 'febo4_gAkm8';
const STILL = `url('https://i.ytimg.com/vi/${VIDEO_ID}/maxresdefault.jpg'), url('https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg')`;

/** The parts of the YouTube IFrame API this component uses. */
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  mute(): void;
  unMute(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      host: string;
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayer;
};
type YTWindow = Window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

const PLAYING = 1;
/**
 * The still comes off as soon as the film is actually moving. YouTube's title
 * strip is kept out of view by the player's overscan (see the CSS), so there
 * is nothing to wait for beyond the first decoded frames.
 */
const REVEAL_AFTER_MS = 250;

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  const w = window as YTWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const previous = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        previous?.();
        if (w.YT) resolve(w.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

const playerVars = (autoplay: boolean) => ({
  autoplay: autoplay ? 1 : 0,
  mute: 1,
  controls: 0,
  disablekb: 1,
  fs: 0,
  rel: 0,
  iv_load_policy: 3,
  modestbranding: 1,
  playsinline: 1,
  cc_load_policy: 0,
});

/**
 * Full-width film at the top of the home page, always 16:9 and never taller
 * than the screen below the nav. It plays muted on a loop with no player
 * controls: the frame takes no pointer events, a still covers the YouTube
 * title shown at the start, and the loop seeks back just before the end so the
 * end screen never appears. Where the screen is wider than the film, its still,
 * blurred, fills the side bands. (A second, blurred copy of the film used to
 * play there; it halved the bandwidth and made the main film stutter.) A
 * corner button turns the sound on and off. Visitors who ask for less motion
 * get the still and start the film themselves with the same button.
 */
export function HomeVideo() {
  const { t } = useLanguage();
  const bandRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const band = bandRef.current;
    const mount = mountRef.current;
    if (!band || !mount) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let loopTimer = 0;
    let revealTimer = 0;
    let observer: IntersectionObserver | null = null;

    void loadApi().then((YT) => {
      if (cancelled) return;
      const player = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId: VIDEO_ID,
        playerVars: playerVars(!still),
        events: {
          onReady: () => {
            playerRef.current = player;
            player.mute();
            if (still) return;
            setStarted(true);
            player.playVideo();
            observer = new IntersectionObserver(
              ([entry]) => (entry.isIntersecting ? player.playVideo() : player.pauseVideo()),
              { threshold: 0.15 },
            );
            observer.observe(band);
          },
          onStateChange: ({ data }) => {
            if (data !== PLAYING) return;
            window.clearTimeout(revealTimer);
            revealTimer = window.setTimeout(() => setRevealed(true), REVEAL_AFTER_MS);
            window.clearInterval(loopTimer);
            loopTimer = window.setInterval(() => {
              const duration = player.getDuration();
              if (duration > 1 && player.getCurrentTime() > duration - 0.6) player.seekTo(0, true);
            }, 250);
          },
        },
      });

    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearInterval(loopTimer);
      window.clearTimeout(revealTimer);
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const player = playerRef.current;
    if (!player) return;
    if (!started) {
      setStarted(true);
      player.playVideo();
    }
    if (muted) player.unMute();
    else player.mute();
    setMuted(!muted);
  };

  return (
    <div ref={bandRef} className={styles.band}>
      {/* Warm the connections the player needs before its script asks for them. */}
      <link rel="preconnect" href="https://www.youtube-nocookie.com" />
      <link rel="preconnect" href="https://www.youtube.com" />
      <link rel="preconnect" href="https://i.ytimg.com" />
      <div className={styles.ambient} aria-hidden="true">
        <div className={styles.ambientStill} style={{ backgroundImage: STILL }} />
      </div>
      <div className={styles.frame}>
        <div className={styles.player} aria-hidden="true">
          <div ref={mountRef} />
        </div>
        <div
          className={`${styles.still} ${revealed ? styles.stillGone : ''}`}
          style={{ backgroundImage: STILL }}
          aria-hidden="true"
        />
        <button
          type="button"
          className={styles.sound}
          onClick={toggleSound}
          aria-label={t(muted ? 'home.videoUnmute' : 'home.videoMute')}
          title={t(muted ? 'home.videoUnmute' : 'home.videoMute')}
        >
          {muted ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              <path
                d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
