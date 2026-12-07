import { supabase } from '../lib/supabase';
import { EDITORIAL_IMAGES, getShortCode } from '../data/catalog';
import {
  CommunityPost,
  MatchItem,
  MatchSetItem,
  MatchStatus,
  NewsArticle,
  SupabaseErrorInfo,
} from '../types/esports';

type Row = Record<string, unknown>;

function pickString(row: Row, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return fallback;
}

function pickNumber(row: Row, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return fallback;
}

function normalizeStatus(raw: string): MatchStatus {
  const s = raw.toLowerCase();
  if (s.includes('live') || s.includes('progress') || s.includes('진행') || s.includes('라이브')) {
    return 'live';
  }
  if (s.includes('delay') || s.includes('지연')) {
    return 'delayed';
  }
  if (
    s.includes('finish') ||
    s.includes('end') ||
    s.includes('complete') ||
    s.includes('done') ||
    s.includes('종료')
  ) {
    return 'finished';
  }
  return 'upcoming';
}

function normalizeSets(row: Row): MatchSetItem[] {
  const rawSets = row.sets ?? row.set_scores ?? row.games ?? row.maps;
  if (Array.isArray(rawSets)) {
    return rawSets.map((item, idx) => {
      if (typeof item === 'object' && item !== null) {
        const obj = item as Row;
        const winnerRaw = pickString(obj, ['winner', 'win', 'result'], '');
        const winner: 'A' | 'B' | null =
          winnerRaw === 'A' || winnerRaw === '1' || winnerRaw === 'home'
            ? 'A'
            : winnerRaw === 'B' || winnerRaw === '2' || winnerRaw === 'away'
              ? 'B'
              : null;
        return {
          setNumber: pickNumber(obj, ['set', 'set_number', 'game_number', 'number'], idx + 1),
          winner,
          scoreA: pickString(obj, ['score_a', 'score1', 'home_score'], ''),
          scoreB: pickString(obj, ['score_b', 'score2', 'away_score'], ''),
          mapName: pickString(obj, ['map', 'map_name', 'arena'], ''),
          duration: pickString(obj, ['duration', 'time'], ''),
        };
      }
      return { setNumber: idx + 1 };
    });
  }
  return [];
}

function parseScoreText(scoreText: string): { a: number; b: number } | null {
  const m = scoreText.match(/(\d+)\s*[:\-]\s*(\d+)/);
  if (!m) return null;
  return { a: Number(m[1]), b: Number(m[2]) };
}

