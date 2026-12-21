/* VBCS Stats — the court: SVG drawing, marks and touch input (tap = where the
 * ball landed, drag = from the hitter to the landing point).
 *
 * Marks keep the letters of the paper sheet (S serve, B block, F feinte, ✕
 * fault, arrows for attacks) but as compact badges: a filled shape means the
 * action scored, a bare letter or a dashed arrow means the ball stayed in play.
 *
 * Stored coordinates are canonical (our team on the left, metres). `flipped`
 * is true when our team is shown on the right; the picture is then rotated by
 * 180° so it matches what the coach sees from the bench.
 */
import { TYPES } from './model.js';
import { esc } from './ui.js';

export const COURT = { L: 18, W: 9, M: 2.4 };
export const VIEWBOX = { x: -COURT.M, y: -COURT.M, w: COURT.L + 2 * COURT.M, h: COURT.W + 2 * COURT.M };

export const flipPoint = (p) => ({ x: COURT.L - p.x, y: COURT.W - p.y });
export const toView = (p, flipped) => (flipped ? flipPoint(p) : p);
const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Full court as an SVG string.
 *   flipped      our team on the right
 *   names        { us, them } labels above each half
 *   marks        events to draw (anything without a location is ignored)
 *   numberOf     (playerId) => jersey number, to label our marks (optional)
 *   highlightId  event id drawn emphasised
 *   fadeOld      draw all but the latest 12 marks lighter
 *   only         'us' | 'them': dim the other side of the net (the ball cannot land there)
 *   cls          extra class on the <svg>
 */
export function courtSVG({ flipped = false, names = { us: '', them: '' }, marks = [], numberOf = null, highlightId = null, fadeOld = false, only = null, cls = '' } = {}) {
  const { L, W } = COURT;
  const usX = flipped ? L / 2 : 0;
  const themX = flipped ? 0 : L / 2;
  // the side to dim, in picture coordinates: everything beyond the net, margins included
  const usIsLeft = !flipped;
  const denyLeft = only ? (only === 'us') !== usIsLeft : false;
  const deny = only
    ? `<rect class="c-deny" x="${denyLeft ? VIEWBOX.x : L / 2}" y="${VIEWBOX.y}" width="${VIEWBOX.w / 2}" height="${VIEWBOX.h}"/>`
    : '';
  const located = marks.filter((ev) => ev.to && TYPES[ev.type]);
  const firstStrong = fadeOld ? Math.max(0, located.length - 12) : 0;
  const marksSvg = located
    .map((ev, i) => markSVG(ev, { flipped, numberOf, cls: (ev.id === highlightId ? 'hl ' : '') + (i < firstStrong ? 'old' : '') }))
    .join('');
  return `<svg class="court ${cls}" viewBox="${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}" xmlns="http://www.w3.org/2000/svg" role="img">
  <rect class="c-out" x="${VIEWBOX.x}" y="${VIEWBOX.y}" width="${VIEWBOX.w}" height="${VIEWBOX.h}" rx="0.9"/>
  <rect class="c-half c-us" x="${usX}" y="0" width="${L / 2}" height="${W}"/>
  <rect class="c-half c-them" x="${themX}" y="0" width="${L / 2}" height="${W}"/>
  <line class="c-line c-attack" x1="6" y1="0" x2="6" y2="${W}"/>
  <line class="c-line c-attack" x1="12" y1="0" x2="12" y2="${W}"/>
  <rect class="c-line" x="0" y="0" width="${L}" height="${W}" fill="none"/>
  <line class="c-net" x1="9" y1="-0.75" x2="9" y2="${W + 0.75}"/>
  <circle class="c-post" cx="9" cy="-0.75" r="0.16"/><circle class="c-post" cx="9" cy="${W + 0.75}" r="0.16"/>
  <text class="c-name c-name-us" x="${usX + L / 4}" y="-1.15" text-anchor="middle">${esc(names.us || '')}</text>
  <text class="c-name c-name-them" x="${themX + L / 4}" y="-1.15" text-anchor="middle">${esc(names.them || '')}</text>
  <g class="c-marks">${marksSvg}</g>
  ${deny}
  <g class="c-live"></g>
</svg>`;
}

