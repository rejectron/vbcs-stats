/* Bloc-Notes — "is this one of your teams?"
 * Shown when a file brings a team this tablet has never seen, and when two teams of
 * the tablet are merged. The coach says which team it is and checks who is who.
 */
import { t, tn, addStrings } from './i18n.js';
import { html, icon, openSheet } from './ui.js';
import { store } from './store.js';
import { sortPlayers } from './model.js';
import { suggestTeam, suggestPlayers, recognised, howAlike } from './teamlink.js';

addStrings({
  fr: {
    'tmx.title': '« {name} » : une de vos équipes ?',
    'tmx.text': 'Cette équipe a été créée sur une autre tablette. Si c’est l’une des vôtres, dites laquelle : ses matchs et ses statistiques s’ajouteront aux vôtres au lieu de former une équipe à part.',
    'tmx.team.known': '{n} joueuse reconnue sur {total}|{n} joueuses reconnues sur {total}',
    'tmx.team.new': 'Non, c’est une autre équipe',
    'tmx.team.new.hint': 'Elle sera ajoutée à côté des vôtres.',
    'tmx.players': 'Qui est qui ?',
    'tmx.players.text': 'À gauche, les joueuses du fichier ; à droite, la joueuse de « {team} » qui lui correspond.',
    'tmx.sum.paired': '{n} associée|{n} associées',
    'tmx.sum.check': '{n} à vérifier',
    'tmx.sum.new': '{n} nouvelle|{n} nouvelles',
    'tmx.opt.new': 'Nouvelle joueuse',
    'tmx.why.same': 'Même joueuse',
    'tmx.why.both': 'Même numéro et même nom',
    'tmx.why.number': 'Même numéro',
    'tmx.why.name': 'Même nom',
    'tmx.why.check': 'Même numéro, autre nom : à vérifier',
    'tmx.why.manual': 'Choisie par vous',
    'tmx.why.new': 'Sera ajoutée à l’effectif',
    'tmx.noname': 'sans nom',
    'tmx.former': 'ancienne joueuse',
    'tmx.cancel': 'Annuler',
    'tmx.ok': 'Valider',
    'tmx.ok.new': 'Créer cette équipe',
    'tmx.merge.title': 'Fusionner « {drop} » dans « {keep} »',
    'tmx.merge.text': 'Les matchs de « {drop} » ({matches}) seront rattachés à « {keep} », puis « {drop} » sera supprimée. Vérifiez d’abord qui est qui. Cette fusion ne peut pas être annulée.',
    'tmx.merge.players': 'À gauche, les joueuses de « {drop} » ; à droite, la joueuse de « {keep} » qui lui correspond.',
    'tmx.merge.ok': 'Fusionner',
  },
  en: {
    'tmx.title': '“{name}”: one of your teams?',
    'tmx.text': 'This team was created on another tablet. If it is one of yours, say which: its matches and statistics will be added to yours instead of forming a separate team.',
    'tmx.team.known': '{n} of {total} player recognised|{n} of {total} players recognised',
    'tmx.team.new': 'No, it is another team',
    'tmx.team.new.hint': 'It will be added next to yours.',
    'tmx.players': 'Who is who?',
    'tmx.players.text': 'On the left, the players in the file; on the right, the matching player of “{team}”.',
    'tmx.sum.paired': '{n} paired|{n} paired',
    'tmx.sum.check': '{n} to check',
    'tmx.sum.new': '{n} new|{n} new',
    'tmx.opt.new': 'New player',
    'tmx.why.same': 'Same player',
    'tmx.why.both': 'Same number and same name',
    'tmx.why.number': 'Same number',
    'tmx.why.name': 'Same name',
    'tmx.why.check': 'Same number, other name: please check',
    'tmx.why.manual': 'Chosen by you',
    'tmx.why.new': 'Will be added to the pool',
    'tmx.noname': 'no name',
    'tmx.former': 'former player',
    'tmx.cancel': 'Cancel',
    'tmx.ok': 'Confirm',
    'tmx.ok.new': 'Create this team',
    'tmx.merge.title': 'Merge “{drop}” into “{keep}”',
    'tmx.merge.text': 'The matches of “{drop}” ({matches}) will be moved to “{keep}”, then “{drop}” will be deleted. Check who is who first. This merge cannot be undone.',
    'tmx.merge.players': 'On the left, the players of “{drop}”; on the right, the matching player of “{keep}”.',
    'tmx.merge.ok': 'Merge',
  },
});

const label = (p) => `${p.number !== '' && p.number != null ? p.number : '–'} · ${p.name || t('tmx.noname')}${p.active === false ? ` (${t('tmx.former')})` : ''}`;

/**
 * Asks which of our teams `their` ({ id, name, players }) is.
 * With `into` (one of our teams) the team is fixed: this is the merge of two teams
 * of the tablet, and `matches` is how many matches will move.
 * Resolves with null when the coach gives up, { teamId: null } for a team of its own,
 * or { teamId, players: { [their id]: our id, or her own id for a new player } }.
 */