function normalizeMatch(row: Row, index: number): MatchItem {
  const teamA = pickString(
    row,
    ['team_a_name', 'team_a', 'team1', 'team1_name', 'home_team', 'blue_team'],
    'Team A',
  );
  const rawTeamB = pickString(
    row,
    ['team_b_name', 'team_b', 'team2', 'team2_name', 'away_team', 'red_team'],
    '',
  );
  const teamB = rawTeamB || null;

  const status = normalizeStatus(pickString(row, ['status', 'match_status', 'state'], 'upcoming'));
  const scoreText = pickString(row, ['score_text'], '');
  const parsedFromText = scoreText ? parseScoreText(scoreText) : null;
  const scoreA = pickNumber(
    row,
    ['score_a', 'team1_score', 'home_score', 'score1'],
    parsedFromText?.a ?? 0,
  );
  const scoreB = pickNumber(
    row,
    ['score_b', 'team2_score', 'away_score', 'score2'],
    parsedFromText?.b ?? 0,
  );
  const sets = normalizeSets(row);

  return {
    id: pickString(row, ['id', 'match_id', 'uuid'], `match-${index}`),
    game: pickString(row, ['game', 'game_title', 'esport', 'discipline', 'category'], 'LoL'),
    league: pickString(row, ['league', 'tournament', 'league_name', 'competition'], 'LCK'),
    round: pickString(row, ['round', 'stage', 'phase', 'match_round', 'status_note'], '정규 경기'),
    bestOf: pickString(row, ['format', 'best_of', 'bo_format', 'bo'], 'Bo3'),
    status,
    statusNote: pickString(row, ['status_note'], '') || undefined,
    startTime: pickString(
      row,
      ['kickoff_kst', 'start_time', 'scheduled_at', 'match_time', 'kickoff_at', 'date', 'created_at'],
      new Date().toISOString(),
    ),
    teamA,
    teamB,
    teamAShort: pickString(
      row,
      ['team_a_code', 'team_a_short', 'team1_code', 'home_short'],
      getShortCode(teamA),
    ),
    teamBShort: teamB
      ? pickString(
          row,
          ['team_b_code', 'team_b_short', 'team2_code', 'away_short'],
          getShortCode(teamB),
        )
      : null,
    scoreA,
    scoreB,
    scoreText: scoreText || undefined,
    cheersA: pickNumber(row, ['cheers_a', 'votes_a', 'team_a_cheers', 'team1_cheers'], 0),
    cheersB: pickNumber(row, ['cheers_b', 'votes_b', 'team_b_cheers', 'team2_cheers'], 0),
    venue: pickString(row, ['venue', 'arena', 'location'], ''),
    streamUrl: pickString(row, ['stream_url', 'broadcast_url', 'watch_url'], ''),
    mvp: pickString(row, ['mvp', 'pog', 'player_of_match'], ''),
    sets,
    raw: row,
  };
}

function normalizeNews(row: Row, index: number): NewsArticle {
  const fallbacks = [
    EDITORIAL_IMAGES.heroArena,
    EDITORIAL_IMAGES.tacticalDraft,
    EDITORIAL_IMAGES.trophyStage,
    EDITORIAL_IMAGES.tacticalArena,
  ];
  const rawBullets = Array.isArray(row.summary_bullets)
    ? row.summary_bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
    : [];
  const content = pickString(
    row,
    ['body', 'content', 'article_body', 'full_text', 'description', 'summary'],
    '',
  );
  const summary = pickString(
    row,
    ['summary', 'excerpt', 'subtitle', 'lead', 'description'],
    rawBullets[0] ?? content.slice(0, 140),
  );
  const rawImg = pickString(
    row,
    ['image_url', 'thumbnail_url', 'cover_image', 'cover_url', 'thumbnail'],
    '',
  );
  const useFallbackImg =
    !rawImg ||
    rawImg.includes('placehold.co') ||
    rawImg.includes('placeholder.com');

  const readMinutes = pickNumber(row, ['read_minutes'], 0);
  const readTime = readMinutes > 0 ? `${readMinutes}분 읽기` : pickString(row, ['read_time', 'reading_time'], '3분 읽기');

  return {
    id: pickString(row, ['id', 'article_id', 'uuid'], `news-${index}`),
    title: pickString(row, ['title', 'headline', 'subject'], '제목 없는 기사'),
    summary,
    summaryBullets: rawBullets,
    content: content || summary,
    category: pickString(row, ['category', 'tag', 'section', 'topic'], '뉴스'),
    game: pickString(row, ['game', 'game_title', 'esport', 'category'], 'LoL'),
    author: pickString(row, ['author_name', 'author', 'writer', 'source'], 'SPLIT 에디터'),
    imageUrl: useFallbackImg ? fallbacks[index % fallbacks.length] : rawImg,
    publishedAt: pickString(
      row,
      ['published_at', 'created_at', 'date', 'updated_at'],
      new Date().toISOString(),
    ),
    readTime,
    likes: pickNumber(row, ['likes', 'like_count', 'views'], 0),
    relatedMatchId: pickString(row, ['related_match_id'], '') || undefined,
    raw: row,
  };
}

