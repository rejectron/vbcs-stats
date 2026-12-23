/* VBCS Stats — team roster editor. Changes are saved as you type. */
import { store } from '../store.js';
import { t, tn, addStrings } from '../i18n.js';
import { html, on, icon, toast, confirmDialog, chooseDialog, openSheet } from '../ui.js';
import { newTeam, newPlayer, POSITIONS, sortPlayers, matchesPlayed } from '../model.js';
import { exportTeam } from '../io.js';
import { mergeTeams, relink } from '../teamlink.js';
import { askTeamMatch } from '../teammatch.js';

addStrings({
  fr: {
    'team.title': 'Équipe',
    'team.count': '{n} joueuse|{n} joueuses',
    'team.name': 'Nom de l’équipe',
    'team.name.ph': 'p. ex. VBC Sierre U20',
    'team.roster': 'Effectif complet',
    'team.pool.hint': 'Toutes les joueuses de l’équipe. À chaque match, vous choisissez celles qui sont présentes.',
    'team.number': 'N°',
    'team.playerName': 'Prénom (et nom)',
    'team.position': 'Poste',
    'team.add': 'Ajouter une joueuse',
    'team.sort': 'Trier par numéro',
    'team.share': 'Partager',
    'team.share.hint': 'Envoyez l’effectif à l’autre coach : vos statistiques de saison resteront alignées.',
    'team.new': 'Nouvelle équipe',
    'team.delete': 'Supprimer cette équipe',
    'team.delete.title': 'Supprimer l’équipe « {name} » ?',
    'team.delete.text': 'Les matchs déjà suivis sont conservés.',
    'team.merge': 'Fusionner avec une autre équipe…',
    'team.merge.hint': 'Si la même équipe existe deux fois sur cette tablette.',
    'team.merge.which': 'Quelle équipe fusionner dans « {name} » ?',
    'team.merge.which.text': 'Ses matchs seront rattachés à « {name} », puis elle sera supprimée.',
    'team.merge.done': 'Équipes fusionnées : {what}',
    'team.merge.matches': '{n} match rattaché|{n} matchs rattachés',
    'team.merge.added': '{n} joueuse ajoutée|{n} joueuses ajoutées',
    'team.unlink': 'Oublier l’équipe associée|Oublier les {n} équipes associées',
    'team.unlink.hint': 'Au prochain import, l’app redemandera si l’équipe de l’autre tablette est celle-ci. Les matchs déjà importés ne changent pas.',
    'team.unlink.done': 'Association oubliée',
    'team.remove.title': 'Supprimer {name} ?',
    'team.remove.text': 'Elle n’a joué aucun match : elle est simplement effacée de l’effectif.',
    'team.retire.title': 'Retirer {name} de l’effectif ?',
    'team.retire.text': 'Elle a joué {n} : elle n’est pas effacée, elle passe dans « Anciennes joueuses ». Ses statistiques restent dans les matchs et dans la saison, elle n’est plus proposée pour les nouveaux matchs, et vous pouvez la réactiver quand vous voulez.',
    'team.retire.ok': 'Retirer',
    'team.undo': 'Annuler',
    'team.retire.done': '{name} est passée dans « Anciennes joueuses »',
    'team.former': 'Anciennes joueuses',
    'team.former.hint': 'Plus proposées pour les nouveaux matchs. Leurs statistiques sont conservées.',
    'team.former.count': '{n} ancienne|{n} anciennes',
    'team.played': '{n} match joué|{n} matchs joués',
    'team.reactivate': 'Réactiver',
    'team.reactivate.done': '{name} est de retour dans l’effectif',
    'team.removeBtn': 'Retirer de l’effectif',
    'team.empty.title': 'Créez votre équipe',
    'team.empty.text': 'Ajoutez vos joueuses avec leur numéro : chaque action du match pourra leur être attribuée en un geste.',
    'team.create': 'Créer une équipe',
    'team.rows.empty': 'Aucune joueuse pour l’instant.',
    'team.more': 'Autres actions',
    'team.addFrom': 'Ajouter depuis une autre équipe',
    'team.addFrom.title': 'Joueuses de vos autres équipes',
    'team.addFrom.text': 'Touchez une joueuse pour l’ajouter à « {team} ». Elle reste la même personne dans les deux équipes : ses statistiques sont suivies par équipe et au total. Son numéro peut être différent ici.',
    'team.addFrom.added': 'Ajoutée',
    'team.addFrom.done': 'Terminé',
    'team.also': 'aussi {teams}',
  },
  en: {
    'team.title': 'Team',
    'team.count': '{n} player|{n} players',
    'team.name': 'Team name',
    'team.name.ph': 'e.g. VBC Sierre U20',
    'team.roster': 'Full player pool',
    'team.pool.hint': 'Every player of the team. For each match you choose who is present.',
    'team.number': 'No.',
    'team.playerName': 'First name (and surname)',
    'team.position': 'Position',
    'team.add': 'Add a player',
    'team.sort': 'Sort by number',
    'team.share': 'Share',
    'team.share.hint': 'Send the roster to the other coach so your season statistics stay aligned.',
    'team.new': 'New team',
    'team.delete': 'Delete this team',
    'team.delete.title': 'Delete the team “{name}”?',
    'team.delete.text': 'Matches already tracked are kept.',
    'team.merge': 'Merge with another team…',
    'team.merge.hint': 'When the same team exists twice on this tablet.',
    'team.merge.which': 'Which team to merge into “{name}”?',
    'team.merge.which.text': 'Its matches will be moved to “{name}”, then it will be deleted.',
    'team.merge.done': 'Teams merged: {what}',
    'team.merge.matches': '{n} match moved|{n} matches moved',
    'team.merge.added': '{n} player added|{n} players added',
    'team.unlink': 'Forget the linked team|Forget the {n} linked teams',
    'team.unlink.hint': 'At the next import the app will ask again whether the other tablet’s team is this one. Matches already imported do not change.',
    'team.unlink.done': 'Link forgotten',
    'team.remove.title': 'Delete {name}?',
    'team.remove.text': 'She has not played any match: she is simply erased from the pool.',
    'team.retire.title': 'Retire {name} from the pool?',
    'team.retire.text': 'She has played {n}: she is not erased, she moves to “Former players”. Her statistics stay in the matches and in the season, she is no longer offered for new matches, and you can bring her back whenever you like.',
    'team.retire.ok': 'Retire',
    'team.undo': 'Undo',
    'team.retire.done': '{name} moved to “Former players”',
    'team.former': 'Former players',
    'team.former.hint': 'No longer offered for new matches. Their statistics are kept.',
    'team.former.count': '{n} former|{n} former',
    'team.played': '{n} match played|{n} matches played',
    'team.reactivate': 'Bring back',
    'team.reactivate.done': '{name} is back in the pool',
    'team.removeBtn': 'Remove from the pool',
    'team.empty.title': 'Create your team',
    'team.empty.text': 'Add your players with their numbers: every action of the match can then be attributed to them in one tap.',
    'team.create': 'Create a team',
    'team.rows.empty': 'No players yet.',
    'team.more': 'More actions',
    'team.addFrom': 'Add from another team',
    'team.addFrom.title': 'Players from your other teams',
    'team.addFrom.text': 'Tap a player to add her to “{team}”. She stays the same person in both teams: her statistics are tracked per team and in total. Her number can be different here.',
    'team.addFrom.added': 'Added',
    'team.addFrom.done': 'Done',
    'team.also': 'also {teams}',
  },
});

