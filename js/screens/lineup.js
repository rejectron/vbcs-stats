/* VBCS Stats — starting lineup of a set.
 * Tap the players in service order (position I serves first), or tap a spot
 * and then a player. Also sets which side we are on and who serves first.
 * Opens either for the next set, or to correct the set being played.
 */
import { store } from '../store.js';
import { t, tn, addStrings } from '../i18n.js';
import { html, on, icon, toast } from '../ui.js';
import { currentSet, newSet, nextSetDefaults, sortPlayers, shortName, matchScore, matchPlayers, matchPool } from '../model.js';
import { usName, oppName } from '../fmt.js';
import { openMatchScores } from './scores.js';
import { openRoster } from './roster.js';

addStrings({
  fr: {
    'lu.title': 'Set {n} · composition',
    'lu.edit': 'Set {n} · corriger la composition',
    'lu.hint': 'Touchez les joueuses dans l’ordre du service (I sert en premier), ou touchez une case puis une joueuse.',
    'lu.court': 'Sur le terrain',
    'lu.net': 'filet',
    'lu.front': 'Avant',
    'lu.back': 'Arrière',
    'lu.libero': 'Libéro',
    'lu.roster': 'Joueuses du match',
    'lu.roster.edit': 'Présentes…',
    'lu.noRoster': 'Aucune joueuse n’est notée présente pour ce match.',
    'lu.side': 'Notre côté du terrain',
    'lu.left': 'À gauche',
    'lu.right': 'À droite',
    'lu.firstServe': 'Premier service',
    'lu.start': 'Commencer le set',
    'lu.save': 'Enregistrer',
    'lu.noLineup': 'Continuer sans composition',
    'lu.noLineup.hint': 'Sans composition : pas de rotation automatique ni de serveuse connue.',
    'lu.scoreOnly': 'Set non suivi : saisir seulement le score…',
    'lu.scoreOnly.saved': 'Score enregistré',
    'lu.clear': 'Vider',
    'lu.need': 'Encore {n} joueuse à placer|Encore {n} joueuses à placer',
    'lu.ready': 'Composition complète',
    'lu.serves': 'sert',
    'lu.noPlayers': 'Aucune joueuse dans l’effectif. Ajoutez-les dans « Équipe », ou continuez sans composition.',
    'lu.toTeam': 'Ouvrir l’effectif',
  },
  en: {
    'lu.title': 'Set {n} · lineup',
    'lu.edit': 'Set {n} · correct the lineup',
    'lu.hint': 'Tap the players in service order (I serves first), or tap a spot and then a player.',
    'lu.court': 'On court',
    'lu.net': 'net',
    'lu.front': 'Front',
    'lu.back': 'Back',
    'lu.libero': 'Libero',
    'lu.roster': 'Match roster',
    'lu.roster.edit': 'Who is here…',
    'lu.noRoster': 'No player is marked present for this match.',
    'lu.side': 'Our side of the court',
    'lu.left': 'Left',
    'lu.right': 'Right',
    'lu.firstServe': 'First serve',
    'lu.start': 'Start the set',
    'lu.save': 'Save',
    'lu.noLineup': 'Continue without a lineup',
    'lu.noLineup.hint': 'Without a lineup: no automatic rotation and no known server.',
    'lu.scoreOnly': 'Set not tracked: enter the score only…',
    'lu.scoreOnly.saved': 'Score saved',
    'lu.clear': 'Clear',
    'lu.need': '{n} more player to place|{n} more players to place',
    'lu.ready': 'Lineup complete',
    'lu.serves': 'serves',
    'lu.noPlayers': 'No players in the roster. Add them under “Team”, or continue without a lineup.',
    'lu.toTeam': 'Open the roster',
  },
});

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Matches whose coach was already asked who is here, so the question comes once per visit of the app. */
const asked = new Set();