function chevron(tip, ux, uy, size) {
  // two short strokes forming an arrow head at `tip`, pointing along (ux, uy)
  const bx = tip.x - ux * size;
  const by = tip.y - uy * size;
  const nx = -uy * size * 0.62;
  const ny = ux * size * 0.62;
  return `M${r2(bx + nx)} ${r2(by + ny)}L${r2(tip.x)} ${r2(tip.y)}L${r2(bx - nx)} ${r2(by - ny)}`;
}

/** Arrow from a to b; `double` draws the second head used for "attack (point)". */
export function arrowPath(a, b, double = false) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  let d = `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}` + chevron(b, ux, uy, 0.5);
  if (double) d += chevron({ x: b.x - ux * 0.46, y: b.y - uy * 0.46 }, ux, uy, 0.5);
  return d;
}

/* Badge sizes, in metres. A badge is about 0.8 m across: small enough that
 * forty of them leave the court readable, large enough to hold a letter. */
const BADGE = { disc: 0.4, square: 0.37, diamond: 0.52, cross: 0.24 };

/** The filled shape behind a letter: disc = serve, square = block, diamond = feinte. */
function badgeShape(mark, p) {
  const x = r2(p.x);
  const y = r2(p.y);
  if (mark === 'B') {
    const h = BADGE.square;
    return `<rect class="m-badge" x="${r2(p.x - h)}" y="${r2(p.y - h)}" width="${2 * h}" height="${2 * h}" rx="0.15"/>`;
  }
  if (mark === 'F') {
    const h = BADGE.diamond;
    return `<path class="m-badge" d="M${x} ${r2(p.y - h)}L${r2(p.x + h)} ${y}L${x} ${r2(p.y + h)}L${r2(p.x - h)} ${y}Z"/>`;
  }
  return `<circle class="m-badge" cx="${x}" cy="${y}" r="${BADGE.disc}"/>`;
}

function crossPath(p) {
  const h = BADGE.cross;
  return `M${r2(p.x - h)} ${r2(p.y - h)}L${r2(p.x + h)} ${r2(p.y + h)}M${r2(p.x + h)} ${r2(p.y - h)}L${r2(p.x - h)} ${r2(p.y + h)}`;
}

/** One event as an SVG group (empty string when it has no location). */
export function markSVG(ev, { flipped = false, numberOf = null, cls = '' } = {}) {
  const def = TYPES[ev.type];
  if (!def || !ev.to) return '';
  const to = toView(ev.to, flipped);
  const from = ev.from ? toView(ev.from, flipped) : null;
  const scored = !!def.winner;
  const at = (p) => `x="${r2(p.x)}" y="${r2(p.y)}" text-anchor="middle" dominant-baseline="central"`;
  let g = '';
  let numAt = { x: to.x + 0.5, y: to.y - 0.46 }; // jersey number: tucked against the top right of the mark
  if (def.mark === 'arrow') {
    if (from) {
      g += `<path class="m-stroke" d="${arrowPath(from, to, scored)}"/>`;
      numAt = from; // at the hitter's end of the arrow
    } else {
      g += scored
        ? `<circle class="m-dot" cx="${r2(to.x)}" cy="${r2(to.y)}" r="0.27"/>`
        : `<circle class="m-ring" cx="${r2(to.x)}" cy="${r2(to.y)}" r="0.24"/>`;
      numAt = { x: to.x + 0.42, y: to.y - 0.4 };
    }
  } else {
    if (from) g += `<path class="m-stroke m-thin" d="M${r2(from.x)} ${r2(from.y)}L${r2(to.x)} ${r2(to.y)}"/>`;
    if (def.mark === 'X') {
      const d = crossPath(to);
      g += `<path class="m-cross-bg" d="${d}"/><path class="m-cross" d="${d}"/>`;
      numAt = { x: to.x + 0.44, y: to.y - 0.42 };
    } else if (scored) {
      g += badgeShape(def.mark, to) + `<text class="m-letter" ${at(to)}>${def.mark}</text>`;
    } else {
      g += `<text class="m-sym" ${at(to)}>${def.mark || ''}</text>`;
      numAt = { x: to.x + 0.4, y: to.y - 0.4 };
    }
  }
  const num = numberOf && ev.playerId ? numberOf(ev.playerId) : null;
  if (num != null && num !== '') g += `<text class="m-num" ${at(numAt)}>${esc(num)}</text>`;
  return `<g class="mark ink-${def.ink} ${scored ? 'scored' : 'inplay'} ${cls}" data-ev="${esc(ev.id)}">${g}</g>`;
}

