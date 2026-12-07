import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, MessageSquare, Newspaper, SlidersHorizontal } from 'lucide-react';
import {
  cheerMatchTeam,
  createCommunityPost,
  CreatePostPayload,
  fetchCommunityPosts,
  fetchMatches,
  fetchNewsArticles,
  likeCommunityPost,
  likeNewsArticle,
  subscribeToEsportsRealtime,
} from './services/esportsService';
import {
  CommunityPost,
  MatchItem,
  NewsArticle,
  ScreenId,
  SupabaseErrorInfo,
  UserPreferences,
} from './types/esports';
import { OnboardingScreen } from './components/OnboardingScreen';
import { ScheduleScreen } from './components/ScheduleScreen';
import { LiveMatchDetailScreen } from './components/LiveMatchDetailScreen';
import { NewsFeedScreen } from './components/NewsFeedScreen';
import { NewsDetailScreen } from './components/NewsDetailScreen';
import { supabase } from './lib/supabase';
import { AuthModal } from './components/AuthModal';
import { CommunityScreen } from './components/CommunityScreen';

const PREFS_STORAGE_KEY = 'split_esports_prefs_v1';
const BOOKMARKS_STORAGE_KEY = 'split_esports_bookmarks_v1';

function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as UserPreferences;
      if (Array.isArray(parsed.selectedGames)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage error
  }
  return {
    selectedGames: ['lol', 'valorant'],
    selectedTeams: [],
    onboardingCompleted: false,
    nickname: '아레나 팬',
  };
}

function loadBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return [];
}

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [screen, setScreen] = useState<ScreenId>(() =>
    loadPreferences().onboardingCompleted ? 'schedule' : 'onboarding',
  );

  // Supabase data states
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [matchesError, setMatchesError] = useState<SupabaseErrorInfo | null>(null);

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState<SupabaseErrorInfo | null>(null);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<SupabaseErrorInfo | null>(null);

  // Selected detail items
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(loadBookmarks);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const loadAllData = useCallback(async () => {
    setMatchesLoading(true);
    setArticlesLoading(true);
    setPostsLoading(true);

    const [matchRes, newsRes, postRes] = await Promise.all([
      fetchMatches(),
      fetchNewsArticles(),
      fetchCommunityPosts(),
    ]);

    setMatches(matchRes.data);
    setMatchesError(matchRes.error);
    setMatchesLoading(false);

    setArticles(newsRes.data);
    setArticlesError(newsRes.error);
    setArticlesLoading(false);

    setPosts(postRes.data);
    setPostsError(postRes.error);
    setPostsLoading(false);
  }, []);

  useEffect(() => {
    void loadAllData();
    void supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
      void loadAllData();
    });
    const unsubscribe = subscribeToEsportsRealtime(() => {
      void loadAllData();
    });
    return () => {
      subscription.unsubscribe();
      unsubscribe();
    };
  }, [loadAllData]);

  const handleCompleteOnboarding = (nextPrefs: UserPreferences) => {
    setPreferences(nextPrefs);
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // Ignore storage error
    }
    setScreen('schedule');
  };

  const handleToggleBookmark = (articleId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [...prev, articleId];
      try {
        localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleCheerMatch = async (match: MatchItem, side: 'A' | 'B') => {
    const res = await cheerMatchTeam(match, side);
    setMatches((prev) =>
      prev.map((m) =>
        m.id === match.id
          ? {
              ...m,
              cheersA: side === 'A' ? res.nextCount : m.cheersA,
              cheersB: side === 'B' ? res.nextCount : m.cheersB,
            }
          : m,
      ),
    );
  };

  const handleLikeArticle = async (article: NewsArticle) => {
    const res = await likeNewsArticle(article);
    setArticles((prev) =>
      prev.map((a) => (a.id === article.id ? { ...a, likes: res.nextLikes } : a)),
    );
  };

  const handleLikePost = async (post: CommunityPost) => {
    const res = await likeCommunityPost(post);
    if (!res.error) {
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, likes: res.nextLikes } : p)),
      );
    }
  };

  const handleCreatePost = async (
    payload: CreatePostPayload,
  ): Promise<{ ok: boolean; errorMessage?: string }> => {
    const sampleRaw = posts[0]?.raw;
    const { post, error } = await createCommunityPost(payload, sampleRaw);
    if (error) {
      return {
        ok: false,
        errorMessage: error.isPermissionError
          ? `Supabase 'community_posts' INSERT 권한이 필요합니다 (${error.message}).`
          : error.message,
      };
    }
    if (post) {
      setPosts((prev) => [post, ...prev]);
    }
    return { ok: true };
  };

  const selectedMatch = useMemo(
    () => matches.find((m) => m.id === selectedMatchId) ?? matches[0] ?? null,
    [matches, selectedMatchId],
  );

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? articles[0] ?? null,
    [articles, selectedArticleId],
  );

  const isBottomNavVisible =
    screen === 'schedule' || screen === 'news' || screen === 'community';

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F1F5F9] flex flex-col">
      {/* Top Bar Contract: 3-zone on desktop, compact 52px bar on mobile */}
      <header className="sticky top-0 z-30 h-13 lg:h-16 bg-[#0B0D12]/90 backdrop-blur-md border-b border-white/8">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setScreen('schedule')}
            className="text-lg font-display font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            SPLIT Esports
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => setScreen('schedule')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                screen === 'schedule' || screen === 'match-detail'
                  ? 'border-[#FF4655] text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              경기 일정
            </button>
            <button
              type="button"
              onClick={() => setScreen('news')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                screen === 'news' || screen === 'news-detail'
                  ? 'border-[#FF4655] text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              뉴스 피드
            </button>
            <button
              type="button"
              onClick={() => setScreen('community')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                screen === 'community'
                  ? 'border-[#FF4655] text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              커뮤니티
            </button>
            <button
              type="button"
              onClick={() => setScreen('onboarding')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                screen === 'onboarding'
                  ? 'border-[#FF4655] text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              종목 · 팀 선택
            </button>
          </nav>

          {/* Zone 3: Single Primary Contextual Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setScreen('onboarding')}
              className="min-h-[38px] px-3.5 rounded-lg bg-[#1A2030] hover:bg-[#232B40] border border-white/10 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preferences.selectedTeams.length > 0
                ? `내 팀 ${preferences.selectedTeams.length}`
                : '관심 팀 설정'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Canvas */}
      <main
        className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 ${
          isBottomNavVisible ? 'pb-24 lg:pb-12' : 'pb-12'
        }`}
      >
        {screen === 'onboarding' && (
          <OnboardingScreen
            preferences={preferences}
            onComplete={handleCompleteOnboarding}
          />
        )}

        {screen === 'schedule' && (
          <ScheduleScreen
            matches={matches}
            loading={matchesLoading}
            error={matchesError}
            preferences={preferences}
            onSelectMatch={(match) => {
              setSelectedMatchId(match.id);
              setScreen('match-detail');
            }}
            onRetry={() => void loadAllData()}
            onOpenOnboarding={() => setScreen('onboarding')}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {screen === 'match-detail' && selectedMatch && (
          <LiveMatchDetailScreen
            match={selectedMatch}
            relatedPosts={posts.filter(
              (p) =>
                p.teamTag === selectedMatch.teamA ||
                (selectedMatch.teamB !== null && p.teamTag === selectedMatch.teamB) ||
                p.title.includes(selectedMatch.teamA) ||
                (selectedMatch.teamB !== null && p.title.includes(selectedMatch.teamB)),
            )}
            nickname={preferences.nickname}
            onBack={() => setScreen('schedule')}
            onRefresh={() => void loadAllData()}
            onCheer={handleCheerMatch}
            onPostCheerComment={async (title, content, teamTag) => {
              const res = await handleCreatePost({
                title,
                content,
                author: preferences.nickname || '아레나 팬',
                category: '응원',
                game: selectedMatch.game,
                teamTag,
              });
              return res.ok;
            }}
          />
        )}

        {screen === 'news' && (
          <NewsFeedScreen
            articles={articles}
            loading={articlesLoading}
            error={articlesError}
            preferences={preferences}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onSelectArticle={(article) => {
              setSelectedArticleId(article.id);
              setScreen('news-detail');
            }}
            onRetry={() => void loadAllData()}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {screen === 'news-detail' && selectedArticle && (
          <NewsDetailScreen
            article={selectedArticle}
            relatedArticles={articles.filter((a) => a.id !== selectedArticle.id)}
            isBookmarked={bookmarkedIds.includes(selectedArticle.id)}
            onBack={() => setScreen('news')}
            onToggleBookmark={handleToggleBookmark}
            onLikeArticle={handleLikeArticle}
            onSelectRelated={(article) => setSelectedArticleId(article.id)}
          />
        )}

        {screen === 'community' && (
          <CommunityScreen
            posts={posts}
            loading={postsLoading}
            error={postsError}
            preferences={preferences}
            onRetry={() => void loadAllData()}
            onCreatePost={handleCreatePost}
            onLikePost={handleLikePost}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        userEmail={userEmail}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={() => void loadAllData()}
      />

      {/* Mobile Fixed Bottom Tab Bar (64px height -> combined with 52px header stays <= 15% mobile height) */}
      {isBottomNavVisible && (
        <nav
          aria-label="하단 주 메뉴"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#0B0D12]/92 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center"
        >
          <button
            type="button"
            onClick={() => setScreen('schedule')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
              screen === 'schedule' ? 'text-[#FF4655]' : 'text-slate-400'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">일정</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('news')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
              screen === 'news' ? 'text-[#FF4655]' : 'text-slate-400'
            }`}
          >
            <Newspaper className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">뉴스</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('community')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer ${
              screen === 'community' ? 'text-[#FF4655]' : 'text-slate-400'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">커뮤니티</span>
          </button>

          <button
            type="button"
            onClick={() => setScreen('onboarding')}
            className="min-h-[48px] flex flex-col items-center justify-center gap-1 text-slate-400 cursor-pointer"
          >
            <SlidersHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight">내 팀</span>
          </button>
        </nav>
      )}
    </div>
  );
}
