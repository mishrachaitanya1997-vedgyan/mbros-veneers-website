import * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

const INTRO_GLIDE_MS = 1400;
const INTRO_DELAY_MS = 450;
const COMPACT_BELOW_PX = 360;

const ease = (t: number) => 1 - Math.pow(1 - t, 4);
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Before/after slider for a veneer sheet photo. `pos` (0-100) is the share of
 * the frame showing the photo as supplied; it starts at 100 and glides to 50
 * once, after both images have loaded and the frame is >=60% visible.
 * Falls back to a plain <img> if the polished image fails to load.
 */
export function PolishCompare({
  rawSrc,
  polishedSrc,
  alt,
  imgClassName = '',
}: {
  key?: React.Key;
  rawSrc: string;
  polishedSrc: string;
  alt: string;
  imgClassName?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const rawRef = useRef<HTMLImageElement>(null);
  const polishedRef = useRef<HTMLImageElement>(null);
  const frameRef = useRef(0);
  const posRef = useRef(100);
  const glidedRef = useRef(false);
  const draggingRef = useRef(false);
  const [pos, setPosState] = useState(100);
  const [compact, setCompact] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [visible, setVisible] = useState(false);
  const [rawLoaded, setRawLoaded] = useState(false);
  const [polishedLoaded, setPolishedLoaded] = useState(false);
  const [polishedFailed, setPolishedFailed] = useState(false);

  const setPos = useCallback((value: number) => {
    posRef.current = clamp(value);
    setPosState(posRef.current);
  }, []);

  const stopGlide = useCallback(() => cancelAnimationFrame(frameRef.current), []);

  const glideTo = useCallback(
    (target: number, ms: number) => {
      cancelAnimationFrame(frameRef.current);
      if (prefersReducedMotion()) return setPos(target);
      const from = posRef.current;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / ms);
        setPos(from + (target - from) * ease(t));
        if (t < 1) frameRef.current = requestAnimationFrame(step);
      };
      frameRef.current = requestAnimationFrame(step);
    },
    [setPos],
  );

  // Cached images can finish loading before React attaches onLoad.
  useEffect(() => {
    if (rawRef.current?.complete && rawRef.current.naturalWidth > 0) setRawLoaded(true);
    if (polishedRef.current?.complete && polishedRef.current.naturalWidth > 0) setPolishedLoaded(true);
  }, [polishedFailed]);

  // Compact labels on narrow frames, and "visible enough" tracking for the intro.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || polishedFailed) return;
    const resize = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < COMPACT_BELOW_PX));
    resize.observe(root);
    const io = new IntersectionObserver((entries) => setVisible(entries.some((e) => e.isIntersecting)), {
      threshold: 0.6,
    });
    io.observe(root);
    return () => {
      resize.disconnect();
      io.disconnect();
    };
  }, [polishedFailed]);

  // Intro: reveal once, only when both photos loaded and the frame is on screen.
  useEffect(() => {
    if (glidedRef.current || polishedFailed || !visible || !rawLoaded || !polishedLoaded) return;
    const timer = window.setTimeout(() => {
      glidedRef.current = true;
      if (posRef.current === 100) glideTo(50, INTRO_GLIDE_MS);
    }, INTRO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [visible, rawLoaded, polishedLoaded, polishedFailed, glideTo]);

  useEffect(() => stopGlide, [stopGlide]);

  const posFromEvent = (e: React.PointerEvent) => {
    const rect = rootRef.current!.getBoundingClientRect();
    return rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 100 : posRef.current;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-go]')) return;
    stopGlide();
    draggingRef.current = true;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    setPos(posFromEvent(e));
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) setPos(posFromEvent(e));
  };
  const endDrag = () => {
    draggingRef.current = false;
    setDragging(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const next = { ArrowLeft: posRef.current + 5, ArrowRight: posRef.current - 5, Home: 100, End: 0 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    stopGlide();
    setPos(next);
  };

  if (polishedFailed) {
    return <img src={rawSrc} alt={alt} className={imgClassName} referrerPolicy="no-referrer" />;
  }

  const after = Math.round(100 - pos);
  return (
    <div
      ref={rootRef}
      className={`pp${dragging ? ' is-dragging' : ''}`}
      style={{ '--pos': pos } as React.CSSProperties}
      tabIndex={0}
      role="slider"
      aria-label="Compare as supplied and after polish"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={after}
      aria-valuetext={`${after}% after polish`}
      data-compact={compact ? '' : undefined}
      data-hide-before={pos < 18 ? '' : undefined}
      data-hide-after={pos > 82 ? '' : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <img
        ref={rawRef}
        className={imgClassName}
        src={rawSrc}
        alt={`${alt} — as supplied`}
        draggable={false}
        referrerPolicy="no-referrer"
        onLoad={() => setRawLoaded(true)}
      />
      <img
        ref={polishedRef}
        className="pp-after"
        src={polishedSrc}
        alt={`${alt} — after polish (indicative)`}
        draggable={false}
        referrerPolicy="no-referrer"
        onLoad={() => setPolishedLoaded(true)}
        onError={() => setPolishedFailed(true)}
      />
      <div className="pp-line">
        <div className="pp-handle">
          <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M6.5 1.5L3 5l3.5 3.5" />
          </svg>
          <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3.5 1.5L7 5 3.5 8.5" />
          </svg>
        </div>
      </div>
      <span className="pp-tag pp-tag-before" data-go="100" aria-hidden="true" onClick={() => glideTo(100, 700)}>
        <span className="pp-full">As supplied</span>
        <span className="pp-short">Raw</span>
      </span>
      <span className="pp-tag pp-tag-after" data-go="0" aria-hidden="true" onClick={() => glideTo(0, 700)}>
        <span className="pp-full">After polish</span>
        <span className="pp-short">Polished</span>
      </span>
    </div>
  );
}

/**
 * Hover layer for catalogue cards: the polished photo, stacked over the raw one
 * and crossfaded by the parent's `group-hover`. Disappears if it fails to load.
 */
export function PolishHoverImage({ src, className }: { src: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
