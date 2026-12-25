import type {
  HallOfFameEntry,
  LeagueState,
  MatchRecord,
  MatchStatsSide,
  StandingRow,
  TeamSpec,
} from '../data/types';

export function emptyStatsSide(): MatchStatsSide {
  return {
    roundsWon: 0,
    kills: 0,
    deaths: 0,
    shotsFired: 0,
    shotsHit: 0,
    headshots: 0,
    damageDealt: 0,
    quickShots: 0,
  };
}

/**
 * Standard Circle Method Single Round-Robin scheduler.
 * For N = 8 teams: guarantees exactly N - 1 = 7 rounds, N / 2 = 4 matches per round,
 * 28 unique matches total, every pair plays exactly once, zero self-matches.
 */
export function generateRoundRobinSchedule(
  teams: TeamSpec[],
  bestOf: 3 | 5 = 5
): MatchRecord[] {
  const n = teams.length;
  if (n < 2 || n % 2 !== 0) {
    throw new Error(`Circle method requires an even number of teams >= 2 (got ${n})`);
  }
  const rounds = n - 1;
  const half = n / 2;
  const rotation = teams.map((t) => t.id);
  const matches: MatchRecord[] = [];

  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < half; i++) {
      let homeId = rotation[i];
      let awayId = rotation[n - 1 - i];
      // Alternate home/away for fairness across rounds
      if ((r + i) % 2 === 1) {
        [homeId, awayId] = [awayId, homeId];
      }
      const homeTeam = teams.find((t) => t.id === homeId);
      const awayTeam = teams.find((t) => t.id === awayId);
      matches.push({
        id: `r${r + 1}_m${i + 1}`,
        round: r + 1,
        matchIndexInRound: i,
        homeTeamId: homeId,
        awayTeamId: awayId,
        played: false,
        winnerId: null,
        homeScore: 0,
        awayScore: 0,
        homeStats: emptyStatsSide(),
        awayStats: emptyStatsSide(),
        isPlayerMatch: Boolean(homeTeam?.isPlayer || awayTeam?.isPlayer),
        bestOf,
      });
    }
    // Fix index 0, rotate the remaining elements clockwise by 1
    const last = rotation.pop()!;
    rotation.splice(1, 0, last);
  }

  return matches;
}

export function createNewLeague(
  teams: TeamSpec[],
  seasonYear = 2026,
  bestOf: 3 | 5 = 5,
  armorMode = false,
  hallOfFame: HallOfFameEntry[] = []
): LeagueState {
  return {
    seasonYear,
    currentRound: 1,
    bestOf,
    armorMode,
    teams,
    matches: generateRoundRobinSchedule(teams, bestOf),
    hallOfFame,
    seasonComplete: false,
    championTeamId: null,
  };
}

/**
 * Deterministic-seedable PRNG helper for realistic AI-vs-AI match simulation.
 */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function simulateMatchResult(
  match: MatchRecord,
  homeTeam: TeamSpec,
  awayTeam: TeamSpec,
  seedOffset = Date.now()
): MatchRecord {
  const rand = seededRandom(
    seedOffset ^
      match.round * 7919 ^
      (match.matchIndexInRound + 1) * 104729
  );
  const roundsToWin = Math.ceil(match.bestOf / 2);

  // Logistic win probability per round from team power ratings
  const diff = homeTeam.powerRating - awayTeam.powerRating;
  const homeRoundProb = 1 / (1 + Math.pow(10, -diff / 14));

  let homeScore = 0;
  let awayScore = 0;
  const homeStats = emptyStatsSide();
  const awayStats = emptyStatsSide();

  while (homeScore < roundsToWin && awayScore < roundsToWin) {
    const homeWonRound = rand() < homeRoundProb;
    const hShots = 2 + Math.floor(rand() * 4);
    const aShots = 2 + Math.floor(rand() * 4);
    homeStats.shotsFired += hShots;
    awayStats.shotsFired += aShots;

    if (homeWonRound) {
      homeScore++;
      homeStats.kills++;
      awayStats.deaths++;
      const isHS = rand() < 0.25 + (homeTeam.aiSkill - 0.5) * 0.35;
      if (isHS) homeStats.headshots++;
      homeStats.shotsHit += Math.min(hShots, isHS ? 1 : 1 + Math.floor(rand() * 2));
      homeStats.damageDealt += isHS ? 120 + Math.floor(rand() * 45) : 100 + Math.floor(rand() * 24);
      awayStats.shotsHit += Math.min(aShots, Math.floor(rand() * 2));
      awayStats.damageDealt += Math.floor(rand() * 78);
      if (rand() < 0.35 && homeTeam.archetype === 'aggro_quickscope') homeStats.quickShots++;
    } else {
      awayScore++;
      awayStats.kills++;
      homeStats.deaths++;
      const isHS = rand() < 0.25 + (awayTeam.aiSkill - 0.5) * 0.35;
      if (isHS) awayStats.headshots++;
      awayStats.shotsHit += Math.min(aShots, isHS ? 1 : 1 + Math.floor(rand() * 2));
      awayStats.damageDealt += isHS ? 120 + Math.floor(rand() * 45) : 100 + Math.floor(rand() * 24);
      homeStats.shotsHit += Math.min(hShots, Math.floor(rand() * 2));
      homeStats.damageDealt += Math.floor(rand() * 78);
      if (rand() < 0.35 && awayTeam.archetype === 'aggro_quickscope') awayStats.quickShots++;
    }
  }

  homeStats.roundsWon = homeScore;
  awayStats.roundsWon = awayScore;

  return {
    ...match,
    played: true,
    winnerId: homeScore > awayScore ? homeTeam.id : awayTeam.id,
    homeScore,
    awayScore,
    homeStats,
    awayStats,
  };
}

