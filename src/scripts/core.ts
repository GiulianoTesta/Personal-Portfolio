// Shared motion primitives. No dependency: GSAP is only pulled in by the pages that orchestrate timelines.

export const reduced = () => document.documentElement.classList.contains('rm');
export const isPhone = () => innerWidth < 600;
/** Stacked (phone + tablet) composition, below the desktop breakpoint. */
export const compact = () => innerWidth < 1024;
/** Current design unit in px (mirrors --u in CSS). */
export const unit = () => (isPhone() ? innerWidth / 390 : compact() ? innerWidth / 768 : Math.min(innerWidth / 1440, innerHeight / 956));

const bez = (x1: number, y1: number, x2: number, y2: number) => {
  // cubic-bezier easing solved with Newton iterations
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    t = Math.min(1, Math.max(0, t));
    return ((ay * t + by) * t + cy) * t;
  };
};
export const EASE = { default: bez(.25, .6, .3, 1), out: bez(.3, 0, .2, 1), slide: bez(.3, 0, .15, 1), swap: bez(.3, 0, .3, 1), fade: bez(.45, 0, .35, 1) };

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function fade(el: Element | null, duration = 550, easing = 'cubic-bezier(.25,.6,.3,1)') {
  if (!el) return;
  (el as HTMLElement).animate({ opacity: [0, 1] }, { duration, easing, fill: 'both' });
}

/** Striped mask reveal: every band grows downward from its own top edge. */
export function stripReveal(el: HTMLElement, { duration, pitch, phase = 0, ease = EASE.out }: { duration: number; pitch: number; phase?: number; ease?: (x: number) => number }) {
  return new Promise<void>((done) => {
    const set = (f: number) => {
      const a = Math.max(0.6, f * pitch);
      const m = `repeating-linear-gradient(180deg, #000 0 ${a}px, transparent ${a}px ${pitch}px)`;
      el.style.maskImage = el.style.webkitMaskImage = m;
      el.style.maskPosition = el.style.webkitMaskPosition = `0 ${((phase % pitch) + pitch) % pitch}px`;
    };
    set(0);
    el.style.visibility = 'visible';
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      set(ease(p));
      if (p < 1) return requestAnimationFrame(tick);
      el.style.maskImage = el.style.webkitMaskImage = '';
      done();
    };
    requestAnimationFrame(tick);
  });
}

/** Letter wipe: each .ch clips in from the top, started one after another. Resolves when the last ends. */
export function letterWipe(root: Element | null, step: number) {
  if (!root) return Promise.resolve();
  const chars = [...root.querySelectorAll<HTMLElement>('.ch')];
  chars.forEach((c, i) =>
    c.animate(
      { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0 0)'], opacity: [0.35, 1] },
      { duration: 110, delay: i * step, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' },
    ),
  );
  return wait(chars.length * step + 110);
}

/** Fires once when the section has settled near the top of the viewport (or fits entirely on screen). */
export function onSettle(el: Element, topFrac: number, bottomFrac: number, fn: () => void) {
  let fired = false;
  const check = () => {
    if (fired) return;
    const r = el.getBoundingClientRect();
    const vh = innerHeight;
    if ((r.top < vh * topFrac && r.bottom > vh * bottomFrac) || (r.top >= 0 && r.bottom <= vh)) {
      fired = true;
      removeEventListener('scroll', check);
      fn();
    }
  };
  addEventListener('scroll', check, { passive: true });
  check();
}

/** Wheel-only smooth scrolling. Touch, keys and the scrollbar stay native. */
export function initSmoothScroll() {
  if (reduced()) return;
  let target = scrollY, current = scrollY, raf = 0, last = 0;
  const max = () => document.documentElement.scrollHeight - innerHeight;
  const loop = (now: number) => {
    const dt = last ? now - last : 16.67;
    last = now;
    current += (target - current) * (1 - Math.pow(0.9, dt / 16.67));
    if (Math.abs(target - current) < 0.5) current = target;
    scrollTo(0, current);
    if (current !== target) raf = requestAnimationFrame(loop);
    else { raf = 0; last = 0; }
  };
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented) return;
    // let inner scrollable elements and horizontal gestures behave natively
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (!raf) current = target = scrollY;
    const k = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
    target = Math.max(0, Math.min(max(), target + e.deltaY * k));
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: false });
  // anchor links glide too
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a) return;
    const el = document.querySelector(a.getAttribute('href')!);
    if (!el) return;
    e.preventDefault();
    current = scrollY;
    target = Math.min(max(), el.getBoundingClientRect().top + scrollY);
    if (!raf) raf = requestAnimationFrame(loop);
    history.replaceState(null, '', a.hash);
  });
}

export function initCursor() {
  const c = document.querySelector<HTMLElement>('.cursor');
  if (!c || reduced() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let x = -100, y = -100, cx = x, cy = y;
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    const hit = (e.target as Element).closest?.('[data-cursor="view"]');
    c.classList.toggle('big', !!hit);
  }, { passive: true });
  document.addEventListener('pointerleave', () => c.classList.add('hide'));
  document.addEventListener('pointerenter', () => c.classList.remove('hide'));
  const tick = () => {
    cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
    c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}
