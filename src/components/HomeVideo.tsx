'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageProvider';
import styles from './HomeVideo.module.css';

/** The "About us" film, hosted on YouTube so the repository stays light. */
const VIDEO_ID = '0DsxzPw-9k8';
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
/** Height of the sticky nav bar, taken off the screen height (see the CSS). */
const NAV_PX = 73;
/** The ambient copy is only worth a second stream on desktop-sized screens. */
const AMBIENT_MIN_WIDTH = 900;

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

/** Whether the film is narrower than the screen, leaving bands at its sides. */
const hasSideBands = () =>
  window.innerWidth >= AMBIENT_MIN_WIDTH &&
  window.innerWidth > ((window.innerHeight - NAV_PX) * 16) / 9 + 8;

/**
 * Full-width film at the top of the home page, always 16:9 and never taller
 * than the screen below the nav. It plays muted on a loop with no player
 * controls: the frame takes no pointer events, a still covers the YouTube
 * title shown at the start, and the loop seeks back just before the end so the
 * end screen never appears. Where the screen is wider than the film, a muted,
 * blurred copy fills the side bands with the colours of the current scene (the
 * "ambient mode" idea); it is kept roughly in step with the main film. A
 * corner button turns the sound on and off. Visitors who ask for less motion
 * get the still and start the film themselves with the same button.
 */
export function HomeVideo() {
  const { t } = useLanguage();
  const bandRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const ambientMountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const band = bandRef.current;
    const mount = mountRef.current;
    const ambientMount = ambientMountRef.current;
    if (!band || !mount || !ambientMount) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cancelled = false;
    let loopTimer = 0;
    let syncTimer = 0;
    let revealTimer = 0;
    let observer: IntersectionObserver | null = null;
    let ambient: YTPlayer | null = null;
    let ambientReady = false;
    let visible = true;

    void loadApi().then((YT) => {
      if (cancelled) return;
      // The ambient copy waits until the main film plays, so the two never
      // compete for bandwidth at the start, and only loads where side bands show.
      const startAmbient = () => {
        if (ambient || still || !hasSideBands()) return;
        ambient = new YT.Player(ambientMount, {
          host: 'https://www.youtube-nocookie.com',
          videoId: VIDEO_ID,
          playerVars: playerVars(true),
          events: {
            onReady: () => {
              if (cancelled || !ambient) return;
              ambientReady = true;
              ambient.mute();
              if (visible) ambient.playVideo();
              syncTimer = window.setInterval(() => {
                if (!ambient || !playerRef.current) return;
                const main = playerRef.current.getCurrentTime();
                if (Math.abs(ambient.getCurrentTime() - main) > 0.8) ambient.seekTo(main, true);
              }, 4000);
            },
          },
        });
      };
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
              ([entry]) => {
                visible = entry.isIntersecting;
                if (visible) {
                  player.playVideo();
                  if (ambientReady) ambient?.playVideo();
                } else {
                  player.pauseVideo();
                  if (ambientReady) ambient?.pauseVideo();
                }
              },
              { threshold: 0.15 },
            );
            observer.observe(band);
          },
          onStateChange: ({ data }) => {
            if (data !== PLAYING) return;
            window.clearTimeout(revealTimer);
            revealTimer = window.setTimeout(() => setRevealed(true), REVEAL_AFTER_MS);
            startAmbient();
            window.clearInterval(loopTimer);
            loopTimer = window.setInterval(() => {
              const duration = player.getDuration();
              if (duration > 1 && player.getCurrentTime() > duration - 0.6) {
                player.seekTo(0, true);
                if (ambientReady) ambient?.seekTo(0, true);
              }
            }, 200);
          },
        },
      });

    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearInterval(loopTimer);
      window.clearInterval(syncTimer);
      window.clearTimeout(revealTimer);
      playerRef.current?.destroy();
      playerRef.current = null;
      ambient?.destroy();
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
        <div className={styles.ambientPlayer}>
          <div ref={ambientMountRef} />
        </div>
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
