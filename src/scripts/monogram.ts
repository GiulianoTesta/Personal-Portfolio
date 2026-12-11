// Hero 3D monogram "GT": extruded graphite letters split by stencil cuts, with ember keys glowing in the seams.
// Intro ("exploded assembly"): construction lines trace the silhouette, every piece emerges split into
// front plate / sidewalls / back plate, floats apart, then assembles with a small mechanical impact.
// The whole sequence runs on one clock inside the render loop; the page hooks into it with when(ms).
// Loaded lazily; resolves null when WebGL is unavailable so the text fallback stays.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, ExtrudeGeometry, BoxGeometry, BufferGeometry, BufferAttribute,
  EdgesGeometry, LineSegments, LineBasicMaterial, Mesh, Vector3, Material,
  MeshStandardMaterial, AmbientLight, DirectionalLight, PointLight, SRGBColorSpace,
} from 'three';

const R = 0.5, r = 0.3, g = 0.035; // G outer/inner radius, half stencil gap

function gPieces(): Shape[] {
  const left = new Shape();
  const ao = Math.acos(-g / R), ai = Math.acos(-g / r);
  left.absarc(0, 0, R, ao, Math.PI * 2 - ao, false);
  left.lineTo(-g, -Math.sqrt(r * r - g * g));
  left.absarc(0, 0, r, Math.PI * 2 - ai, ai, true);
  left.closePath();

  const open = (36 * Math.PI) / 180;
  const top = new Shape();
  const bo = Math.acos(g / R), bi = Math.acos(g / r);
  top.absarc(0, 0, R, open, bo, false);
  top.lineTo(g, Math.sqrt(r * r - g * g));
  top.absarc(0, 0, r, bi, open, true);
  top.closePath();

  const barTop = 0.09, barBot = -0.09, barX = 0.1;
  const bottom = new Shape();
  bottom.moveTo(g, -Math.sqrt(R * R - g * g));
  bottom.absarc(0, 0, R, -bo, Math.asin(barTop / R), false);
  bottom.lineTo(barX, barTop);
  bottom.lineTo(barX, barBot);
  bottom.lineTo(Math.sqrt(r * r - barBot * barBot), barBot);
  bottom.absarc(0, 0, r, Math.asin(barBot / r), -bi, true);
  bottom.closePath();
  return [left, top, bottom];
}

function rect(x0: number, y0: number, x1: number, y1: number) {
  const s = new Shape();
  s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath();
  return s;
}

/** Splits an extruded piece into its real layers: front lid, back lid and the sidewalls (bevels included). */
function splitExtrude(src: ExtrudeGeometry, midZ: number) {
  const geo = src.index ? src.toNonIndexed() : src;
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal');
  const buckets: Record<'front' | 'back' | 'sides', number[]> = { front: [], back: [], sides: [] };
  for (const grp of geo.groups) {
    for (let i = grp.start; i < grp.start + grp.count; i += 3) {
      const b = grp.materialIndex === 1 ? 'sides' : pos.getZ(i) > midZ ? 'front' : 'back';
      buckets[b].push(i);
    }
  }
  const build = (tris: number[]) => {
    const p = new Float32Array(tris.length * 9), n = new Float32Array(tris.length * 9);
    tris.forEach((start, k) => {
      for (let v = 0; v < 3; v++) {
        const o = (k * 3 + v) * 3;
        p[o] = pos.getX(start + v); p[o + 1] = pos.getY(start + v); p[o + 2] = pos.getZ(start + v);
        n[o] = nor.getX(start + v); n[o + 1] = nor.getY(start + v); n[o + 2] = nor.getZ(start + v);
      }
    });
    const out = new BufferGeometry();
    out.setAttribute('position', new BufferAttribute(p, 3));
    out.setAttribute('normal', new BufferAttribute(n, 3));
    return out;
  };
  return { front: build(buckets.front), back: build(buckets.back), sides: build(buckets.sides) };
}

