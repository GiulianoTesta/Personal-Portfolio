// Arc list for the Work section: titles turn along an arc beside a screenshot preview.
// Desktop: vertical arc to the right of the image, drag up/down. Phone: horizontal arc under it, swipe sideways.
// Autoplay advances every INTERVAL (the active title fills with ember as the timer); hover, focus or drag pause it.
// Loops (3+ entries); click a title to bring it in, click the active one (or Enter) to open the case study. Reduced motion: no autoplay, no glide.
import { compact as isPhone, unit } from './core'; // "phone" here = stacked layout (phone + tablet)

const INTERVAL = 4000; // ms per entry
const GLIDE = 140; // ms time constant of the glide toward the target (~0.45s to settle)
const INERTIA = 260; // ms of flick velocity carried after a drag
const PHONE_PITCH = 270; // units between titles on the phone arc: neighbours only peek in from the edges

export function initArcList(root: HTMLElement, still: boolean) {
  const list = root.querySelector<HTMLElement>('.titles')!;
  const items = [...list.querySelectorAll<HTMLElement>('li')];
  const btns = items.map((li) => li.querySelector<HTMLButtonElement>('.t')!);
  const fills = btns.map((b) => b.querySelector<HTMLElement>('.fill')!);
  const shots = [...root.querySelectorAll<HTMLElement>('.shot')];
  const cur = root.querySelector('.cur')!;
  const sub = root.querySelector('.sub')!;
  const tags = root.querySelector('.tags')!;
  const cta = root.querySelector<HTMLAnchorElement>('.cta')!;
  const preview = root.querySelector<HTMLAnchorElement>('.preview')!;
  const label = (preview.getAttribute('aria-label') ?? '').split(':')[0];
  const bar = root.querySelector<HTMLElement>('.bar i')!;
  const n = items.length;
  if (!n) return;
  // with fewer than 3 entries a loop would show the same project on both sides: plain list instead
  const loop = n >= 3;
  // autoplay only once there are at least two real projects (a placeholder is not worth cycling to)
  const auto = !still && btns.filter((b) => b.dataset.href).length > 1;
  bar.parentElement!.hidden = !auto;
  const clampPos = (p: number) => (loop ? p : Math.min(n - 1 + 0.3, Math.max(-0.3, p)));

  let pos = 0, target = 0, active = 0, elapsed = 0, last = 0, raf = 0;
  let hovered = false, focused = false, visible = false, justDragged = false;
  let drag: { start: number; pos0: number; moved: boolean; id: number; v: number; lc: number; lt: number } | null = null;

  const wrap = (i: number) => (loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i)));
  /** signed distance from position p to item i (the short way round when looping) */
  const rel = (i: number, p: number) => { const d = i - p; return loop ? d - Math.round(d / n) * n : d; };
  const link = (el: HTMLAnchorElement, url: string) => (url ? el.setAttribute('href', url) : el.removeAttribute('href'));

  const setActive = (i: number) => {
    i = wrap(i);
    if (i === active) return;
    active = i;
    elapsed = 0;
    btns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    shots.forEach((s, k) => s.classList.toggle('on', k === i));
    cur.textContent = String(i + 1).padStart(2, '0');
    const d = btns[i].dataset, url = d.href ?? '';
    sub.textContent = d.sub ?? '';
    tags.textContent = d.tags ?? '';
    link(cta, url);
    cta.hidden = !url;
    link(preview, url);
    preview.setAttribute('aria-label', `${label}: ${btns[i].querySelector('.w')!.firstChild!.textContent}`);
  };
  const goTo = (i: number) => {
    if (!loop) i = Math.min(n - 1, Math.max(0, i));
    target += rel(wrap(i), target);
    if (still) pos = target;
    setActive(Math.round(target));
    kick();
  };

  const layout = () => {
    const u = unit(), phone = isPhone();
    const p = auto ? Math.min(1, elapsed / INTERVAL) : 0; // the ember fill is the autoplay timer: none without autoplay
    items.forEach((li, k) => {
      const d = rel(k, pos), a = Math.abs(d);
      const op = Math.max(0, 1 - a * 0.33);
      li.style.visibility = op <= 0.01 ? 'hidden' : '';
      li.style.opacity = String(op);
      const s = Math.max(0.6, 1 - 0.1 * a);
      if (phone) {
        // shallow horizontal arc: neighbours sit lower and lean away
        li.style.transform = `translate(calc(${d * PHONE_PITCH * u}px - 50%), ${10 * d * d * u}px) rotate(${d * 0.08}rad) scale(${s})`;
      } else {
        // points on a circle whose centre lies inside the image: neighbours bend back toward it
        const R = 620 * u, th = d * 0.145;
        li.style.transform = `translate(${-R * (1 - Math.cos(th))}px, calc(${R * Math.sin(th)}px - 50%)) rotate(${th * 0.45}rad) scale(${s})`;
      }
      btns[k].classList.toggle('on', a < 0.5);
      btns[k].tabIndex = k === active ? 0 : -1;
      fills[k].style.clipPath = k === active ? `inset(0 ${100 - p * 100}% 0 0)` : 'inset(0 100% 0 0)';
    });
    bar.style.transform = `scaleX(${p})`;
  };

  const tick = (now: number) => {
    raf = 0;
    const dt = Math.min(64, now - (last || now));
    last = now;
    if (!drag) {
      pos += (target - pos) * (1 - Math.exp(-dt / GLIDE));
      if (Math.abs(target - pos) < 0.0005) pos = target;
    }
    const playing = auto && !hovered && !focused && !drag;
    if (playing) {
      elapsed += dt;
      if (elapsed >= INTERVAL) goTo(active + 1 < n ? active + 1 : 0);
    }
    layout();
    if (visible && (playing || drag || pos !== target)) raf = requestAnimationFrame(tick);
  };
  function kick() {
    if (!raf && visible) { last = 0; raf = requestAnimationFrame(tick); }
    else if (!visible) layout();
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(root);
  addEventListener('resize', () => layout());

  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; } });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovered = false; kick(); } });
  root.addEventListener('focusin', () => { focused = true; });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget as Node)) { focused = false; kick(); } });

  btns.forEach((b, k) => b.addEventListener('click', () => {
    if (justDragged) return;
    if (k === active) { if (b.dataset.href) location.href = b.dataset.href; }
    else goTo(k);
  }));

  list.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    goTo(active + step);
    btns[active].focus();
  });

  // drag along the arc; momentum, then snap to the nearest entry
  const axis = (e: PointerEvent) => (isPhone() ? e.clientX : e.clientY);
  const pitch = () => (isPhone() ? PHONE_PITCH : 90) * unit(); // px of drag per entry
  list.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const c = axis(e);
    drag = { start: c, pos0: pos, moved: false, id: e.pointerId, v: 0, lc: c, lt: e.timeStamp };
  });
  list.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const c = axis(e);
    if (!drag.moved && Math.abs(c - drag.start) > 6) {
      drag.moved = true;
      list.setPointerCapture(e.pointerId); // only once it is a drag, so plain clicks still reach the buttons
      kick();
    }
    if (!drag.moved) return;
    const dt = Math.max(1, e.timeStamp - drag.lt);
    drag.v = 0.7 * drag.v + 0.3 * (-(c - drag.lc) / pitch() / dt);
    drag.lc = c; drag.lt = e.timeStamp;
    pos = clampPos(drag.pos0 - (c - drag.start) / pitch());
    target = pos;
    setActive(Math.round(pos));
  });
  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    if (moved) {
      target = Math.round(clampPos(pos + (still ? 0 : drag.v * INERTIA)));
      if (!loop) target = Math.min(n - 1, Math.max(0, target));
      setActive(target);
      justDragged = true;
      setTimeout(() => (justDragged = false), 0); // swallow the click that ends the drag
    }
    drag = null;
    if (still) pos = target;
    kick();
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);

  layout();
}
