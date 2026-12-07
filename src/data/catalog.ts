import { EsportsGame, EsportsTeam, GameId } from '../types/esports';

export const EDITORIAL_IMAGES = {
  heroArena: '/src/assets/images/hero_esports_arena_1796657919836.jpg',
  tacticalDraft: '/src/assets/images/news_tactical_draft_1796657921865.jpg',
  trophyStage: '/src/assets/images/news_trophy_stage_1796657920679.jpg',
  tacticalArena: '/src/assets/images/game_tactical_arena_1796657922128.jpg',
} as const;

export const ESPORTS_GAMES: EsportsGame[] = [
  {
    id: 'lol',
    name: 'League of Legends',
    shortName: 'LoL',
    league: 'LCK · LPL · Worlds',
    accentColor: '#C89B3C',
  },
  {
    id: 'valorant',
    name: 'VALORANT',
    shortName: 'VALORANT',
    league: 'VCT Pacific · Masters',
    accentColor: '#FF4655',
  },
  {
    id: 'ow2',
    name: 'Overwatch 2',
    shortName: 'OW2',
    league: 'OWCS Korea · Major',
    accentColor: '#F99E1A',
  },
  {
    id: 'pubg',
    name: 'PUBG Battlegrounds',
    shortName: 'PUBG',
    league: 'PWS · PGS · PGC',
    accentColor: '#EAB308',
  },
  {
    id: 'cs2',
    name: 'Counter-Strike 2',
    shortName: 'CS2',
    league: 'ESL Pro · Major',
    accentColor: '#60A5FA',
  },
  {
    id: 'tekken8',
    name: 'TEKKEN 8',
    shortName: 'TEKKEN 8',
    league: 'TWT · EVO · EWC',
    accentColor: '#FB7185',
  },
];

export const ESPORTS_TEAMS: EsportsTeam[] = [
  {
    id: 't1',
    name: 'T1',
    shortCode: 'T1',
    gameId: 'lol',
    league: 'LCK',
    primaryColor: '#E4002B',
    secondaryColor: '#FFFFFF',
  },
  {
    id: 'geng',
    name: 'Gen.G',
    shortCode: 'GEN',
    gameId: 'lol',
    league: 'LCK',
    primaryColor: '#AA8A00',
    secondaryColor: '#111827',
  },
  {
    id: 'hle',
    name: 'Hanwha Life Esports',
    shortCode: 'HLE',
    gameId: 'lol',
    league: 'LCK',
    primaryColor: '#FF6B00',
    secondaryColor: '#1F2937',
  },
  {
    id: 'dk',
    name: 'Dplus KIA',
    shortCode: 'DK',
    gameId: 'lol',
    league: 'LCK',
    primaryColor: '#14B8A6',
    secondaryColor: '#0F172A',
  },
  {
    id: 'kt',
    name: 'KT Rolster',
    shortCode: 'KT',
    gameId: 'lol',
    league: 'LCK',
    primaryColor: '#DC2626',
    secondaryColor: '#111827',
  },
  {
    id: 'drx',
    name: 'DRX',
    shortCode: 'DRX',
    gameId: 'valorant',
    league: 'VCT Pacific',
    primaryColor: '#3B82F6',
    secondaryColor: '#0F172A',
  },
  {
    id: 'prx',
    name: 'Paper Rex',
    shortCode: 'PRX',
    gameId: 'valorant',
    league: 'VCT Pacific',
    primaryColor: '#EC4899',
    secondaryColor: '#1E1B4B',
  },
  {
    id: 't1-val',
    name: 'T1 VALORANT',
    shortCode: 'T1V',
    gameId: 'valorant',
    league: 'VCT Pacific',
    primaryColor: '#E4002B',
    secondaryColor: '#18181B',
  },
  {
    id: 'cr',
    name: 'Crazy Raccoon',
    shortCode: 'CR',
    gameId: 'ow2',
    league: 'OWCS',
    primaryColor: '#EF4444',
    secondaryColor: '#18181B',
  },
  {
    id: 'falcons',
    name: 'Team Falcons',
    shortCode: 'FLC',
    gameId: 'ow2',
    league: 'OWCS',
    primaryColor: '#22C55E',
    secondaryColor: '#0F172A',
  },
  {
    id: 'dnf',
    name: 'DN Freecs',
    shortCode: 'DNF',
    gameId: 'pubg',
    league: 'PWS',
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
  },
  {
    id: 'navi',
    name: 'NAVI',
    shortCode: 'NAVI',
    gameId: 'cs2',
    league: 'ESL Pro',
    primaryColor: '#FACC15',
    secondaryColor: '#111827',
  },
];

export function matchGameTag(rawGame: string, targetGame: GameId): boolean {
  const g = rawGame.toLowerCase();
  if (targetGame === 'lol') return g.includes('lol') || g.includes('league') || g.includes('lck');
  if (targetGame === 'valorant') return g.includes('val') || g.includes('vct') || g.includes('발로란트');
  if (targetGame === 'ow2') return g.includes('ow') || g.includes('overwatch') || g.includes('오버워치');
  if (targetGame === 'pubg') return g.includes('pubg') || g.includes('배그') || g.includes('배틀그라운드');
  if (targetGame === 'cs2') return g.includes('cs') || g.includes('counter');
  if (targetGame === 'tekken8') return g.includes('tekken') || g.includes('철권');
  return false;
}

export function getTeamBadgeColor(teamName: string): string {
  const lower = teamName.toLowerCase();
  const found = ESPORTS_TEAMS.find(
    (t) =>
      t.name.toLowerCase() === lower ||
      t.shortCode.toLowerCase() === lower ||
      lower.includes(t.shortCode.toLowerCase()),
  );
  if (found) return found.primaryColor;
  // Deterministic muted slate-crimson palette fallback
  let hash = 0;
  for (let i = 0; i < teamName.length; i += 1) {
    hash = teamName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = ['#E11D48', '#2563EB', '#D97706', '#0D9488', '#4F46E5', '#EA580C'];
  return colors[Math.abs(hash) % colors.length];
}

export function getShortCode(teamName: string): string {
  const cleaned = teamName.trim();
  if (!cleaned) return 'TBD';
  const found = ESPORTS_TEAMS.find((t) => t.name.toLowerCase() === cleaned.toLowerCase());
  if (found) return found.shortCode;
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2]?.[0] ?? '')).toUpperCase().slice(0, 3);
  }
  return cleaned.slice(0, 3).toUpperCase();
}
