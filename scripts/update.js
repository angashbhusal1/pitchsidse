const fs = require('fs');
const KEY = process.env.FOOTBALL_API_KEY;

async function main() {
  const res = await fetch('https://api.football-data.org/v4/competitions/PL/matches?status=SCHEDULED', {
    headers: { 'X-Auth-Token': KEY }
  });
  const json = await res.json();
  const fixtures = (json.matches || []).slice(0, 20).map(m => ({
    h: m.homeTeam.tla, a: m.awayTeam.tla, ko: m.utcDate,
    lg: 'Premier League', p: [33, 33, 34]
  }));
  const data = JSON.parse(fs.readFileSync('data.json', 'utf8'));
  data.fixtures = fixtures;
  fs.writeFileSync('data.json', JSON.stringify(data, null, 2));
  console.log('updated', fixtures.length, 'fixtures');
}
main();
