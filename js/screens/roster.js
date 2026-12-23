/* Who is here today: the players of one match, chosen from the team's whole pool. */
import { t, tn, addStrings } from '../i18n.js';
import { html, icon, openSheet, toast } from '../ui.js';
import { matchPlayers, matchPool, playersUsed, setMatchRoster, sortPlayers } from '../model.js';

addStrings({
  fr: {
    'ro.title': 'Joueuses du match',
    'ro.text': 'Qui est là aujourd’hui ? Touchez une joueuse absente pour la retirer. Elle reste dans l’effectif de l’équipe.',
    'ro.count': '{n} présente sur {total}|{n} présentes sur {total}',
    'ro.all': 'Toutes',
    'ro.none': 'Aucune',
    'ro.absent': 'absente',
    'ro.played': 'a joué',
    'ro.locked': '{name} a déjà joué dans ce match : elle reste sur la liste.',
    'ro.few': 'Moins de 6 joueuses : la composition ne pourra pas être complète.',
    'ro.pool': 'Gérer l’effectif',
    'ro.ok': 'Valider',
    'ro.saved': '{n} joueuse pour ce match|{n} joueuses pour ce match',
  },
  en: {
    'ro.title': 'Players for this match',
    'ro.text': 'Who is here today? Tap an absent player to take her off. She stays in the team’s pool.',
    'ro.count': '{n} of {total} present|{n} of {total} present',
    'ro.all': 'All',
    'ro.none': 'None',
    'ro.absent': 'absent',
    'ro.played': 'played',
    'ro.locked': '{name} has already played in this match: she stays on the list.',
    'ro.few': 'Fewer than 6 players: the lineup cannot be complete.',
    'ro.pool': 'Manage the player pool',
    'ro.ok': 'Confirm',
    'ro.saved': '{n} player for this match|{n} players for this match',
  },
});

const name = (p) => p.name || '—';

/**
 * Opens the list. onDone() runs after match.roster was set (the caller saves the match).
 * Closing the sheet any other way changes nothing.
 */
export function openRoster(match, { onDone } = {}) {
  const pool = sortPlayers(matchPool(match));
  const locked = playersUsed(match);
  const here = new Set(matchPlayers(match).map((p) => p.id));
  locked.forEach((id) => here.add(id));

  const chip = (p) => html`<button class="ro-chip" type="button" data-player="${p.id}">
      <span class="ro-num num">${p.number !== '' ? p.number : '–'}</span>
      <span class="ro-name">${name(p)}</span>
      <span class="ro-state"></span>
    </button>`;
  const sheet = openSheet({
    title: t('ro.title'),
    wide: true,
    cls: 'sheet-roster',
    content: html`
      <p class="confirm-text">${t('ro.text')}</p>
      <div class="ro-bar">
        <strong class="ro-count num" role="status"></strong>
        <span class="grow"></span>
        <button class="btn btn-sm btn-ghost" type="button" data-all>${t('ro.all')}</button>
        <button class="btn btn-sm btn-ghost" type="button" data-none>${t('ro.none')}</button>
      </div>
      <div class="ro-grid">${pool.map(chip)}</div>
      <p class="ro-note" role="status"></p>
      <div class="sheet-actions sheet-actions-spread">
        <a class="btn btn-ghost" href="#/team" data-close>${icon('users', 20)}${t('ro.pool')}</a>
        <span class="grow"></span>
        <button class="btn btn-primary btn-lg" type="button" data-ok>${icon('check', 20)}${t('ro.ok')}</button>
      </div>`,
  });

  const paint = () => {
    for (const b of sheet.body.querySelectorAll('.ro-chip')) {
      const id = b.dataset.player;
      const on = here.has(id);
      b.classList.toggle('on', on);
      b.classList.toggle('locked', locked.has(id));
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('.ro-state').textContent = locked.has(id) ? t('ro.played') : on ? '' : t('ro.absent');
    }
    sheet.body.querySelector('.ro-count').textContent = tn('ro.count', here.size, { total: pool.length });
    sheet.body.querySelector('.ro-note').textContent = here.size < 6 ? t('ro.few') : '';
  };

  sheet.body.addEventListener('click', (e) => {
    const b = e.target.closest('.ro-chip');
    if (b) {
      const id = b.dataset.player;
      if (locked.has(id)) return toast(t('ro.locked', { name: name(pool.find((p) => p.id === id)) }));
      if (here.has(id)) here.delete(id);
      else here.add(id);
      return paint();
    }
    if (e.target.closest('[data-all]')) {
      pool.forEach((p) => here.add(p.id));
      return paint();
    }
    if (e.target.closest('[data-none]')) {
      here.clear();
      locked.forEach((id) => here.add(id));
      return paint();
    }
    if (e.target.closest('[data-ok]')) {
      setMatchRoster(match, [...here]);
      sheet.close();
      toast(tn('ro.saved', match.roster.length), { tone: 'good' });
      onDone && onDone();
    }
  });
  paint();
  return sheet;
}
