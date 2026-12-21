/* VBCS Stats — demo data: a fictional team and a few simulated matches, so the
 * coaches can try the app (and so screens can be checked) without real data.
 * Deterministic: the same seed always produces the same matches.
 */
import { newTeam, newPlayer, newMatch, newSet, makeEvent, replay, setWinnerByRules, matchScore, nextSetDefaults, benchPlayers } from './model.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROSTER = [
  [1, 'Emma', 'S'], [3, 'Léa', 'OH'], [4, 'Chloé', 'MB'], [6, 'Manon', 'OPP'], [7, 'Inès', 'OH'], [8, 'Jade', 'MB'],
  [9, 'Louise', 'L'], [10, 'Alice', 'OH'], [11, 'Zoé', 'S'], [12, 'Nina', 'MB'], [14, 'Clara', 'OPP'], [15, 'Eva', 'OH'],
];

export function demoTeam(name = 'VBC Démo U20') {
  const team = newTeam(name);
  team.players = ROSTER.map(([n, nm, pos]) => newPlayer(n, nm, pos));
  team.demo = true;
  return team;
}

function pick(r, weighted) {
  const total = weighted.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [v, w] of weighted) {
    x -= w;
    if (x <= 0) return v;
  }
  return weighted[0][0];
}

const round = (n) => Math.round(n * 100) / 100;

