import { useCallback, useEffect, useState } from 'react';

/** Map a 1–100 slider onto a delay. 1 is slow enough to narrate; 100 is a fast scan. */
export function speedToMs(slider: number): number {
  const clamped = Math.min(100, Math.max(1, slider));
  const t = (clamped - 1) / 99;
  return Math.round(420 * Math.pow(12 / 420, t));
}

function burstFor(speedMs: number): number {
  if (speedMs <= 18) return 8;
  if (speedMs <= 36) return 4;
  if (speedMs <= 70) return 2;
  return 1;
}

interface PlaybackState {
  key: string;
  index: number;
  playing: boolean;
}

/**
 * Index into a precomputed trace. Play, pause, step, and scrub all move that index.
 * The timer is cleared on every change, so nothing keeps firing after unmount.
 */
export function usePlayback(
  traceKey: string,
  length: number,
  speed: number,
  autoplay: boolean,
  enabled: boolean,
) {
  const [playback, setPlayback] = useState<PlaybackState>(() => ({
    key: traceKey,
    index: 0,
    playing: autoplay && length > 1,
  }));

  if (playback.key !== traceKey) {
    setPlayback({
      key: traceKey,
      index: 0,
      playing: autoplay && length > 1,
    });
  }

  const synced = playback.key === traceKey;
  const index = synced ? Math.min(playback.index, Math.max(0, length - 1)) : 0;
  const playing = synced ? playback.playing : autoplay && length > 1;
  const speedMs = speedToMs(speed);
  const atEnd = length <= 1 || index >= length - 1;
  const isPlaying = enabled && playing && !atEnd;

  useEffect(() => {
    if (!isPlaying) return undefined;
    const burst = burstFor(speedMs);
    const timer = window.setTimeout(() => {
      setPlayback((current) => {
        if (current.key !== traceKey || !current.playing) return current;
        const next = Math.min(length - 1, current.index + burst);
        return { ...current, index: next, playing: next < length - 1 };
      });
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, speedMs, traceKey, length]);

  const toggle = useCallback(() => {
    if (length <= 1) return;
    setPlayback((current) => {
      const cursor = current.key === traceKey ? current.index : 0;
      const active = current.key === traceKey && current.playing && cursor < length - 1;
      if (active) return { key: traceKey, index: cursor, playing: false };
      return { key: traceKey, index: cursor >= length - 1 ? 0 : cursor, playing: true };
    });
  }, [length, traceKey]);

  const back = useCallback(() => {
    setPlayback((current) => ({
      key: traceKey,
      index: Math.max(0, (current.key === traceKey ? current.index : 0) - 1),
      playing: false,
    }));
  }, [traceKey]);

  const forward = useCallback(() => {
    setPlayback((current) => ({
      key: traceKey,
      index: Math.min(Math.max(0, length - 1), (current.key === traceKey ? current.index : 0) + 1),
      playing: false,
    }));
  }, [length, traceKey]);

  const scrub = useCallback(
    (next: number) => {
      const max = Math.max(0, length - 1);
      setPlayback({
        key: traceKey,
        index: Math.max(0, Math.min(max, next)),
        playing: false,
      });
    },
    [length, traceKey],
  );

  return { index, isPlaying, toggle, back, forward, scrub, speedMs };
}

export function useTransportKeys(
  enabled: boolean,
  toggle: () => void,
  back: () => void,
  forward: () => void,
): void {
  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return;
        }
      }
      if (event.key === ' ' || event.code === 'Space') {
        event.preventDefault();
        toggle();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        forward();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, toggle, back, forward]);
}