function normalizePost(row: Row, index: number): CommunityPost {
  return {
    id: pickString(row, ['id', 'post_id', 'uuid'], `post-${index}`),
    title: pickString(row, ['title', 'subject', 'headline'], '커뮤니티 게시글'),
    content: pickString(row, ['body', 'content', 'text', 'message'], ''),
    author: pickString(row, ['author_name', 'author', 'username', 'nickname', 'user_name'], '익명 팬'),
    category: pickString(row, ['tag', 'category', 'topic', 'board'], '자유'),
    game: pickString(row, ['game', 'game_title', 'esport'], 'LoL'),
    teamTag: pickString(row, ['team_tag', 'team', 'favorite_team'], ''),
    isSpoiler: Boolean(row.is_spoiler),
    voteCount: pickNumber(row, ['vote_count'], 0),
    likes: pickNumber(row, ['like_count', 'likes', 'upvotes'], 0),
    commentsCount: pickNumber(row, ['comment_count', 'comments_count', 'replies_count'], 0),
    createdAt: pickString(row, ['created_at', 'posted_at', 'updated_at'], new Date().toISOString()),
    raw: row,
  };
}

function toSupabaseError(
  table: string,
  error: { code?: string; message: string; hint?: string | null },
): SupabaseErrorInfo {
  const isPermissionError =
    error.code === '42501' ||
    error.message.toLowerCase().includes('permission denied') ||
    error.message.toLowerCase().includes('row-level security');
  return {
    code: error.code,
    message: error.message,
    hint: error.hint,
    isPermissionError,
    table,
  };
}

export interface QueryResult<T> {
  data: T[];
  error: SupabaseErrorInfo | null;
}

export async function fetchMatches(): Promise<QueryResult<MatchItem>> {
  const { data, error } = await supabase.from('matches').select('*');
  if (error) {
    return { data: [], error: toSupabaseError('matches', error) };
  }
  const normalized = (data ?? []).map((row, i) => normalizeMatch(row as Row, i));
  normalized.sort((a, b) => {
    const order: Record<MatchStatus, number> = { live: 0, delayed: 1, upcoming: 2, finished: 3 };
    if (order[a.status] !== order[b.status]) {
      return order[a.status] - order[b.status];
    }
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });
  return { data: normalized, error: null };
}

export async function fetchNewsArticles(): Promise<QueryResult<NewsArticle>> {
  const { data, error } = await supabase.from('news_articles').select('*');
  if (error) {
    return { data: [], error: toSupabaseError('news_articles', error) };
  }
  const normalized = (data ?? []).map((row, i) => normalizeNews(row as Row, i));
  normalized.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  );
  return { data: normalized, error: null };
}

export async function fetchCommunityPosts(): Promise<QueryResult<CommunityPost>> {
  const { data, error } = await supabase.from('community_posts').select('*');
  if (error) {
    return { data: [], error: toSupabaseError('community_posts', error) };
  }
  const normalized = (data ?? []).map((row, i) => normalizePost(row as Row, i));
  normalized.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return { data: normalized, error: null };
}

export async function cheerMatchTeam(
  match: MatchItem,
  side: 'A' | 'B',
): Promise<{ error: SupabaseErrorInfo | null; nextCount: number }> {
  const raw = match.raw;
  const keyA = ['cheers_a', 'votes_a', 'team_a_cheers', 'team1_cheers'].find((k) => k in raw);
  const keyB = ['cheers_b', 'votes_b', 'team_b_cheers', 'team2_cheers'].find((k) => k in raw);
  const targetKey = side === 'A' ? keyA : keyB;
  const nextCount = (side === 'A' ? match.cheersA : match.cheersB) + 1;

  if (!targetKey) {
    return { error: null, nextCount };
  }

  const { error } = await supabase
    .from('matches')
    .update({ [targetKey]: nextCount })
    .eq('id', match.id);

  if (error) {
    return { error: toSupabaseError('matches', error), nextCount };
  }
  return { error: null, nextCount };
}

