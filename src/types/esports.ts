export type ScreenId =
  | 'onboarding'
  | 'schedule'
  | 'match-detail'
  | 'news'
  | 'news-detail'
  | 'community';

export type GameId = 'lol' | 'valorant' | 'ow2' | 'pubg' | 'cs2' | 'tekken8';

export interface EsportsGame {
  id: GameId;
  name: string;
  shortName: string;
  league: string;
  accentColor: string;
}

export interface EsportsTeam {
  id: string;
  name: string;
  shortCode: string;
  gameId: GameId;
  league: string;
  primaryColor: string;
  secondaryColor: string;
}

export type MatchStatus = 'live' | 'delayed' | 'upcoming' | 'finished';

export interface MatchSetItem {
  setNumber: number;
  winner?: 'A' | 'B' | null;
  scoreA?: number | string;
  scoreB?: number | string;
  mapName?: string;
  duration?: string;
}

export interface MatchItem {
  id: string;
  game: string;
  league: string;
  round: string;
  bestOf: string;
  status: MatchStatus;
  statusNote?: string;
  startTime: string;
  teamA: string;
  teamB: string | null;
  teamAShort: string;
  teamBShort: string | null;
  scoreA: number;
  scoreB: number;
  scoreText?: string;
  cheersA: number;
  cheersB: number;
  venue?: string;
  streamUrl?: string;
  mvp?: string;
  sets: MatchSetItem[];
  raw: Record<string, unknown>;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  summaryBullets: string[];
  content: string;
  category: string;
  game: string;
  author: string;
  imageUrl: string;
  publishedAt: string;
  readTime: string;
  likes: number;
  relatedMatchId?: string;
  raw: Record<string, unknown>;
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  author: string;
  category: string;
  game: string;
  teamTag?: string;
  isSpoiler?: boolean;
  voteCount: number;
  likes: number;
  commentsCount: number;
  createdAt: string;
  raw: Record<string, unknown>;
}

export interface UserPreferences {
  selectedGames: GameId[];
  selectedTeams: string[];
  onboardingCompleted: boolean;
  nickname: string;
}

export interface SupabaseErrorInfo {
  code?: string;
  message: string;
  hint?: string | null;
  isPermissionError: boolean;
  table: string;
}
