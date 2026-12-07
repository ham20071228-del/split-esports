import { useMemo, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { EDITORIAL_IMAGES, ESPORTS_GAMES, ESPORTS_TEAMS } from '../data/catalog';
import { GameId, UserPreferences } from '../types/esports';
import { GameEmblem, TeamCrest } from './TeamCrest';

interface OnboardingScreenProps {
  preferences: UserPreferences;
  onComplete: (nextPrefs: UserPreferences) => void;
}

export function OnboardingScreen({ preferences, onComplete }: OnboardingScreenProps) {
  const [selectedGames, setSelectedGames] = useState<GameId[]>(
    preferences.selectedGames.length > 0 ? preferences.selectedGames : ['lol', 'valorant'],
  );
  const [selectedTeams, setSelectedTeams] = useState<string[]>(preferences.selectedTeams);
  const [nickname, setNickname] = useState(preferences.nickname || '아레나 팬');
  const [imageError, setImageError] = useState(false);

  const toggleGame = (gameId: GameId) => {
    setSelectedGames((prev) => {
      if (prev.includes(gameId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== gameId);
      }
      return [...prev, gameId];
    });
  };

  const toggleTeam = (teamName: string) => {
    setSelectedTeams((prev) =>
      prev.includes(teamName) ? prev.filter((t) => t !== teamName) : [...prev, teamName],
    );
  };

  const visibleTeams = useMemo(() => {
    const filtered = ESPORTS_TEAMS.filter((t) => selectedGames.includes(t.gameId));
    return filtered.length > 0 ? filtered : ESPORTS_TEAMS;
  }, [selectedGames]);

  const handleSave = () => {
    onComplete({
      selectedGames,
      selectedTeams,
      onboardingCompleted: true,
      nickname: nickname.trim() || '아레나 팬',
    });
  };

  return (
    <div className="pb-28 lg:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Hero Banner */}
        <section className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/8 bg-[#131722] min-h-[220px] lg:min-h-[420px] flex flex-col justify-end">
          {!imageError ? (
            <img
              src={EDITORIAL_IMAGES.heroArena}
              alt="이스포츠 아레나 챔피언십 무대"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#1b1016] via-[#131722] to-[#0B0D12]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/65 to-transparent" />
          <div className="relative z-10 p-5 sm:p-7 space-y-2">
            <p className="text-xs font-medium text-[#FF6B78]">
              맞춤형 경기 피드 · 라이브 스코어
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              관심 종목과 응원 팀을 선택하세요
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              선택한 종목과 팀을 기준으로 경기 일정, 라이브 매치 알림, 뉴스 및 커뮤니티 피드를 바로 맞춤 구성합니다.
            </p>
          </div>
        </section>

        {/* Selection Panel */}
        <section className="lg:col-span-7 space-y-6">
          {/* Step 1: Games */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-white">01. 관심 종목 선택</h2>
              <span className="text-xs text-slate-400 font-mono-num">
                {selectedGames.length}개 선택됨
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ESPORTS_GAMES.map((game) => {
                const active = selectedGames.includes(game.id);
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => toggleGame(game.id)}
                    aria-pressed={active}
                    className={`min-h-[76px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-[#1B2131] border-[#FF4655] text-white'
                        : 'bg-[#131722] border-white/8 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{
                          backgroundColor: `${game.accentColor}22`,
                          color: game.accentColor,
                        }}
                      >
                        <GameEmblem gameId={game.id} className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-[#FF4655] text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5">
                      <div className="text-sm font-semibold text-white truncate">
                        {game.shortName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{game.league}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Teams */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-white">02. 응원 팀 팔로우</h2>
              <span className="text-xs text-slate-400 font-mono-num">
                {selectedTeams.length}팀 팔로우
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {visibleTeams.map((team) => {
                const active = selectedTeams.includes(team.name);
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => toggleTeam(team.name)}
                    aria-pressed={active}
                    className={`min-h-[60px] p-3 rounded-2xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1B2131] border-[#FF4655]'
                        : 'bg-[#131722] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <TeamCrest name={team.name} shortCode={team.shortCode} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">{team.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{team.league}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#FF4655] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Fan Nickname */}
          <div className="space-y-2">
            <label htmlFor="fan-nickname" className="block text-sm font-semibold text-white">
              03. 커뮤니티 닉네임
            </label>
            <input
              id="fan-nickname"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임을 입력하세요"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#131722] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655]"
            />
          </div>

          {/* Desktop inline CTA */}
          <div className="hidden lg:flex items-center justify-between pt-2">
            <p className="text-xs text-slate-400">
              설정은 언제든지 상단 메뉴에서 다시 변경할 수 있습니다.
            </p>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[48px] px-6 rounded-xl bg-[#FF4655] hover:bg-[#e13847] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>선택 완료 · 경기 일정 보기</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 p-4 pb-safe bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/95 to-transparent">
        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[48px] rounded-xl bg-[#FF4655] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF4655]/20 transition-transform cursor-pointer"
        >
          <span>선택 완료 · 피드 시작하기</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
