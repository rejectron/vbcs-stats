/* Bloc-Notes — which season a match belongs to. Pure functions, no DOM.
 *
 * A season is named by the year it starts in: 2026 is the season 2026-2027. It runs from
 * 1 July to 30 June, so summer friendlies open the season that follows. A match belongs to
 * the season of its date; `match.season` (a start year) overrides that when the coach says so.
 */
export const SEASON_START_MONTH = 7; // July

const isYear = (y) => Number.isInteger(y) && y >= 1950 && y <= 2150;

/** '2026-12-12' → 2026, '2027-05-01' → 2026. null when there is no usable date. */
export function seasonOfDate(iso) {
  const m = /^(\d{4})-(\d{2})/.exec(iso || '');
  if (!m) return null;
  const year = Number(m[1]);
  return isYear(year) ? (Number(m[2]) >= SEASON_START_MONTH ? year : year - 1) : null;
}

/** Season of a match: what the coach chose, else its date, else the day it was created. */
export function seasonOf(match) {
  if (isYear(match.season)) return match.season;
  const byDate = seasonOfDate(match.date);
  if (byDate != null) return byDate;
  const d = new Date(match.createdAt || Date.now());
  return d.getMonth() + 1 >= SEASON_START_MONTH ? d.getFullYear() : d.getFullYear() - 1;
}

/** Puts a match in a season. Choosing the season of its date simply follows the date again. */
export function setSeason(match, year) {
  if (isYear(year) && year !== seasonOfDate(match.date)) match.season = year;
  else delete match.season;
  return match;
}

export const seasonLabel = (year) => `${year}-${year + 1}`;

/** The seasons these matches cover, newest first. */
export const seasonsOf = (matches) => [...new Set(matches.map(seasonOf))].sort((a, b) => b - a);

/** The matches of one season; every match when `year` is null (all seasons). */
export const inSeason = (matches, year) => (year == null ? matches : matches.filter((m) => seasonOf(m) === year));

/** [{ season, matches }] newest season first; the matches keep the order they came in. */
export const groupBySeason = (matches) => seasonsOf(matches).map((season) => ({ season, matches: inSeason(matches, season) }));
