import { reduced, isPhone, compact, unit, fade, stripReveal, letterWipe, onSettle, wait, EASE } from './core';
import type { Monogram } from './monogram';
import { initArcList } from './arclist';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

declare global { interface Window { __failsafe?: number } }

export async function initHome() {
  const rm = reduced();
  const monoHost = $('.hero .mono')!;
  // returning visitors (back button, "#work" links, restored scroll) land mid-page: no hero intro, show everything
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const returning = !rm && (!!location.hash || nav?.type === 'back_forward' || scrollY > 0);
  if (returning) { document.documentElement.classList.add('show'); clearTimeout(window.__failsafe); }
  // exploded-view intro plays on every fresh load of the home page
  const xv = !rm && !returning;
  const monoReady: Promise<Monogram | null> = import('./monogram')
    .then((m) => m.mountMonogram(monoHost, { still: rm, exploded: xv }))
    .then((c) => { if (c) monoHost.classList.add('gl'); return c; })
    .catch(() => null);

  const arc = $('.work .arc');
  if (arc) initArcList(arc, rm);
  initMarquee(rm);
  initScrollIns();
  initHeroScroll(rm, monoReady);

  if (rm) return;
  initPanelPulses();
  if (returning) {
    initPulses($('.hero')!);
    await document.fonts.ready;
    workReveal();
    contactTitle();
    return;
  }
  $('.hero .stencil-word')?.classList.add('pwr'); // unlit until powerOn()
  const [, mono] = await Promise.all([document.fonts.ready, Promise.race([monoReady, wait(4000).then(() => null)])]);
  clearTimeout(window.__failsafe);
  // 3D arrived too late for the intro: run its assembly fast so the object is not left in pieces
  if (!mono) monoReady.then((c) => { c?.intro(); c?.skip(); });
  heroIntro(xv ? mono : null);
  workReveal();
  contactTitle();
}

/* ---------------- hero ---------------- */
/**
 * Exploded-assembly intro. The 3D clock (monogram.ts, INTRO) is the master: every DOM beat waits on xv.when(ms).
 * 01 0–0.8s  rays draw in toward the vanishing point, a distant ember light, construction lines
 * 02 0.8–2.2 pieces emerge on the silhouette and float apart (callouts + HUD)
 * 03 2.2–4.1 G, then T, then keys assemble; small impact
 * 04 4.2–5.2 keys light up, light sweep, rays brighten, headline + DIGITAL power-on
 * 05 5.2–6   camera settles; CTAs, scroll cue
 * Without 3D the same beats run on a plain timer, compressed. Any input fast-forwards the intro.
 */