/**
 * Head-to-head point lookup between a group of tied teams.
 */
function getHeadToHeadPoints(teamId: string, tiedSet: Set<string>, matches: MatchRecord[]): number {
  let pts = 0;
  for (const m of matches) {
    if (!m.played || !m.winnerId) continue;
    if (tiedSet.has(m.homeTeamId) && tiedSet.has(m.awayTeamId)) {
      if (m.winnerId === teamId) pts += 3;
    }
  }
  return pts;
}

/**
 * Calculates standings with strict tiebreaker order:
 * 1. Points (Win = 3)
 * 2. Head-to-Head among tied teams
 * 3. Round Differential (Rounds For - Rounds Against)
 * 4. Headshots
 * 5. Accuracy %
 * 6. Total Damage Dealt
 */
export function calculateStandings(
  teams: TeamSpec[],
  matches: MatchRecord[]
): StandingRow[] {
  const map = new Map<string, StandingRow>();
  for (const t of teams) {
    map.set(t.id, {
      teamId: t.id,
      played: 0,
      wins: 0,
      losses: 0,
      points: 0,
      roundsFor: 0,
      roundsAgainst: 0,
      roundDiff: 0,
      kills: 0,
      headshots: 0,
      shotsFired: 0,
      shotsHit: 0,
      accuracyPct: 0,
      headshotPct: 0,
      damageDealt: 0,
      mvpScore: 0,
    });
  }

  for (const m of matches) {
    if (!m.played || !m.winnerId) continue;
    const h = map.get(m.homeTeamId);
    const a = map.get(m.awayTeamId);
    if (!h || !a) continue;

    h.played++;
    a.played++;
    h.roundsFor += m.homeScore;
    h.roundsAgainst += m.awayScore;
    a.roundsFor += m.awayScore;
    a.roundsAgainst += m.homeScore;

    if (m.winnerId === m.homeTeamId) {
      h.wins++;
      h.points += 3;
      a.losses++;
    } else {
      a.wins++;
      a.points += 3;
      h.losses++;
    }

    h.kills += m.homeStats.kills;
    h.headshots += m.homeStats.headshots;
    h.shotsFired += m.homeStats.shotsFired;
    h.shotsHit += m.homeStats.shotsHit;
    h.damageDealt += m.homeStats.damageDealt;

    a.kills += m.awayStats.kills;
    a.headshots += m.awayStats.headshots;
    a.shotsFired += m.awayStats.shotsFired;
    a.shotsHit += m.awayStats.shotsHit;
    a.damageDealt += m.awayStats.damageDealt;
  }

  const rows = Array.from(map.values()).map((r) => {
    r.roundDiff = r.roundsFor - r.roundsAgainst;
    r.accuracyPct = r.shotsFired > 0 ? Math.round((r.shotsHit / r.shotsFired) * 100) : 0;
    r.headshotPct = r.kills > 0 ? Math.round((r.headshots / r.kills) * 100) : 0;
    r.mvpScore = Math.round(
      r.points * 35 + r.kills * 12 + r.headshots * 18 + r.roundDiff * 8 + r.damageDealt * 0.08
    );
    return r;
  });

  // Compute point-group sets for Head-to-Head tiebreaker
  const ptsBuckets = new Map<number, Set<string>>();
  for (const r of rows) {
    if (!ptsBuckets.has(r.points)) ptsBuckets.set(r.points, new Set());
    ptsBuckets.get(r.points)!.add(r.teamId);
  }

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const bucket = ptsBuckets.get(a.points);
    if (bucket && bucket.size >= 2) {
      const h2hA = getHeadToHeadPoints(a.teamId, bucket, matches);
      const h2hB = getHeadToHeadPoints(b.teamId, bucket, matches);
      if (h2hB !== h2hA) return h2hB - h2hA;
    }
    if (b.roundDiff !== a.roundDiff) return b.roundDiff - a.roundDiff;
    if (b.headshots !== a.headshots) return b.headshots - a.headshots;
    if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct;
    return b.damageDealt - a.damageDealt;
  });

  return rows;
}

