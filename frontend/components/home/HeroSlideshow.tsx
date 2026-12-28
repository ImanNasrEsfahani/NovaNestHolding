'use client';

import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import slides from './heroSlides.json';
import styles from './HeroSlideshow.module.css';

const BASE = '/static/images/home/hero';
const INTERVAL = 7000;
const count = slides.length;
const wrap = (index: number) => (index + count) % count;

export default function HeroSlideshow({ locale, children }: { locale: 'fa' | 'en'; children: ReactNode }) {
  const [active, setActive] = useState(0);
  const [requested, setRequested] = useState(0);
  const [mounted, setMounted] = useState<number[]>([0]);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [failed, setFailed] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const fa = locale === 'fa';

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

  // Only mount the initial picture during SSR; prepare one upcoming image after load.
  useEffect(() => {
    if (!loaded.includes(active) || !playing || !visible) return;
    const next = wrap(active + 1);
    if (mounted.includes(next)) return;
    const timer = window.setTimeout(() => setMounted(old => old.includes(next) ? old : [...old, next]), 1200);
    return () => window.clearTimeout(timer);
  }, [active, loaded, playing, visible, mounted]);

  useEffect(() => {
    if (loaded.includes(requested)) setActive(requested);
    else if (failed.includes(requested)) setRequested(active);
  }, [requested, loaded, failed, active]);

  function select(index: number) {
    const next = wrap(index);
    if (failed.includes(next)) return;
    setMounted(old => old.includes(next) ? old : [...old, next]);
    setRequested(next);
  }

  useEffect(() => {
    if (!playing || hover || focused || !visible || requested !== active || !loaded.includes(active)) return;
    const next = Array.from({ length: count - 1 }, (_, i) => wrap(active + i + 1)).find(i => !failed.includes(i));
    if (next === undefined) return;
    const timer = window.setTimeout(() => {
      setMounted(old => old.includes(next) ? old : [...old, next]);
      setRequested(next);
    }, INTERVAL);
    return () => window.clearTimeout(timer);
  }, [active, requested, loaded, failed, playing, hover, focused, visible]);

  function swipeEnd(event: TouchEvent<HTMLDivElement>) {
    const start = touch.current;
    touch.current = null;
    const end = event.changedTouches[0];
    if (!start || !end) return;
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) select(requested + (dx < 0 ? (fa ? -1 : 1) : (fa ? 1 : -1)));
  }

  return (
    <div className="bg-neutral-900 pt-20 sm:pt-0">
      <div ref={stage} className={styles.stage} role="region" aria-label={fa ? 'تصاویر نووانست' : 'NovaNest slideshow'}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
        onTouchStart={event => { const p = event.touches[0]; touch.current = event.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null; }}
        onTouchCancel={() => { touch.current = null; }} onTouchEnd={swipeEnd}>
        {slides.map((slide, index) => mounted.includes(index) && (
          <picture key={slide.id} className={`${styles.picture} ${index === active ? styles.active : ''}`} aria-hidden={index !== active}>
            <source media="(min-width: 1024px)" srcSet={`${BASE}/${slide.desktop}`} />
            <source media="(min-width: 640px)" srcSet={`${BASE}/${slide.tablet}`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/${slide.mobile}`} alt={slide.alt[locale]} width={1080} height={1440}
              loading="eager" fetchPriority={index === 0 ? 'high' : 'low'} decoding={index === 0 ? 'auto' : 'async'}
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
            {slides[active].title[locale]}
          </p>
        </div>
        <div className={styles.controls} dir={fa ? 'rtl' : 'ltr'}>
          <button type="button" className={styles.control} onClick={() => select(requested - 1)} aria-label={fa ? 'اسلاید قبلی' : 'Previous slide'}>{fa ? '›' : '‹'}</button>
          {slides.map((slide, index) => <button key={slide.id} type="button" className={styles.dotButton} onClick={() => select(index)} disabled={failed.includes(index)} aria-label={fa ? `اسلاید ${index + 1}` : `Slide ${index + 1}`} aria-current={index === active ? 'true' : undefined}><span className={index === active ? styles.selectedDot : styles.dot} /></button>)}
          <button type="button" className={styles.control} onClick={() => select(requested + 1)} aria-label={fa ? 'اسلاید بعدی' : 'Next slide'}>{fa ? '‹' : '›'}</button>
          <button type="button" className={styles.control} onClick={() => setPlaying(value => !value)} aria-label={playing ? (fa ? 'توقف پخش خودکار' : 'Pause autoplay') : (fa ? 'شروع پخش خودکار' : 'Start autoplay')}>
            {playing ? 'Ⅱ' : '▶'}
          </button>
        </div>
      </div>
    </div>
  );
}
