import { HeartGlyph, SparklesIcon, StarIcon } from '../signup/AuthIcons';

function ConnectionStats({
  likesSent = 0,
  likesReceived = 0,
  mutualMatches = 0,
  superLikes = 0,
  onSelectTab,
}) {
  const items = [
    {
      id: 'sent',
      label: 'Likes Sent',
      value: likesSent,
      icon: HeartGlyph,
      accent: 'from-[#FFF9F6] to-[#F3E8EF]/70 border-[#F3E8EF]',
      iconBg: 'bg-white text-[#D96B88]',
      valueColor: 'text-[#D96B88]',
    },
    {
      id: 'received',
      label: 'Likes Received',
      value: likesReceived,
      icon: SparklesIcon,
      accent: 'from-[#F3E8EF] to-[#F3E8EF]/80 border-[#E9DCE5]',
      iconBg: 'bg-white text-[#29202B]',
      valueColor: 'text-[#29202B]',
    },
    {
      id: 'matches',
      label: 'Mutual Matches',
      value: mutualMatches,
      icon: HeartGlyph,
      accent: 'from-[#ECFDF5] to-[#D1FAE5]/55 border-[#B7F0D3]',
      iconBg: 'bg-white text-emerald-600',
      valueColor: 'text-emerald-600',
    },
    {
      id: 'super',
      label: 'Super Likes',
      value: superLikes,
      icon: StarIcon,
      accent: 'from-[#FFFBEB] to-[#F3E8EF]/65 border-[#FDE68A]/70',
      iconBg: 'bg-white text-amber-500',
      valueColor: 'text-amber-600',
    },
  ];

  return (
    <section
      aria-label="Connection statistics"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
    >
      {items.map((stat) => {
        const Icon = stat.icon;
        return (
          <button
            key={stat.id}
            type="button"
            onClick={() => onSelectTab?.(stat.id)}
            className={`group rounded-3xl border bg-gradient-to-br ${stat.accent} p-4 sm:p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(41,32,43,0.22)] cursor-pointer flex items-center gap-3.5`}
          >
            <span
              className={`w-11 h-11 rounded-2xl ${stat.iconBg} flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform`}
            >
              <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className={`font-display text-2xl sm:text-3xl font-bold leading-none tabular-nums ${stat.valueColor}`}>
                {stat.value}
              </p>
              <p className="text-[11.5px] font-semibold text-[#29202B]/75 mt-1 truncate">
                {stat.label}
              </p>
            </div>
          </button>
        );
      })}
    </section>
  );
}

export default ConnectionStats;
