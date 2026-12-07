import { useMemo, useState } from 'react';
import { Heart, MessageSquare, PenSquare, X } from 'lucide-react';
import { ESPORTS_GAMES, ESPORTS_TEAMS, matchGameTag } from '../data/catalog';
import { CreatePostPayload } from '../services/esportsService';
import { CommunityPost, SupabaseErrorInfo, UserPreferences } from '../types/esports';
import { SupabaseNotice } from './SupabaseNotice';

interface CommunityScreenProps {
  posts: CommunityPost[];
  loading: boolean;
  error: SupabaseErrorInfo | null;
  preferences: UserPreferences;
  onRetry: () => void;
  onCreatePost: (payload: CreatePostPayload) => Promise<{ ok: boolean; errorMessage?: string }>;
  onLikePost: (post: CommunityPost) => Promise<void>;
  onOpenAuth: () => void;
}

const TOPICS = ['전체', '승부예측', '분석·밈', '경기토론', '자유'] as const;

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return '방금 전';
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  return date.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

export function CommunityScreen({
  posts,
  loading,
  error,
  preferences,
  onRetry,
  onCreatePost,
  onLikePost,
  onOpenAuth,
}: CommunityScreenProps) {
  const [topicFilter, setTopicFilter] = useState<string>('전체');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('경기토론');
  const [game, setGame] = useState<string>(
    ESPORTS_GAMES.find((g) => g.id === preferences.selectedGames[0])?.shortName ?? 'LoL',
  );
  const [teamTag, setTeamTag] = useState<string>(preferences.selectedTeams[0] ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const visiblePosts = useMemo(() => {
    const filtered = posts.filter((p) => {
      if (topicFilter === '전체') return true;
      return (
        p.category.includes(topicFilter) ||
        matchGameTag(p.game, topicFilter.toLowerCase() as never)
      );
    });
    if (sortBy === 'popular') {
      return [...filtered].sort((a, b) => b.likes - a.likes);
    }
    return [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [posts, topicFilter, sortBy]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    const res = await onCreatePost({
      title: title.trim(),
      content: content.trim(),
      author: preferences.nickname || '아레나 팬',
      category,
      game,
      teamTag: teamTag || undefined,
    });
    setSubmitting(false);
    if (res.ok) {
      setTitle('');
      setContent('');
      setComposerOpen(false);
    } else {
      setSubmitError(res.errorMessage ?? '게시글 등록 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Compose CTA */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">팬 커뮤니티</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            경기 감상평, 밴픽 토론 및 응원 이야기
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="min-h-[44px] px-4 rounded-xl bg-[#FF4655] hover:bg-[#e13847] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PenSquare className="w-4 h-4" />
          <span>글쓰기</span>
        </button>
      </div>

      {/* Topic Filter + Sort Row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setTopicFilter(topic)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                topicFilter === topic
                  ? 'bg-[#1E2538] text-white border border-white/15'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#131722] border border-white/8 shrink-0">
          <button
            type="button"
            onClick={() => setSortBy('latest')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
              sortBy === 'latest' ? 'bg-[#1E2538] text-white' : 'text-slate-400'
            }`}
          >
            최신순
          </button>
          <button
            type="button"
            onClick={() => setSortBy('popular')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
              sortBy === 'popular' ? 'bg-[#1E2538] text-white' : 'text-slate-400'
            }`}
          >
            인기순
          </button>
        </div>
      </div>

      <SupabaseNotice
        error={error}
        loading={loading}
        isEmpty={!loading && !error && visiblePosts.length === 0}
        emptyTitle="아직 등록된 게시글이 없습니다"
        emptyDescription="첫 번째 게시글을 작성해 다른 이스포츠 팬들과 이야기를 나눠보세요."
        onRetry={onRetry}
        onOpenAuth={onOpenAuth}
      />

      {/* Post Feed */}
      {!loading && !error && visiblePosts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl bg-[#131722] border border-white/8 hover:border-white/20 p-4 transition-colors flex flex-col justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  if (post.isSpoiler && !revealedSpoilers[post.id]) {
                    setRevealedSpoilers((prev) => ({ ...prev, [post.id]: true }));
                  }
                  setSelectedPost(post);
                }}
                className="text-left space-y-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                  <span className="text-[#FF6B78] font-medium">{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.game}</span>
                  {post.teamTag && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-200">{post.teamTag}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(post.createdAt)}</span>
                </div>

                <h2 className="text-base font-semibold text-white leading-snug line-clamp-1">
                  {post.isSpoiler && !revealedSpoilers[post.id]
                    ? `[스포일러 포함] ${post.title}`
                    : post.title}
                </h2>
                {post.isSpoiler && !revealedSpoilers[post.id] ? (
                  <p className="text-xs text-slate-400">
                    경기 결과 스포일러가 포함된 글입니다. 탭해서 내용을 확인하세요.
                  </p>
                ) : (
                  <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {post.content}
                  </p>
                )}
              </button>

              <div className="pt-2 border-t border-white/6 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-2 truncate">
                  <span className="truncate">{post.author}</span>
                  {post.voteCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-slate-300">
                        참여 {post.voteCount.toLocaleString()}
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLikePost(post)}
                    className="min-h-[38px] px-2.5 rounded-lg hover:bg-white/6 inline-flex items-center gap-1.5 text-slate-300 hover:text-[#FF6B78] transition-colors cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span className="font-mono-num">{post.likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPost(post)}
                    className="min-h-[38px] px-2.5 rounded-lg hover:bg-white/6 inline-flex items-center gap-1.5 text-slate-300 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="font-mono-num">{post.commentsCount}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Post Detail Bottom Sheet / Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#131722] border border-white/12 p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-[#FF6B78] font-medium">{selectedPost.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.game}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPost.author}</span>
                </div>
                <h3 className="text-lg font-bold text-white leading-snug">
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="닫기"
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/8 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
              {selectedPost.content}
            </p>

            <div className="pt-3 border-t border-white/8 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono-num">
                {new Date(selectedPost.createdAt).toLocaleString('ko-KR')}
              </span>
              <button
                type="button"
                onClick={() => onLikePost(selectedPost)}
                className="min-h-[44px] px-4 rounded-xl bg-white/8 hover:bg-white/12 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Heart className="w-4 h-4 text-[#FF4655]" />
                <span className="font-mono-num">좋아요 {selectedPost.likes}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compose Post Bottom Sheet / Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#131722] border border-white/12 p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">커뮤니티 글쓰기</h3>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="닫기"
                className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/8 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-slate-400 mb-1">말머리</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4655]"
                >
                  <option value="경기토론">경기토론</option>
                  <option value="자유">자유</option>
                  <option value="이적루머">이적루머</option>
                  <option value="응원">응원</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">종목</label>
                <select
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4655]"
                >
                  {ESPORTS_GAMES.map((g) => (
                    <option key={g.id} value={g.shortName}>
                      {g.shortName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">응원 팀 태그 (선택)</label>
              <select
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white focus:outline-none focus:border-[#FF4655]"
              >
                <option value="">선택 안 함</option>
                {ESPORTS_TEAMS.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.league})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">제목</label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="제목을 입력하세요"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">내용</label>
              <textarea
                required
                rows={4}
                maxLength={1000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="경기 소감이나 밴픽 의견을 자유롭게 작성해 보세요"
                className="w-full p-3.5 rounded-xl bg-[#0B0D12] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF4655] resize-none"
              />
            </div>

            {submitError && (
              <p className="text-xs text-[#FF6B78] leading-relaxed">{submitError}</p>
            )}

            <button
              type="submit"
              disabled={submitting || !title.trim() || !content.trim()}
              className="w-full min-h-[48px] rounded-xl bg-[#FF4655] hover:bg-[#e13847] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting ? '등록 중...' : '게시글 등록하기'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
