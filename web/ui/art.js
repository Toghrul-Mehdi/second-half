// All artwork is drawn in code: icons, portraits, the home scene, sweets and charts. Nothing to download.
import { seeded, hash } from '../game/core/rng.js';

const P = {
  home: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10', bet: 'M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v12', life: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4 21c0-5 3.5-8 8-8s8 3 8 8',
  phone: 'M7 2h10v20H7zM11 19h2', bank: 'M3 9 12 4l9 5M4 9h16M6 9v8M10 9v8M14 9v8M18 9v8M3 20h18', car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2M7 14h1M16 14h1',
  store: 'M4 9l1-5h14l1 5M4 9v11h16V9M4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M9 20v-6h6v6', food: 'M7 3v7M5 3v4a2 2 0 0 0 4 0V3M7 10v11M16 3c-2 2-2 7 0 9v9', shirt: 'M8 3 3 7l2 4 2-1v11h10V10l2 1 2-4-5-4a4 4 0 0 1-8 0z',
  cup: 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 5h-2M8 5V3M12 5V3', cart: 'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01', gym: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12', bed: 'M3 6v13M3 15h18v4M21 15v-3a3 3 0 0 0-3-3H9v6M6 11h.01',
  crane: 'M6 21V3l14 4H6M17 7v5M15 12h4v3h-4zM3 21h8', factory: 'M3 21V10l6 4v-4l6 4V4h5v17zM8 18h.01M12 18h.01M16 18h.01', chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', truck: 'M2 6h12v11H2zM14 10h5l3 4v3h-8M6 17v2M18 17v2',
  tower: 'M7 21V5l5-3 5 3v16M3 21h18M10 8h.01M14 8h.01M10 12h.01M14 12h.01M10 16h4v5', bike: 'M6 17m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M18 17m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 17l4-8h6l2 8M10 9l4 8M9 6h3', pad: 'M7 8h10a5 5 0 0 1 4 8l-1 1-3-3H7l-3 3-1-1a5 5 0 0 1 4-8M8 10v3M6.5 11.5h3M16 11h.01',
  tv: 'M3 6h18v11H3zM8 21h8', music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0', sofa: 'M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v7H3zM5 18v2M19 18v2', camera: 'M3 7h4l2-3h6l2 3h4v12H3zM12 13m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  laptop: 'M5 5h14v11H5zM2 19h20', clock: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 8v4l3 2', ring: 'M12 15m-6 0a6 6 0 1 0 12 0 6 6 0 1 0-12 0M9 4h6l2 3-5 3-5-3z', art: 'M3 4h18v14H3zM6 15l4-5 3 3 2-2 3 4M8 21l2-3M16 21l-2-3',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2 20c0-4 3-6 7-6s7 2 7 6M16 4a3.5 3.5 0 0 1 0 7M18 14c2.500.7 4 2.700 4 6', heart: 'M12 20C5 15 3 11 3 8a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3-2 7-9 12z', mind: 'M9 20v-3c-3-1-5-3-5-7a7 7 0 0 1 14 0l2 4h-2v2a2 2 0 0 1-2 2h-2v2M9 10c0-2 4-2 4 0 0 1.500-2 1.500-2 3',
  coins: 'M8 9m-5 0a5 3 0 1 0 10 0 5 3 0 1 0-10 0M3 9v5c0 1.700 2.200 3 5 3M13 9v2M16 14m-5 0a5 3 0 1 0 10 0 5 3 0 1 0-10 0M11 14v4c0 1.700 2.200 3 5 3s5-1.300 5-3v-4', wrench: 'M14 7a4 4 0 0 1 5-4l-2 3 1 2 3-1a4 4 0 0 1-5 5L8 20a2.500 2.500 0 0 1-4-4z', alert: 'M12 3 2 20h20zM12 10v4M12 17h.01',
  crown: 'M3 7l4 5 5-8 5 8 4-5-2 12H5z', stocks: 'M3 20h18M4 15l5-5 4 3 7-8M15 5h5v5', plane: 'M3 13l18-9-6 17-4-7zM11 14l10-10', win: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 21h8M9 18h6', loss: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M9 9l6 6M15 9l-6 6',
  biz: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', gear: 'M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6 6 18', check: 'M5 13l4 4L19 7',
  chat: 'M4 5h16v11H10l-5 4v-4H4z', globe: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', gift: 'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C9 2 5 5 8 7M12 7c3-5 7-2 4 0', scissors: 'M6 6m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 18m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 8l12 10M8 16 20 6', play: 'M7 4l13 8-13 8z',
  football: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 8l4 3-1.500 4.500h-5L8 11zM12 3v5M16 11l4.500-1.500M14.500 15.500l3 4M9.500 15.500l-3 4M8 11 3.500 9.500', basketball: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3v18M6 5c3 4 3 10 0 14M18 5c-3 4-3 10 0 14', tennis: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M5 6c4 3 4 9 0 12M19 6c-4 3-4 9 0 12', horse: 'M5 21c0-6 2-7 2-10L4 9l6-6 2 2c5 0 8 4 8 9v7M12 21c0-4 1-5 3-5M9 7h.01', dog: 'M2 9l4-2 2-3 2 3h7l4-3-2 6v11h-2v-6l-6-1-2 7H7l1-8-2-3z', candy: 'M12 12m-4.500 0a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0M8 9 3 6v5zM16 15l5 3v-5zM10 10c2 0 3 2 4 4',
};
export const icon = (n, z = 22) => `<svg class="ic" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.alert}"/></svg>`;

