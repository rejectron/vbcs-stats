/* VBCS Stats — text helpers that need both the model and the translations. */
import { t } from './i18n.js';
import { TYPES, playerById, shortName, matchScore } from './model.js';

/** "7 Lara" (number + first name). */
export function playerTag(p) {
  if (!p) return t('common.unknown');
  const n = shortName(p);
  return p.number !== '' && p.number != null ? (n.startsWith('#') ? n.slice(1) : `${p.number} ${n}`) : n;
}

/** "Attaque gagnante · 7 Lara" / "Changement · 4 Mia ↔ 12 Zoé". */
export function eventText(ev, match) {
  if (TYPES[ev.type]) {
    const label = t('type.' + ev.type);
    const who = TYPES[ev.type].player;
    if (!who || (who === 'opt' && !ev.playerId)) return label;
    return `${label} · ${playerTag(playerById(match, ev.playerId))}`;
  }
  if (ev.type === 'sub') {
    return `${t('meta.sub')} · ${playerTag(playerById(match, ev.in))} ↔ ${playerTag(playerById(match, ev.out))}`;
  }
  if (ev.type === 'timeout') return `${t('meta.timeout')} · ${ev.side === 'them' ? oppName(match) : usName(match)}`;
  if (ev.type === 'adj') return t(ev.d < 0 ? 'meta.adj.minus' : 'meta.adj.plus', { name: ev.side === 'them' ? oppName(match) : usName(match) });
  if (ev.type === 'final') return t('meta.final.score', { us: ev.us, them: ev.them });
  return t('meta.' + ev.type);
}

export const usName = (match) => match.team?.name || t('common.us');
export const oppName = (match) => match.opponent || t('common.opponent');

/** "3 – 1" in sets, from our point of view. */
export function setsText(match) {
  const s = matchScore(match);
  return `${s.us} – ${s.them}`;
}

/** Safe file-name fragment. */
export const slug = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'x';
