import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from './audio/sound';
import { AudioControls } from './components/AudioControls';
import { ChampionCeremony } from './components/ChampionCeremony';
import { CharacterCreator } from './components/CharacterCreator';
import { LeagueHub } from './components/LeagueHub';
import { MainMenu } from './components/MainMenu';
import { MatchScreen } from './components/MatchScreen';
import { TrophyShowcase } from './components/TrophyShowcase';
import { createDefaultTeams } from './data/catalog';
import {
  loadSaveData,
  persistSaveData,
  syncPlayerCharIntoLeague,
} from './data/storage';
import { GunShopModal, hydrateEconomyState, subscribeEconomy } from './guns';
import type {
  AudioSettings,
  CharacterConfig,
  LeagueState,
  MatchStatsSide,
  SaveData,
  ScreenId,
} from './data/types';
import {
  createNewLeague,
  getNextPlayerMatch,
  recordMatchAndSimulateRound,
} from './systems/league';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'arena';
    }
    return 'title';
  });
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [armoryModalOpen, setArmoryModalOpen] = useState(false);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);

  // Sync SHOTS economy store with React save state bidirectionally
  useEffect(() => {
    hydrateEconomyState({
      shots: save.shots,
      unlockedSkins: save.unlockedSkins,
      equippedSkinId: save.equippedSkinId,
    });
    return subscribeEconomy((econ) => {
      setSave((prev) => {
        if (
          prev.shots === econ.shots &&
          prev.equippedSkinId === econ.equippedSkinId &&
          prev.unlockedSkins.length === econ.unlockedSkins.length &&
          prev.unlockedSkins.every((s, idx) => s === econ.unlockedSkins[idx])
        ) {
          return prev;
        }
        const nextChar = { ...prev.playerCharacter, gunSkinId: econ.equippedSkinId };
        return {
          ...prev,
          shots: econ.shots,
          unlockedSkins: econ.unlockedSkins,
          equippedSkinId: econ.equippedSkinId,
          playerCharacter: nextChar,
          league: syncPlayerCharIntoLeague(prev.league, nextChar),
        };
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist save state automatically to localStorage
  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  // Keep Web Audio engine synchronized
  useEffect(() => {
    audioEngine.applySettings(save.audio);
  }, [save.audio]);

  // Sync body dataset state for accessibility & automated test awareness
  useEffect(() => {
    if (screen === 'arena') {
      document.body.dataset.state = 'playing';
    } else if (screen === 'ceremony') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen]);

  const handleUpdateCharacter = useCallback((nextChar: CharacterConfig) => {
    setSave((prev) => ({
      ...prev,
      playerCharacter: nextChar,
      league: syncPlayerCharIntoLeague(prev.league, nextChar),
    }));
  }, []);

  const handleUpdateAudio = useCallback((nextAudio: AudioSettings) => {
    setSave((prev) => ({ ...prev, audio: nextAudio }));
  }, []);

  const handleToggleMute = useCallback(() => {
    audioEngine.unlock();
    setSave((prev) => ({
      ...prev,
      audio: { ...prev.audio, muted: !prev.audio.muted },
    }));
  }, []);

  const handlePlayNextMatch = useCallback(() => {
    audioEngine.unlock();
    const next = getNextPlayerMatch(save.league);
    if (!next) {
      setScreen(save.league.seasonComplete ? 'ceremony' : 'league');
      return;
    }
    setActiveMatchId(next.id);
    setScreen('arena');
  }, [save.league]);

  const handleUpdateMatchRules = useCallback((bestOf: 3 | 5, armorMode: boolean) => {
    setSave((prev) => ({
      ...prev,
      league: {
        ...prev.league,
        bestOf,
        armorMode,
        matches: prev.league.matches.map((m) => (m.played ? m : { ...m, bestOf })),
      },
    }));
  }, []);

  const handleMatchComplete = useCallback(
    (result: {
      winner: 'player' | 'enemy';
      playerRounds: number;
      enemyRounds: number;
      playerStats: MatchStatsSide;
      enemyStats: MatchStatsSide;
    }) => {
      setSave((prev) => {
        const league = prev.league;
        const target =
          league.matches.find((m) => m.id === activeMatchId && !m.played) ||
          getNextPlayerMatch(league);
        if (!target) return prev;

        const homeIsPlayer =
          league.teams.find((t) => t.id === target.homeTeamId)?.isPlayer ?? false;
        const winnerId =
          result.winner === 'player'
            ? homeIsPlayer
              ? target.homeTeamId
              : target.awayTeamId
            : homeIsPlayer
            ? target.awayTeamId
            : target.homeTeamId;

        const updatedLeague: LeagueState = recordMatchAndSimulateRound(
          league,
          target.id,
          winnerId,
          homeIsPlayer ? result.playerRounds : result.enemyRounds,
          homeIsPlayer ? result.enemyRounds : result.playerRounds,
          homeIsPlayer ? result.playerStats : result.enemyStats,
          homeIsPlayer ? result.enemyStats : result.playerStats
        );
        return { ...prev, league: updatedLeague };
      });
    },
    [activeMatchId]
  );

  const handleExitMatchToLeague = useCallback(() => {
    setActiveMatchId(null);
    if (save.league.seasonComplete) {
      setScreen('ceremony');
    } else {
      setScreen('league');
    }
  }, [save.league.seasonComplete]);

  const handleResetSeason = useCallback(() => {
    setSave((prev) => {
      const nextYear = prev.league.seasonComplete
        ? prev.league.seasonYear + 1
        : prev.league.seasonYear;
      const teams = createDefaultTeams(prev.playerCharacter);
      return {
        ...prev,
        league: createNewLeague(
          teams,
          nextYear,
          prev.league.bestOf,
          prev.league.armorMode,
          prev.league.hallOfFame
        ),
      };
    });
    setActiveMatchId(null);
    setScreen('league');
  }, []);

  // Resolve current matchup fighters
  const currentMatch =
    save.league.matches.find((m) => m.id === activeMatchId) ||
    getNextPlayerMatch(save.league) ||
    save.league.matches[0];
  const playerTeam =
    save.league.teams.find((t) => t.isPlayer) || save.league.teams[0];
  const enemyTeamId =
    currentMatch?.homeTeamId === playerTeam.id
      ? currentMatch.awayTeamId
      : currentMatch?.homeTeamId;
  const enemyTeam =
    save.league.teams.find((t) => t.id === enemyTeamId && !t.isPlayer) ||
    save.league.teams.find((t) => !t.isPlayer) ||
    save.league.teams[1];

  return (
    <div className="min-h-screen bg-[#050814] text-[#DCE4F0]">
      {screen === 'title' && (
        <MainMenu
          playerChar={save.playerCharacter}
          league={save.league}
          audio={save.audio}
          shots={save.shots}
          paused={armoryModalOpen || audioModalOpen}
          onNavigate={setScreen}
          onPlayMatch={handlePlayNextMatch}
          onToggleMute={handleToggleMute}
          onOpenAudio={() => setAudioModalOpen(true)}
          onOpenArmory={() => setArmoryModalOpen(true)}
        />
      )}

      {screen === 'arena' && (
        <MatchScreen
          playerTeam={playerTeam}
          enemyTeam={enemyTeam}
          bestOf={save.league.bestOf}
          armorMode={save.league.armorMode}
          showTouchMode={save.showTouchControls}
          onToggleMute={handleToggleMute}
          onExitToLeague={handleExitMatchToLeague}
          onMatchComplete={handleMatchComplete}
        />
      )}

      {screen === 'creator' && (
        <CharacterCreator
          character={save.playerCharacter}
          onSave={handleUpdateCharacter}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'league' && (
        <LeagueHub
          league={save.league}
          onBack={() => setScreen('title')}
          onPlayNextMatch={handlePlayNextMatch}
          onViewCeremony={() => setScreen('ceremony')}
          onUpdateMatchRules={handleUpdateMatchRules}
          onResetSeason={handleResetSeason}
        />
      )}

      {screen === 'trophy' && (
        <TrophyShowcase league={save.league} onBack={() => setScreen('title')} />
      )}

      {screen === 'ceremony' && (
        <ChampionCeremony
          league={save.league}
          onStartNewSeason={handleResetSeason}
          onBackToMenu={() => setScreen('title')}
          onViewTrophy={() => setScreen('trophy')}
        />
      )}

      {audioModalOpen && (
        <AudioControls
          settings={save.audio}
          onChange={handleUpdateAudio}
          onClose={() => setAudioModalOpen(false)}
        />
      )}

      <GunShopModal
        open={armoryModalOpen}
        shots={save.shots}
        unlockedSkins={save.unlockedSkins}
        equippedSkinId={save.equippedSkinId}
        weaponId={save.playerCharacter.weaponId}
        onClose={() => setArmoryModalOpen(false)}
      />
    </div>
  );
}