/** Client (screen) coordinates → canonical court coordinates. */
export function clientToCourt(svg, clientX, clientY, flipped) {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  const v = {
    x: Math.min(VIEWBOX.x + VIEWBOX.w - 0.2, Math.max(VIEWBOX.x + 0.2, p.x)),
    y: Math.min(VIEWBOX.y + VIEWBOX.h - 0.2, Math.max(VIEWBOX.y + 0.2, p.y)),
  };
  const c = toView(v, flipped); // flipping is its own inverse
  return { x: r2(c.x), y: r2(c.y) };
}

/**
 * Touch input on a court. `host` is a stable element that contains the <svg>
 * (the svg itself may be re-rendered). While isActive() is true:
 *   tap  → onPlace({ to })
 *   drag → onPlace({ from, to })   (from = where the finger went down)
 * isAllowed(point) → false marks the preview as refused (wrong side of the net).
 * Returns a function that removes the listeners.
 */
export function attachCourtInput(host, { isActive, isFlipped, onPlace, isAllowed = null }) {
  let drag = null;
  // Below this distance (metres) the gesture is a tap: a finger always slides a
  // little, and an arrow shorter than this would say nothing anyway.
  const DRAG_MIN = 1.4;

  const preview = (svg, a, b) => {
    const layer = svg.querySelector('.c-live');
    if (!layer) return;
    if (!a) {
      layer.innerHTML = '';
      return;
    }
    const fl = isFlipped();
    const va = toView(a, fl);
    const vb = toView(b, fl);
    const far = Math.hypot(vb.x - va.x, vb.y - va.y) > DRAG_MIN;
    const refused = isAllowed && !isAllowed(b);
    layer.innerHTML =
      (far ? `<path class="m-preview" d="${arrowPath(va, vb, false)}"/>` : '') +
      `<circle class="m-preview-dot ${refused ? 'refused' : ''}" cx="${r2(vb.x)}" cy="${r2(vb.y)}" r="0.42"/>`;
  };

  const down = (e) => {
    if (!isActive()) return;
    const svg = host.querySelector('svg.court');
    if (!svg || !svg.contains(e.target)) return;
    const p = clientToCourt(svg, e.clientX, e.clientY, isFlipped());
    if (!p) return;
    e.preventDefault();
    drag = { id: e.pointerId, svg, start: p, last: p };
    try {
      host.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    preview(svg, p, p);
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = clientToCourt(drag.svg, e.clientX, e.clientY, isFlipped());
    if (!p) return;
    drag.last = p;
    preview(drag.svg, drag.start, p);
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { start, last, svg } = drag;
    drag = null;
    preview(svg, null);
    const dist = Math.hypot(last.x - start.x, last.y - start.y);
    onPlace(dist > DRAG_MIN ? { from: start, to: last } : { to: last });
  };
  const cancel = () => {
    if (drag) preview(drag.svg, null);
    drag = null;
  };

  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', cancel);
  return () => {
    host.removeEventListener('pointerdown', down);
    host.removeEventListener('pointermove', move);
    host.removeEventListener('pointerup', up);
    host.removeEventListener('pointercancel', cancel);
  };
}

/** Which third/zone of a half court a canonical point falls in (for simple zone counts).
 *  Returns { half: 'us'|'them', depth: 0 (net) .. 2 (back), lane: 0..2, out: boolean }. */
export function zoneOf(p) {
  const half = p.x < COURT.L / 2 ? 'us' : 'them';
  const fromNet = half === 'us' ? COURT.L / 2 - p.x : p.x - COURT.L / 2;
  const out = p.x < 0 || p.x > COURT.L || p.y < 0 || p.y > COURT.W;
  const clamp = (v) => Math.max(0, Math.min(2, v));
  return { half, depth: clamp(Math.floor(fromNet / 3)), lane: clamp(Math.floor(p.y / 3)), out };
}