async function heroIntro(xv: Monogram | null) {
  const hero = $('.hero')!;
  const t0 = performance.now(), lag = xv ? 0 : 3400;
  const at = (ms: number) => (xv ? xv.when(ms) : wait(Math.max(0, ms - lag - (performance.now() - t0))));
  const ease = 'cubic-bezier(.25,.6,.3,1)';

  if (xv) {
    const events = ['wheel', 'pointerdown', 'keydown', 'touchstart'];
    const go = () => { events.forEach((t) => removeEventListener(t, go)); xv.skip(); };
    events.forEach((t) => addEventListener(t, go, { passive: true }));
    xv.intro().then(() => events.forEach((t) => removeEventListener(t, go)));
  }

  // 01 — system initialisation
  const rays = $('.rays', hero)!, vp = $('.vp', hero)!;
  $$('.rays line', hero).forEach((l, i) => l.animate(
    { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [-1, 0] },
    { duration: 1000, delay: 80 + [0, 60, 20, 30, 90, 50][i % 6], easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' },
  ));
  rays.animate({ opacity: [0, 0.75] }, { duration: 700, easing: ease, fill: 'forwards' });
  if (xv) vp.animate({ opacity: [0, 0.9] }, { duration: 700, delay: 200, easing: ease, fill: 'forwards' });
  at(300).then(() => $$('.nav', hero).forEach((n) => fade(n, 600)));

  // 02 — exploded view callouts
  if (xv) at(900).then(() => explodedView(xv, hero, at));

  // 03 → 04 — headline arrives as the monogram locks, DIGITAL powers on with the activation
  at(3300).then(() => { fade($('.eyebrow', hero), 400); letterWipe($('.l1', hero), 18); });
  at(3600).then(() => letterWipe($('.l2', hero), 40));
  await at(4200);
  rays.animate({ opacity: [0.75, 1] }, { duration: 800, easing: ease, fill: 'forwards' });
  vp.animate({ opacity: [getComputedStyle(vp).opacity, '0'] }, { duration: 1200, easing: ease, fill: 'forwards' });
  at(4300).then(() => powerOn($('.stencil-word', hero)!).then(() => fade($('.cue', hero), 400)));

  // 05 — the rest of the hero settles in with the camera
  await at(4700);
  fade($('.ctas', hero), 500);
  await at(6000); // INTRO.end (not imported: monogram.ts would pull three.js into this bundle)
  initPulses(hero);
}

/**
 * Pulses: short ember impulses cross the hero like signals on a nerve: in from the panel edge along one ray,
 * through the vanishing point (hidden behind the monogram), out along the ray that roughly continues the same
 * line, until they leave at the opposite edge. Constant speed, irregular timing, sometimes a quick double.
 * Each leg is a copy of its ray drawn as one dash (rays use pathLength=1) whose offset is animated.
 */
function initPulses(hero: HTMLElement) {
  const g = $<SVGGElement>('.rays g', hero)!;
  const rays = $$<SVGLineElement>('.rays line', hero);
  // ray order in Hero.astro: 0,300 · 0,470 · 90,924 · 1408,300 · 1408,470 · 1318,924; partner = closest to a straight continuation
  const partner = [5, 4, 3, 2, 1, 0];
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

  const len = (ray: SVGLineElement) =>
    Math.hypot(+ray.getAttribute('x2')! - +ray.getAttribute('x1')!, +ray.getAttribute('y2')! - +ray.getAttribute('y1')!);

  /** One leg along one ray: inward from the edge (1) to the vanishing point (0), or outward. */
  const leg = (ray: SVGLineElement, inward: boolean, speed: number) => {
    const dur = len(ray) / speed;
    // bright head + dimmer, longer tail; both share the head position
    const parts = [['pulse-tail', 0.16], ['pulse-head', 0.03]] as const;
    const anims = parts.map(([cls, d]) => {
      const l = ray.cloneNode() as SVGLineElement;
      l.setAttribute('class', `pulse ${cls}`);
      l.style.strokeDasharray = `${d} 3`;
      g.append(l);
      const from = inward ? -1 : d, to = inward ? d : -1;
      // fades in at the edge on the way in; on the way out it simply runs off the panel
      const frames: Keyframe[] = inward
        ? [{ strokeDashoffset: from, opacity: 0 }, { opacity: 1, offset: 0.15 }, { strokeDashoffset: to, opacity: 1 }]
        : [{ strokeDashoffset: from }, { strokeDashoffset: to }];
      return l.animate(frames, { duration: dur, easing: 'linear' });
    });
    // the vanishing point drifts with the cursor: keep the copies on their ray while they run
    const targets = anims.map((a) => (a.effect as KeyframeEffect).target as SVGLineElement);
    let raf = requestAnimationFrame(function follow() {
      for (const l of targets) { l.setAttribute('x1', ray.getAttribute('x1')!); l.setAttribute('y1', ray.getAttribute('y1')!); }
      raf = requestAnimationFrame(follow);
    });
    return anims[0].finished.finally(() => { cancelAnimationFrame(raf); targets.forEach((l) => l.remove()); });
  };

  const fire = async (i: number, speed: number) => {
    await leg(rays[i], true, speed).catch(() => {});
    leg(rays[partner[i]], false, speed);
  };

  const loop = () => {
    if (visible && !document.hidden) {
      const i = Math.floor(Math.random() * rays.length);
      const speed = 0.35 + Math.random() * 0.3; // viewBox units per ms; a double shares it, so it never overtakes
      fire(i, speed);
      if (Math.random() < 0.25) setTimeout(() => fire(i, speed), 140 + Math.random() * 120);
    }
    setTimeout(loop, 700 + Math.random() * 1500);
  };
  loop();
}

/** DIGITAL switches on like a light: two weak irregular pulses, then the whole word comes on at once and the glow settles. */
async function powerOn(word: HTMLElement) {
  // slow: two clearly readable pulses, a pause, then the word comes on and the glow takes its time to settle
  const T = 2600;
  const o = (ms: number) => Math.min(1, ms / T);
  const light = [
    { opacity: 0, offset: 0 },
    { opacity: 0.35, offset: o(120) }, { opacity: 0, offset: o(320) },
    { opacity: 0.6, offset: o(560) }, { opacity: 0.05, offset: o(780) },
    { opacity: 0.05, offset: o(1000) }, { opacity: 1, offset: o(1180) },
    { opacity: 1, offset: 1 },
  ];
  const anims: Animation[] = [];
  // every letter (both stencil halves) shares the same keyframes, so the word lights as one
  $$('.ch', word).forEach((c) => (['::before', '::after'] as const).forEach((pe) =>
    anims.push(c.animate(light, { duration: T, easing: 'linear', fill: 'forwards', pseudoElement: pe }))));
  // faint ember glow that peaks as it switches on, then fades to the plain colour
  anims.push(word.animate([
    { filter: 'drop-shadow(0 0 0 rgba(255,107,53,0))', offset: 0 },
    { filter: 'drop-shadow(0 0 0 rgba(255,107,53,0))', offset: o(1000) },
    { filter: 'drop-shadow(0 0 .14em rgba(255,107,53,.55))', offset: o(1300) },
    { filter: 'drop-shadow(0 0 0 rgba(255,107,53,0))', offset: 1 },
  ], { duration: T, easing: 'cubic-bezier(.3,0,.2,1)' }));
  await Promise.all(anims.map((a) => a.finished));
  word.classList.remove('pwr');
  anims.forEach((a) => a.cancel());
}

/* ---------------- hero: pointer + scroll ---------------- */
/** Rays: vanishing point drifts a little and leans toward the cursor. Scroll: monogram and rays leave, Work panel rises in. */
function initHeroScroll(still: boolean, monoReady: Promise<Monogram | null>) {
  const hero = $('.hero')!;
  const rays = $$<SVGLineElement>('.rays line', hero);
  const raysG = $<SVGGElement>('.rays g', hero)!;
  const mono = $('.mono', hero)!;
  const cueIn = $('.cue-in', hero);
  const work = $('.work .panel');
  let mono3d: Monogram | null = null;
  monoReady.then((m) => (mono3d = m));

  // vanishing point (rays viewBox 1408 × 924, stretched over the panel): desktop keeps the drawn 610; stacked
  // layouts put it on the monogram centre, so the pulses cross behind the logo instead of below it
  const frame0 = $('.mono-fallback', hero)!, panel = $('.hero-panel', hero)!, vpGlow = $('.vp', hero)!;
  let vpY = 610;
  const placeVp = () => {
    vpY = compact() ? ((frame0.offsetTop + frame0.offsetHeight / 2) / panel.clientHeight) * 924 : 610;
    vpGlow.style.top = compact() ? `${vpY / 9.24}%` : '';
  };
  placeVp();
  addEventListener('resize', placeVp);

  let tx = 0, ty = 0, vx = 0, vy = 0, last = 0, visible = true;
  addEventListener('pointermove', (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const smooth = (n: number) => n * n * (3 - 2 * n);
  const apply = () => {
    const u = unit(), vh = innerHeight;
    const r = hero.getBoundingClientRect();
    const p = clamp(-r.top / (r.height * 0.75)); // 0 at rest, 1 when the hero is three quarters scrolled away
    const e = smooth(p);
    // reduced motion: plain fade; otherwise the pieces come apart first, then fade (monogram.ts setLeave)
    mono.style.opacity = String(1 - smooth(still ? clamp(p * 1.3) : clamp((p - 0.35) / 0.5)));
    raysG.style.opacity = String(1 - smooth(clamp(p * 2)));
    if (cueIn) cueIn.style.opacity = String(1 - clamp(p * 8));
    if (still) return; // reduced motion: fades only, nothing moves
    // no lift: the canvas must keep covering the panel while the pieces fly apart
    mono3d?.setLeave(e);
    if (work) {
      const q = smooth(clamp((vh - work.getBoundingClientRect().top) / (vh * 0.6)));
      work.style.transform = q >= 1 ? '' : `translateY(${(1 - q) * 60 * u}px) scale(${0.97 + 0.03 * q})`;
    }
  };

  if (still) { apply(); addEventListener('scroll', apply, { passive: true }); return; }
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (!visible) { if (last) apply(); last = 0; return; } // settle final state once when the hero leaves
    const t = now / 1000;
    const k = 1 - Math.pow(0.96, Math.min(4, (now - (last || now)) / 16.67));
    last = now;
    vx += (tx * 10 + Math.sin(t * 0.63) * 3 - vx) * k;
    vy += (ty * 6 + Math.cos(t * 0.5) * 2 - vy) * k;
    const x = String(704 + vx), y = String(vpY + vy);
    for (const l of rays) { l.setAttribute('x1', x); l.setAttribute('y1', y); }
    apply();
  };
  requestAnimationFrame(frame);
}

/** Exploded-view callouts and assembly HUD, timed on the 3D clock: in while the parts float apart, out before they assemble. */
async function explodedView(xv: Monogram, hero: HTMLElement, at: (ms: number) => Promise<void>) {
  const root = document.documentElement;
  root.classList.add('xv-on');
  const tags = new Map($$('.xv-tag', hero).map((el) => [el.dataset.id!, el]));
  const lines = new Map($$<SVGGElement>('.xv-lines g', hero).map((el) => [el.dataset.id!, el]));
  const hud = $('.xv-hud', hero)!;
  const pct = $('.xv-pct', hero)!;
  const overlay = $('.xv', hero)!;
  let running = true, apart = false;

  // callouts follow their part every frame: label pushed outward from the monogram centre
  const place = () => {
    if (!running) return;
    const reach = (isPhone() ? 46 : compact() ? 70 : 92) * unit();
    // keep labels inside the hero panel (coordinates are relative to the monogram box)
    const box = overlay.getBoundingClientRect(), panel = hero.querySelector('.panel')!.getBoundingClientRect();
    const minX = panel.left - box.left + 12, maxX = panel.right - box.left - 12;
    for (const a of xv.anchors()) {
      const tag = tags.get(a.id), g = lines.get(a.id);
      if (!tag || !g) continue;
      let dx = a.x - a.cx, dy = a.y - a.cy;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const w = tag.offsetWidth;
      const tx = dx < 0 ? Math.max(minX + w, a.x + dx * reach) : Math.min(maxX - w, a.x + dx * reach);
      const ty = a.y + dy * reach;
      tag.style.transform = `translate(${tx}px, ${ty}px) translate(${dx < 0 ? '-100%' : '0'}, -50%)`;
      const line = g.querySelector('line')!, dot = g.querySelector('circle')!;
      line.setAttribute('x1', String(a.x)); line.setAttribute('y1', String(a.y));
      line.setAttribute('x2', String(tx - dx * 6)); line.setAttribute('y2', String(ty));
      dot.setAttribute('cx', String(a.x)); dot.setAttribute('cy', String(a.y));
    }
    // counts up only once the parts are fully apart (reads 000 while they separate)
    const e = xv.amount();
    apart ||= e > 0.97;
    pct.textContent = String(apart ? Math.round((1 - e) * 100) : 0).padStart(3, '0');
    requestAnimationFrame(place);
  };
  place();

  fade(hud, 400);
  const ease = 'cubic-bezier(.25,.6,.3,1)';
  // non-uniform stagger, in assembly order
  const delays = [380, 450, 510, 600, 650, 760];
  [...tags.values()].forEach((t, i) => t.animate({ opacity: [0, 1], filter: ['blur(4px)', 'blur(0)'] }, { duration: 420, delay: delays[i] ?? 760, easing: ease, fill: 'both' }));
  [...lines.values()].forEach((l, i) => l.animate({ opacity: [0, 1] }, { duration: 420, delay: delays[i] ?? 760, fill: 'both' }));

  await at(2120); // callouts leave just before the first piece moves home
  overlay.animate({ opacity: [1, 0] }, { duration: 260, easing: 'ease-out', fill: 'forwards' });
  await at(4100); // HUD reads 100% at the impact, then goes
  hud.animate({ opacity: [1, 0] }, { duration: 300, delay: 150, fill: 'forwards' }).finished.then(() => {
    running = false;
    root.classList.remove('xv-on');
  });
}

/* ---------------- panel pulses ---------------- */
/**
 * The hero's ray pulses carry on through the page: whenever a section panel comes into view, two impulses
 * leave the middle of its top edge (bottom edge when scrolling up), run around the border in opposite directions and fade where they meet on the
 * opposite edge. One SVG rect per panel, drawn as a single dash (pathLength=1, gap = 1 - dash so it wraps seamlessly).
 */
function initPanelPulses() {
  const NS = 'http://www.w3.org/2000/svg';
  // scroll direction: scrolling down the impulses run top → bottom, scrolling up they run bottom → top
  let lastY = scrollY, up = false;
  addEventListener('scroll', () => { if (scrollY !== lastY) up = scrollY < lastY; lastY = scrollY; }, { passive: true });

  const run = (panel: HTMLElement) => {
    const w = panel.clientWidth, h = panel.clientHeight;
    const r = Math.max(0, parseFloat(getComputedStyle(panel).borderTopLeftRadius) - 1);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'panel-pulse');
    svg.setAttribute('aria-hidden', 'true');
    // perimeter of the inset rounded rect, to find where the top-centre sits along the path (which starts top-left after the corner)
    const rw = w - 2, rh = h - 2, perim = 2 * (rw + rh - 4 * r) + 2 * Math.PI * r;
    const top = (rw / 2 - r) / perim;
    // start point: top centre, or bottom centre (half the perimeter further) when scrolling up; the dash pattern
    // has period 1, so positions past 1 simply wrap
    const start = up ? top + 0.5 : top;
    const anims: Animation[] = [];
    for (const cw of [true, false]) {
      for (const [cls, len] of [['pp-tail', 0.07], ['pp-head', 0.012]] as const) {
        const rect = document.createElementNS(NS, 'rect');
        Object.entries({ x: 1, y: 1, width: rw, height: rh, rx: r, pathLength: 1 }).forEach(([k, v]) => rect.setAttribute(k, String(v)));
        rect.setAttribute('class', cls);
        rect.style.strokeDasharray = `${len} ${1 - len}`;
        svg.append(rect);
        // the dash covers [-offset, -offset + len]; its leading edge starts at `start` and travels half the border
        const from = cw ? len - start : -start, to = cw ? len - start - 0.5 : -start + 0.5;
        anims.push(rect.animate(
          [{ strokeDashoffset: from, opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.7 }, { strokeDashoffset: to, opacity: 0 }],
          { duration: 1900, easing: 'cubic-bezier(.45,0,.25,1)' },
        ));
      }
    }
    panel.append(svg);
    Promise.all(anims.map((a) => a.finished)).finally(() => svg.remove());
  };
  // every time a panel comes (back) into view, from either direction; re-armed once it has left the zone,
  // and never stacked on a run still in progress
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const panel = e.target as HTMLElement;
    if (e.isIntersecting && !panel.querySelector(':scope > .panel-pulse')) run(panel);
  }), { rootMargin: '0px 0px -35% 0px' }); // fires when the panel's top passes 65% of the viewport (panels can be taller than it)
  $$('.section:not(.hero) > .panel').forEach((p) => io.observe(p));
}

