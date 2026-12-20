// Procedural banner art: layered silhouettes drawn in SVG. No image files.

interface Palette { top: string; low: string; far: string; mid: string; near: string }
const PAL: Record<string, Palette> = {
  dusk: { top: '#17182b', low: '#6b4238', far: '#2c2434', mid: '#1b1720', near: '#0e0c10' },
  forest: { top: '#0e1b1a', low: '#33483c', far: '#17302a', mid: '#0f211c', near: '#07100d' },
  marsh: { top: '#172126', low: '#56645f', far: '#2b3b3a', mid: '#1a2626', near: '#0c1313' },
  stone: { top: '#1c1e27', low: '#5b5557', far: '#34343c', mid: '#222229', near: '#111217' },
  deep: { top: '#08080b', low: '#241b14', far: '#1b1511', mid: '#120f0c', near: '#070605' },
  summit: { top: '#0c1022', low: '#40364f', far: '#272338', mid: '#191727', near: '#0c0b15' },
  river: { top: '#161c2b', low: '#5e4b46', far: '#2a2a38', mid: '#1a1b24', near: '#0d0e13' },
};
const GLOW = '#f0a64e';

const W = 400, H = 160;
let uid = 0;

/** Deterministic wobble so the same place always looks the same. */
const wob = (i: number, seed: number) => Math.sin(i * 12.9898 + seed * 78.233) * 0.5 + Math.sin(i * 4.1 + seed) * 0.5;