const SKIN = [['#f6d3b8', '#dba888'], ['#e9b893', '#c98e69'], ['#d49b72', '#ad744e'], ['#a86f4a', '#80502f'], ['#6f4530', '#4e2e1e']];
export const HAIR = ['#2a2230', '#4b2f25', '#7a4a2b', '#b98645', '#a9432e', '#9a9cb0'];
const SUIT = [['#3b4278', '#59619f'], ['#2f4a80', '#6d8ad0'], ['#31407c', '#8b6cff'], ['#22285a', '#c9d2ff'], ['#1b1f48', '#ffffff'], ['#15183a', '#ffc44d'], ['#0f1130', '#ffc44d']];
let gid = 0;
// Head and shoulders. look: { g, skin, hc, hair 0-100, style, density 0-100, beard 0-100 }, mood 0-100, suit 0-6.
export function portrait(L, { mood = 60, suit = 0, bg = '#3a3f9a' } = {}) {
  const id = 'p' + gid++, [sk, sh] = SKIN[L.skin], hc = HAIR[L.hc], [c1, c2] = SUIT[suit], d = L.density, len = L.hair;
  const line = 67 - (100 - d) * 0.2, vol = { crop: 3, side: 6, swept: 12, long: 8, shaved: 0 }[L.style] * Math.min(1, 0.4 + len / 50), w = L.style === 'long' ? 5 : 2;
  const smile = (mood - 50) / 50 * 5, brow = mood < 40 ? 3 : 0, lid = mood < 35 ? 2.2 : 0;
  const part = L.style === 'side' ? -14 : L.style === 'swept' ? 6 : 0;
  let back = '', top = '';
  if (len > 46 && d > 18) { const y = 112 + (len - 46) * 1.1; back = `<path d="M58 78C52 ${y - 20} 54 ${y} 66 ${y + 4}L134 ${y + 4}C146 ${y} 148 ${y - 20} 142 78Z" fill="${hc}"/>`; }
  if (len < 5 || L.style === 'shaved') top = d > 20 ? `<path d="M62 88C60 56 78 46 100 46s40 10 38 42C134 72 120 ${line} 100 ${line}S66 72 62 88Z" fill="${hc}" opacity=".28"/>` : '';
  else if (d > 26) top = `<path d="M${61 - w} 98C${54 - w} ${56 - vol} 76 ${43 - vol} 100 ${42 - vol}S${146 + w} ${56 - vol} ${139 + w} 98L135 90C134 ${line + 10} ${122 + part / 2} ${line + 2} ${100 + part} ${line}S67 ${line + 10} 65 90Z" fill="${hc}" opacity="${d > 55 ? 1 : 0.62 + d / 150}"/>${L.style === 'swept' ? `<path d="M76 ${line - 4}C84 ${46 - vol} 112 ${44 - vol} 128 ${line}" stroke="#fff" stroke-opacity=".16" stroke-width="3" fill="none"/>` : ''}`;
  else if (d > 8) top = `<path d="M61 100C57 84 60 72 66 66L67 92ZM139 100C143 84 140 72 134 66L133 92Z" fill="${hc}"/>`;
  let beard = '';
  if (L.g === 'm' && L.beard > 3) {
    const b = L.beard, drop = Math.max(0, b - 20) * 0.32;
    beard = `<path d="M62 100C63 128 78 ${145 + drop} 100 ${146 + drop}S137 128 138 100C134 116 126 121 116 119C108 113 92 113 84 119C74 121 66 116 62 100Z" fill="${hc}" opacity="${b < 14 ? 0.12 + b * 0.02 : Math.min(1, 0.55 + b / 60)}"/>`;
  }
  const lash = L.g === 'f' ? '<path d="M77 91l-4-2M123 91l4-2" stroke="#231a33" stroke-width="2"/>' : '';
  return `<svg class="portrait" viewBox="20 18 160 180" role="img" aria-label="Portrait"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="#171a45"/></linearGradient></defs><rect x="20" y="18" width="160" height="180" fill="url(#${id})"/>${back}
<path d="M84 128h32v32H84z" fill="${sh}"/><path d="M28 200c2-34 26-44 56-48l16 14 16-14c30 4 54 14 56 48z" fill="${c1}"/><path d="M84 152l16 14 16-14 8 10-18 38H94L76 162z" fill="${suit > 1 ? '#eef0ff' : c2}"/>${suit > 1 ? `<path d="M96 168h8l4 32H92z" fill="${c2 === '#ffffff' ? '#8b6cff' : c2}"/>` : ''}
<ellipse cx="61" cy="98" rx="6" ry="10" fill="${sh}"/><ellipse cx="139" cy="98" rx="6" ry="10" fill="${sh}"/><path d="M62 84C62 56 78 46 100 46s38 10 38 38c0 34-16 58-38 58S62 118 62 84Z" fill="${sk}"/><path d="M100 46c22 0 38 10 38 38 0 34-16 58-38 58 16-12 24-34 24-58 0-20-8-32-24-38z" fill="${sh}" opacity=".28"/>
${beard}<path d="M76 ${83 - brow / 2}q8-5 16 ${brow}M108 ${83 + brow / 2}q8-${5 + brow} 16 0" stroke="${hc}" stroke-width="3.400" fill="none" stroke-linecap="round"/>
<ellipse cx="84" cy="94" rx="6.500" ry="${4.4 - lid}" fill="#fff"/><ellipse cx="116" cy="94" rx="6.500" ry="${4.4 - lid}" fill="#fff"/><circle cx="84.500" cy="94" r="${3.1 - lid / 2}" fill="#2a2145"/><circle cx="116.500" cy="94" r="${3.1 - lid / 2}" fill="#2a2145"/>${lash}${mood < 35 ? `<path d="M78 101q6 3 12 0M110 101q6 3 12 0" stroke="${sh}" stroke-width="2" fill="none"/>` : ''}
<path d="M100 95l-4 14q4 3 8 0" stroke="${sh}" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M88 ${123 - smile / 3}Q100 ${123 + smile} 112 ${123 - smile / 3}" stroke="${L.g === 'f' ? '#b2475e' : '#7c3f3c'}" stroke-width="3" fill="none" stroke-linecap="round"/>${top}</svg>`;
}
export function facePortrait(n) {
  const r = seeded(n.face), m = n.g === 'm', styles = m ? ['crop', 'side', 'swept', 'side', 'shaved'] : ['long', 'long', 'long', 'side'], style = styles[Math.floor(r() * styles.length)];
  const L = { g: n.g, skin: Math.floor(r() * 5), hc: Math.floor(r() * 5), style, hair: style === 'long' ? 50 + r() * 45 : 20 + r() * 20, density: m ? 40 + r() * 60 : 95, beard: m && r() > 0.5 ? r() * 45 : 0 };
  return portrait(L, { mood: 45 + r() * 45, suit: Math.floor(r() * 4), bg: ['#4a3f9a', '#2f5a8f', '#7a3f8a', '#2f7a80', '#8a4a5e'][Math.floor(r() * 5)] });
}

