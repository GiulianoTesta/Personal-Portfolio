// PerspectiveGallery — ported from a shadcn/Tailwind component to plain CSS (PerspectiveGallery.css),
// so Tailwind's global reset never touches the rest of the site. Local changes: optional title/description,
// a logo per card, neutral cards when `hue` is null, sizes in the site's `u` scale, loop paused off-screen.
import { useEffect, useRef, useState } from 'react';
import './PerspectiveGallery.css';

export type GalleryItem = { title: string; subtitle: string; hue: number | null; logo?: string };

export function PerspectiveGallery({
  title,
  description,
  items,
  label = 'Gallery',
  className = '',
}: {
  title?: string;
  description?: string;
  items: GalleryItem[];
  label?: string;
  className?: string;
}) {
  const [active, setActive] = useState(Math.floor(items.length / 2));
  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef(active);
  const target = useRef(active);
  const cards = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    const loop = () => {
      raf = 0;
      pos.current += (target.current - pos.current) * (reduce ? 1 : 0.1);
      const cardW = cards.current[0]?.offsetWidth ?? 240;
      const w = Math.min(cardW * 1.1667, (stage.current?.clientWidth ?? 800) * 0.46);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos.current;
        const a = Math.min(Math.abs(d), 3);
        el.style.transform = `translate3d(${d * w * 0.74}px,0,${-a * cardW * 0.46}px) rotateY(${Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38}deg) scale(${1 - a * 0.04})`;
        el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
        el.style.zIndex = String(100 - Math.round(a * 10));
      });
      if (visible) raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    if (stage.current) io.observe(stage.current);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [items.length]);

  const clamp = (n: number) => Math.max(0, Math.min(items.length - 1, n));
  // Pointer control is relative: moving the mouse by one card spacing advances one card.
  // The anchor resets on enter/leave and after clicks, keys or buttons, so control never jumps.
  const anchor = useRef<{ x: number; i: number } | null>(null);
  const go = (fn: (a: number) => number) => { anchor.current = null; setActive((a) => clamp(fn(a))); };

  return (
    <div
      className={`pg ${className}`.trim()}
      role="region"
      aria-roledescription="carousel"
      aria-label={title || label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go((a) => a + 1);
        if (e.key === 'ArrowLeft') go((a) => a - 1);
      }}
    >
      {title && <h2 className="pg-title">{title}</h2>}
      {description && <p className="pg-desc">{description}</p>}

      <div
        ref={stage}
        className="pg-stage"
        onPointerLeave={() => { anchor.current = null; }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          if (!anchor.current) { anchor.current = { x: e.clientX, i: target.current }; return; }
          const cardW = cards.current[0]?.offsetWidth ?? 240;
          const spacing = Math.min(cardW * 1.1667, e.currentTarget.clientWidth * 0.46) * 0.74;
          const raw = anchor.current.i + (e.clientX - anchor.current.x) / spacing;
          const next = clamp(Math.round(raw));
          // past either end, drag the anchor along so reversing direction responds at once
          if (raw < 0 || raw > items.length - 1) anchor.current = { x: e.clientX, i: next };
          setActive(next);
        }}
      >
        {items.map((it, i) => {
          const c = it.hue === null ? 0 : 1;
          const h = it.hue ?? 0;
          return (
            <div key={it.title} ref={(el) => { cards.current[i] = el; }} className="pg-slot">
              <button
                type="button"
                aria-label={`${it.title}, ${it.subtitle}`}
                aria-current={i === active}
                onClick={() => go(() => i)}
                className="pg-card"
                style={{
                  background: `radial-gradient(120% 90% at 25% 15%, oklch(${c ? 0.88 : 0.5} ${0.13 * c} ${h}), transparent 55%), radial-gradient(100% 80% at 85% 90%, oklch(0.55 ${0.17 * c} ${h + 40}), transparent 60%), oklch(0.28 ${0.05 * c} ${h + 20})`,
                }}
              >
                <span aria-hidden="true" className="pg-lines" />
                <span aria-hidden="true" className="pg-gloss" />
                {it.logo && (
                  <span aria-hidden="true" className="pg-logo">
                    <img src={it.logo} alt="" draggable={false} decoding="async" />
                  </span>
                )}
                <span className="pg-meta">
                  <span className="pg-name">{it.title}</span>
                  <span className="pg-sub">{it.subtitle}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="pg-nav">
        <button type="button" aria-label="Previous" onClick={() => go((a) => a - 1)} disabled={active === 0} className="pg-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
        </button>
        <p className="pg-count" aria-live="polite">{String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</p>
        <button type="button" aria-label="Next" onClick={() => go((a) => a + 1)} disabled={active === items.length - 1} className="pg-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}

export default PerspectiveGallery;