export function askTeamMatch(their, { into = null, matches = 0 } = {}) {
  return new Promise((resolve) => {
    const theirs = sortPlayers(their.players || []);
    const teams = into ? [into] : store.teams;
    let sel = into ? into.id : suggestTeam(their, teams) || '';
    /** per team of ours: [{ id, to, why }] as first suggested, then as the coach changed it */
    const pairs = new Map();
    const pairsFor = (team) => {
      if (!pairs.has(team.id)) pairs.set(team.id, suggestPlayers(theirs, team.players));
      return pairs.get(team.id);
    };
    let result = null;
    const sheet = openSheet({
      title: into ? t('tmx.merge.title', { drop: their.name || '—', keep: into.name || '—' }) : t('tmx.title', { name: their.name || '—' }),
      wide: true,
      cls: 'sheet-tmx',
      content: '',
      onClose: () => resolve(result),
    });

    const teamChoice = (x) => html`<button class="choice tmx-team ${sel === x.id ? 'on' : ''}" type="button" data-team="${x.id}" aria-pressed="${sel === x.id}">
        <strong>${x.name || '—'}</strong>
        <span>${tn('tmx.team.known', recognised(theirs, x.players), { total: theirs.length })}</span>
      </button>`;

    function row(pair, ours, why) {
      const p = theirs.find((x) => x.id === pair.id);
      return html`<div class="tmx-row tmx-${why}" data-row="${p.id}">
        <span class="tmx-their"><b class="num">${p.number !== '' && p.number != null ? p.number : '–'}</b>${p.name || html`<i>${t('tmx.noname')}</i>`}</span>
        <span class="tmx-arrow">${icon('forward', 18)}</span>
        <select class="select tmx-pick" data-pick="${p.id}" aria-label="${p.name || p.number}">
          <option value="">＋ ${t('tmx.opt.new')}</option>
          ${ours.map((o) => html`<option value="${o.id}" ${o.id === pair.to ? 'selected' : ''}>${label(o)}</option>`)}
        </select>
        <span class="tmx-why">${t('tmx.why.' + why)}</span>
      </div>`;
    }

    function render() {
      const team = teams.find((x) => x.id === sel) || null;
      const list = team ? pairsFor(team) : [];
      const ours = team ? sortPlayers(team.players) : [];
      // what the two have in common; a pair the coach made against the evidence is simply "chosen by you"
      const whyOf = (pair) => {
        const q = pair.to ? team.players.find((x) => x.id === pair.to) : null;
        if (!q) return 'new';
        const alike = howAlike(theirs.find((x) => x.id === pair.id), q);
        return alike && !(alike === 'check' && pair.why === 'manual') ? alike : 'manual';
      };
      const n = { paired: 0, check: 0, new: 0 };
      for (const pair of list) {
        const w = whyOf(pair);
        if (w === 'new') n.new++;
        else if (w === 'check') n.check++;
        else n.paired++;
      }
      const top = sheet.body.scrollTop;
      sheet.body.innerHTML = html`
        <p class="confirm-text">${into ? t('tmx.merge.text', { drop: their.name || '—', keep: into.name || '—', matches: tn('n.matches', matches) }) : t('tmx.text')}</p>
        ${into
          ? ''
          : html`<div class="tmx-teams">
              ${teams.map(teamChoice)}
              <button class="choice tmx-team ${sel === '' ? 'on' : ''}" type="button" data-team="" aria-pressed="${sel === ''}">
                <strong>${t('tmx.team.new')}</strong><span>${t('tmx.team.new.hint')}</span>
              </button>
            </div>`}
        ${team
          ? html`<div class="tmx-head">
                <h3>${t('tmx.players')}</h3>
                <span class="tmx-sum">
                  <b class="tmx-s-ok">${tn('tmx.sum.paired', n.paired)}</b>
                  ${n.check ? html`<b class="tmx-s-check">${t('tmx.sum.check', { n: n.check })}</b>` : ''}
                  ${n.new ? html`<b class="tmx-s-new">${tn('tmx.sum.new', n.new)}</b>` : ''}
                </span>
              </div>
              <p class="muted tmx-sub">${into ? t('tmx.merge.players', { drop: their.name || '—', keep: into.name || '—' }) : t('tmx.players.text', { team: team.name || '—' })}</p>
              <div class="tmx-rows">${list.map((pair) => row(pair, ours, whyOf(pair)))}</div>`
          : ''}
        <div class="tmx-foot">
          <button class="btn btn-ghost" type="button" data-close>${t('tmx.cancel')}</button>
          <button class="btn btn-primary btn-lg" type="button" data-ok>${icon('check', 20)}${into ? t('tmx.merge.ok') : team ? t('tmx.ok') : t('tmx.ok.new')}</button>
        </div>`;
      sheet.body.scrollTop = top;
    }

    sheet.body.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-team]');
      if (tb) {
        sel = tb.dataset.team;
        return render();
      }
      if (e.target.closest('[data-ok]')) {
        const team = teams.find((x) => x.id === sel);
        if (!team) result = { teamId: null };
        else result = { teamId: team.id, players: Object.fromEntries(pairsFor(team).map((x) => [x.id, x.to || x.id])) };
        sheet.close();
      }
    });
    sheet.body.addEventListener('change', (e) => {
      const pick = e.target.closest('[data-pick]');
      if (!pick) return;
      const list = pairsFor(teams.find((x) => x.id === sel));
      const to = pick.value || null;
      // one of ours can only be one of theirs: the row that had her goes back to "new"
      if (to) for (const other of list) if (other.to === to && other.id !== pick.dataset.pick) Object.assign(other, { to: null, why: 'new' });
      Object.assign(list.find((x) => x.id === pick.dataset.pick), { to, why: to ? 'manual' : 'new' });
      render();
    });
    render();
  });
}