export function weather(t, tz) {
  const day = Math.floor((t + tz) / 86400000), m = new Date(t + tz).getUTCMonth(), hr = new Date(t + tz).getUTCHours(), r = seeded(hash('w' + day));
  const base = [2, 3, 8, 13, 18, 23, 27, 27, 21, 15, 9, 4][m] + (r() - 0.5) * 9, x = r();
  const temp = Math.round(base + Math.sin((hr - 9) / 24 * 2 * Math.PI) * 4), wet = x < 0.28;
  return { temp, kind: wet ? (temp <= 1 ? 'Snow' : 'Rain') : x < 0.55 ? 'Cloudy' : 'Clear' };
}
// The view from home. Rises from a back street to the coast as housing improves.
export function scene(t, tz, tier, car) {
  const hr = new Date(t + tz).getUTCHours() + new Date(t + tz).getUTCMinutes() / 60, w = weather(t, tz), night = hr < 6.5 || hr > 19.5, dusk = !night && (hr < 8 || hr > 17.5);
  const [a, b] = night ? ['#080a24', '#2a1f5e'] : dusk ? ['#2b2470', '#c0567f'] : w.kind === 'Clear' ? ['#2c4fb0', '#7f8df0'] : ['#2c3566', '#6470a8'];
  const r = seeded(77 + tier), lit = night || dusk; let far = '', near = '';
  for (let x = 0; x < 400; x += 22) { const h = 24 + r() * (30 + tier * 9); far += `<rect x="${x}" y="${150 - h}" width="20" height="${h}"/>`; }
  const win = (x, y, c = 0.6) => `<rect x="${x}" y="${y}" width="6" height="8" fill="${lit && r() < c ? '#ffd98a' : '#10133a'}"/>`;
  const block = (x, w2, h, col) => { near += `<rect x="${x}" y="${160 - h}" width="${w2}" height="${h}" fill="${col}"/>`; for (let i = x + 7; i < x + w2 - 8; i += 14) for (let j = 160 - h + 10; j < 146; j += 17) near += win(i, j); };
  if (tier === 0) { block(210, 60, 74, '#1b1d4e'); block(275, 48, 92, '#221f58'); block(328, 74, 62, '#191b48'); near += '<path d="M205 86h70M215 86V74M262 86V70" stroke="#34367a" stroke-width="3"/>'; }
  else if (tier === 1) { block(205, 70, 108, '#24266a'); block(282, 56, 82, '#1e2058'); block(344, 60, 124, '#2a2874'); }
  else if (tier === 2) { for (const x of [215, 285]) near += `<path d="M${x} 104l32-26 32 26v56h-64z" fill="#2c2b78"/><path d="M${x - 5} 106l37-31 37 31" stroke="#8b6cff" stroke-width="4" fill="none"/>${win(x + 12, 114, 0.9)}${win(x + 44, 114, 0.9)}<rect x="${x + 27}" y="132" width="11" height="28" fill="#15173f"/>`; near += '<circle cx="372" cy="132" r="20" fill="#1c5a5a"/><rect x="369" y="140" width="6" height="20" fill="#15173f"/>'; }
  else if (tier === 3) { near += '<path d="M230 160V48h80v112z" fill="#25246c"/><path d="M230 48h80v26h-80z" fill="#3b35a0"/>'; for (let i = 238; i < 300; i += 14) for (let j = 82; j < 150; j += 16) near += win(i, j, 0.8); near += `<rect x="238" y="54" width="64" height="14" fill="${lit ? '#ffd98a' : '#a9b6ff'}"/>`; block(322, 78, 70, '#1d1f56'); }
  else near += `<path d="M190 160h210v-18H190z" fill="#1c4a66"/><path d="M225 142V96h110v46z" fill="#e4e2ff"/><path d="M215 98h130l-14-12H229z" fill="#8b6cff"/><rect x="236" y="106" width="88" height="22" fill="${lit ? '#ffd98a' : '#5c78d8'}"/><path d="M200 146h200" stroke="#3df0b4" stroke-opacity=".5" stroke-width="2"/><path d="M362 142c0-20 3-30 6-40M368 102c-10-6-16-2-18 4M368 102c10-6 16-2 18 4M368 102c-2-10 4-14 10-14" stroke="#2a8a72" stroke-width="4" fill="none"/>`;
  let sky = ''; if (night && w.kind === 'Clear') for (let i = 0; i < 26; i++) sky += `<circle cx="${r() * 400}" cy="${r() * 80}" r="${0.5 + r()}" fill="#fff" opacity="${0.3 + r() * 0.6}"/>`;
  sky += w.kind === 'Clear' ? (night ? '<circle cx="180" cy="30" r="11" fill="#e8e6ff"/><circle cx="185" cy="27" r="10" fill="#10112e"/>' : '<circle cx="180" cy="34" r="13" fill="#ffd98a"/>') : '<g fill="#fff" opacity=".16"><ellipse cx="190" cy="34" rx="40" ry="11"/><ellipse cx="214" cy="26" rx="26" ry="11"/><ellipse cx="330" cy="44" rx="46" ry="10"/></g>';
  let fall = ''; if (w.kind === 'Rain' || w.kind === 'Snow') for (let i = 0; i < 34; i++) { const x = r() * 420, y = r() * 170; fall += w.kind === 'Rain' ? `<path d="M${x} ${y}l-3 10"/>` : `<circle cx="${x}" cy="${y}" r="1.500"/>`; }
  const carS = car ? `<g transform="translate(150 146)"><path d="M0 10V4l8-1 6-7h20l8 7 9 2v5z" fill="${['#8b6cff', '#ff5d7d', '#3da0f0', '#c9d2ff', '#ffc44d'][car % 5]}"/><path d="M16-2h8v5H11zM26-2h7l5 5H26z" fill="#0f1130"/><circle cx="12" cy="11" r="4.500" fill="#07081c" stroke="#59619f"/><circle cx="40" cy="11" r="4.500" fill="#07081c" stroke="#59619f"/></g>` : '';
  return `<svg class="scene" viewBox="0 0 400 170" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="170" fill="url(#sky)"/>${sky}<g fill="#0f1240" opacity=".55">${far}</g>${near}<rect y="158" width="400" height="12" fill="#0a0c28"/>${carS}${fall ? `<g class="${w.kind === 'Rain' ? 'rain' : 'snow'}" stroke="#b9c6ff" fill="#fff" stroke-width="1" opacity=".55">${fall}</g>` : ''}</svg>`;
}