export function mount(root, ctx) {
  const [id] = ctx.params;
  const match = store.getMatch(id);
  if (!match) {
    ctx.navigate('/', { replace: true });
    return;
  }
  if (store.syncRoster(match)) store.saveMatch(match);

  const editing = currentSet(match); // correcting the set in progress
  if (!editing && (match.done || matchScore(match).decided)) {
    ctx.navigate(`/match/${id}`, { replace: true });
    return;
  }
  let roster = sortPlayers(matchPlayers(match)); // who is here for this match, not the whole pool
  const known = new Set(roster.map((p) => p.id));
  const d = editing
    ? { ourSide: editing.ourSide, firstServe: editing.firstServe, lineup: editing.lineup, liberos: editing.liberos || [] }
    : nextSetDefaults(match);

  const state = {
    n: editing ? editing.n : match.sets.length + 1,
    slots: Array.from({ length: 6 }, (_, i) => (d.lineup && known.has(d.lineup[i]) ? d.lineup[i] : null)),
    liberos: [0, 1].map((i) => (known.has(d.liberos[i]) ? d.liberos[i] : null)),
    ourSide: d.ourSide,
    firstServe: d.firstServe,
    sel: 0, // 0..5 = court positions, 6..7 = libero spots
  };
  // first set: suggest the roster's liberos
  if (!editing && !match.sets.length && !state.liberos.some(Boolean)) {
    roster.filter((p) => p.pos === 'L').slice(0, 2).forEach((p, i) => (state.liberos[i] = p.id));
  }
  const get = (i) => (i < 6 ? state.slots[i] : state.liberos[i - 6]);
  const put = (i, v) => (i < 6 ? (state.slots[i] = v) : (state.liberos[i - 6] = v));
  const nextEmpty = () => {
    const i = state.slots.findIndex((x) => !x);
    return i >= 0 ? i : state.sel;
  };
  state.sel = nextEmpty();
  const P = (pid) => roster.find((p) => p.id === pid);
  const whereIs = (pid) => {
    const i = state.slots.indexOf(pid);
    if (i >= 0) return i;
    const j = state.liberos.indexOf(pid);
    return j >= 0 ? 6 + j : -1;
  };

  function slot(i) {
    const p = P(get(i));
    const libero = i >= 6;
    return html`<button class="lu-slot ${state.sel === i ? 'sel' : ''} ${p ? 'filled' : ''} ${libero ? 'lu-slot-libero' : ''}" type="button" data-slot="${i}">
      <span class="lu-slot-pos">${libero ? 'L' : ROMAN[i]}${i === 0 ? html` · ${t('lu.serves')}` : ''}</span>
      ${p ? html`<span class="lu-slot-num num">${p.number !== '' ? p.number : '–'}</span><span class="lu-slot-name">${shortName(p)}</span>` : html`<span class="lu-slot-plus">${icon('plus', 26)}</span>`}
    </button>`;
  }

  function render() {
    const missing = state.slots.filter((x) => !x).length;
    root.innerHTML = html`
      <div class="lu">
        <header class="lu-head">
          <button class="icon-btn" type="button" data-act="back" aria-label="${t('common.back')}">${icon('back', 26)}</button>
          <div class="grow">
            <h1>${t(editing ? 'lu.edit' : 'lu.title', { n: state.n })}</h1>
            <p class="sub">${usName(match)} – ${oppName(match)}</p>
          </div>
          <span class="lu-progress ${missing ? '' : 'ok'}">${missing ? tn('lu.need', missing) : html`${icon('check', 18)} ${t('lu.ready')}`}</span>
          <button class="btn btn-primary btn-lg" type="button" data-act="start" ${missing ? 'disabled' : ''}>${editing ? t('lu.save') : html`${icon('play', 20)}${t('lu.start')}`}</button>
        </header>
        <div class="lu-body">
          <section class="card lu-court">
            <div class="card-title">${t('lu.court')}</div>
            <div class="lu-net"><span>${t('lu.net')}</span></div>
            <div class="lu-rows">
              <span class="lu-rowlabel">${t('lu.front')}</span>
              <div class="lu-row">${[3, 2, 1].map(slot)}</div>
              <span class="lu-rowlabel">${t('lu.back')}</span>
              <div class="lu-row">${[4, 5, 0].map(slot)}</div>
            </div>
            <div class="lu-liberos">
              <span class="lu-rowlabel">${t('lu.libero')}</span>
              <div class="lu-row lu-row-2">${[6, 7].map(slot)}</div>
            </div>
            <p class="lu-hint">${t('lu.hint')}</p>
          </section>
          <section class="lu-right">
            <div class="card lu-options">
              <div class="lu-opt">
                <span class="label">${t('lu.side')}</span>
                <div class="seg"><button type="button" class="${state.ourSide === 'left' ? 'active' : ''}" data-side="left">${t('lu.left')}</button><button type="button" class="${state.ourSide === 'right' ? 'active' : ''}" data-side="right">${t('lu.right')}</button></div>
              </div>
              <div class="lu-opt">
                <span class="label">${t('lu.firstServe')}</span>
                <div class="seg"><button type="button" class="${state.firstServe === 'us' ? 'active' : ''}" data-serve="us">${usName(match)}</button><button type="button" class="${state.firstServe === 'them' ? 'active' : ''}" data-serve="them">${oppName(match)}</button></div>
              </div>
            </div>
            <div class="card lu-roster">
              <div class="row">
                <div class="card-title grow">${t('lu.roster')} <span class="lu-count num">${roster.length}/${matchPool(match).length}</span></div>
                <button class="btn btn-sm btn-soft" type="button" data-act="roster">${icon('users', 18)}${t('lu.roster.edit')}</button>
                <button class="btn btn-sm btn-ghost" type="button" data-act="clear">${t('lu.clear')}</button>
              </div>
              ${roster.length
                ? html`<div class="lu-chips">
                    ${roster.map((p) => {
                      const w = whereIs(p.id);
                      return html`<button class="lu-chip ${w >= 0 ? 'placed' : ''}" type="button" data-player="${p.id}">
                        <span class="lu-chip-num num">${p.number !== '' ? p.number : '–'}</span>
                        <span class="lu-chip-name">${shortName(p)}</span>
                        <span class="lu-chip-meta">${w >= 0 ? html`<b>${w >= 6 ? 'L' : ROMAN[w]}</b>` : p.pos ? t('posShort.' + p.pos) : ''}</span>
                      </button>`;
                    })}
                  </div>`
                : matchPool(match).length
                ? html`<p class="muted">${t('lu.noRoster')}</p>`
                : html`<p class="muted">${t('lu.noPlayers')}</p><a class="btn btn-soft" href="#/team">${t('lu.toTeam')}</a>`}
            </div>
            ${editing ? '' : html`<button class="btn btn-ghost lu-skip" type="button" data-act="skip">${t('lu.noLineup')}</button><p class="lu-skip-hint muted">${t('lu.noLineup.hint')}</p>`}
            ${editing ? '' : html`<button class="btn btn-ghost lu-skip" type="button" data-act="score-only">${t('lu.scoreOnly')}</button>`}
          </section>
        </div>
      </div>`;
  }

  function finish(withLineup) {
    const lineup = withLineup ? [...state.slots] : null;
    const liberos = withLineup ? state.liberos.filter(Boolean) : [];
    if (editing) {
      editing.lineup = lineup;
      editing.liberos = liberos;
      editing.ourSide = state.ourSide;
      editing.firstServe = state.firstServe;
    } else {
      match.sets.push(newSet(match, { lineup, liberos, ourSide: state.ourSide, firstServe: state.firstServe }));
    }
    store.saveMatch(match).catch(() => toast('Enregistrement impossible', { tone: 'bad' }));
    ctx.navigate(`/match/${id}/live`, { replace: true });
  }

  const off = on(root, 'click', 'button', (e, b) => {
    if (b.dataset.slot != null) {
      const i = Number(b.dataset.slot);
      if (state.sel === i && get(i)) put(i, null); // second tap on a filled spot empties it
      state.sel = i;
      return render();
    }
    if (b.dataset.player) {
      const pid = b.dataset.player;
      const w = whereIs(pid);
      if (w >= 0) {
        put(w, null);
        state.sel = w;
      } else {
        put(state.sel, pid);
        state.sel = nextEmpty();
      }
      return render();
    }
    if (b.dataset.side) {
      state.ourSide = b.dataset.side;
      return render();
    }
    if (b.dataset.serve) {
      state.firstServe = b.dataset.serve;
      return render();
    }
    switch (b.dataset.act) {
      case 'back':
        return ctx.navigate(editing ? `/match/${id}/live` : `/match/${id}`);
      case 'clear':
        state.slots.fill(null);
        state.liberos.fill(null);
        state.sel = 0;
        return render();
      case 'start':
        return finish(true);
      case 'skip':
        return finish(false);
      case 'roster':
        return editRoster();
      case 'score-only':
        // the coach cannot follow this set: its score is typed in, and the next set can be tracked again
        return openMatchScores(match, {
          next: true,
          onDone: async () => {
            await store.saveMatch(match);
            toast(t('lu.scoreOnly.saved'), { tone: 'good' });
            if (match.done) ctx.navigate(`/match/${id}`, { replace: true });
            else ctx.refresh();
          },
        });
    }
  });

  /** Who is here today. A player taken off the list leaves the court drawn above too. */
  let rosterSheet = null;
  function editRoster() {
    rosterSheet = openRoster(match, {
      onDone: async () => {
        await store.saveMatch(match);
        roster = sortPlayers(matchPlayers(match));
        const here = new Set(roster.map((p) => p.id));
        for (let i = 0; i < 8; i++) if (get(i) && !here.has(get(i))) put(i, null);
        state.sel = nextEmpty();
        render();
      },
    });
  }

  render();
  // a new match with more players than a six: ask once who came, before the first lineup
  if (!editing && !match.sets.length && !Array.isArray(match.roster) && matchPool(match).length > 6 && !asked.has(match.id)) {
    asked.add(match.id);
    editRoster();
  }
  return () => {
    off();
    rosterSheet?.close();
  };
}
