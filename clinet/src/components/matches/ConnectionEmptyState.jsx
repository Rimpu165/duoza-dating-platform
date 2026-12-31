import { Link } from 'react-router-dom';
import {
  ClockIcon,
  HeartGlyph,
  SparklesIcon,
  StarIcon,
} from './MatchIcons';

const EMPTY_CONFIG = {
  matches: {
    heading: 'Your next connection is waiting!',
    description: 'Keep exploring profiles and discover someone special.',
    ctaLabel: 'Discover People',
    ctaTo: '/discover',
    icon: HeartGlyph,
    tone: 'from-[#FFF9F6] to-[#F3E8EF] text-[#D96B88]',
  },
  received: {
    heading: 'No likes received yet.',
    description: 'Your next admirer could be just around the corner.',
    ctaLabel: 'Refresh Profile',
    ctaTo: '/profile',
    icon: SparklesIcon,
    tone: 'from-[#F3E8EF] to-[#FFF9F6] text-[#29202B]',
  },
  sent: {
    heading: 'No likes sent yet.',
    description: 'Explore profiles and send a like to someone interesting.',
    ctaLabel: 'Discover People',
    ctaTo: '/discover',
    icon: HeartGlyph,
    tone: 'from-[#FFF9F6] to-white text-[#D96B88]',
  },
  super: {
    heading: 'No Super Likes yet.',
    description: 'Show someone that they really caught your attention.',
    ctaLabel: 'Find Someone Special',
    ctaTo: '/discover',
    icon: StarIcon,
    tone: 'from-[#FFFBEB] to-[#F3E8EF] text-amber-500',
  },
  history: {
    heading: 'Your history starts here.',
    description: 'Your previous connections will appear here.',
    ctaLabel: 'Discover People',
    ctaTo: '/discover',
    icon: ClockIcon,
    tone: 'from-[#F3E8EF] to-white text-[#29202B]',
  },
};

function ConnectionEmptyState({ tab = 'matches' }) {
  const config = EMPTY_CONFIG[tab] || EMPTY_CONFIG.matches;
  const Icon = config.icon;

  return (
    <div className="rounded-[30px] bg-gradient-to-br from-white via-[#FFF9F6]/45 to-[#F3E8EF]/55 border border-[#F3E8EF] px-6 py-11 sm:py-14 text-center flex flex-col items-center justify-center shadow-[0_14px_38px_-22px_rgba(41,32,43,0.12)]">
      <div
        className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${config.tone} border border-white shadow-[0_12px_28px_-14px_rgba(217,107,136,0.4)] flex items-center justify-center mb-4`}
      >
        <Icon className="w-7 h-7" />
      </div>

      <h3 className="font-display text-2xl font-bold text-[#29202B]">
        {config.heading}
      </h3>
      <p className="text-sm text-[#706472] mt-2 max-w-sm leading-relaxed">
        {config.description}
      </p>

      <Link
        to={config.ctaTo}
        className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#D96B88] text-white text-xs sm:text-sm font-semibold shadow-[0_10px_24px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 hover:-translate-y-0.5 transition-all"
      >
        {config.ctaLabel}
      </Link>
    </div>
  );
}

export default ConnectionEmptyState;
