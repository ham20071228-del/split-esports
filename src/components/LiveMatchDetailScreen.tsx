import { useState } from 'react';
import {
  ArrowLeft,
  Flame,
  MessageSquare,
  Radio,
  RefreshCw,
  Send,
  Trophy,
} from 'lucide-react';
import { EDITORIAL_IMAGES, getTeamBadgeColor } from '../data/catalog';
import { CommunityPost, MatchItem } from '../types/esports';
import { TeamCrest } from './TeamCrest';

interface LiveMatchDetailScreenProps {
  match: MatchItem;
  relatedPosts: CommunityPost[];
  nickname: string;
  onBack: () => void;
  onRefresh: () => void;
  onCheer: (match: MatchItem, side: 'A' | 'B') => Promise<void>;
  onPostCheerComment: (title: string, content: string, teamTag: string) => Promise<boolean>;
}

export function LiveMatchDetailScreen({
  match,
  relatedPosts,
  nickname,
  onBack,
  onRefresh,
  onCheer,
  onPostCheerComment,
}: LiveMatchDetailScreenProps) {
  const [activeTab, setActiveTab] = useState<'sets' | 'info' | 'chat'>('sets');
  const [cheerPending, setCheerPending] = useState<'A' | 'B' | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentTeam, setCommentTeam] = useState(match.teamA);
  const [sendingComment, setSendingComment] = useState(false);
  const [commentNotice, setCommentNotice] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);

  const totalCheers = match.cheersA + match.cheersB;
  const pctA = totalCheers > 0 ? Math.round((match.cheersA / totalCheers) * 100) : 50;
  const pctB = 100 - pctA;

  const colorA = getTeamBadgeColor(match.teamA);
  const colorB = getTeamBadgeColor(match.teamB ?? match.league);

  const handleCheer = async (side: 'A' | 'B') => {
    if (cheerPending) return;
    setCheerPending(side);
    await onCheer(match, side);
    setCheerPending(null);
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentText.trim();
    if (!text || sendingComment) return;
    setSendingComment(true);
    setCommentNotice(null);
    const ok = await onPostCheerComment(
      match.teamB
        ? `${match.teamA} vs ${match.teamB} 응원 한줄`
        : `${match.teamA} 응원 한줄`,
      text,
      commentTeam,
    );
    setSendingComment(false);
    if (ok) {
      setCommentText('');
      setCommentNotice('응원 메시지가 커뮤니티에 등록되었습니다.');
    } else {
      setCommentNotice('등록 권한을 확인해 주세요. (커뮤니티 탭에서 상세 확인 가능)');
    }
  };

  const formattedDate = (() => {
    const d = new Date(match.startTime);
    if (Number.isNaN(d.getTime())) return match.startTime;
    return d.toLocaleString('ko-KR', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  })();

  return (
    <div className="space-y-5 pb-8">
      {/* Compact Top Navigation Row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-slate-200 hover:bg-white/6 inline-flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>경기 일정</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            aria-label="경기 정보 새로고침"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#131722] border border-white/10 hover:border-white/25 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hero Scoreboard Card */}
      <section className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#131722]">
        <div className="relative h-28 sm:h-36 overflow-hidden">
          {!bannerError ? (
            <img
              src={EDITORIAL_IMAGES.tacticalArena}
              alt={`${match.league} 경기장`}
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover opacity-55"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-r from-[#1c1016] via-[#131722] to-[#111827]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#131722] via-[#131722]/60 to-transparent" />
          <div className="absolute top-3 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
            <div className="flex items-center gap-2 truncate">
              {match.status === 'live' && (
                <span className="inline-flex items-center gap-1 text-[#FF4655] font-bold">
                  <Radio className="w-3.5 h-3.5" />
                  <span>LIVE</span>
                </span>
              )}
              {match.status === 'live' && <span aria-hidden="true">·</span>}
              <span className="font-semibold">{match.game}</span>
              <span aria-hidden="true">·</span>
              <span>{match.league}</span>
              <span aria-hidden="true">·</span>
              <span>{match.round}</span>
            </div>
            <span className="font-mono-num text-slate-300 shrink-0">{match.bestOf}</span>
          </div>
        </div>

        <div className="px-5 pb-6 -mt-6 relative z-10">
          {match.teamB ? (
            <div className="grid grid-cols-3 items-center gap-3">
              <div className="flex flex-col items-center text-center gap-2">
                <TeamCrest name={match.teamA} shortCode={match.teamAShort} size="lg" />
                <div className="text-base font-bold text-white leading-tight">{match.teamA}</div>
              </div>

              <div className="flex flex-col items-center justify-center text-center">
                {match.status === 'upcoming' || match.status === 'delayed' ? (
                  <>
                    <div className="text-xl sm:text-2xl font-bold font-mono-num text-white">
                      {match.scoreText ?? 'VS'}
                    </div>
                    <div className="text-xs text-slate-400 mt-1 font-mono-num">
                      {match.statusNote ?? formattedDate}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-4xl sm:text-5xl font-extrabold font-mono-num text-white tracking-tight">
                      {match.scoreText ?? `${match.scoreA} : ${match.scoreB}`}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {match.statusNote ?? (match.status === 'live' ? '실시간 진행 중' : '최종 스코어')}
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col items-center text-center gap-2">
                <TeamCrest
                  name={match.teamB}
                  shortCode={match.teamBShort ?? 'TBD'}
                  size="lg"
                />
                <div className="text-base font-bold text-white leading-tight">{match.teamB}</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-4">
                <TeamCrest name={match.teamA} shortCode={match.teamAShort} size="lg" />
                <div>
                  <div className="text-lg sm:text-xl font-bold text-white">{match.teamA}</div>
                  <div className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    {match.statusNote ?? match.league}
                  </div>
                </div>
              </div>
              <div className="text-center sm:text-right">
                <div className="text-2xl font-bold font-mono-num text-white">
                  {match.scoreText ?? formattedDate}
                </div>
                <div className="text-xs text-slate-400">{match.league}</div>
              </div>
            </div>
          )}

          {match.streamUrl && (
            <div className="mt-5 flex justify-center">
              <a
                href={match.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 rounded-xl bg-[#FF4655] hover:bg-[#e13847] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>공식 생중계 바로가기</span>
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Live Cheer Gauge */}
      <section className="rounded-2xl bg-[#131722] border border-white/8 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FF4655]" />
            <span>실시간 승리 응원 투표</span>
          </h2>
          <span className="text-xs text-slate-400 font-mono-num">
            총 {totalCheers.toLocaleString()}회 응원
          </span>
        </div>

        {/* Gauge Bar */}
        <div className="space-y-2">
          <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#0B0D12] flex">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${pctA}%`, backgroundColor: colorA }}
            />
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${pctB}%`, backgroundColor: colorB }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono-num">
            <span className="text-slate-200">
              {match.teamAShort} {pctA}% ({match.cheersA.toLocaleString()})
            </span>
            <span className="text-slate-200">
              ({match.cheersB.toLocaleString()}) {pctB}% {match.teamBShort ?? '기타'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={cheerPending !== null}
            onClick={() => handleCheer('A')}
            className="min-h-[46px] px-4 rounded-xl bg-[#1A2030] hover:bg-[#232B40] border border-white/10 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 truncate"
          >
            {cheerPending === 'A' ? '응원 반영 중...' : `${match.teamAShort} 응원하기`}
          </button>
          <button
            type="button"
            disabled={cheerPending !== null}
            onClick={() => handleCheer('B')}
            className="min-h-[46px] px-4 rounded-xl bg-[#1A2030] hover:bg-[#232B40] border border-white/10 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 truncate"
          >
            {cheerPending === 'B'
              ? '응원 반영 중...'
              : `${match.teamBShort ?? '참가 팀'} 응원하기`}
          </button>
        </div>
      </section>

      {/* Segmented Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#131722] border border-white/8">
        <button
          type="button"
          onClick={() => setActiveTab('sets')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'sets' ? 'bg-[#1E2538] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          세트별 현황
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('info')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'info' ? 'bg-[#1E2538] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          경기 정보
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'chat' ? 'bg-[#1E2538] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          응원 한줄 ({relatedPosts.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'sets' && (
        <section className="rounded-2xl bg-[#131722] border border-white/8 p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">세트별 스코어</h3>
          {match.sets.length > 0 ? (
            <div className="divide-y divide-white/6">
              {match.sets.map((s) => (
                <div
                  key={s.setNumber}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-xs text-slate-400">
                      SET {s.setNumber}
                    </span>
                    {s.mapName && <span className="text-slate-200 font-medium">{s.mapName}</span>}
                  </div>
                  <div className="flex items-center gap-3 font-mono-num">
                    {s.scoreA !== '' && s.scoreB !== '' ? (
                      <span className="text-white font-semibold">
                        {s.scoreA} : {s.scoreB}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-300">
                        {s.winner === 'A'
                          ? `${match.teamAShort} 승`
                          : s.winner === 'B'
                            ? `${match.teamBShort} 승`
                            : '진행/예정'}
                      </span>
                    )}
                    {s.duration && <span className="text-xs text-slate-500">{s.duration}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-4 text-sm text-slate-400 space-y-1">
              <p>현재 세트 스코어는 {match.scoreA} : {match.scoreB} ({match.bestOf}) 입니다.</p>
              <p className="text-xs text-slate-500">
                세부 세트 데이터(sets 컬럼)가 업데이트되면 자동으로 표시됩니다.
              </p>
            </div>
          )}
        </section>
      )}

      {activeTab === 'info' && (
        <section className="rounded-2xl bg-[#131722] border border-white/8 p-5 space-y-3 text-sm">
          <h3 className="text-sm font-bold text-white">매치 개요</h3>
          <dl className="divide-y divide-white/6">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-400">종목 · 대회</dt>
              <dd className="text-white font-medium text-right">
                {match.game} · {match.league}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-400">라운드 · 방식</dt>
              <dd className="text-white font-medium text-right">
                {match.round} · {match.bestOf}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-slate-400">경기 일시</dt>
              <dd className="text-white font-mono-num text-right">{formattedDate}</dd>
            </div>
            {match.venue && (
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-400">경기장</dt>
                <dd className="text-white font-medium text-right">{match.venue}</dd>
              </div>
            )}
            {match.mvp && (
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-400 inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>POG / MVP</span>
                </dt>
                <dd className="text-amber-300 font-semibold text-right">{match.mvp}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {activeTab === 'chat' && (
        <section className="rounded-2xl bg-[#131722] border border-white/8 p-5 space-y-4">
          <form onSubmit={handleSendComment} className="space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCommentTeam(match.teamA)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  commentTeam === match.teamA
                    ? 'bg-[#FF4655] text-white'
                    : 'bg-[#0B0D12] text-slate-400'
                }`}
              >
                {match.teamAShort} 팬
              </button>
              {match.teamB && (
                <button
                  type="button"
                  onClick={() => setCommentTeam(match.teamB ?? match.teamA)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                    commentTeam === match.teamB
                      ? 'bg-[#FF4655] text-white'
                      : 'bg-[#0B0D12] text-slate-400'
                  }`}
                >
                  {match.teamBShort} 팬
                </button>
              )}
              <span className="text-xs text-slate-500 ml-auto">{nickname}</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="실시간 경기 응원 한줄을 남겨보세요"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655]"
              />
              <button
                type="submit"
                disabled={sendingComment || !commentText.trim()}
                aria-label="응원 등록"
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#FF4655] hover:bg-[#e13847] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            {commentNotice && <p className="text-xs text-slate-300">{commentNotice}</p>}
          </form>

          <div className="divide-y divide-white/6">
            {relatedPosts.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                <MessageSquare className="w-5 h-5 text-slate-500" />
                <span>아직 등록된 응원 글이 없습니다. 첫 응원을 남겨보세요.</span>
              </div>
            ) : (
              relatedPosts.map((post) => (
                <div key={post.id} className="py-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="text-slate-200 font-medium">{post.author}</span>
                    {post.teamTag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FF6B78]">{post.teamTag}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {new Date(post.createdAt).toLocaleTimeString('ko-KR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{post.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
