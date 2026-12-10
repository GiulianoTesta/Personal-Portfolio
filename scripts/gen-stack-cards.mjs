// Generates, per technology: a card image (public/stack/<id>.svg), a bare logo (public/stack/logo/<id>.svg)
// and its brand hue (src/data/stack-hues.json, null = neutral). Run: node scripts/gen-stack-cards.mjs
// Logos come from simple-icons in their brand colour; the few it lacks are drawn below.
import fs from 'node:fs';
import * as si from 'simple-icons';

// [id, label, simple-icons key | null, colour override]
export const STACK = [
  ['react', 'React', 'siReact'], ['astro', 'Astro', 'siAstro', '#F2EFEA'], ['vite', 'Vite', 'siVite'],
  ['javascript', 'JavaScript', 'siJavascript'], ['typescript', 'TypeScript', 'siTypescript'], ['html', 'HTML', 'siHtml5'], ['scss', 'CSS / SCSS', 'siSass'], ['tailwind', 'Tailwind CSS', 'siTailwindcss'],
  ['bootstrap', 'Bootstrap', 'siBootstrap'], ['node', 'Node.js', 'siNodedotjs'], ['express', 'Express', 'siExpress', '#F2EFEA'],
  ['java', 'Java', null, '#E76F00'], ['c', 'C', 'siC'], ['cpp', 'C++', 'siCplusplus'],
  ['postgresql', 'PostgreSQL', 'siPostgresql'], ['mysql', 'MySQL', 'siMysql'], ['figma', 'Figma', null, '#A259FF'],
  ['git', 'Git', 'siGit'], ['github', 'GitHub', 'siGithub', '#F2EFEA'], ['vscode', 'VS Code', null, '#007ACC'], ['claude', 'Claude Code', 'siClaude'],
];

// Hand-drawn marks: { w, h, inner } in their own coordinate space.
const CUSTOM = {
  // Figma mark in its five brand colours
  figma: { w: 38, h: 57, inner: '<path fill="#1ABCFE" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z"/><path fill="#0ACF83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z"/><path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z"/><path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z"/><path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z"/>' },
  // VS Code mark
  vscode: { w: 24, h: 24, inner: '<path fill="#007ACC" d="M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.942-2.377A1.5 1.5 0 0 0 24 20.06V3.939a1.5 1.5 0 0 0-.85-1.352zm-5.146 14.861L10.826 12l7.178-5.448v10.896z"/>' },
  // Java coffee cup: orange steam, blue cup, saucer and handle (simplified redraw)
  java: { w: 17.4, h: 20.4, inner: '<g transform="translate(-3.3 -0.9)"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#E76F00" stroke-width="1.6" d="M11.6 1.6c2 1.7-2.2 3-.4 5.1 1.1 1.3-.5 2.4-.5 2.4"/><path stroke="#E76F00" stroke-width="1.3" d="M14.7 3.9c1 1.1-1 1.9-.1 3.1"/><path stroke="#5382A1" stroke-width="1.4" d="M17.2 12.4c2-.5 3.1.4 2.8 1.6-.3 1.2-1.8 1.9-3.6 2.1"/><path stroke="#5382A1" stroke-width="1.5" d="M4 19.6c2.8 1.3 13.2 1.3 16 0"/></g><path fill="#5382A1" d="M5.8 11.2h11.6v.7c0 3.6-2.6 6-5.8 6s-5.8-2.4-5.8-6z"/></g>' },
};

const hueOf = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.12) return null; // greys / bone: no hue
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
};

const hues = {};
fs.mkdirSync('public/stack/logo', { recursive: true });
fs.mkdirSync('src/data', { recursive: true });

for (const [id, , key, override] of STACK) {
  const icon = key ? si[key] : null;
  const hex = override || `#${icon.hex}`;
  // very dark brand colours would vanish on graphite: fall back to bone
  const lum = parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114;
  const fill = lum < 70 ? '#F2EFEA' : hex;

  // mark as { w, h, inner }, then fitted into a 144px box at (128,178) on the 400×500 card
  const mark = CUSTOM[id] || { w: 24, h: 24, inner: `<path fill="${fill}" d="${icon.path}"/>` };
  const k = 144 / Math.max(mark.w, mark.h);
  const tx = 128 + (144 - mark.w * k) / 2, ty = 178 + (144 - mark.h * k) / 2;

  const card = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500">
<defs><radialGradient id="g" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#2E2A27"/><stop offset="1" stop-color="#191919"/></radialGradient></defs>
<rect width="400" height="500" fill="url(#g)"/>
<rect x="0.5" y="0.5" width="399" height="499" fill="none" stroke="#2E2B29"/>
<circle cx="200" cy="250" r="112" fill="none" stroke="#2E2B29" stroke-width="1.5"/>
<g transform="translate(${tx} ${ty}) scale(${k})">${mark.inner}</g>
<rect x="352" y="452" width="20" height="20" rx="10" fill="#FF6B35"/>
</svg>`;
  fs.writeFileSync(`public/stack/${id}.svg`, card);

  const m = Math.max(mark.w, mark.h);
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-(m - mark.w) / 2} ${-(m - mark.h) / 2} ${m} ${m}">${mark.inner}</svg>`;
  fs.writeFileSync(`public/stack/logo/${id}.svg`, logo);

  hues[id] = hueOf(hex);
}

fs.writeFileSync('src/data/stack-hues.json', JSON.stringify(hues, null, 2) + '\n');
console.log(`${STACK.length} cards written`);
