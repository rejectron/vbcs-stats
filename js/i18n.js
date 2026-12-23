/* VBCS Stats — French / English strings.
 * t('key') or t('key', { n: 3 }) with {n} placeholders.
 * Screens may register more strings with addStrings({ fr: {...}, en: {...} }).
 */
import { APP_NAME } from './appinfo.js';

const dict = {
  fr: {
    'app.name': '{app}',
    'app.update': 'Nouvelle version disponible',
    'app.folderLocked': 'Le dossier de sauvegarde « {name} » attend votre autorisation.',
    'n.matches': '{n} match|{n} matchs',
    'n.teams': '{n} équipe|{n} équipes',
    'n.rosters': '{n} effectif|{n} effectifs',
    'n.players': '{n} joueuse|{n} joueuses',
    'app.reload': 'Mettre à jour',
    'app.offlineReady': 'L’app est enregistrée sur la tablette : elle fonctionne sans réseau ✓',
    'nav.welcome': 'Écran d’accueil',
    'nav.matches': 'Matchs',
    'nav.season': 'Saison',
    'nav.team': 'Équipe',
    'nav.data': 'Données',
    'nav.settings': 'Réglages',

    'common.cancel': 'Annuler',
    'common.save': 'Enregistrer',
    'common.delete': 'Supprimer',
    'common.close': 'Fermer',
    'common.back': 'Retour',
    'common.ok': 'OK',
    'common.edit': 'Modifier',
    'common.us': 'Nous',
    'common.them': 'Adversaire',
    'common.set': 'Set',
    'common.sets': 'Sets',
    'common.total': 'Total',
    'common.team': 'Équipe',
    'common.unknown': 'Équipe / ?',
    'common.skip': 'Passer',
    'common.opponent': 'Adversaire',
    'common.vs': 'vs',
    'common.all': 'Tout',
    'common.player': 'Joueuse',
    'common.players': 'Joueuses',

    // event types — full label
    'type.ace': 'Ace',
    'type.kill': 'Attaque gagnante',
    'type.tip': 'Feinte gagnante',
    'type.block': 'Bloc gagnant',
    'type.serve_err': 'Faute de service',
    'type.rec_err': 'Faute de réception',
    'type.att_err': 'Faute d’attaque',
    'type.direct_err': 'Faute directe',
    'type.opp_ace': 'Ace adverse',
    'type.opp_kill': 'Attaque adverse gagnante',
    'type.opp_tip': 'Feinte adverse gagnante',
    'type.opp_block': 'Bloc adverse (attaque contrée)',
    'type.opp_serve_err': 'Faute de service adverse',
    'type.opp_att_err': 'Faute d’attaque adverse',
    'type.opp_direct_err': 'Faute directe adverse',
    'type.x_serve': 'Service en jeu',
    'type.x_attack': 'Attaque en jeu',
    'type.x_tip': 'Feinte en jeu',
    'type.x_free': 'Free ball',
    'type.x_opp_serve': 'Service adverse en jeu',
    'type.x_opp_attack': 'Attaque adverse défendue',
    'type.x_opp_tip': 'Feinte adverse défendue',
    'type.x_opp_free': 'Free ball adverse',
    // event types — button label (the panel already says whose action it is)
    'short.ace': 'Ace',
    'short.kill': 'Attaque',
    'short.tip': 'Feinte',
    'short.block': 'Bloc',
    'short.serve_err': 'Service',
    'short.rec_err': 'Réception',
    'short.att_err': 'Attaque',
    'short.direct_err': 'Faute directe',
    'short.opp_ace': 'Ace',
    'short.opp_kill': 'Attaque',
    'short.opp_tip': 'Feinte',
    'short.opp_block': 'Bloc',
    'short.opp_serve_err': 'Service',
    'short.opp_att_err': 'Attaque',
    'short.opp_direct_err': 'Faute directe',
    'short.x_serve': 'Service',
    'short.x_attack': 'Attaque',
    'short.x_tip': 'Feinte',
    'short.x_free': 'Free ball',
    'short.x_opp_serve': 'Service',
    'short.x_opp_attack': 'Attaque',
    'short.x_opp_tip': 'Feinte',
    'short.x_opp_free': 'Free ball',

    'pos.S': 'Passe',
    'pos.OH': 'Aile',
    'pos.MB': 'Centre',
    'pos.OPP': 'Diagonale',
    'pos.L': 'Libéro',
    'pos.': '—',
    'posShort.S': 'Passe',
    'posShort.OH': 'Aile',
    'posShort.MB': 'Centre',
    'posShort.OPP': 'Diag.',
    'posShort.L': 'Libéro',

    'meta.sub': 'Changement',
    'meta.timeout': 'Temps mort',
    'meta.rotfix': 'Rotation corrigée',
    'meta.servefix': 'Service corrigé',
    'meta.sideswitch': 'Changement de côté',
    'meta.adj': 'Score corrigé',
    'meta.adj.plus': '+1 {name} · hors stats',
    'meta.adj.minus': '−1 {name} · hors stats',
    'meta.final': 'Score final saisi',
    'meta.final.score': 'Score saisi {us} – {them} · hors stats',
  },

  en: {
    'app.name': '{app}',
    'app.update': 'New version available',
    'app.folderLocked': 'The backup folder “{name}” is waiting for your permission.',
    'n.matches': '{n} match|{n} matches',
    'n.teams': '{n} team|{n} teams',
    'n.rosters': '{n} roster|{n} rosters',
    'n.players': '{n} player|{n} players',
    'app.reload': 'Update',
    'app.offlineReady': 'The app is stored on this tablet: it works without a network ✓',
    'nav.welcome': 'Welcome screen',
    'nav.matches': 'Matches',
    'nav.season': 'Season',
    'nav.team': 'Team',
    'nav.data': 'Data',
    'nav.settings': 'Settings',

    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.close': 'Close',
    'common.back': 'Back',
    'common.ok': 'OK',
    'common.edit': 'Edit',
    'common.us': 'Us',
    'common.them': 'Opponent',
    'common.set': 'Set',
    'common.sets': 'Sets',
    'common.total': 'Total',
    'common.team': 'Team',
    'common.unknown': 'Team / ?',
    'common.skip': 'Skip',
    'common.opponent': 'Opponent',
    'common.vs': 'vs',
    'common.all': 'All',
    'common.player': 'Player',
    'common.players': 'Players',

    'type.ace': 'Ace',
    'type.kill': 'Attack kill',
    'type.tip': 'Tip kill',
    'type.block': 'Block point',
    'type.serve_err': 'Service error',
    'type.rec_err': 'Reception error',
    'type.att_err': 'Attack error',
    'type.direct_err': 'Direct fault',
    'type.opp_ace': 'Opponent ace',
    'type.opp_kill': 'Opponent attack kill',
    'type.opp_tip': 'Opponent tip kill',
    'type.opp_block': 'Opponent block (we got stuffed)',
    'type.opp_serve_err': 'Opponent service error',
    'type.opp_att_err': 'Opponent attack error',
    'type.opp_direct_err': 'Opponent direct fault',
    'type.x_serve': 'Serve in play',
    'type.x_attack': 'Attack in play',
    'type.x_tip': 'Tip in play',
    'type.x_free': 'Free ball',
    'type.x_opp_serve': 'Opponent serve in play',
    'type.x_opp_attack': 'Opponent attack dug',
    'type.x_opp_tip': 'Opponent tip dug',
    'type.x_opp_free': 'Opponent free ball',
    'short.ace': 'Ace',
    'short.kill': 'Attack',
    'short.tip': 'Tip',
    'short.block': 'Block',
    'short.serve_err': 'Serve',
    'short.rec_err': 'Reception',
    'short.att_err': 'Attack',
    'short.direct_err': 'Direct fault',
    'short.opp_ace': 'Ace',
    'short.opp_kill': 'Attack',
    'short.opp_tip': 'Tip',
    'short.opp_block': 'Block',
    'short.opp_serve_err': 'Serve',
    'short.opp_att_err': 'Attack',
    'short.opp_direct_err': 'Direct fault',
    'short.x_serve': 'Serve',
    'short.x_attack': 'Attack',
    'short.x_tip': 'Tip',
    'short.x_free': 'Free ball',
    'short.x_opp_serve': 'Serve',
    'short.x_opp_attack': 'Attack',
    'short.x_opp_tip': 'Tip',
    'short.x_opp_free': 'Free ball',

    'pos.S': 'Setter',
    'pos.OH': 'Outside',
    'pos.MB': 'Middle',
    'pos.OPP': 'Opposite',
    'pos.L': 'Libero',
    'pos.': '—',
    'posShort.S': 'Setter',
    'posShort.OH': 'Outs.',
    'posShort.MB': 'Middle',
    'posShort.OPP': 'Opp.',
    'posShort.L': 'Libero',

    'meta.sub': 'Substitution',
    'meta.timeout': 'Time-out',
    'meta.rotfix': 'Rotation corrected',
    'meta.servefix': 'Serve corrected',
    'meta.sideswitch': 'Change of ends',
    'meta.adj': 'Score corrected',
    'meta.adj.plus': '+1 {name} · not in stats',
    'meta.adj.minus': '−1 {name} · not in stats',
    'meta.final': 'Final score entered',
    'meta.final.score': 'Score entered {us} – {them} · not in stats',
  },
};

let lang = 'fr';

export const getLang = () => lang;
export function setLang(l) {
  lang = dict[l] ? l : 'fr';
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

export function addStrings(more) {
  for (const l of Object.keys(more)) Object.assign((dict[l] ||= {}), more[l]);
}

export function t(key, vars) {
  let s = dict[lang]?.[key] ?? dict.fr[key] ?? dict.en[key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s.replaceAll('{app}', APP_NAME); // the app's name can be written {app} in any text
}

/**
 * Text that depends on a count. The string holds both forms, "one|many":
 * t('n.matches') = '{n} match|{n} matchs'. French uses the first form for 0 and 1,
 * English for 1 only.
 */
export function tn(key, n, vars) {
  const forms = t(key, { ...vars, n }).split('|');
  const many = lang === 'en' ? n !== 1 : n >= 2;
  return (many && forms[1]) || forms[0];
}

/** Keys present in one language but not the other (used by the tests). */
export function missingStrings() {
  const fr = Object.keys(dict.fr);
  const en = Object.keys(dict.en);
  return { missingInEn: fr.filter((k) => !(k in dict.en)), missingInFr: en.filter((k) => !(k in dict.fr)) };
}
