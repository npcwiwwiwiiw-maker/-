import { useState } from 'react';
import { ArrowLeft, Award, Play, RotateCcw, Shield } from 'lucide-react';
import type { LeagueState } from '../data/types';
import { calculateStandings, getNextPlayerMatch } from '../systems/league';
import { DiamondFrame, PipMeter, RibbonTag, RosetteBadge, RoundStepStrip } from './TacticalUI';
import { TeamLogo } from './TeamLogo';

interface LeagueHubProps {
  league: LeagueState;
  onBack: () => void;
  onPlayNextMatch: () => void;
  onViewCeremony: () => void;
  onUpdateMatchRules: (bestOf: 3 | 5, armorMode: boolean) => void;
  onResetSeason: () => void;
}

export function LeagueHub({
  league,
  onBack,
  onPlayNextMatch,
  onViewCeremony,
  onUpdateMatchRules,
  onResetSeason,
}: LeagueHubProps) {
  const [viewRound, setViewRound] = useState<number>(Math.min(league.currentRound, 7));
  const standings = calculateStandings(league.teams, league.matches);
  const teamMap = new Map(league.teams.map((t) => [t.id, t]));
  const nextMatch = getNextPlayerMatch(league);
  const roundMatches = league.matches.filter((m) => m.round === viewRound);
  const playerRow = standings.find((r) => teamMap.get(r.teamId)?.isPlayer);

  return (
    <div className="min-h-screen esports-grid-bg text-[#DCE4F0] flex flex-col">
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-white/15 bg-[#070E22]/95">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold bg-[#0B1530] border border-white/25 hover:border-[#38BDF8] text-white chamfer-sm transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับ</span>
        </button>
        <div className="flex items-center gap-2.5">
          <RibbonTag label={`ฤดูกาล ${league.seasonYear}`} tone="white" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white">
            ลีกสไนเปอร์ 8 ทีม
          </h1>
        </div>
        <button
          type="button"
          onClick={onResetSeason}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0B1530] border border-white/20 hover:border-rose-400 text-slate-300 hover:text-rose-300 chamfer-sm transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ฤดูกาลใหม่</span>
        </button>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Action Strip + Standings */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          {/* Next Match Highlight / Season Complete Banner */}
          <div className="bg-[#091430]/95 border border-white/25 chamfer-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
            {league.seasonComplete ? (
              <>
                <div className="flex items-center gap-4">
                  <RosetteBadge size={54} tone="gold">
                    <Award className="w-6 h-6 text-[#FDE68A]" />
                  </RosetteBadge>
                  <div>
                    <RibbonTag label="แข่งขันครบ 7 รอบ" tone="gold" />
                    <div className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5">
                      แชมป์ประจำฤดูกาล: {teamMap.get(league.championTeamId || '')?.name}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onViewCeremony}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#e8c653] border border-white/80 text-[#050814] font-display text-lg font-bold tracking-wide chamfer-slant whitespace-nowrap"
                >
                  <Award className="w-5 h-5" />
                  <span>พิธีมอบถ้วยแชมป์</span>
                </button>
              </>
            ) : nextMatch ? (
              <>
                <div className="flex items-center gap-4 min-w-0">
                  <DiamondFrame size={54} accent="white" active>
                    <TeamLogo
                      motif={teamMap.get(nextMatch.homeTeamId)?.logoMotif || 'crown'}
                      color="#38BDF8"
                      size={26}
                    />
                  </DiamondFrame>
                  <div className="min-w-0">
                    <div className="mb-1">
                      <RibbonTag label={`รอบที่ ${nextMatch.round} / 7`} value={`BO${league.bestOf}`} tone="cyan" />
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                      {teamMap.get(nextMatch.homeTeamId)?.name} ปะทะ{' '}
                      {teamMap.get(nextMatch.awayTeamId)?.name}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onPlayNextMatch}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#1D4ED8] hover:bg-[#2563EB] border-2 border-white/80 text-white font-display text-xl font-bold tracking-wide chamfer-slant whitespace-nowrap shadow-[0_0_24px_rgba(37,99,235,0.55)]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>ลงสนาม</span>
                </button>
              </>
            ) : null}
          </div>

          {/* Standings Table */}
          <div className="bg-[#070d20] border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold tracking-wide text-white">
                ตารางคะแนน 8 ทีม
              </h2>
              <span className="text-[11px] text-slate-400">
                ชนะ = 3 แต้ม · ตัดสินเท่ากัน: H2H / ผลต่างรอบ / HS / ดาเมจ
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] tracking-wide text-slate-400 bg-[#0a1228]">
                    <th className="py-2.5 px-3 w-10">#</th>
                    <th className="py-2.5 px-3">ทีม</th>
                    <th className="py-2.5 px-2 text-right">แข่ง</th>
                    <th className="py-2.5 px-2 text-right">ชนะ-แพ้</th>
                    <th className="py-2.5 px-2 text-right">ผลต่าง</th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">HS%</th>
                    <th className="py-2.5 px-2 text-right hidden sm:table-cell">แม่น%</th>
                    <th className="py-2.5 px-2 text-right hidden md:table-cell">ดาเมจ</th>
                    <th className="py-2.5 px-3 text-right text-[#F0D77D]">แต้ม</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {standings.map((row, idx) => {
                    const team = teamMap.get(row.teamId);
                    if (!team) return null;
                    return (
                      <tr
                        key={row.teamId}
                        className={`transition-colors ${
                          team.isPlayer
                            ? 'bg-[#007BFF]/15 text-white'
                            : 'hover:bg-slate-800/30 text-[#DCE4F0]'
                        }`}
                      >
                        <td className="py-3 px-3 font-mono tabular-nums font-bold text-slate-300">
                          {idx === 0 && row.played > 0 ? (
                            <span className="text-[#F0D77D]">1</span>
                          ) : (
                            idx + 1
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <TeamLogo motif={team.logoMotif} color={team.primaryColor} size={26} />
                            <div>
                              <div className="font-semibold text-sm leading-tight">
                                {team.name}
                                {team.isPlayer && (
                                  <span className="ml-1.5 text-[10px] font-bold text-[#00E5FF]">
                                    คุณ
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">{team.archetypeLabel}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums">{row.played}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums">
                          {row.wins}-{row.losses}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-mono tabular-nums ${
                            row.roundDiff > 0
                              ? 'text-emerald-400'
                              : row.roundDiff < 0
                              ? 'text-red-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {row.roundDiff > 0 ? `+${row.roundDiff}` : row.roundDiff}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums hidden sm:table-cell">
                          {row.headshotPct}%
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums hidden sm:table-cell">
                          {row.accuracyPct}%
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums hidden md:table-cell">
                          {row.damageDealt}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#F0D77D]">
                          {row.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Match Format Controls + Personal Season Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#070d20] border border-slate-800 p-4">
              <h3 className="font-display text-lg font-bold tracking-wide text-white mb-3">
                รูปแบบการแข่งขัน
              </h3>
              <div className="flex items-center gap-2 mb-3">
                {([3, 5] as const).map((bo) => (
                  <button
                    key={bo}
                    type="button"
                    onClick={() => onUpdateMatchRules(bo, league.armorMode)}
                    className={`flex-1 py-2 text-xs font-bold border transition-colors ${
                      league.bestOf === bo
                        ? 'bg-[#007BFF]/25 border-[#00E5FF] text-white'
                        : 'border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    ระบบ {bo} เกม (BO{bo})
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onUpdateMatchRules(league.bestOf, !league.armorMode)}
                className={`w-full flex items-center justify-between px-3 py-2 border text-xs font-semibold transition-colors ${
                  league.armorMode
                    ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#F0D77D]'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5" />
                  เสื้อเกราะแทคติคอล (+50)
                </span>
                <span>{league.armorMode ? 'เปิด' : 'ปิด'}</span>
              </button>
            </div>

            <div className="bg-[#081229]/92 border border-white/18 chamfer-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg font-bold tracking-wide text-white">
                  สถิติประจำฤดูกาลของคุณ
                </h3>
                <RibbonTag label="MVP" value={playerRow?.mvpScore || 0} tone="cobalt" />
              </div>
              <div className="space-y-2.5 text-xs">
                <PipMeter
                  value={playerRow?.headshotPct || 0}
                  max={100}
                  tone="gold"
                  height={8}
                  label="อัตราเฮดช็อต"
                  readout={`${playerRow?.headshotPct || 0}%`}
                />
                <PipMeter
                  value={playerRow?.accuracyPct || 0}
                  max={100}
                  tone="cyan"
                  height={8}
                  label="ความแม่นยำ"
                  readout={`${playerRow?.accuracyPct || 0}%`}
                />
                <div className="flex justify-between items-center pt-1 text-[11px] text-slate-300 border-t border-white/10">
                  <span>จำนวนสังหารรวม</span>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {playerRow?.kills || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: 7-Round Circle Method Schedule */}
        <aside className="lg:col-span-4 bg-[#081229]/92 border border-white/18 chamfer-sm flex flex-col">
          <div className="px-4 py-3 border-b border-white/12">
            <h2 className="font-display text-xl font-bold tracking-wide text-white">
              ตารางแข่ง 7 รอบ
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
              พบกันหมดรอบเดียว · รวม 28 นัด
            </p>
            <RoundStepStrip
              label="รอบ"
              total={7}
              active={viewRound}
              completedUpTo={league.matches.filter((m) => m.played).length > 0 ? Math.max(0, ...[1, 2, 3, 4, 5, 6, 7].filter((r) => league.matches.filter((m) => m.round === r).every((m) => m.played))) : 0}
              onSelect={(r) => setViewRound(r)}
            />
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto">
            {roundMatches.map((m) => {
              const home = teamMap.get(m.homeTeamId);
              const away = teamMap.get(m.awayTeamId);
              if (!home || !away) return null;
              return (
                <div
                  key={m.id}
                  className={`p-3.5 border ${
                    m.isPlayerMatch
                      ? 'bg-[#007BFF]/12 border-[#00E5FF]/60'
                      : 'bg-[#0a1228] border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <TeamLogo motif={home.logoMotif} color={home.primaryColor} size={22} />
                      <span
                        className={`font-semibold truncate ${
                          m.winnerId === home.id ? 'text-[#F0D77D]' : 'text-white'
                        }`}
                      >
                        {home.shortTag}
                      </span>
                    </div>
                    <div className="font-mono font-bold tabular-nums px-2 py-0.5 bg-[#050814] text-sm text-white shrink-0">
                      {m.played ? `${m.homeScore} : ${m.awayScore}` : 'VS'}
                    </div>
                    <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                      <span
                        className={`font-semibold truncate ${
                          m.winnerId === away.id ? 'text-[#F0D77D]' : 'text-white'
                        }`}
                      >
                        {away.shortTag}
                      </span>
                      <TeamLogo motif={away.logoMotif} color={away.primaryColor} size={22} />
                    </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 mt-2">
                    <span>{m.isPlayerMatch ? 'คู่ไฮไลต์เวทีหลัก' : 'จำลองการแข่ง'}</span>
                    <span>{m.played ? 'จบเกม' : `รอบที่ ${m.round}`}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </main>
    </div>
  );
}