export function mount(root, ctx) {
  let team = store.getTeam(store.settings.lastTeamId) || store.teams[0] || null;
  let saveTimer = 0;

  /* A player can belong to several teams (U18 and U20…): she keeps the same id
     everywhere, so her statistics can be added up. Number and position are per
     team; her name is hers, so a rename here is carried to the other teams. */
  const renamed = new Set();
  const otherTeams = () => store.teams.filter((x) => x.id !== team?.id);
  const alsoIn = (pid) => otherTeams().filter((x) => x.players.some((q) => q.id === pid));
  const teamLabel = (x) => x.name || '—';
  /** Players of the other teams that are not in this one yet. */
  function candidates() {
    const mine = new Set(team.players.map((p) => p.id));
    const seen = new Map();
    for (const x of otherTeams()) {
      for (const p of sortPlayers(x.players)) {
        if (mine.has(p.id) || !(p.name || p.number)) continue;
        if (seen.has(p.id)) seen.get(p.id).teams.push(teamLabel(x));
        else seen.set(p.id, { p, teams: [teamLabel(x)] });
      }
    }
    return [...seen.values()];
  }
  async function persist() {
    if (!team) return;
    await store.saveTeam(team);
    const ids = [...renamed];
    renamed.clear();
    for (const id of ids) {
      const me = team.players.find((p) => p.id === id);
      if (!me) continue;
      for (const x of alsoIn(id)) {
        const q = x.players.find((p) => p.id === id);
        if (q && q.name !== me.name) {
          q.name = me.name;
          await store.saveTeam(x);
        }
      }
    }
  }
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  };
  const flush = () => {
    clearTimeout(saveTimer);
    return persist();
  };

  async function bringBack(id) {
    const p = team?.players.find((x) => x.id === id);
    if (!p || p.active !== false) return;
    p.active = true;
    await flush();
    render();
    toast(t('team.reactivate.done', { name: p.name || '#' + p.number }), { tone: 'good' });
  }

  /** The same team typed twice on this tablet: its matches and players come into this one. */
  async function mergeWithAnother() {
    const others = otherTeams();
    const dropId =
      others.length === 1
        ? others[0].id
        : await chooseDialog({
            title: t('team.merge.which', { name: teamLabel(team) }),
            text: t('team.merge.which.text', { name: teamLabel(team) }),
            options: others.map((x) => ({ value: x.id, label: teamLabel(x), hint: tn('team.count', x.players.length) })),
          });
    const drop = store.getTeam(dropId);
    if (!drop) return;
    await flush();
    const moving = store.matches.filter((m) => m.teamId === drop.id).length;
    const answer = await askTeamMatch({ id: drop.id, name: drop.name, players: drop.players }, { into: team, matches: moving });
    if (!answer) return;
    const res = mergeTeams(team, drop, answer.players, store.matches);
    await store.saveTeam(team);
    for (const m of res.matches) await store.saveMatch(m);
    // files that still carry the dropped team's ids must land in this team from now on
    await store.saveLinks(relink(store.links, team, drop, answer.players));
    await store.deleteTeam(drop.id);
    await store.saveSettings({ lastTeamId: team.id });
    render();
    const what = [tn('team.merge.matches', res.matches.length), res.added.length ? tn('team.merge.added', res.added.length) : ''].filter(Boolean).join(', ');
    toast(t('team.merge.done', { what }), { tone: 'good', ms: 5000 });
  }

  /* A player who has played is never erased: she is retired (inactive) and can come back. */
  const current = () => team.players.filter((p) => p.active !== false);
  const former = () => team.players.filter((p) => p.active === false);
  const played = (p) => matchesPlayed(p.id, store.matches);
  const who = (p) => p.name || '#' + p.number;
  const countText = () => [tn('team.count', current().length), former().length ? tn('team.former.count', former().length) : ''].filter(Boolean).join(' · ');

  function formerRow(p) {
    const n = played(p);
    return html`<div class="tm-former-row" data-id="${p.id}">
      <b class="num">${p.number !== '' ? p.number : '–'}</b>
      <span class="tm-former-name">${p.name || '—'}</span>
      <span class="tm-former-played">${tn('team.played', n)}</span>
      <button class="btn btn-sm btn-soft" type="button" data-act="reactivate">${icon('undo', 18)}${t('team.reactivate')}</button>
      ${n ? '' : html`<button class="icon-btn tm-del" type="button" data-act="remove" aria-label="${t('common.delete')}">${icon('trash', 20)}</button>`}
    </div>`;
  }

  function row(p) {
    return html`<div class="tm-row" data-id="${p.id}">
      <input class="input tm-num num" inputmode="numeric" maxlength="3" data-f="number" value="${p.number}" placeholder="${t('team.number')}" aria-label="${t('team.number')}">
      <div class="tm-namewrap">
        <input class="input tm-name" data-f="name" value="${p.name}" placeholder="${t('team.playerName')}" autocapitalize="words" autocomplete="off" aria-label="${t('team.playerName')}">
        ${alsoIn(p.id).length ? html`<span class="tm-also">${icon('users', 14)}${t('team.also', { teams: alsoIn(p.id).map(teamLabel).join(', ') })}</span>` : ''}
      </div>
      <select class="select tm-pos" data-f="pos" aria-label="${t('team.position')}">
        ${POSITIONS.map((pos) => html`<option value="${pos}" ${p.pos === pos ? 'selected' : ''}>${t('pos.' + pos)}</option>`)}
      </select>
      <button class="icon-btn tm-del" type="button" data-act="remove" aria-label="${t('team.removeBtn')}">${icon('trash', 20)}</button>
    </div>`;
  }

  function render() {
    if (!team) {
      root.innerHTML = html`
        <header class="page-head"><div class="grow"><h1>${t('team.title')}</h1></div></header>
        <div class="page-body"><div class="empty">
          <div class="empty-art">${icon('users', 40)}</div>
          <h3>${t('team.empty.title')}</h3><p>${t('team.empty.text')}</p>
          <button class="btn btn-primary btn-lg" type="button" data-act="create">${icon('plus', 22)}${t('team.create')}</button>
        </div></div>`;
      return;
    }
    root.innerHTML = html`
      <header class="page-head">
        <div class="grow"><h1>${t('team.title')}</h1><p class="sub" id="tm-count">${countText()}</p></div>
        <select class="select tm-switch" data-act-change="switch" aria-label="${t('team.title')}">
          ${store.teams.map((x) => html`<option value="${x.id}" ${x.id === team.id ? 'selected' : ''}>${x.name || '—'}</option>`)}
          <option value="__new">＋ ${t('team.new')}</option>
        </select>
        <button class="btn btn-white" type="button" data-act="share">${icon('share', 20)}${t('team.share')}</button>
        <button class="icon-btn" type="button" data-act="more" aria-label="${t('team.more')}">${icon('dots', 24)}</button>
      </header>
      <div class="page-body">
        <div class="tm-wrap">
          <section class="card">
            <label class="field"><span>${t('team.name')}</span>
              <input class="input tm-teamname" data-f="teamname" value="${team.name}" placeholder="${t('team.name.ph')}" autocapitalize="words" autocomplete="off"></label>
          </section>
          <section class="card">
            <div class="row tm-rosterhead"><div class="card-title grow">${t('team.roster')}</div>
              <button class="btn btn-sm btn-ghost" type="button" data-act="sort">${t('team.sort')}</button></div>
            <p class="muted tm-poolhint">${t('team.pool.hint')}</p>
            <div class="tm-rows">
              ${current().length ? current().map(row) : html`<p class="muted tm-none">${t('team.rows.empty')}</p>`}
            </div>
            <button class="btn btn-soft btn-lg btn-block tm-add" type="button" data-act="add">${icon('plus', 22)}${t('team.add')}</button>
            ${candidates().length ? html`<button class="btn btn-ghost btn-block tm-addfrom" type="button" data-act="addfrom">${icon('users', 20)}${t('team.addFrom')}</button>` : ''}
          </section>
          ${former().length
            ? html`<section class="card tm-former">
                <div class="card-title">${t('team.former')} · ${former().length}</div>
                <p class="muted tm-poolhint">${t('team.former.hint')}</p>
                <div class="tm-former-rows">${sortPlayers(former()).map(formerRow)}</div>
              </section>`
            : ''}
        </div>
      </div>`;
  }

  const offInput = on(root, 'input', '[data-f]', (e, input) => {
    if (!team) return;
    const f = input.dataset.f;
    if (f === 'teamname') {
      team.name = input.value;
      const opt = root.querySelector('.tm-switch option:checked');
      if (opt) opt.textContent = team.name || '—';
    } else {
      const id = input.closest('.tm-row')?.dataset.id;
      const p = team.players.find((x) => x.id === id);
      if (!p) return;
      p[f] = f === 'number' ? input.value.replace(/\D/g, '').slice(0, 3) : input.value;
      if (f === 'name') renamed.add(p.id);
      if (f === 'number' && input.value !== p.number) input.value = p.number;
    }
    save();
  });
  const offChange = on(root, 'change', 'select', (e, sel) => {
    if (sel.dataset.actChange === 'switch') {
      if (sel.value === '__new') return createTeam();
      flush();
      team = store.getTeam(sel.value);
      store.saveSettings({ lastTeamId: team.id });
      render();
    } else if (sel.dataset.f === 'pos') {
      const p = team.players.find((x) => x.id === sel.closest('.tm-row')?.dataset.id);
      if (p) {
        p.pos = sel.value;
        save();
      }
    }
  });

  async function createTeam() {
    await flush();
    team = newTeam('');
    await store.saveTeam(team);
    await store.saveSettings({ lastTeamId: team.id });
    render();
    root.querySelector('.tm-teamname')?.focus();
  }

  const offClick = on(root, 'click', '[data-act]', async (e, b) => {
    const a = b.dataset.act;
    if (a === 'create' || a === 'newteam') {
      await createTeam();
    } else if (a === 'add') {
      const p = newPlayer('', '', '');
      team.players.push(p);
      save();
      root.querySelector('.tm-none')?.remove();
      root.querySelector('.tm-rows').insertAdjacentHTML('beforeend', row(p));
      root.querySelector('#tm-count').textContent = countText();
      const el = root.querySelector(`.tm-row[data-id="${p.id}"] .tm-num`);
      el?.focus();
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } else if (a === 'addfrom') {
      await flush();
      const list = candidates();
      const sheet = openSheet({
        title: t('team.addFrom.title'),
        wide: true,
        content: html`<p class="confirm-text">${t('team.addFrom.text', { team: teamLabel(team) })}</p>
          <div class="tm-pick">${list.map(
            ({ p, teams }) => html`<button class="tm-pickrow" type="button" data-pid="${p.id}">
              <span class="tm-picknum num">${p.number}</span>
              <span class="tm-pickname"><strong>${p.name || '—'}</strong><span>${teams.join(', ')}</span></span>
              <span class="tm-pickstate">${icon('plus', 20)}</span>
            </button>`
          )}</div>
          <button class="btn btn-primary btn-lg btn-block tm-pickdone" type="button" data-done>${t('team.addFrom.done')}</button>`,
        onClose: () => render(),
      });
      sheet.body.addEventListener('click', async (ev) => {
        if (ev.target.closest('[data-done]')) return sheet.close();
        const btn = ev.target.closest('[data-pid]');
        if (!btn || btn.disabled) return;
        const found = list.find((c) => c.p.id === btn.dataset.pid);
        if (!found || team.players.some((q) => q.id === found.p.id)) return;
        btn.disabled = true;
        btn.classList.add('added');
        btn.querySelector('.tm-pickstate').innerHTML = html`${icon('check', 20)}${t('team.addFrom.added')}`;
        team.players.push({ ...found.p });
        await store.saveTeam(team);
      });
    } else if (a === 'remove') {
      const id = b.closest('[data-id]')?.dataset.id;
      const p = team.players.find((x) => x.id === id);
      if (!p) return;
      const n = played(p);
      if (n) {
        // she has statistics: she leaves the pool without leaving the records
        const ok = await confirmDialog({ title: t('team.retire.title', { name: who(p) }), text: t('team.retire.text', { n: tn('n.matches', n) }), ok: t('team.retire.ok'), cancel: t('common.cancel') });
        if (!ok) return;
        p.active = false;
        await flush();
        render();
        toast(t('team.retire.done', { name: who(p) }), { action: t('team.undo'), onAction: () => bringBack(p.id), ms: 6000 });
        return;
      }
      if (p.name || p.number) {
        const ok = await confirmDialog({ title: t('team.remove.title', { name: who(p) }), text: t('team.remove.text'), ok: t('common.delete'), cancel: t('common.cancel'), danger: true });
        if (!ok) return;
      }
      team.players = team.players.filter((x) => x.id !== id);
      await flush();
      render();
    } else if (a === 'reactivate') {
      await bringBack(b.closest('[data-id]')?.dataset.id);
    } else if (a === 'sort') {
      team.players = sortPlayers(team.players);
      await flush();
      render();
    } else if (a === 'share') {
      await flush();
      exportTeam(team);
    } else if (a === 'more') {
      const sheet = openSheet({
        title: team.name || t('team.title'),
        content: html`<p class="confirm-text">${t('team.share.hint')}</p>
          <div class="choice-list">
            <button class="choice" type="button" data-m="new"><strong>${t('team.new')}</strong></button>
            ${otherTeams().length
              ? html`<button class="choice" type="button" data-m="merge"><strong>${t('team.merge')}</strong><span>${t('team.merge.hint')}</span></button>`
              : ''}
            ${store.linksTo(team.id).length
              ? html`<button class="choice" type="button" data-m="unlink"><strong>${tn('team.unlink', store.linksTo(team.id).length)}</strong><span>${t('team.unlink.hint')}</span></button>`
              : ''}
            <button class="choice choice-danger" type="button" data-m="delete"><strong>${t('team.delete')}</strong></button>
          </div>`,
      });
      sheet.body.addEventListener('click', async (ev) => {
        const m = ev.target.closest('[data-m]')?.dataset.m;
        if (!m) return;
        sheet.close();
        if (m === 'new') {
          await createTeam();
        } else if (m === 'merge') {
          await mergeWithAnother();
        } else if (m === 'unlink') {
          const mine = new Set(store.linksTo(team.id));
          await store.saveLinks(Object.fromEntries(Object.entries(store.links).filter(([id]) => !mine.has(id))));
          toast(t('team.unlink.done'));
        } else {
          const ok = await confirmDialog({ title: t('team.delete.title', { name: team.name || '—' }), text: t('team.delete.text'), ok: t('common.delete'), cancel: t('common.cancel'), danger: true });
          if (!ok) return;
          clearTimeout(saveTimer);
          await store.deleteTeam(team.id);
          team = store.teams[0] || null;
          await store.saveSettings({ lastTeamId: team?.id || '' });
          render();
          toast(t('common.delete') + ' ✓');
        }
      });
    }
  });

  render();
  return () => {
    offInput();
    offChange();
    offClick();
    flush();
  };
}
