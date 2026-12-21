/* VBCS Stats — small UI toolkit shared by every screen (no framework). */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
/** Marks a string as already-safe HTML. */
export const raw = (s) => new Raw(String(s ?? ''));

function render(v) {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
}

/**
 * Tagged template that escapes every interpolated value unless it is another
 * html`` result, raw(...), or an array of those. Use it for all markup:
 *   root.innerHTML = html`<h1>${title}</h1>${items.map((i) => html`<li>${i}</li>`)}`;
 */
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += render(vals[i]);
  });
  return new Raw(out);
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Delegated event listener. Returns a function that removes it. */
export function on(root, type, selector, handler, opts) {
  const fn = (e) => {
    const el = e.target.closest?.(selector);
    if (el && root.contains(el)) handler(e, el);
  };
  root.addEventListener(type, fn, opts);
  return () => root.removeEventListener(type, fn, opts);
}

/* ───────────── Icons (24×24, stroke) ───────────── */
const ICONS = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  forward: '<path d="M9 6l6 6-6 6"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16v-4M12.5 16V8M17 16v-6"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  dots: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>',
  import: '<path d="M12 3v12M8 11l4 4 4-4"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  swap: '<path d="M7 4L3 8l4 4"/><path d="M3 8h14"/><path d="M17 12l4 4-4 4"/><path d="M21 16H7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/><path d="M8.5 9h7M8.5 12.5h4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5"/><path d="M12 17.4v.1"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M15.5 5.2a3.2 3.2 0 010 5.6M17.5 14.8c2.1.6 3.5 2.4 3.5 5.2"/>',
  list: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 12.5h8M8 16h5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z"/>',
  print: '<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8.5" rx="2"/><path d="M7 13.5h10v7H7z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  data: '<ellipse cx="12" cy="6" rx="7.500" ry="3"/><path d="M4.500 6v6c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6"/><path d="M4.500 12v6c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3v-6"/>',
  ball: '<circle cx="12" cy="12" r="9.5"/><path d="M11.1 7.1a16.55 16.55 0 0110.4 4"/><path d="M12 12a12.6 12.6 0 01-8.2 5"/><path d="M16.8 13.6a16.55 16.55 0 01-8.6 7.2"/><path d="M20.3 16.800A12.8 12.8 0 0012 12a13.3 13.3 0 010-9.500"/><path d="M6.600 4.200a16.55 16.55 0 001.600 11.100"/>',
  rotate: '<path d="M20 12a8 8 0 11-2.6-5.900"/><path d="M20 4v5h-5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4.500c5-2.500 8 2.500 13 0v9c-5 2.500-8-2.500-13 0"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.700v.100"/>',
  pin: '<path d="M12 21s-6.500-5.800-6.500-10.500a6.500 6.500 0 0113 0C18.500 15.200 12 21 12 21z"/><circle cx="12" cy="10.500" r="2.300"/>',
  filter: '<path d="M4 5h16l-6 7.500V19l-4-2v-4.500z"/>',
};

export function icon(name, size = 22) {
  return raw(
    `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`
  );
}

/* ───────────── Overlays: toast, sheet, confirm ───────────── */

function overlayRoot() {
  let r = document.getElementById('overlay-root');
  if (!r) {
    r = document.createElement('div');
    r.id = 'overlay-root';
    document.body.append(r);
  }
  return r;
}

let toastEl = null;
let toastTimer = 0;

/** Brief message at the bottom of the screen, with an optional action button (e.g. Undo). */
export function toast(message, { action = '', onAction = null, ms = 3200, tone = '' } = {}) {
  hideToast();
  toastEl = document.createElement('div');
  toastEl.className = 'toast ' + (tone ? 'toast-' + tone : '');
  toastEl.innerHTML = html`<span class="toast-msg">${message}</span>${action
    ? html`<button class="toast-act" type="button">${action}</button>`
    : ''}`;
  if (action && onAction) {
    toastEl.querySelector('.toast-act').addEventListener('click', () => {
      hideToast();
      onAction();
    });
  }
  overlayRoot().append(toastEl);
  requestAnimationFrame(() => toastEl && toastEl.classList.add('show'));
  toastTimer = setTimeout(hideToast, ms);
}

export function hideToast() {
  clearTimeout(toastTimer);
  if (toastEl) {
    toastEl.remove();
    toastEl = null;
  }
}

/**
 * Modal sheet. `content` is html``/string; returns { el, body, close }.
 * Elements with [data-close] close the sheet. onClose runs once when it closes.
 */
export function openSheet({ title = '', content = '', wide = false, cls = '', onClose = null, dismissable = true } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = html`
    <div class="sheet ${wide ? 'sheet-wide' : ''} ${cls}" role="dialog" aria-modal="true">
      <header class="sheet-head">
        <h2>${title}</h2>
        ${dismissable ? html`<button class="icon-btn" type="button" data-close aria-label="Close">${icon('close')}</button>` : ''}
      </header>
      <div class="sheet-body">${content instanceof Raw ? content : raw(content)}</div>
    </div>`;
  let closed = false;
  const close = (result) => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('show');
    wrap.style.pointerEvents = 'none';
    setTimeout(() => wrap.remove(), 160);
    onClose && onClose(result);
  };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap && dismissable) close();
    else if (e.target.closest('[data-close]')) close();
  });
  overlayRoot().append(wrap);
  requestAnimationFrame(() => wrap.classList.add('show'));
  return { el: wrap, body: wrap.querySelector('.sheet-body'), close };
}

/** Promise<boolean>. */
export function confirmDialog({ title, text = '', ok = 'OK', cancel = 'Annuler', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const sheet = openSheet({
      title,
      cls: 'sheet-confirm',
      content: html`
        ${text ? html`<p class="confirm-text">${text}</p>` : ''}
        <div class="sheet-actions">
          <button class="btn btn-ghost" type="button" data-answer="0">${cancel}</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-answer="1">${ok}</button>
        </div>`,
      onClose: () => {
        if (!answered) resolve(false);
      },
    });
    sheet.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-answer]');
      if (!b) return;
      answered = true;
      resolve(b.dataset.answer === '1');
      sheet.close();
    });
  });
}

/** Promise<string|null>: a list of big choices. options: [{ value, label, hint?, tone? }] */
export function chooseDialog({ title, text = '', options }) {
  return new Promise((resolve) => {
    let answered = false;
    const sheet = openSheet({
      title,
      cls: 'sheet-confirm',
      content: html`
        ${text ? html`<p class="confirm-text">${text}</p>` : ''}
        <div class="choice-list">
          ${options.map(
            (o) => html`<button class="choice ${o.tone ? 'choice-' + o.tone : ''}" type="button" data-value="${o.value}">
              <strong>${o.label}</strong>${o.hint ? html`<span>${o.hint}</span>` : ''}
            </button>`
          )}
        </div>`,
      onClose: () => {
        if (!answered) resolve(null);
      },
    });
    sheet.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-value]');
      if (!b) return;
      answered = true;
      resolve(b.dataset.value);
      sheet.close();
    });
  });
}

/* ───────────── Formatting ───────────── */

export function fmtDate(iso, lang = 'fr', opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return String(iso);
  return new Date(y, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-CH', opts);
}

export const pct = (v, digits = 0) => (v == null || isNaN(v) ? '–' : (v * 100).toFixed(digits) + ' %');
export const signed = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