export function getNextPlayerMatch(league: LeagueState): MatchRecord | null {
  if (league.seasonComplete) return null;
  const roundMatches = league.matches.filter(
    (m) => m.round === league.currentRound && m.isPlayerMatch && !m.played
  );
  if (roundMatches.length > 0) return roundMatches[0];
  return league.matches.find((m) => m.isPlayerMatch && !m.played) ?? null;
}

export function recordMatchAndSimulateRound(
  league: LeagueState,
  completedMatchId: string,
  winnerId: string,
  homeScore: number,
  awayScore: number,
  homeStats: MatchStatsSide,
  awayStats: MatchStatsSide
): LeagueState {
  const teamMap = new Map(league.teams.map((t) => [t.id, t]));
  const targetMatch = league.matches.find((m) => m.id === completedMatchId);
  const roundNum = targetMatch ? targetMatch.round : league.currentRound;

  const updatedMatches = league.matches.map((m) => {
    if (m.id === completedMatchId) {
      return {
        ...m,
        played: true,
        winnerId,
        homeScore,
        awayScore,
        homeStats: { ...homeStats, roundsWon: homeScore },
        awayStats: { ...awayStats, roundsWon: awayScore },
      };
    }
    if (m.round === roundNum && !m.played && !m.isPlayerMatch) {
      const ht = teamMap.get(m.homeTeamId);
      const at = teamMap.get(m.awayTeamId);
      if (ht && at) {
        return simulateMatchResult(m, ht, at, league.seasonYear * 997 + roundNum * 31);
      }
    }
    return m;
  });

  const maxRounds = league.teams.length - 1;
  const nextRoundMatches = updatedMatches.filter((m) => m.round === roundNum && !m.played);
  let nextRound = league.currentRound;
  let seasonComplete = league.seasonComplete;
  let championTeamId = league.championTeamId;
  let hallOfFame = [...league.hallOfFame];

  if (nextRoundMatches.length === 0) {
    if (roundNum >= maxRounds) {
      seasonComplete = true;
      nextRound = maxRounds + 1;
      const standings = calculateStandings(league.teams, updatedMatches);
      if (standings.length > 0) {
        const champRow = standings[0];
        championTeamId = champRow.teamId;
        const champTeam = teamMap.get(champRow.teamId);
        if (champTeam && !hallOfFame.some((h) => h.seasonYear === league.seasonYear)) {
          hallOfFame.unshift({
            seasonYear: league.seasonYear,
            championTeamId: champTeam.id,
            championName: champTeam.name,
            championTag: champTeam.shortTag,
            championColor: champTeam.primaryColor,
            championOutfit: champTeam.character.topStyle,
            championHair: champTeam.character.hairstyle,
            championSkin: champTeam.character.skinTone,
            points: champRow.points,
            record: `${champRow.wins}W-${champRow.losses}L`,
            mvpScore: champRow.mvpScore,
            wonByPlayer: champTeam.isPlayer,
          });
        }
      }
    } else {
      nextRound = roundNum + 1;
    }
  }

  return {
    ...league,
    currentRound: nextRound,
    matches: updatedMatches,
    seasonComplete,
    championTeamId,
    hallOfFame,
  };
}