export type Anchor = { id: string; x: number; y: number; cx: number; cy: number };
export type Monogram = {
  /** Start the assembly intro; resolves when the camera has settled into the hero composition. */
  intro: () => Promise<void>;
  /** Resolves when the intro clock reaches `ms` (immediately if there is no intro). */
  when: (ms: number) => Promise<void>;
  /** Fast-forward the rest of the intro (any user input). */
  skip: () => void;
  /** Screen anchors (host px) of the labelled parts, plus the monogram centre (cx, cy). */
  anchors: () => Anchor[];
  /** 1 = fully exploded, 0 = assembled. */
  amount: () => number;
  /** Scroll-out progress 0..1: the object tips back as the hero leaves. */
  setLeave: (p: number) => void;
};

type Part = {
  mesh: Mesh; id?: string; home: Vector3; off: Vector3; rot: [number, number, number];
  out: number; start: number; dur: number; ease: (t: number) => number; centre: Vector3;
};

// --- intro timeline (ms) ---
export const INTRO = { lines: 100, emerge: 800, apart: 2200, impact: 4080, activate: 4200, settle: 5600, end: 6000 };
// the clock runs slower than real time: the whole sequence lasts end / PACE ms (~7.5s)
const PACE = 0.8;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const bump = (t: number, at: number, len: number) => { const k = (t - at) / len; return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const outExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const inOutQuart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export async function mountMonogram(host: HTMLElement, opts: { still: boolean; exploded?: boolean }): Promise<Monogram | null> {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  // phones get a lighter framebuffer; the object is small there
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 1024 ? 1.5 : 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.prepend(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const depth = 0.28;
  const extrude = { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.012, bevelSegments: 4, curveSegments: 48 };
  // warm charcoal faces, dark bronze sidewalls: two materials, so the volume reads without extra glow
  const front = new MeshStandardMaterial({ color: 0x37312d, metalness: 0.22, roughness: 0.4 });
  const side = new MeshStandardMaterial({ color: 0x2a1a12, metalness: 0.68, roughness: 0.36 });
  const ember = new MeshStandardMaterial({ color: 0xff6b35, emissive: 0xff6b35, emissiveIntensity: 1.1, roughness: 0.55, metalness: 0.15 });
  const lineMat = new LineBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0, depthWrite: false });
  const solids: Material[] = [front, side, ember];

  const parts: Part[] = [];
  const add = (parent: Group, mesh: Mesh, p: Omit<Part, 'mesh' | 'home' | 'centre' | 'off'> & { off: [number, number, number] }) => {
    mesh.geometry.computeBoundingBox();
    parent.add(mesh);
    parts.push({ ...p, mesh, home: mesh.position.clone(), off: new Vector3(...p.off), centre: mesh.geometry.boundingBox!.getCenter(new Vector3()) });
  };

  const lines: LineSegments[] = [];
  /** One body piece → construction outline + three layers that travel separately and land in order: walls, back, front. */
  const piece = (parent: Group, shape: Shape, id: string, off: [number, number, number], rot: [number, number, number], start: number, out: number, heavy: boolean) => {
    const full = new ExtrudeGeometry(shape, extrude);
    const outline = new LineSegments(new EdgesGeometry(full, 28), lineMat);
    parent.add(outline);
    lines.push(outline);
    const { front: f, back: b, sides: s } = splitExtrude(full, depth / 2);
    full.dispose();
    const wallDur = heavy ? 1000 : 880;
    add(parent, new Mesh(s, side), { id, off, rot, out, start, dur: wallDur, ease: inOutQuart });
    add(parent, new Mesh(b, front), { off: [off[0] * 1.05, off[1] * 1.05, off[2] - 0.34], rot: [rot[0] * 1.2, rot[1] * 1.2, rot[2]], out: out + 40, start: start + 90, dur: wallDur - 120, ease: inOutCubic });
    add(parent, new Mesh(f, front), { off: [off[0] * 1.12, off[1] * 1.12, off[2] + 0.42], rot: [rot[0] * 0.8, rot[1] * 1.3, rot[2] * 1.4], out: out + 80, start: start + 260, dur: wallDur - 160, ease: outExpo });
  };

  const mono = new Group();
  const G = new Group();
  const [gl, gt, gb] = gPieces();
  // G assembles first (the heavy arc leads), then the T, then the keys seat in the seams
  piece(G, gl, 'arc', [-0.62, 0.08, 0.42], [0.1, -0.35, 0.18], 2200, 0, true);
  piece(G, gt, 'hook', [0.22, 0.48, -0.38], [-0.3, 0.25, -0.22], 2320, 60, false);
  piece(G, gb, 'spur', [0.36, -0.58, 0.34], [0.32, 0.2, 0.14], 2440, 110, false);
  G.position.x = -0.56;

  const T = new Group();
  const cut = 0.07;
  piece(T, rect(-0.42, 0.3, 0.42, 0.5), 'cap', [0.18, 0.55, -0.32], [0.38, -0.2, 0.1], 2820, 30, true);
  piece(T, rect(-0.1, -0.5, 0.1, 0.3 - cut), 'stem', [0.34, -0.5, 0.46], [-0.25, 0.3, -0.12], 2960, 90, false);
  T.position.x = 0.58;

  const key = (w: number, h: number, x: number, y: number, parent: Group, id: string | undefined, off: [number, number, number], start: number) => {
    const m = new Mesh(new BoxGeometry(w, h, depth * 0.55), ember);
    m.position.set(x, y, depth / 2);
    add(parent, m, { id, off, rot: [0, 0, 0.6], out: 140, start, dur: 420, ease: outExpo });
  };
  key(g * 2, R - r, 0, (R + r) / 2, G, undefined, [0.05, 0.3, 1.25], 3560);
  key(g * 2, R - r, 0, -(R + r) / 2, G, undefined, [0.05, -0.3, 1.25], 3620);
  key(0.2, cut, 0, 0.3 - cut / 2, T, 'keys', [0.5, 0.05, 1.25], 3660);

  mono.add(G, T);
  mono.position.z = -depth / 2;
  const pivot = new Group();
  pivot.add(mono);
  scene.add(pivot);

  scene.add(new AmbientLight(0xfff3ea, 0.32));
  const keyLight = new DirectionalLight(0xfff1e6, 2.2);
  keyLight.position.set(-2, 3, 4);
  scene.add(keyLight);
  const rim = new PointLight(0xff6b35, 5.5, 8, 1.6);
  rim.position.set(1.8, -1.2, 1.4);
  scene.add(rim);
  const back = new DirectionalLight(0xa64b2a, 1.4);
  back.position.set(2, 1, -3);
  scene.add(back);
  // low grazing ember light: catches the bronze sidewalls and bevels, barely touches the faces
  const graze = new DirectionalLight(0xff7a45, 1.1);
  graze.position.set(4, -0.6, 0.5);
  scene.add(graze);
  // travelling highlight: a quick pass along the bevels on impact, a broader sweep on activation
  const sweep = new PointLight(0xffc29e, 0, 2.6, 1.4);
  sweep.position.set(-2, 0.45, 0.75);
  scene.add(sweep);

  // the canvas covers the whole hero panel (pieces can fly past the frame during the intro);
  // the settled composition is framed on the fallback box, which keeps the CSS layout of the monogram
  const frameEl = host.querySelector<HTMLElement>('.mono-fallback');
  const ZOOM = 1.12; // settled size relative to the original fit
  let baseZ = 5;
  const fr = { x: 0, y: 0, w: 1, h: 1, cw: 1, ch: 1 };
  /** Frame position for intro progress s (0 = centred in the panel, 1 = the settled hero frame). */
  const frameAt = (s: number) =>
    camera.setViewOffset(fr.w, fr.h, -fr.x, -lerp((fr.ch - fr.h) / 2, fr.y, s), fr.cw, fr.ch); // also updates the projection matrix
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    Object.assign(fr, {
      x: frameEl?.offsetLeft ?? 0, y: frameEl?.offsetTop ?? 0,
      w: frameEl?.offsetWidth || w, h: frameEl?.offsetHeight || h, cw: w, ch: h,
    });
    renderer.setSize(w, h, false);
    camera.aspect = fr.w / fr.h;
    const vis = 2 * Math.tan((camera.fov * Math.PI) / 360);
    baseZ = Math.max(1.05 / (0.66 * vis), 2.25 / (0.8 * vis * camera.aspect)) / ZOOM;
    frameAt(1);
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(host);

  // --- intro clock ---
  const playIntro = !!opts.exploded && !opts.still;
  let clock = playIntro ? 0 : INTRO.end, running = false, speed = 1, introDone: (() => void) | null = null;
  const waiting: { ms: number; res: () => void }[] = [];
  let fading = false;

  const partE = (p: Part, t: number) => {
    if (t < p.start) return 0.06 + 0.94 * outQuart(span(t, INTRO.emerge + p.out, INTRO.apart));
    return 1 - p.ease(span(t, p.start, p.start + p.dur));
  };
  let explodeAvg = 0;

  // scroll-out: the monogram comes apart again, in reverse assembly order (keys first, the G arc last),
  // and flies a little wider than in the intro; scrolling back reassembles it
  const lastStart = Math.max(...parts.map((p) => p.start)), firstStart = Math.min(...parts.map((p) => p.start));
  const leaveE = (p: Part) => {
    const k = 0.3 * (lastStart - p.start) / (lastStart - firstStart);
    return 1.35 * inOutCubic(span(leave, k, k + 0.55));
  };

  const pose = (t: number) => {
    let sum = 0;
    for (const p of parts) {
      const e = Math.max(partE(p, t), leaveE(p));
      sum += e;
      p.mesh.position.copy(p.home).addScaledVector(p.off, e);
      p.mesh.rotation.set(p.rot[0] * e, p.rot[1] * e, p.rot[2] * e);
    }
    explodeAvg = sum / parts.length;

    // pieces fade in over the silhouette, then become opaque again (no sorting cost afterwards)
    const op = outCubic(span(t, INTRO.emerge, INTRO.emerge + 450));
    const needFade = op < 1;
    if (needFade !== fading) { fading = needFade; for (const m of solids) { m.transparent = needFade; m.needsUpdate = true; } }
    for (const m of solids) m.opacity = op;
    for (const p of parts) p.mesh.visible = op > 0;

    // construction lines: drawn in phase 01, gone once the pieces fill them
    lineMat.opacity = 0.34 * outCubic(span(t, INTRO.lines, 900)) * (1 - span(t, 3500, 4150));
    for (const l of lines) l.visible = lineMat.opacity > 0.002;

    // camera: close three-quarter view from above, pulls back while apart and as the pieces assemble,
    // settles exactly on the frontal hero framing
    const s1 = outCubic(span(t, 0, INTRO.apart)), s2 = inOutCubic(span(t, INTRO.apart, INTRO.settle));
    const az = lerp(lerp(-0.62, -0.42, s1), 0, s2);
    const el = lerp(lerp(0.3, 0.24, s1), 0, s2);
    const d = baseZ * lerp(lerp(0.8, 1.14, s1), 1, s2);
    camera.position.set(d * Math.sin(az) * Math.cos(el), d * Math.sin(el), d * Math.cos(az) * Math.cos(el));
    camera.lookAt(0, 0, 0);
    // starts centred in the panel, drops into the hero frame (under the headline) as it assembles
    frameAt(s2);

    // impact: tiny compression, restrained ember pulse, a fast pass of light along the bevels
    pivot.scale.setScalar(1 - 0.011 * bump(t, INTRO.impact - 20, 170));
    const on = outCubic(span(t, INTRO.activate, INTRO.activate + 520));
    ember.emissiveIntensity = lerp(0.12, 1.1, on) + 1.3 * bump(t, INTRO.impact, 280) + 0.35 * bump(t, INTRO.activate + 260, 600);
    const pass1 = span(t, INTRO.impact - 10, INTRO.impact + 330), pass2 = span(t, INTRO.activate + 250, INTRO.activate + 1050);
    if (pass1 > 0 && pass1 < 1) { sweep.position.x = lerp(-1.5, 1.5, outCubic(pass1)); sweep.intensity = 5 * Math.sin(Math.PI * pass1); }
    else if (pass2 > 0 && pass2 < 1) { sweep.position.x = lerp(-1.9, 1.9, inOutCubic(pass2)); sweep.intensity = 3 * Math.sin(Math.PI * pass2); }
    else sweep.intensity = 0;
  };

  const v = new Vector3();
  // leave = smoothed copy of leaveTarget (set from scroll): touch scrolling reports position in uneven steps,
  // following it with a little lag keeps the take-apart fluid instead of stepping with the finger
  let leave = 0, leaveTarget = 0;
  const controller: Monogram = {
    intro: () => {
      if (!playIntro || clock >= INTRO.end) return Promise.resolve();
      running = true;
      return new Promise<void>((res) => (introDone = res));
    },
    when: (ms) => (clock >= ms ? Promise.resolve() : new Promise<void>((res) => waiting.push({ ms, res }))),
    skip: () => { speed = 4; },
    anchors: () => {
      const w = host.clientWidth, h = host.clientHeight;
      // matrices are otherwise only refreshed by render(); anchors can be read before the first frame
      camera.updateMatrixWorld();
      pivot.updateMatrixWorld(true);
      const toScreen = (p: Vector3) => { p.project(camera); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
      const [cx, cy] = toScreen(pivot.getWorldPosition(new Vector3()));
      return parts.filter((p) => p.id).map((p) => {
        const [x, y] = toScreen(p.mesh.localToWorld(v.copy(p.centre)));
        return { id: p.id!, x, y, cx, cy };
      });
    },
    amount: () => explodeAvg,
    setLeave: (p) => { leaveTarget = p; },
  };

  const dispose = () => {
    ro.disconnect();
    scene.traverse((o) => { if (o instanceof Mesh || o instanceof LineSegments) o.geometry.dispose(); });
    [...solids, lineMat].forEach((m) => m.dispose());
    renderer.dispose();
  };
  addEventListener('pagehide', (e) => { if (!e.persisted) dispose(); }, { once: true });

  pose(clock); // place camera and parts before anyone reads anchors()
  if (opts.still) {
    pivot.rotation.set(0.08, -0.22, 0);
    renderer.render(scene, camera);
    return controller;
  }

  let px = 0, py = 0, rx = 0, ry = 0, visible = true, last = 0;
  addEventListener('pointermove', (e) => {
    px = (e.clientX / innerWidth) * 2 - 1;
    py = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  const t0 = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(64, now - (last || now));
    last = now;
    if (!visible) return;
    if (running) {
      clock = Math.min(INTRO.end, clock + dt * speed * PACE);
      for (let i = waiting.length - 1; i >= 0; i--) if (clock >= waiting[i].ms) { waiting[i].res(); waiting.splice(i, 1); }
      if (clock >= INTRO.end) { running = false; introDone?.(); introDone = null; }
    }
    const t = (now - t0) / 1000;
    // frame-rate independent, overdamped follow; the cursor only takes over once the camera has settled
    const k = 1 - Math.pow(0.95, dt / 16.67);
    const w = span(clock, INTRO.settle - 600, INTRO.end);
    ry += ((px * 0.22 + Math.sin(t * 0.45) * 0.1) * w - ry) * k;
    rx += ((py * 0.1 + Math.cos(t * 0.35) * 0.04) * w - rx) * k;
    leave += (leaveTarget - leave) * (1 - Math.pow(0.82, dt / 16.67));
    if (Math.abs(leaveTarget - leave) < 1e-4) leave = leaveTarget;
    pose(clock);
    pivot.rotation.set(rx - 0.15 * leave, ry, 0);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
  return controller;
}