/** Simulates one match. strength > 0.5 means our team is the better side. */
export function demoMatch(team, { opponent, date, place = 'Salle Omnisports', seed = 1, strength = 0.52, bestOf = 5, extras = true } = {}) {
  const r = rng(seed);
  const match = newMatch(team, { opponent, date, place, bestOf });
  match.demo = true;
  const starters = team.players.filter((p) => p.pos !== 'L').slice(0, 6).map((p) => p.id);
  const liberos = team.players.filter((p) => p.pos === 'L').map((p) => p.id);
  let t = Date.parse(date + 'T18:00:00') || Date.now();
  const ev = (set, type, fields) => {
    t += 20000 + Math.floor(r() * 25000);
    const e = makeEvent(type, fields);
    e.t = t;
    set.events.push(e);
  };
  // landing spots: on their half (x 9..18) for our balls, on ours (0..9) for theirs
  const onThem = () => ({ x: round(10 + r() * 7.6), y: round(0.4 + r() * 8.2) });
  const onUs = () => ({ x: round(0.4 + r() * 7.6), y: round(0.4 + r() * 8.2) });
  const outThem = () => (r() < 0.5 ? { x: round(18.3 + r() * 1.6), y: round(r() * 9) } : { x: round(11 + r() * 7), y: round(r() < 0.5 ? -0.4 - r() * 1.4 : 9.4 + r() * 1.4) });
  const outUs = () => (r() < 0.5 ? { x: round(-0.3 - r() * 1.6), y: round(r() * 9) } : { x: round(r() * 7), y: round(r() < 0.5 ? -0.4 - r() * 1.4 : 9.4 + r() * 1.4) });
  const hitFromUs = () => ({ x: round(6.4 + r() * 2.2), y: round(0.6 + r() * 7.8) });
  const hitFromThem = () => ({ x: round(9.4 + r() * 2.2), y: round(0.6 + r() * 7.8) });

  while (!matchScore(match).decided && match.sets.length < bestOf) {
    const d = nextSetDefaults(match);
    const set = newSet(match, { lineup: d.lineup || starters, liberos: d.liberos.length ? d.liberos : liberos, ourSide: d.ourSide, firstServe: match.sets.length ? d.firstServe : r() < 0.5 ? 'us' : 'them' });
    match.sets.push(set);
    let subbed = false;
    for (let guard = 0; guard < 120; guard++) {
      const st = replay(set);
      if (setWinnerByRules(match, set, st)) break;
      const court = st.lineup;
      const anyone = () => court[Math.floor(r() * 6)];
      const front = () => court[1 + Math.floor(r() * 3)];
      const receiver = () => (liberos.length && r() < 0.35 ? liberos[0] : court[[0, 4, 5][Math.floor(r() * 3)]]);
      if (!subbed && st.us + st.them === 24 && r() < 0.8) {
        const bench = benchPlayers(match, set, st);
        if (bench.length) {
          ev(set, 'sub', { out: court[3], in: bench[Math.floor(r() * bench.length)].id });
          subbed = true;
          continue;
        }
      }
      if (st.them - st.us >= 4 && st.timeouts.us < 2 && r() < 0.25) ev(set, 'timeout', { side: 'us' });
      if (st.us - st.them >= 4 && st.timeouts.them < 2 && r() < 0.25) ev(set, 'timeout', { side: 'them' });
      if (extras && r() < 0.3) {
        if (st.serving === 'us') ev(set, 'x_serve', { playerId: court[0], to: onThem() });
        if (r() < 0.6) ev(set, 'x_attack', { playerId: front(), from: hitFromUs(), to: onThem() });
      }
      const weWin = r() < (st.serving === 'us' ? strength - 0.06 : strength + 0.1);
      if (weWin) {
        const type = pick(r, st.serving === 'us'
          ? [['ace', 14], ['kill', 30], ['tip', 8], ['block', 12], ['opp_att_err', 20], ['opp_direct_err', 10]]
          : [['kill', 44], ['tip', 10], ['block', 8], ['opp_serve_err', 22], ['opp_att_err', 12], ['opp_direct_err', 6]]);
        if (type === 'ace') ev(set, type, { playerId: court[0], to: onThem() });
        else if (type === 'kill') ev(set, type, r() < 0.75 ? { playerId: front(), from: hitFromUs(), to: onThem() } : { playerId: front(), to: onThem() });
        else if (type === 'tip') ev(set, type, { playerId: front(), to: { x: round(9.6 + r() * 3.2), y: round(1 + r() * 7) } });
        else if (type === 'block') ev(set, type, { playerId: front(), to: { x: round(9.5 + r() * 2), y: round(1 + r() * 7) } });
        else if (type === 'opp_serve_err') ev(set, type, r() < 0.6 ? { to: outUs() } : {});
        else if (type === 'opp_att_err') ev(set, type, r() < 0.7 ? { to: outUs() } : {});
        else ev(set, type, {});
      } else {
        const type = pick(r, st.serving === 'us'
          ? [['serve_err', 22], ['opp_kill', 40], ['opp_tip', 8], ['opp_block', 8], ['att_err', 12], ['direct_err', 6], ['block_err', 6]]
          : [['rec_err', 16], ['opp_kill', 34], ['opp_tip', 8], ['opp_block', 10], ['att_err', 16], ['direct_err', 8], ['block_err', 8]]);
        if (type === 'serve_err') ev(set, type, r() < 0.7 ? { playerId: court[0], to: r() < 0.4 ? { x: round(8.7 + r() * 0.3), y: round(1 + r() * 7) } : outThem() } : { playerId: court[0] });
        else if (type === 'rec_err') ev(set, type, { playerId: receiver(), to: onUs() });
        else if (type === 'opp_kill') ev(set, type, r() < 0.7 ? { from: hitFromThem(), to: onUs() } : { to: onUs() });
        else if (type === 'opp_tip') ev(set, type, { to: { x: round(5.2 + r() * 3.2), y: round(1 + r() * 7) } });
        else if (type === 'opp_block') ev(set, type, { playerId: front(), to: { x: round(6.5 + r() * 2), y: round(1 + r() * 7) } });
        else if (type === 'att_err') ev(set, type, { playerId: front(), to: outThem() });
        else ev(set, type, { playerId: anyone() });
      }
    }
    set.finished = true;
  }
  match.done = true;
  match.updatedAt = t;
  return match;
}

/** A team plus three finished matches. */
export function demoData() {
  const team = demoTeam();
  const matches = [
    demoMatch(team, { opponent: 'VBC Martigny', date: '2026-11-07', seed: 11, strength: 0.55 }),
    demoMatch(team, { opponent: 'Volley Lutry', date: '2026-11-21', place: 'Lutry', seed: 29, strength: 0.47 }),
    demoMatch(team, { opponent: 'VBC Fully', date: '2026-12-12', seed: 53, strength: 0.52 }),
  ];
  return { team, matches };
}