/* ---------------- work ---------------- */
/** Work section entrance: the preview opens with the stripe mask, title list and texts fade in. */
function workReveal() {
  const sec = $('.work')!;
  // stacked layouts: the details sit below a tall preview, so start as soon as the section is well into view
  onSettle(sec, compact() ? 0.7 : 0.18, 0.3, () => {
    const preview = $('.preview', sec)!;
    stripReveal(preview, { duration: 470, pitch: 40 * unit(), ease: EASE.out }).then(() => (preview.style.visibility = 'visible'));
    $$('.reveal', sec).forEach((el) => fade(el, 500, 'cubic-bezier(.45,0,.35,1)'));
  });
}

/* ---------------- marquee + stack title ---------------- */
function initMarquee(rm: boolean) {
  const sec = $('.stack')!;
  const [a, b] = $$('.row', sec);
  let drift = 0, drifting = false, last = 0, visible = true;
  const mod = (n: number, m: number) => ((n % m) + m) % m;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(sec);

  const frame = (now: number) => {
    if (drifting && last) drift += (now - last) * 0.05 * unit();
    last = now;
    if (visible || rm) {
      const u = unit();
      const d = rm ? 0 : -sec.getBoundingClientRect().top * 0.45 + drift;
      const w = a.scrollWidth / 6, w2 = b.scrollWidth / 6, o = -6 * u;
      a.style.transform = `translate3d(${mod(d, w) - w + o}px,0,0)`;
      b.style.transform = `translate3d(${o - mod(d, w2)}px,0,0)`;
    }
    if (!rm) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  if (rm) { addEventListener('resize', () => requestAnimationFrame(frame)); return; }

  // stacked layouts: the header sits at the top of a short section, so wipe it in as soon as it scrolls into view
  onSettle(sec, compact() ? 0.75 : 0.15, 0.4, async () => {
    fade($('.tag', sec), 150);
    await wait(150);
    letterWipe($('.t1', sec), 18);
    await wait(30);
    await letterWipe($('.t2', sec), 40);
    await wait(400);
    drifting = true;
  });
}

/* ---------------- generic ---------------- */
function contactTitle() {
  const sec = $('.contact')!;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    letterWipe($('.k1', sec), 24);
    await wait(120);
    letterWipe($('.k2', sec), 45);
  }, { threshold: 0.35 });
  io.observe(sec);
}

function initScrollIns() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.io').forEach((el) => io.observe(el));
}