function ridge(base: number, amp: number, seed: number, step = 20): string {
  let d = `M0,${H} L0,${base}`;
  for (let x = 0; x <= W; x += step) d += ` L${x},${(base + wob(x / step, seed) * amp).toFixed(1)}`;
  return `${d} L${W},${H} Z`;
}
function trees(n: number, baseY: number, hMin: number, hMax: number, seed: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (W / n) + wob(i, seed) * 8;
    const h = hMin + (wob(i, seed + 3) * 0.5 + 0.5) * (hMax - hMin);
    const w = h * 0.34;
    d += `M${x - w},${baseY} L${x},${baseY - h} L${x + w},${baseY} Z `;
  }
  return d;
}
const win = (x: number, y: number, w = 3, h = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${GLOW}" opacity=".85"/>`;
const halo = (x: number, y: number, r: number, o = 0.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${GLOW}" opacity="${o}" filter="url(#blur)"/>`;
const water = (y: number, c: string) =>
  `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${c}" opacity=".85"/>` +
  [0, 1, 2, 3, 4, 5].map(i => `<line x1="${30 + i * 64 + wob(i, y) * 20}" y1="${y + 6 + i % 3 * 9}" x2="${70 + i * 64 + wob(i, y) * 20}" y2="${y + 6 + i % 3 * 9}" stroke="#aebfc4" stroke-opacity=".16"/>`).join('');

type Feature = (p: Palette) => string;

const FEATURES: Record<string, { pal: string; draw: Feature; moon?: boolean }> = {
  road: {
    pal: 'dusk', moon: true,
    draw: p => `<path d="${ridge(96, 10, 1)}" fill="${p.far}"/><path d="${ridge(118, 6, 2)}" fill="${p.mid}"/>
      <path d="M150,160 L196,112 L204,112 L250,160 Z" fill="#2b242a"/>
      <path d="M96,112 l0,-22 l14,-7 l14,7 l0,22 Z M260,114 l0,-16 l20,0 l0,16 Z" fill="${p.near}"/>${win(104, 96)}${halo(200, 108, 16, 0.18)}`,
  },
  ford: {
    pal: 'dusk', moon: true,
    draw: p => {
      let s = `<path d="${ridge(92, 10, 4)}" fill="${p.far}"/>`;
      for (let i = 0; i < 9; i++) {
        const x = 18 + i * 42, h = 22 + (wob(i, 5) * 0.5 + 0.5) * 22, w = 30;
        s += `<path d="M${x},128 L${x},${128 - h} L${x + w / 2},${128 - h - 13} L${x + w},${128 - h} L${x + w},128 Z" fill="${p.mid}"/>`;
        if (i % 2 === 0) s += win(x + 7, 128 - h + 7) + win(x + 18, 128 - h + 7);
      }
      return `${s}<path d="${ridge(128, 2, 6)}" fill="${p.near}"/>${halo(120, 110, 18, 0.2)}${halo(290, 108, 18, 0.2)}`;
    },
  },
  mill: {
    pal: 'dusk',
    draw: p => `<path d="${ridge(98, 9, 7)}" fill="${p.far}"/><path d="${ridge(126, 4, 8)}" fill="${p.near}"/>
      <path d="M150,126 L150,70 L182,48 L214,70 L214,126 Z" fill="${p.mid}"/>${win(166, 80)}
      <g stroke="${p.mid}" stroke-width="4" fill="none"><circle cx="238" cy="100" r="30"/>
      ${[0, 1, 2, 3].map(i => `<line x1="${238 - 30 * Math.cos(i * 0.785)}" y1="${100 - 30 * Math.sin(i * 0.785)}" x2="${238 + 30 * Math.cos(i * 0.785)}" y2="${100 + 30 * Math.sin(i * 0.785)}"/>`).join('')}</g>`,
  },
  shrine: {
    pal: 'dusk', moon: true,
    draw: p => `<path d="${ridge(100, 8, 9)}" fill="${p.far}"/><path d="${ridge(128, 3, 10)}" fill="${p.near}"/>
      <path d="M0,160 L170,126 L230,126 L400,160 Z" fill="#241e22"/>
      <path d="M190,128 L190,78 L182,78 L200,58 L218,78 L210,78 L210,128 Z" fill="${p.mid}"/>
      ${halo(200, 86, 22, 0.35)}<rect x="196" y="82" width="8" height="9" fill="${GLOW}"/>
      <path d="M92,128 l0,-34 l-14,0 l0,-6 l32,0 l0,6 l-14,0 l0,34 Z" fill="${p.near}"/>`,
  },
  thornwood: {
    pal: 'forest',
    draw: p => `<path d="${trees(26, 112, 40, 78, 11)}" fill="${p.far}"/><path d="${trees(18, 128, 54, 104, 12)}" fill="${p.mid}"/>
      <path d="${trees(9, 160, 80, 150, 13)}" fill="${p.near}"/>`,
  },
  oak: {
    pal: 'forest', moon: true,
    draw: p => `<path d="${trees(22, 118, 30, 58, 14)}" fill="${p.far}"/><path d="${ridge(130, 3, 15)}" fill="${p.near}"/>
      <path d="M176,132 C180,96 170,84 150,60 L170,66 L178,40 L192,70 L200,34 L210,70 L226,44 L228,68 L252,58 C230,86 222,98 226,132 Z" fill="${p.mid}"/>
      <g fill="${p.mid}" opacity=".9"><circle cx="150" cy="52" r="24"/><circle cx="200" cy="30" r="28"/><circle cx="250" cy="50" r="24"/><circle cx="176" cy="36" r="20"/><circle cx="228" cy="34" r="20"/></g>
      ${halo(201, 116, 14, 0.4)}<path d="M195,132 L195,112 Q201,104 207,112 L207,132 Z" fill="${GLOW}" opacity=".9"/>`,
  },
  quarry: {
    pal: 'stone',
    draw: p => `<path d="M0,160 L0,60 L60,60 L60,78 L130,78 L130,96 L190,96 L190,116 L400,116 L400,160 Z" fill="${p.far}"/>
      <path d="M400,160 L400,44 L340,44 L340,70 L290,70 L290,98 L250,98 L250,160 Z" fill="${p.mid}"/>
      <path d="M150,128 L150,108 L165,98 L180,108 L180,128 Z" fill="${p.near}"/>${win(160, 114)}<path d="${ridge(130, 3, 16)}" fill="${p.near}"/>`,
  },
  reedwater: {
    pal: 'marsh', moon: true,
    draw: p => {
      let s = `<path d="${ridge(96, 6, 17)}" fill="${p.far}"/>${water(118, '#1b2a2c')}`;
      for (let i = 0; i < 5; i++) {
        const x = 40 + i * 72, y = 84 + wob(i, 18) * 8;
        s += `<path d="M${x},${y + 22} L${x},${y} L${x + 18},${y - 12} L${x + 36},${y} L${x + 36},${y + 22} Z" fill="${p.mid}"/>
          <g stroke="${p.mid}" stroke-width="2.5"><line x1="${x + 4}" y1="${y + 22}" x2="${x + 2}" y2="140"/><line x1="${x + 32}" y1="${y + 22}" x2="${x + 34}" y2="140"/></g>${win(x + 15, y + 6)}`;
      }
      return s + reeds(p.near);
    },
  },
  chapel: {
    pal: 'marsh',
    draw: p => `<path d="${ridge(98, 6, 19)}" fill="${p.far}"/>
      <g transform="rotate(7 220 120)"><path d="M204,130 L204,56 L220,22 L236,56 L236,130 Z" fill="${p.mid}"/><rect x="216" y="62" width="8" height="12" fill="${p.near}"/></g>
      <path d="M120,130 L120,104 L160,84 L204,104 L204,130 Z" fill="${p.mid}"/>${water(112, '#1c2b2d')}${reeds(p.near)}`,
  },
  sink: {
    pal: 'marsh',
    draw: p => `<path d="${ridge(100, 5, 20)}" fill="${p.far}"/>${water(116, '#152224')}
      <g fill="${p.mid}"><path d="M90,128 L96,70 L114,66 L118,128 Z" transform="rotate(-9 104 128)"/><path d="M190,130 L194,54 L216,50 L222,130 Z" transform="rotate(6 206 130)"/>
      <path d="M290,128 L296,80 L312,78 L318,128 Z" transform="rotate(14 304 128)"/><path d="M146,126 L150,96 L162,95 L164,126 Z" transform="rotate(-4 155 126)"/></g>${reeds(p.near)}`,
  },
  keep: {
    pal: 'stone',
    draw: p => `<path d="M230,160 L300,30 L330,10 L352,34 L400,90 L400,160 Z" fill="${p.far}"/>
      <path d="M40,130 L40,74 ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `l12,0 l0,${i % 2 ? 8 : -8}`).join(' ')} L172,130 Z" fill="${p.mid}"/>
      <path d="M30,130 L30,48 l8,0 l0,-8 l8,0 l0,8 l8,0 l0,-8 l8,0 l0,8 l8,0 L70,130 Z M150,130 L150,40 l8,0 l0,-8 l8,0 l0,8 l8,0 l0,-8 l8,0 l0,8 l8,0 L190,130 Z" fill="${p.mid}"/>
      <path d="M98,130 L98,104 Q110,90 122,104 L122,130 Z" fill="${p.near}"/>${win(46, 66)}${win(166, 60)}<path d="${ridge(130, 3, 21)}" fill="${p.near}"/>`,
  },
  downs: {
    pal: 'stone', moon: true,
    draw: p => `<g fill="${p.far}"><ellipse cx="80" cy="124" rx="70" ry="30"/><ellipse cx="330" cy="126" rx="80" ry="28"/></g>
      <ellipse cx="200" cy="130" rx="120" ry="62" fill="${p.mid}"/><path d="M164,66 L240,62 L244,74 L160,78 Z" fill="${p.near}"/>
      <path d="${ridge(134, 3, 22)}" fill="${p.near}"/>`,
  },
  barrow: {
    pal: 'deep',
    draw: p => {
      let s = `<rect width="${W}" height="${H}" fill="${p.far}" opacity=".5"/>`;
      for (let i = 0; i < 6; i++) {
        const x = 30 + i * 66, sc = i < 3 ? i : 5 - i;
        s += `<rect x="${x}" y="${10 + sc * 8}" width="${16 - sc * 2}" height="${140 - sc * 16}" fill="${p.mid}"/>`;
      }
      s += `<path d="M184,132 L184,74 Q200,56 216,74 L216,132 Z" fill="#050404"/>${halo(120, 80, 20, 0.35)}${halo(280, 80, 20, 0.35)}
        <circle cx="120" cy="80" r="3" fill="${GLOW}"/><circle cx="280" cy="80" r="3" fill="${GLOW}"/><path d="M0,160 L0,134 L400,134 L400,160 Z" fill="${p.near}"/>`;
      return s;
    },
  },
  stair: {
    pal: 'summit',
    draw: p => `<path d="M60,160 L160,70 L220,40 L270,6 L310,30 L400,120 L400,160 Z" fill="${p.far}"/>
      <path d="M0,160 L100,112 L190,96 L260,130 L400,150 L400,160 Z" fill="${p.mid}"/>
      <polyline points="120,150 170,128 150,112 210,92 190,76 244,56 230,42 268,22" fill="none" stroke="#8d8798" stroke-opacity=".5" stroke-width="2.5"/>`,
  },
  beacon: {
    pal: 'summit', moon: true,
    draw: p => `<path d="${ridge(126, 8, 23)}" fill="${p.far}"/>
      <path d="M90,160 L150,110 L180,104 L220,104 L250,110 L310,160 Z" fill="${p.mid}"/>
      <path d="M160,104 Q200,132 240,104 L236,96 L164,96 Z" fill="${p.near}"/><path d="M194,104 L194,116 L206,116 L206,104 Z" fill="${p.near}"/>`,
  },
  ferry: {
    pal: 'river', moon: true,
    draw: p => `<path d="${ridge(92, 8, 24)}" fill="${p.far}"/>${water(108, '#1c2430')}
      <path d="M0,124 L150,120 L150,126 L0,132 Z" fill="${p.near}"/><g stroke="${p.near}" stroke-width="3"><line x1="40" y1="124" x2="40" y2="150"/><line x1="100" y1="122" x2="100" y2="150"/><line x1="146" y1="120" x2="146" y2="96"/></g>
      ${halo(146, 94, 14, 0.4)}<circle cx="146" cy="94" r="3" fill="${GLOW}"/>
      <path d="M176,128 Q214,140 262,126 L256,134 Q214,146 182,134 Z" fill="${p.mid}"/>`,
  },
  farm: {
    pal: 'dusk',
    draw: p => `<path d="${ridge(96, 8, 25)}" fill="${p.far}"/><path d="${ridge(124, 3, 26)}" fill="${p.mid}"/>
      <path d="M120,124 L120,96 L150,78 L180,96 L180,124 Z M200,124 L200,84 L236,62 L272,84 L272,124 Z" fill="${p.near}"/>${win(146, 102)}
      <g stroke="${p.near}" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line x1="${20 + i * 14}" y1="118" x2="${20 + i * 14}" y2="132"/>`).join('')}<line x1="14" y1="123" x2="124" y2="123"/></g>
      <g stroke="#3a2f2f" stroke-width="1.5">${[0, 1, 2, 3, 4].map(i => `<line x1="${200 - i * 40}" y1="160" x2="${290 + i * 10}" y2="128"/>`).join('')}</g>`,
  },
  kiln: {
    pal: 'forest',
    draw: p => `<path d="${trees(24, 112, 30, 64, 27)}" fill="${p.far}"/><path d="${ridge(132, 3, 28)}" fill="${p.near}"/>
      <g fill="${p.mid}">${[60, 130, 250, 320].map(x => `<path d="M${x},134 Q${x},96 ${x + 26},96 Q${x + 52},96 ${x + 52},134 Z"/>`).join('')}</g>
      <path d="M186,134 Q186,90 214,90 Q242,90 242,134 Z" fill="#2a1d14"/>${halo(214, 112, 26, 0.5)}
      <path d="M206,134 L210,98 L214,118 L219,94 L222,134 Z" fill="${GLOW}" opacity=".9"/>${[86, 156, 276].map(x => halo(x, 128, 8, 0.3)).join('')}`,
  },
  tower: {
    pal: 'stone', moon: true,
    draw: p => `<path d="${ridge(100, 10, 29)}" fill="${p.far}"/><path d="${ridge(130, 4, 30)}" fill="${p.near}"/>
      <path d="M176,132 L180,48 L190,56 L196,36 L206,52 L214,30 L222,58 L230,50 L234,132 Z" fill="${p.mid}"/>${win(202, 78)}
      <path d="M212,30 Q222,14 214,2" stroke="#8c8c96" stroke-opacity=".35" stroke-width="3" fill="none"/>`,
  },
  gallows: {
    pal: 'dusk', moon: true,
    draw: p => `<path d="${ridge(110, 6, 31)}" fill="${p.far}"/><ellipse cx="200" cy="150" rx="190" ry="46" fill="${p.mid}"/>
      <g stroke="${p.near}" stroke-width="4" fill="none"><line x1="130" y1="112" x2="130" y2="44"/><line x1="270" y1="112" x2="270" y2="44"/><line x1="124" y1="46" x2="276" y2="46"/></g>
      <g stroke="${p.near}" stroke-width="1.5">${[165, 200, 235].map(x => `<line x1="${x}" y1="46" x2="${x}" y2="64"/>`).join('')}</g>
      <g fill="${p.near}">${[165, 200, 235].map(x => `<ellipse cx="${x}" cy="76" rx="5" ry="13"/><circle cx="${x}" cy="62" r="4"/>`).join('')}</g>`,
  },
  toll: {
    pal: 'stone',
    draw: p => `<path d="${ridge(98, 8, 32)}" fill="${p.far}"/><path d="M0,160 L160,128 L240,128 L400,160 Z" fill="#221f22"/>
      <path d="M130,130 L130,60 L150,46 L170,60 L170,130 Z M230,130 L230,60 L250,46 L270,60 L270,130 Z M170,84 L230,84 L230,70 L170,70 Z" fill="${p.mid}"/>
      ${win(146, 74)}${win(246, 74)}<line x1="150" y1="112" x2="290" y2="104" stroke="${GLOW}" stroke-opacity=".7" stroke-width="3"/>`,
  },
};
function reeds(c: string): string {
  let s = `<g stroke="${c}" stroke-width="1.6">`;
  for (let i = 0; i < 30; i++) {
    const x = (i * 13.7 + wob(i, 40) * 9) % W, h = 14 + (wob(i, 41) * 0.5 + 0.5) * 22;
    s += `<line x1="${x}" y1="160" x2="${x + wob(i, 42) * 5}" y2="${160 - h}"/>`;
  }
  return `${s}</g>`;
}

// ---- Figures -------------------------------------------------------------------
// People, beasts and the dead, drawn as ink silhouettes in a 100 x 96 box (feet at y = 96, centred on x = 50).

const PALE = '#dfe6ea';
const body = (w = 13, hem = 18) => `<path d="M${50 - w},27 Q50,19 ${50 + w},27 L${50 + hem},96 L${50 - hem},96 Z"/>`;
const head = `<circle cx="50" cy="13" r="6.6"/>`;
const hood = `<path d="M39,20 Q37,1 50,1 Q63,1 61,20 Q56,27 50,27 Q44,27 39,20 Z"/>`;
const helm = `${head}<path d="M42,13 Q42,3 50,3 Q58,3 58,13 Z"/><path d="M50,3 L50,-2" stroke-width="2" fill="none"/>`;
const hat = (r = 14) => `${head}<path d="M${50 - r},11 Q50,5 ${50 + r},11 Q50,8 ${50 - r},11 Z"/><path d="M44,9 Q50,-3 56,9 Z"/>`;
const bun = `${head}<circle cx="50" cy="5" r="3.6"/>`;
const eyes = (c = GLOW, y = 13) => `<g fill="${c}" stroke="none"><circle cx="47.3" cy="${y}" r="1.05"/><circle cx="52.7" cy="${y}" r="1.05"/></g>`;
const ln = (x1: number, y1: number, x2: number, y2: number, w = 2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke-width="${w}" fill="none"/>`;
const glow = (x: number, y: number, r: number, c = GLOW, o = 0.55) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none" opacity="${o}" filter="url(#blur)"/>`;

const sword = ln(66, 50, 86, 16, 2.2) + ln(66.6, 41, 73.4, 45, 1.8);
const spear = ln(74, 96, 78, 2, 1.7) + `<path d="M78,-6 l-3,10 l6,0 Z"/>`;
const halberd = ln(76, 96, 78, 0, 2) + `<path d="M78,6 q13,2 11,16 q-6,-7 -11,-5 Z"/><path d="M78,-6 l-2,8 l4,0 Z"/>`;
const staff = ln(72, 96, 72, 4, 2);
const crossbow = ln(28, 47, 68, 42, 2.6) + `<path d="M33,35 Q24,46 36,58" stroke-width="1.8" fill="none"/>`;
const bow = `<path d="M26,18 Q10,48 26,78" stroke-width="1.8" fill="none"/>` + ln(26, 18, 26, 78, 0.5);
const shield = `<circle cx="35" cy="50" r="11"/>`;
const towerShield = `<path d="M20,30 L44,30 L44,72 Q32,82 20,72 Z"/>`;
const longAxe = ln(72, 96, 80, 2, 2) + `<path d="M80,2 q15,4 11,22 q-6,-9 -13,-9 Z"/>`;
const knife = ln(68, 54, 77, 43, 1.7);
const fork = ln(74, 96, 74, 6, 1.7) + `<path d="M68,4 L68,16 L80,16 L80,4 M74,4 L74,16" stroke-width="1.4" fill="none"/>`;
const shovel = ln(74, 96, 74, 18, 1.7) + `<path d="M70,4 h8 v10 q-4,6 -8,0 Z"/>`;
const pole = ln(78, 96, 70, -8, 1.7);

const WOLF = 'M20,62 L34,54 L46,46 L50,33 L58,46 L72,48 Q100,40 130,46 Q150,48 162,58 Q180,62 188,84 Q174,74 164,72 L166,92 L172,112 L160,112 L154,94 L146,80 Q120,84 96,80 L94,98 L98,112 L86,112 L82,96 L76,80 Q60,78 52,70 L40,72 L26,70 L36,66 Z';
const wolf = (x: number, y: number, s: number, eye = GLOW) =>
  `<g transform="translate(${x},${y}) scale(${s})"><path d="${WOLF}"/><circle cx="43" cy="53" r="1.9" fill="${eye}" stroke="none"/></g>`;
const WRETCH = `<circle cx="46" cy="24" r="6.2"/><path d="M36,36 Q46,27 58,34 L66,96 L34,96 Z"/>` +
  `<path d="M40,42 L20,52 M42,50 L21,64 M20,52 l-5,-2 M20,52 l-5,2 M21,64 l-5,-1 M21,64 l-4,4" stroke-width="1.8" fill="none"/>` +
  `<g fill="${PALE}" stroke="none"><circle cx="43.5" cy="24" r="1.1"/><circle cx="48.5" cy="24" r="1.1"/></g>`;
const at = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x},${y}) scale(${s})">${inner}</g>`;

const FIGURES: Record<string, string> = {
  // Beasts
  lone_wolf: wolf(-22, 24, 0.64),
  wolf_pack: wolf(-58, 44, 0.42) + wolf(14, 50, 0.4) + wolf(-26, 20, 0.66),
  stag: `<g fill="#e9e5d8" stroke="#e9e5d8"><path d="M16,34 L26,27 L30,20 L34,26 L40,30 L46,46 Q60,50 110,54 Q126,56 128,68 L126,84 L130,110 L123,110 L119,88 L112,80 Q86,84 64,80 L62,94 L64,110 L57,110 L53,92 L48,78 Q38,70 34,54 L30,42 L20,40 Z" transform="translate(-22,6) scale(.82)"/>
    <path d="M30,21 Q26,8 16,2 M27,12 L20,10 M24,7 L26,0 M32,21 Q36,8 46,2 M35,12 L42,10 M38,7 L36,0" stroke-width="1.6" fill="none" transform="translate(-22,6) scale(.82)"/></g>${glow(30, 60, 34, '#e9e5d8', 0.16)}`,
  // People
  deserter: at(-24, 22, 0.76, body(12, 15) + head + ln(72, 96, 78, 6, 1.8) + `<path d="M78,6 q10,2 6,14" stroke-width="2" fill="none"/>`) + at(34, 22, 0.76, body(12, 15) + head + shield) + at(4, 8, 0.92, body(13, 16) + helm + sword),
  hand_enforcer: body(14, 16) + helm + crossbow,
  deserter_captain: body(13, 17) + helm + crossbow + `<path d="M60,27 l8,-3 l1,7 Z"/>`,
  toll_keeper: body(17, 18) + helm + halberd + `<path d="M33,27 Q50,16 67,27 L64,36 Q50,30 36,36 Z"/>`,
  serjeant: body(14, 17) + helm + shield + sword,
  reed_champion: body(10, 13) + head + `<path d="M44,9 Q50,0 57,8 L60,20 L56,12 Z"/>` + spear,
  hand_knife: body(10, 14) + hood + knife + ln(32, 54, 23, 43, 1.7) + eyes('#b8e08a'),
  marrin: body(11, 15) + bun + `<path d="M42,23 L40,14 L47,20 Z M58,23 L60,14 L53,20 Z"/><rect x="26" y="46" width="12" height="15" rx="1"/>`,
  ioweth: `<path d="M43,12 Q39,32 36,48 L64,48 Q61,32 57,12 Z"/>` + head + body(15, 22) + ln(74, 96, 74, 10, 1.4) + `<path d="M74,10 l-4,-12 M74,12 l4,-12 M74,14 l0,-14" stroke-width="1" fill="none"/>`,
  nan: at(6, 12, 0.88, body(12, 18) + hood + staff + ln(72, 6, 80, 12, 1)) + `<circle cx="77" cy="26" r="2.6" fill="#a6e08e" stroke="none"/>${glow(77, 26, 12, '#a6e08e', 0.5)}`,
  osk: body(14, 16) + hat(15) + pole,
  kate: body(11, 14) + hood + bow,
  pell: body(12, 15) + head + shovel,
  soldier: body(13, 15) + head + `<path d="M43,10 Q50,2 57,10 Z"/>`,
  pilgrim: body(11, 16) + hat(13) + staff,
  marn: body(13, 18) + bun + fork,
  wenna: body(12, 18) + hood,
  innkeeper: body(14, 18) + bun + `<rect x="62" y="44" width="8" height="10" rx="1.5"/>`,
  maren: `<path d="M32,96 L37,58 Q40,42 50,42 Q60,42 63,58 L70,96 Z"/><circle cx="50" cy="37" r="6.2"/>` + ln(80, 96, 73, 40, 1.8) + `<circle cx="50" cy="74" r="3" fill="${GLOW}" stroke="none"/>${glow(50, 74, 16)}`,
  // The dead and the fog
  fog_wretch: WRETCH,
  night_wretches: at(-34, 26, 0.72, WRETCH) + at(40, 30, 0.68, WRETCH) + at(2, 6, 0.94, WRETCH),
  bog_wight: body(16, 21) + head + `<path d="M36,34 Q14,40 8,66 M64,34 Q88,38 94,62 M40,62 Q22,76 12,96 M60,60 Q80,74 90,96 M30,46 Q20,44 16,36" stroke-width="2.2" fill="none"/>` +
    `<path d="M43,22 Q50,27 57,22" stroke="#d9b95b" stroke-width="1.6" fill="none"/>` + eyes('#9ad3a0'),
  drowned_priest: body(12, 20) + head + `<path d="M44,9 L50,-7 L56,9 Z"/>` + ln(66, 48, 76, 66, 0.8) + `<circle cx="77" cy="69" r="3.4"/>${glow(77, 69, 11)}` + eyes('#a9d6e6'),
  barrow_guardian: body(15, 17) + helm + `<path d="M43,6 Q35,2 35,-6 M57,6 Q65,2 65,-6" stroke-width="2" fill="none"/>` + towerShield + longAxe + eyes('#a9d6e6'),
  pall_shade: `<path d="M50,0 Q64,4 62,22 Q80,40 72,96 Q62,82 55,96 Q48,80 41,96 Q34,80 27,96 Q20,44 38,22 Q36,4 50,0 Z" fill="#b6c0ca" stroke="none" opacity=".62"/>` + eyes('#ffffff', 14) + glow(50, 14, 10, '#ffffff', 0.25),
  ember_wisp: glow(50, 60, 34, GLOW, 0.5) + `<path d="M50,34 Q66,52 60,72 Q57,86 50,88 Q41,86 40,72 Q36,54 50,34 Z" fill="${GLOW}" stroke="none"/><path d="M50,52 Q57,62 54,74 Q52,82 50,82 Q46,80 46,72 Q44,62 50,52 Z" fill="#fff4dc" stroke="none"/>`,
  hanged_man: ln(51, -40, 51, 7, 1) + `<circle cx="52" cy="13" r="6.2"/><path d="M42,26 Q50,20 59,26 L57,60 L55,84 L51,84 L50,62 L49,84 L45,84 L43,60 Z"/>` + ln(42, 28, 39, 56, 2) + ln(59, 28, 62, 56, 2) + eyes(PALE, 14),
  river_wretch: `<path d="M8,96 Q12,58 34,50 Q44,28 60,44 Q86,46 92,96 Z"/>` + ln(30, 60, 18, 22, 2) + ln(56, 48, 64, 8, 2) + ln(74, 60, 94, 28, 2) + ln(44, 56, 40, 30, 1.6) +
    `<path d="M20,70 L80,70 M24,80 L84,80 M30,60 L26,92 M46,56 L44,94 M62,56 L64,94 M76,62 L82,94" stroke="#5d6a66" stroke-width=".7" fill="none"/>` +
    `<circle cx="52" cy="64" r="2.6" fill="#b8e08a" stroke="none"/>${glow(52, 64, 9, '#b8e08a', 0.5)}`,
};

/** Which figure, if any, an enemy or scene shows. */
export const hasFigure = (key: string) => key in FIGURES;
export const figureKeys = () => Object.keys(FIGURES);
export const placeKeys = () => Object.keys(FEATURES);

export interface ArtOpts { lost?: boolean; danger?: boolean; figure?: string }

export function sceneArt(key: string, opts: ArtOpts = {}): SVGSVGElement {
  const f = FEATURES[key] ?? FEATURES.road;
  const p = PAL[f.pal];
  const id = `a${++uid}`;
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('class', 'art');
  const fig = opts.figure ? FIGURES[opts.figure] : '';
  const fog = [0, 1, 2].map(i =>
    `<ellipse cx="${60 + i * 140 + wob(i, key.length) * 30}" cy="${118 + i * 9}" rx="${150 - i * 20}" ry="${9 + i * 2}" fill="#cfd8de" opacity="${opts.lost ? 0.5 : 0.1}" filter="url(#${id}b)"/>`).join('');
  el.innerHTML = `
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.top}"/><stop offset="1" stop-color="${p.low}"/></linearGradient>
      <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#13100e" stop-opacity="0"/><stop offset="1" stop-color="#13100e"/></linearGradient>
      <radialGradient id="${id}d" cx=".5" cy=".5" r=".75"><stop offset=".4" stop-color="#7a1d14" stop-opacity="0"/><stop offset="1" stop-color="#7a1d14" stop-opacity=".55"/></radialGradient>
      <filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <filter id="${id}r" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-1.1" dy="-0.6" stdDeviation="0.7" flood-color="${opts.danger ? '#ff9a6a' : '#cfd9e2'}" flood-opacity="${opts.danger ? 0.75 : 0.55}"/></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${id}s)"/>
    ${f.moon ? `<circle cx="322" cy="34" r="13" fill="#e9e2d0" opacity=".5"/><circle cx="322" cy="34" r="26" fill="#e9e2d0" opacity=".07"/>` : ''}
    ${f.draw(p).replace(/url\(#blur\)/g, `url(#${id}b)`)}
    ${fig ? `<g transform="translate(286,34)" filter="url(#${id}r)" fill="#0a0807" stroke="#0a0807" stroke-linejoin="round" stroke-linecap="round">${fig.replace(/url\(#blur\)/g, `url(#${id}g)`)}</g>` : ''}
    ${fog}
    ${opts.lost ? `<rect width="${W}" height="${H}" fill="#aab4bc" opacity=".42"/>` : ''}
    ${opts.danger ? `<rect width="${W}" height="${H}" fill="url(#${id}d)"/>` : ''}
    <rect width="${W}" height="${H}" fill="url(#${id}f)"/>`;
  return el;
}

/** Just a figure on a transparent ground, for layering over a painted background. */
export function figureOnly(figure: string, danger = false): SVGSVGElement {
  const id = `a${++uid}`;
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('class', 'art overlay-art');
  el.innerHTML = `<defs>
      <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <filter id="${id}r" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-1.1" dy="-0.6" stdDeviation="0.7" flood-color="${danger ? '#ff9a6a' : '#cfd9e2'}" flood-opacity=".6"/></filter>
    </defs>
    <g transform="translate(286,34)" filter="url(#${id}r)" fill="#0a0807" stroke="#0a0807" stroke-linejoin="round" stroke-linecap="round">${(FIGURES[figure] ?? '').replace(/url\(#blur\)/g, `url(#${id}g)`)}</g>`;
  return el;
}
