import { useMemo, useState } from 'react';
import { Calendar, ChevronRight, Radio, SlidersHorizontal } from 'lucide-react';
import { ESPORTS_GAMES, matchGameTag } from '../data/catalog';
import { GameId, MatchItem, SupabaseErrorInfo, UserPreferences } from '../types/esports';
import { SupabaseNotice } from './SupabaseNotice';
import { TeamCrest } from './TeamCrest';

interface ScheduleScreenProps {
  matches: MatchItem[];
  loading: boolean;
  error: SupabaseErrorInfo | null;
  preferences: UserPreferences;
  onSelectMatch: (match: MatchItem) => void;
  onRetry: () => void;
  onOpenOnboarding: () => void;
  onOpenAuth: () => void;
}

function formatDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '시간 미정';
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDateChip(dateKey: string): { day: string; num: string } {
  const d = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '일정', num: '-' };
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return {
    day: days[d.getDay()],
    num: `${d.getMonth() + 1}/${d.getDate()}`,
  };
}

export function ScheduleScreen({
  matches,
  loading,
  error,
  preferences,
  onSelectMatch,
  onRetry,
  onOpenOnboarding,
  onOpenAuth,
}: ScheduleScreenProps) {
  const [selectedGame, setSelectedGame] = useState<'all' | 'my-teams' | GameId>('all');
  const [selectedDate, setSelectedDate] = useState<string>('all');

  const dateOptions = useMemo(() => {
    const keys = Array.from(
      new Set(matches.map((m) => formatDateKey(m.startTime)).filter((k) => k !== 'unknown')),
    ).sort();
    return keys;
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (selectedDate !== 'all' && formatDateKey(m.startTime) !== selectedDate) {
        return false;
      }
      if (selectedGame === 'my-teams') {
        if (preferences.selectedTeams.length === 0) return true;
        return preferences.selectedTeams.some(
          (team) =>
            m.teamA.toLowerCase().includes(team.toLowerCase()) ||
            (m.teamB ? m.teamB.toLowerCase().includes(team.toLowerCase()) : false),
        );
      }
      if (selectedGame !== 'all') {
        return matchGameTag(m.game, selectedGame);
      }
      return true;
    });
  }, [matches, selectedDate, selectedGame, preferences.selectedTeams]);

  const featuredLive = useMemo(
    () => filteredMatches.find((m) => m.status === 'live') ?? filteredMatches[0] ?? null,
    [filteredMatches],
  );

  const listMatches = useMemo(() => {
    if (!featuredLive) return filteredMatches;
    return filteredMatches.filter((m) => m.id !== featuredLive.id);
  }, [filteredMatches, featuredLive]);

  return (
    <div className="space-y-5">
      {/* Page Title & Quick Preference Trigger */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">경기 일정</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {preferences.selectedTeams.length > 0
              ? `팔로우 팀: ${preferences.selectedTeams.slice(0, 3).join(', ')}${preferences.selectedTeams.length > 3 ? ` 외 ${preferences.selectedTeams.length - 3}팀` : ''}`
              : '전체 이스포츠 리그 실시간 일정'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenOnboarding}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#131722] border border-white/10 hover:border-white/25 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF4655]" />
          <span>관심 설정</span>
        </button>
      </div>

      {/* Horizontal Date Scroller */}
      {dateOptions.length > 0 && (
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="날짜 필터"
        >
          <button
            type="button"
            onClick={() => setSelectedDate('all')}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedDate === 'all'
                ? 'bg-[#FF4655] text-white'
                : 'bg-[#131722] border border-white/8 text-slate-300 hover:text-white'
            }`}
          >
            전체 일정
          </button>
          {dateOptions.map((key) => {
            const chip = formatDateChip(key);
            const active = selectedDate === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-xl text-center transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-[#0B0D12] font-bold'
                    : 'bg-[#131722] border border-white/8 text-slate-300 hover:text-white'
                }`}
              >
                <span className="text-[11px] opacity-75">{chip.day}</span>
                <span className="text-xs font-mono-num">{chip.num}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Segmented Game Filter Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="종목 필터"
      >
        <button
          type="button"
          onClick={() => setSelectedGame('all')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedGame === 'all'
              ? 'bg-[#1E2538] text-white border border-white/15'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          전체
        </button>
        {preferences.selectedTeams.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedGame('my-teams')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedGame === 'my-teams'
                ? 'bg-[#1E2538] text-white border border-white/15'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            내 응원 팀
          </button>
        )}
        {ESPORTS_GAMES.filter((g) => preferences.selectedGames.includes(g.id)).map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => setSelectedGame(game.id)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedGame === game.id
                ? 'bg-[#1E2538] text-white border border-white/15'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {game.shortName}
          </button>
        ))}
      </div>

      {/* Loading / Error / Empty */}
      <SupabaseNotice
        error={error}
        loading={loading}
        isEmpty={!loading && !error && filteredMatches.length === 0}
        emptyTitle="조건에 맞는 경기 일정이 없습니다"
        emptyDescription="선택한 날짜나 종목에 등록된 매치가 없습니다. 필터를 변경하거나 데이터를 새로고침해 보세요."
        onRetry={onRetry}
        onOpenAuth={onOpenAuth}
      />

      {/* Featured Match Spotlight */}
      {!loading && !error && featuredLive && (
        <button
          type="button"
          onClick={() => onSelectMatch(featuredLive)}
          className="w-full text-left rounded-2xl bg-[#131722] border border-white/10 hover:border-[#FF4655]/50 p-5 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              {featuredLive.status === 'live' && (
                <span className="inline-flex items-center gap-1 text-[#FF4655] font-bold">
                  <Radio className="w-3.5 h-3.5" />
                  <span>LIVE</span>
                </span>
              )}
              {featuredLive.status === 'live' && <span aria-hidden="true">·</span>}
              <span className="text-slate-200 font-medium">{featuredLive.game}</span>
              <span aria-hidden="true">·</span>
              <span>{featuredLive.league}</span>
              <span aria-hidden="true">·</span>
              <span>{featuredLive.bestOf}</span>
            </div>
            <span className="text-xs font-medium text-[#FF6B78] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <span>상세 보기</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>

          {featuredLive.teamB ? (
            <div className="grid grid-cols-3 items-center gap-3">
              <div className="flex flex-col items-center text-center gap-2">
                <TeamCrest name={featuredLive.teamA} shortCode={featuredLive.teamAShort} size="lg" />
                <span className="text-sm font-bold text-white line-clamp-1">
                  {featuredLive.teamA}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center text-center">
                {featuredLive.status === 'upcoming' ? (
                  <>
                    <span className="text-xl font-bold font-mono-num text-white">
                      {featuredLive.scoreText ?? formatTimeLabel(featuredLive.startTime)}
                    </span>
                    <span className="text-xs text-slate-400 mt-1">
                      {featuredLive.statusNote ?? '경기 예정'}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="text-3xl sm:text-4xl font-bold font-mono-num text-white tracking-tight">
                      {featuredLive.scoreText ?? `${featuredLive.scoreA} : ${featuredLive.scoreB}`}
                    </div>
                    <span className="text-xs text-slate-400 mt-1">
                      {featuredLive.statusNote ??
                        (featuredLive.status === 'live'
                          ? '진행 중'
                          : featuredLive.status === 'delayed'
                            ? '경기 지연'
                            : '경기 종료')}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-col items-center text-center gap-2">
                <TeamCrest
                  name={featuredLive.teamB}
                  shortCode={featuredLive.teamBShort ?? 'TBD'}
                  size="lg"
                />
                <span className="text-sm font-bold text-white line-clamp-1">
                  {featuredLive.teamB}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <TeamCrest name={featuredLive.teamA} shortCode={featuredLive.teamAShort} size="lg" />
                <div className="min-w-0">
                  <div className="text-base font-bold text-white truncate">{featuredLive.teamA}</div>
                  <div className="text-xs text-slate-300 mt-0.5 truncate">
                    {featuredLive.statusNote ?? featuredLive.league}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-bold font-mono-num text-white">
                  {featuredLive.scoreText ?? formatTimeLabel(featuredLive.startTime)}
                </div>
                <div className="text-[11px] text-slate-400">{featuredLive.league}</div>
              </div>
            </div>
          )}
        </button>
      )}

      {/* Match List */}
      {!loading && !error && listMatches.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {listMatches.map((match) => (
            <button
              key={match.id}
              type="button"
              onClick={() => onSelectMatch(match)}
              className="w-full min-h-[84px] text-left rounded-2xl bg-[#131722] border border-white/8 hover:border-white/20 p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex items-center gap-2 truncate">
                  {match.status === 'live' ? (
                    <span className="text-[#FF4655] font-bold">LIVE</span>
                  ) : match.status === 'delayed' ? (
                    <span className="text-amber-400 font-semibold">지연</span>
                  ) : (
                    <span className="font-mono-num text-slate-300 inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {formatTimeLabel(match.startTime)}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="truncate">
                    {match.game} · {match.league}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                  {match.bestOf}
                </span>
              </div>

              {match.teamB ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <TeamCrest name={match.teamA} shortCode={match.teamAShort} size="sm" />
                    <span className="text-sm font-semibold text-white truncate">{match.teamA}</span>
                  </div>

                  <div className="px-2.5 text-center shrink-0">
                    {match.status === 'upcoming' || match.status === 'delayed' ? (
                      <span className="text-xs font-medium text-slate-300 font-mono-num">
                        {match.scoreText ?? 'VS'}
                      </span>
                    ) : (
                      <span className="text-base font-bold font-mono-num text-white">
                        {match.scoreText ?? `${match.scoreA} : ${match.scoreB}`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
                    <span className="text-sm font-semibold text-white truncate text-right">
                      {match.teamB}
                    </span>
                    <TeamCrest
                      name={match.teamB}
                      shortCode={match.teamBShort ?? 'TBD'}
                      size="sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <TeamCrest name={match.teamA} shortCode={match.teamAShort} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{match.teamA}</div>
                      {match.statusNote && (
                        <div className="text-xs text-slate-400 truncate">{match.statusNote}</div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-mono-num font-semibold text-slate-200 shrink-0">
                    {match.scoreText ?? formatTimeLabel(match.startTime)}
                  </span>
                </div>
              )}

              {match.teamB && match.statusNote && (
                <p className="text-[11px] text-slate-400 truncate">{match.statusNote}</p>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
