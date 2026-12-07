import { useMemo, useState } from 'react';
import { Bookmark, ChevronRight } from 'lucide-react';
import { EDITORIAL_IMAGES, ESPORTS_GAMES, matchGameTag } from '../data/catalog';
import { GameId, NewsArticle, SupabaseErrorInfo, UserPreferences } from '../types/esports';
import { SupabaseNotice } from './SupabaseNotice';

interface NewsFeedScreenProps {
  articles: NewsArticle[];
  loading: boolean;
  error: SupabaseErrorInfo | null;
  preferences: UserPreferences;
  bookmarkedIds: string[];
  onToggleBookmark: (articleId: string) => void;
  onSelectArticle: (article: NewsArticle) => void;
  onRetry: () => void;
  onOpenAuth: () => void;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

export function NewsFeedScreen({
  articles,
  loading,
  error,
  preferences,
  bookmarkedIds,
  onToggleBookmark,
  onSelectArticle,
  onRetry,
  onOpenAuth,
}: NewsFeedScreenProps) {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'saved' | GameId>('all');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (selectedFilter === 'saved') {
        return bookmarkedIds.includes(a.id);
      }
      if (selectedFilter !== 'all') {
        return matchGameTag(a.game, selectedFilter) || matchGameTag(a.category, selectedFilter);
      }
      return true;
    });
  }, [articles, selectedFilter, bookmarkedIds]);

  const leadArticle = filteredArticles[0] ?? null;
  const restArticles = filteredArticles.slice(1);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">이스포츠 뉴스</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
          주요 리그 오피셜, 경기 분석 및 인터뷰 리포트
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="뉴스 카테고리 필터"
      >
        <button
          type="button"
          onClick={() => setSelectedFilter('all')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedFilter === 'all'
              ? 'bg-[#FF4655] text-white'
              : 'bg-[#131722] border border-white/8 text-slate-300 hover:text-white'
          }`}
        >
          전체
        </button>
        <button
          type="button"
          onClick={() => setSelectedFilter('saved')}
          className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedFilter === 'saved'
              ? 'bg-[#FF4655] text-white'
              : 'bg-[#131722] border border-white/8 text-slate-300 hover:text-white'
          }`}
        >
          북마크 ({bookmarkedIds.length})
        </button>
        {ESPORTS_GAMES.filter((g) => preferences.selectedGames.includes(g.id)).map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => setSelectedFilter(game.id)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedFilter === game.id
                ? 'bg-[#FF4655] text-white'
                : 'bg-[#131722] border border-white/8 text-slate-300 hover:text-white'
            }`}
          >
            {game.shortName}
          </button>
        ))}
      </div>

      <SupabaseNotice
        error={error}
        loading={loading}
        isEmpty={!loading && !error && filteredArticles.length === 0}
        emptyTitle="표시할 뉴스 기사가 없습니다"
        emptyDescription={
          selectedFilter === 'saved'
            ? '저장한 기사가 아직 없습니다. 관심 있는 기사에서 북마크 아이콘을 눌러보세요.'
            : '등록된 기사가 없거나 선택한 종목에 해당하는 뉴스가 없습니다.'
        }
        onRetry={onRetry}
        onOpenAuth={onOpenAuth}
      />

      {/* Featured Lead Story */}
      {!loading && !error && leadArticle && (
        <article className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#131722] group">
          <button
            type="button"
            onClick={() => onSelectArticle(leadArticle)}
            className="w-full text-left block cursor-pointer"
          >
            <div className="relative aspect-[16/9] sm:aspect-[21/9] overflow-hidden bg-[#0E121B]">
              <img
                src={
                  brokenImages[leadArticle.id]
                    ? EDITORIAL_IMAGES.tacticalDraft
                    : leadArticle.imageUrl
                }
                alt={leadArticle.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, [leadArticle.id]: true }))
                }
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="text-[#FF6B78] font-semibold">{leadArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{leadArticle.game}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">{formatDateShort(leadArticle.publishedAt)}</span>
                </div>
                <h2 className="text-lg sm:text-2xl font-bold text-white leading-snug text-balance line-clamp-2">
                  {leadArticle.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 max-w-2xl">
                  {leadArticle.summary}
                </p>
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark(leadArticle.id)}
            aria-label="기사 북마크"
            className="absolute top-3 right-3 min-h-[44px] min-w-[44px] rounded-xl bg-[#0B0D12]/70 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-[#0B0D12] transition-colors cursor-pointer"
          >
            <Bookmark
              className={`w-4 h-4 ${
                bookmarkedIds.includes(leadArticle.id)
                  ? 'fill-[#FF4655] text-[#FF4655]'
                  : 'text-slate-200'
              }`}
            />
          </button>
        </article>
      )}

      {/* Article List */}
      {!loading && !error && restArticles.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {restArticles.map((article) => {
            const bookmarked = bookmarkedIds.includes(article.id);
            return (
              <article
                key={article.id}
                className="rounded-2xl bg-[#131722] border border-white/8 hover:border-white/20 p-3.5 transition-colors flex items-stretch gap-3.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectArticle(article)}
                  className="flex items-stretch gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-24 h-24 sm:w-28 sm:h-24 rounded-xl overflow-hidden bg-[#0B0D12] shrink-0">
                    <img
                      src={
                        brokenImages[article.id]
                          ? EDITORIAL_IMAGES.trophyStage
                          : article.imageUrl
                      }
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [article.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                        <span className="text-[#FF6B78] font-medium">{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.game}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{formatDateShort(article.publishedAt)}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-white leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span className="truncate">
                        {article.author} · {article.readTime}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(article.id)}
                  aria-label="기사 북마크"
                  className="min-h-[44px] min-w-[44px] self-start rounded-xl hover:bg-white/6 flex items-center justify-center text-slate-400 cursor-pointer shrink-0"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      bookmarked ? 'fill-[#FF4655] text-[#FF4655]' : 'text-slate-400'
                    }`}
                  />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