export function line(vals, { w = 300, h = 90, axis, fmt } = {}) {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1, pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)} ${(h - 6 - (v - lo) / sp * (h - 12)).toFixed(1)}`), up = vals.at(-1) >= vals[0];
  return `<svg class="line ${up ? 'up' : 'down'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Price from ${vals[0]} to ${vals.at(-1)}"><path class="area" d="M0 ${h}L${pts.join('L')}L${w} ${h}Z"/><path class="stroke" d="M${pts.join('L')}" vector-effect="non-scaling-stroke"/></svg>${axis ? `<div class="row axis"><span>${axis}</span><span>Low ${fmt(lo)} · High ${fmt(hi)}</span></div>` : ''}`;
}

// Six original sweets for Sugar Nova.
export const SWEETS = [
  ['#58e0ff', '#1b7fd6', '<path d="M20 5c10 9 13 14 13 19a13 13 0 0 1-26 0C7 19 10 14 20 5z"/><path d="M13 24c0 5 3 8 7 8" class="sh"/>'],
  ['#7dffb0', '#14a873', '<rect x="6" y="11" width="28" height="18" rx="9"/><path d="M13 16h9" class="sh"/>'],
  ['#ffe06a', '#f08a1c', '<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="5" fill="#0f1130" stroke="none"/><path d="M11 15q3-5 8-5" class="sh"/>'],
  ['#ff9ad0', '#d6327f', '<path d="M20 34C6 25 5 18 5 14a7.500 7.500 0 0 1 15-2 7.500 7.500 0 0 1 15 2c0 4-1 11-15 20z"/><path d="M10 14q1-4 4-4" class="sh"/>'],
  ['#c5a5ff', '#6a3cf0', '<path d="M20 4l14 11-5 19H11L6 15z"/><path d="M20 4l-5 13 5 17 5-17zM6 15h28" class="sh"/>'],
  ['#ffffff', '#ff5d7d', '<path d="M20 3l4.700 11.300L37 15.500l-9.300 8L30.500 36 20 29.300 9.500 36l2.800-12.500-9.300-8 12.300-1.200z"/><path d="M20 10v8" class="sh"/>'],
];
export const sweet = (k) => `<svg viewBox="0 0 40 40" class="sweet"><g fill="url(#sw${k})" stroke="${SWEETS[k][1]}" stroke-width="1.500">${SWEETS[k][2]}</g></svg>`;
export const sweetDefs = () => `<svg width="0" height="0" style="position:absolute"><defs>${SWEETS.map((c, i) => `<radialGradient id="sw${i}" cx=".35" cy=".28" r=".9"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient>`).join('')}</defs></svg>`;
