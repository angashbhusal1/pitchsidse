// Fetches standings and matches from football-data.org and writes JSON files
// that the site loads. Runs inside GitHub Actions, so the API key stays secret.
import fs from 'node:fs';

const KEY = process.env.FD_KEY;
const BASE = process.env.FD_BASE || 'https://api.football-data.org/v4';
const GAP = Number(process.env.FD_SLEEP ?? 7000); // free tier allows 10 requests/minute
const OUT = process.env.OUT_DIR || 'dist/data';

if (!KEY) {
  console.log('FD_KEY is not set. Skipping the data update; the site keeps its built-in snapshot.');
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  const r = await fetch(BASE + path, { headers: { 'X-Auth-Token': KEY } });
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  return r.json();
}

const COMPS = { PL: 'Premier League', PD: 'La Liga', SA: 'Serie A', CL: 'Champions League' };
const iso = (d) => d.toISOString().slice(0, 10);
const now = new Date();
const from = new Date(+now - 5 * 864e5);
const to = new Date(+now + 7 * 864e5);

try {
  const standings = { updated: now.toISOString(), leagues: {} };
  const matches = [];

  for (const [code, name] of Object.entries(COMPS)) {
    if (code !== 'CL') {
      const s = await get(`/competitions/${code}/standings`);
      const table = (s.standings.find((x) => x.type === 'TOTAL') || s.standings[0]).table;
      standings.leagues[name] = table.map((r) => ({
        pos: r.position, tla: r.team.tla, name: r.team.shortName || r.team.name,
        p: r.playedGames, w: r.won, d: r.draw, l: r.lost, pts: r.points,
      }));
      await sleep(GAP);
    }
    const m = await get(`/competitions/${code}/matches?dateFrom=${iso(from)}&dateTo=${iso(to)}`);
    for (const x of m.matches) {
      if (!x.homeTeam.tla || !x.awayTeam.tla) continue; // skip undecided fixtures
      const ft = x.score && x.score.fullTime;
      matches.push({
        id: x.id, ko: x.utcDate, status: x.status, lg: name,
        h: { tla: x.homeTeam.tla, name: x.homeTeam.shortName || x.homeTeam.name },
        a: { tla: x.awayTeam.tla, name: x.awayTeam.shortName || x.awayTeam.name },
        score: ft && ft.home !== null && ft.away !== null ? [ft.home, ft.away] : null,
      });
    }
    await sleep(GAP);
  }

  // "Big six" of this matchweek (Monday to Sunday, UTC): rank by table positions.
  const uniq = [...new Map(matches.map((m) => [m.id, m])).values()];
  const pos = {};
  Object.values(standings.leagues).forEach((t) => t.forEach((r) => (pos[r.tla] = r.pos)));
  const ws = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  ws.setUTCDate(ws.getUTCDate() - ((ws.getUTCDay() + 6) % 7));
  const we = new Date(+ws + 7 * 864e5);
  const week = uniq.filter((m) => new Date(m.ko) >= ws && new Date(m.ko) < we);
  const score = (m) => (m.lg === 'Champions League' ? 30 : 0) + (21 - (pos[m.h.tla] || 12)) + (21 - (pos[m.a.tla] || 12));
  const top = week.slice().sort((a, b) => score(b) - score(a)).slice(0, 6)
    .sort((a, b) => a.ko.localeCompare(b.ko)).map((m) => m.id);

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/standings.json`, JSON.stringify(standings));
  fs.writeFileSync(`${OUT}/matches.json`, JSON.stringify({
    updated: now.toISOString(), week: { from: ws.toISOString(), to: we.toISOString() }, top, matches: uniq,
  }));
  console.log(`Wrote standings for ${Object.keys(standings.leagues).length} leagues and ${uniq.length} matches.`);
} catch (e) {
  // Never fail the deploy because of the API: the site falls back to its snapshot.
  console.error('Data update failed:', e.message);
}
