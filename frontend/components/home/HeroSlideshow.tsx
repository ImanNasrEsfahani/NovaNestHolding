'use client';

import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import type { HeroSlide } from './heroAssets';
import styles from './HeroSlideshow.module.css';

const INTERVAL = 4000;
const SWIPE_THRESHOLD = 55;
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"], [role="link"], [contenteditable="true"]';
const wrap = (index: number, count: number) => (index + count) % count;

export default function HeroSlideshow({ locale, children, slides }: { locale: 'fa' | 'en'; children: ReactNode; slides: HeroSlide[] }) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  const [requested, setRequested] = useState(0);
  const [mounted, setMounted] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [failed, setFailed] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [manualRevision, setManualRevision] = useState(0);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [inViewport, setInViewport] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const fa = locale === 'fa';
  const activeLoaded = loaded.includes(active);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPlaying(!motion.matches);
    const syncVisibility = () => setVisible(!document.hidden);
    const initialImage = stage.current?.querySelector('img');
    if (initialImage?.complete && initialImage.naturalWidth > 0) setLoaded([0]);
    syncMotion();
    syncVisibility();
    motion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      motion.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  // Avoid preloading and running the timer when the hero is offscreen.
  useEffect(() => {
    const element = stage.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInViewport(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Only mount the initial picture during SSR; prepare one upcoming image after load.
  useEffect(() => {
    if (!activeLoaded || !playing || !visible || !inViewport) return;
    const next = Array.from({ length: count - 1 }, (_, i) => wrap(active + i + 1, count)).find(i => !failed.includes(i));
    if (next === undefined || mounted.includes(next)) return;
    const timer = window.setTimeout(() => setMounted(old => old.includes(next) ? old : [...old, next]), 1500);
    return () => window.clearTimeout(timer);
  }, [active, activeLoaded, playing, visible, inViewport, mounted, failed, count]);

  useEffect(() => {
    if (loaded.includes(requested)) setActive(requested);
    else if (failed.includes(requested)) setRequested(active);
  }, [requested, loaded, failed, active]);

  function select(index: number) {
    const next = wrap(index, count);
    if (failed.includes(next)) return;
    setMounted(old => old.includes(next) ? old : [...old, next]);
    setRequested(next);
    setManualRevision(value => value + 1);
  }

  useEffect(() => {
    if (!playing || dragging || focused || !visible || !inViewport || requested !== active || !activeLoaded) return;
    const next = Array.from({ length: count - 1 }, (_, i) => wrap(active + i + 1, count)).find(i => !failed.includes(i));
    if (next === undefined) return;
    const timer = window.setTimeout(() => {
      setMounted(old => old.includes(next) ? old : [...old, next]);
      setRequested(next);
    }, INTERVAL);
    return () => window.clearTimeout(timer);
  }, [active, requested, activeLoaded, failed, playing, dragging, focused, visible, inViewport, manualRevision, count]);

  function cancelDrag(target: HTMLDivElement, pointerId: number) {
    if (drag.current?.pointerId !== pointerId) return;
    drag.current = null;
    setDragging(false);
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
  }

  function swipeStart(event: PointerEvent<HTMLDivElement>) {
    // A second touch cancels the swipe so native pinch-to-zoom stays available.
    if (!event.isPrimary) {
      if (drag.current) cancelDrag(event.currentTarget, drag.current.pointerId);
      return;
    }
    if (event.button !== 0 || drag.current) return;
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function swipeEnd(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    cancelDrag(event.currentTarget, event.pointerId);
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) <= SWIPE_THRESHOLD || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
    const direction = (dx < 0 ? 1 : -1) * (fa ? -1 : 1);
    const next = Array.from({ length: count - 1 }, (_, i) => wrap(requested + direction * (i + 1), count))
      .find(index => !failed.includes(index));
    if (next !== undefined) select(next);
  }

  return (
    <div className="bg-neutral-900 pt-20 sm:pt-0">
      <div ref={stage} className={`${styles.stage} ${dragging ? styles.dragging : ''}`} role="region" aria-label={fa ? 'تصاویر نووانست' : 'NovaNest slideshow'}
        onFocusCapture={event => setFocused(event.target.matches(':focus-visible'))}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
        onPointerDown={swipeStart}
        onPointerUp={swipeEnd}
        onPointerCancel={event => cancelDrag(event.currentTarget, event.pointerId)}
        onLostPointerCapture={event => cancelDrag(event.currentTarget, event.pointerId)}>
        {slides.map((slide, index) => mounted.includes(index) && (
          <picture key={slide.id} className={`${styles.picture} ${index === active ? styles.active : ''}`}>
            <source media="(min-width: 1024px)" srcSet={slide.desktop.srcSet} sizes="100vw" />
            <source media="(min-width: 640px)" srcSet={slide.tablet.srcSet} sizes="100vw" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.mobile.src} srcSet={slide.mobile.srcSet} sizes="100vw" alt={index === active ? slide.alt : ""} width={1080} height={1440}
              loading="eager" fetchPriority={index === 0 ? 'high' : requested === index ? 'auto' : 'low'} decoding={index === 0 ? 'auto' : 'async'}
              onLoad={() => setLoaded(old => old.includes(index) ? old : [...old, index])}
              onError={() => setFailed(old => old.includes(index) ? old : [...old, index])} />
          </picture>
        ))}
        {children}
        <div
          className={`${styles.caption} ${slides[active].id === 'team' ? styles.teamCaption : ''}`}
          dir={fa ? 'rtl' : 'ltr'}
          lang={locale}
        >
          <p className={`${styles.captionText} font-header`} key={slides[active].id}>
            {slides[active].title}
          </p>
        </div>
        <div className={styles.controls} dir={fa ? 'rtl' : 'ltr'}>
          <button type="button" className={styles.control} onClick={() => select(requested - 1)} aria-label={fa ? 'اسلاید قبلی' : 'Previous slide'}>{fa ? '›' : '‹'}</button>
          {slides.map((slide, index) => <button key={slide.id} type="button" className={styles.dotButton} onClick={() => select(index)} disabled={failed.includes(index)} aria-label={fa ? `اسلاید ${index + 1}` : `Slide ${index + 1}`} aria-current={index === active ? 'true' : undefined}><span className={index === active ? styles.selectedDot : styles.dot} /></button>)}
          <button type="button" className={styles.control} onClick={() => select(requested + 1)} aria-label={fa ? 'اسلاید بعدی' : 'Next slide'}>{fa ? '‹' : '›'}</button>
        </div>
      </div>
    </div>
  );
}