export async function likeNewsArticle(
  article: NewsArticle,
): Promise<{ error: SupabaseErrorInfo | null; nextLikes: number }> {
  const raw = article.raw;
  const likeKey = ['likes', 'like_count'].find((k) => k in raw);
  const nextLikes = article.likes + 1;
  if (!likeKey) {
    return { error: null, nextLikes };
  }
  const { error } = await supabase
    .from('news_articles')
    .update({ [likeKey]: nextLikes })
    .eq('id', article.id);

  if (error) {
    return { error: toSupabaseError('news_articles', error), nextLikes };
  }
  return { error: null, nextLikes };
}

export async function likeCommunityPost(
  post: CommunityPost,
): Promise<{ error: SupabaseErrorInfo | null; nextLikes: number }> {
  const raw = post.raw;
  const likeKey = ['like_count', 'likes', 'upvotes'].find((k) => k in raw) ?? 'like_count';
  const nextLikes = post.likes + 1;
  const { error } = await supabase
    .from('community_posts')
    .update({ [likeKey]: nextLikes })
    .eq('id', post.id);

  if (error) {
    return { error: toSupabaseError('community_posts', error), nextLikes };
  }
  return { error: null, nextLikes };
}

export interface CreatePostPayload {
  title: string;
  content: string;
  author: string;
  category: string;
  game: string;
  teamTag?: string;
}

export async function createCommunityPost(
  payload: CreatePostPayload,
  sampleRaw?: Row,
): Promise<{ post: CommunityPost | null; error: SupabaseErrorInfo | null }> {
  const insertRow: Record<string, unknown> = {};
  const hasKey = (k: string) => (sampleRaw ? k in sampleRaw : false);

  insertRow[hasKey('subject') && !hasKey('title') ? 'subject' : 'title'] = payload.title;
  insertRow[hasKey('body') && !hasKey('content') ? 'body' : 'content'] = payload.content;

  if (hasKey('author_name') || !sampleRaw) insertRow.author_name = payload.author;
  else if (hasKey('username')) insertRow.username = payload.author;
  else if (hasKey('nickname')) insertRow.nickname = payload.author;
  else insertRow.author = payload.author;

  if (hasKey('tag') || !sampleRaw) insertRow.tag = payload.category;
  else if (hasKey('topic') && !hasKey('category')) insertRow.topic = payload.category;
  else insertRow.category = payload.category;

  if (hasKey('game') || !sampleRaw) insertRow.game = payload.game;
  if (payload.teamTag && hasKey('team_tag')) {
    insertRow.team_tag = payload.teamTag;
  }

  const { data, error } = await supabase
    .from('community_posts')
    .insert(insertRow)
    .select('*')
    .single();

  if (error) {
    return { post: null, error: toSupabaseError('community_posts', error) };
  }
  return {
    post: normalizePost((data ?? insertRow) as Row, 0),
    error: null,
  };
}

export function subscribeToEsportsRealtime(onChange: () => void): () => void {
  const channel = supabase
    .channel('split-esports-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'news_articles' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'community_posts' }, onChange)
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export const SUPABASE_SQL_PERMISSION_FIX = `GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.matches, public.news_articles, public.community_posts TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read matches" ON public.matches;
CREATE POLICY "Allow public read matches" ON public.matches FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Allow public cheer matches" ON public.matches;
CREATE POLICY "Allow public cheer matches" ON public.matches FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read news" ON public.news_articles;
CREATE POLICY "Allow public read news" ON public.news_articles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Allow public like news" ON public.news_articles;
CREATE POLICY "Allow public like news" ON public.news_articles FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read community" ON public.community_posts;
CREATE POLICY "Allow public read community" ON public.community_posts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Allow public insert community" ON public.community_posts;
CREATE POLICY "Allow public insert community" ON public.community_posts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update community" ON public.community_posts;
CREATE POLICY "Allow public update community" ON public.community_posts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);`;
