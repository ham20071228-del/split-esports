import { getTeamBadgeColor } from '../data/catalog';
import { GameId } from '../types/esports';

interface TeamCrestProps {
  name: string;
  shortCode: string;
  size?: 'sm' | 'md' | 'lg';
}

export function TeamCrest({ name, shortCode, size = 'md' }: TeamCrestProps) {
  const color = getTeamBadgeColor(name);
  const dims =
    size === 'lg'
      ? 'w-14 h-14 text-sm rounded-2xl'
      : size === 'sm'
        ? 'w-8 h-8 text-[11px] rounded-lg'
        : 'w-10 h-10 text-xs rounded-xl';

  return (
    <div
      className={`${dims} relative flex items-center justify-center font-display font-bold tracking-tight text-white shrink-0 border border-white/15 overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, ${color}33 0%, #151A26 100%)`,
      }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-x-0 top-0 h-0.5"
        style={{ backgroundColor: color }}
      />
      <span className="relative z-10">{shortCode.slice(0, 3)}</span>
    </div>
  );
}

interface GameEmblemProps {
  gameId: GameId;
  className?: string;
}

export function GameEmblem({ gameId, className = 'w-5 h-5' }: GameEmblemProps) {
  switch (gameId) {
    case 'lol':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 4h4v12h7v4H7V4Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="7" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'valorant':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 6l7.5 11H7.2L4 12.2V6Zm16 0v6.2L14.8 19h-4.3L20 6Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'ow2':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
          <path
            d="M8.5 15.5L12 10l3.5 5.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'pubg':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4"
            y="6"
            width="16"
            height="12"
            rx="2"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M9 10v4m6-4v4m-6-2h6" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'cs2':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 3v4m0 10v4M3 12h4m10 0h4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'tekken8':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 16l4-8 4 5 4-6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M5 19h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
