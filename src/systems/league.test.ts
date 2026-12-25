import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PLAYER_CHARACTER, createDefaultTeams } from '../data/catalog';
import {
  calculateStandings,
  createNewLeague,
  emptyStatsSide,
  generateRoundRobinSchedule,
  recordMatchAndSimulateRound,
} from './league';

test('Circle method creates exactly 7 rounds, 4 matches per round, 28 unique matches with no duplicates', () => {
  const teams = createDefaultTeams(DEFAULT_PLAYER_CHARACTER);
  assert.equal(teams.length, 8);

  const schedule = generateRoundRobinSchedule(teams, 5);
  assert.equal(schedule.length, 28);

  // Every round 1..7 has exactly 4 matches and every team plays exactly once per round
  for (let r = 1; r <= 7; r++) {
    const roundMatches = schedule.filter((m) => m.round === r);
    assert.equal(roundMatches.length, 4);
    const seen = new Set<string>();
    for (const m of roundMatches) {
      assert.notEqual(m.homeTeamId, m.awayTeamId);
      assert.equal(seen.has(m.homeTeamId), false);
      assert.equal(seen.has(m.awayTeamId), false);
      seen.add(m.homeTeamId);
      seen.add(m.awayTeamId);
    }
    assert.equal(seen.size, 8);
  }

  // Every unordered pair appears exactly once
  const pairSet = new Set<string>();
  for (const m of schedule) {
    const key = [m.homeTeamId, m.awayTeamId].sort().join('::');
    assert.equal(pairSet.has(key), false, `Duplicate pair found: ${key}`);
    pairSet.add(key);
  }
  assert.equal(pairSet.size, 28);
});

test('Standings tiebreaker resolves by points, head-to-head, round diff, headshots, damage', () => {
  const teams = createDefaultTeams(DEFAULT_PLAYER_CHARACTER);
  const t0 = teams[0].id;
  const t1 = teams[1].id;
  const matches = [
    {
      id: 'm1',
      round: 1,
      matchIndexInRound: 0,
      homeTeamId: t0,
      awayTeamId: t1,
      played: true,
      winnerId: t1, // t1 beat t0 head-to-head
      homeScore: 1,
      awayScore: 3,
      homeStats: { ...emptyStatsSide(), roundsWon: 1, kills: 1, headshots: 1, damageDealt: 120 },
      awayStats: { ...emptyStatsSide(), roundsWon: 3, kills: 3, headshots: 0, damageDealt: 300 },
      isPlayerMatch: true,
      bestOf: 5 as const,
    },
    {
      id: 'm2',
      round: 2,
      matchIndexInRound: 0,
      homeTeamId: t0,
      awayTeamId: teams[2].id,
      played: true,
      winnerId: t0,
      homeScore: 3,
      awayScore: 0,
      homeStats: { ...emptyStatsSide(), roundsWon: 3, kills: 3, headshots: 3, damageDealt: 450 },
      awayStats: { ...emptyStatsSide(), roundsWon: 0, kills: 0, headshots: 0, damageDealt: 0 },
      isPlayerMatch: true,
      bestOf: 5 as const,
    },
    {
      id: 'm3',
      round: 2,
      matchIndexInRound: 1,
      homeTeamId: t1,
      awayTeamId: teams[2].id,
      played: true,
      winnerId: teams[2].id,
      homeScore: 2,
      awayScore: 3,
      homeStats: { ...emptyStatsSide(), roundsWon: 2, kills: 2, headshots: 0, damageDealt: 210 },
      awayStats: { ...emptyStatsSide(), roundsWon: 3, kills: 3, headshots: 1, damageDealt: 340 },
      isPlayerMatch: false,
      bestOf: 5 as const,
    },
  ];

  // t0, t1, t2 all have 3 points! Each beat 1 other in the 3-way circle (each H2H=3 pts).
  // So tiebreaker falls through to Round Diff: t0 = +1, t1 = +1, t2 = -2.
  // Between t0 (+1, 4 HS) and t1 (+1, 0 HS): t0 ranks above t1!
  const standings = calculateStandings(teams, matches);
  assert.equal(standings[0].teamId, t0);
  assert.equal(standings[1].teamId, t1);
  assert.equal(standings[2].teamId, teams[2].id);
});

test('Playing through all 7 rounds completes the season and crowns a Hall of Fame champion', () => {
  const teams = createDefaultTeams(DEFAULT_PLAYER_CHARACTER);
  let league = createNewLeague(teams, 2026, 3, false, []);

  for (let r = 1; r <= 7; r++) {
    const pm = league.matches.find((m) => m.round === r && m.isPlayerMatch)!;
    assert.ok(pm);
    const homeIsPlayer = pm.homeTeamId === 'team_player';
    league = recordMatchAndSimulateRound(
      league,
      pm.id,
      'team_player',
      homeIsPlayer ? 2 : 0,
      homeIsPlayer ? 0 : 2,
      { ...emptyStatsSide(), kills: homeIsPlayer ? 2 : 0, headshots: homeIsPlayer ? 1 : 0, damageDealt: 240 },
      { ...emptyStatsSide(), kills: homeIsPlayer ? 0 : 2, headshots: homeIsPlayer ? 0 : 1, damageDealt: 240 }
    );
  }

  assert.equal(league.seasonComplete, true);
  assert.equal(league.championTeamId, 'team_player');
  assert.equal(league.hallOfFame.length, 1);
  assert.equal(league.hallOfFame[0].wonByPlayer, true);
  assert.equal(league.matches.every((m) => m.played), true);
});
