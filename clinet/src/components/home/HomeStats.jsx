import {
  CheckCircleIcon,
  HeartGlyph,
  SparklesIcon,
  UserIcon,
} from '../signup/AuthIcons';

function HomeStats({ stats, loaded = false }) {
  const hasAnyRealCount =
    loaded &&
    stats &&
    (stats.activeMembers > 0 ||
      stats.successfulConnections > 0 ||
      stats.dailyLikes > 0 ||
      stats.verifiedProfiles > 0);

  const cards = hasAnyRealCount
    ? [
        {
          label: 'Active Members',
          value: stats.activeMembers,
          icon: UserIcon,
          tone: 'border-[#F3E8EF]',
          iconBg: 'bg-[#FFF9F6] text-[#D96B88]',
        },
        {
          label: 'Successful Connections',
          value: stats.successfulConnections,
          icon: HeartGlyph,
          tone: 'border-[#E9DCE5]',
          iconBg: 'bg-[#F3E8EF] text-[#29202B]',
        },
        {
          label: 'Daily Likes',
          value: stats.dailyLikes,
          icon: SparklesIcon,
          tone: 'border-[#F3E8EF]',
          iconBg: 'bg-[#FFF9F6] text-[#D96B88]',
        },
        {
          label: 'Verified Profiles',
          value: stats.verifiedProfiles,
          icon: CheckCircleIcon,
          tone: 'border-[#E9DCE5]',
          iconBg: 'bg-[#F3E8EF] text-[#29202B]',
        },
      ]
    : [
        {
          label: 'Active Members',
          value: 'Real',
          caption: 'Genuine community',
          icon: UserIcon,
          tone: 'border-[#F3E8EF]',
          iconBg: 'bg-[#FFF9F6] text-[#D96B88]',
        },
        {
          label: 'Successful Connections',
          value: 'Mutual',
          caption: 'Interest-first matches',
          icon: HeartGlyph,
          tone: 'border-[#E9DCE5]',
          iconBg: 'bg-[#F3E8EF] text-[#29202B]',
        },
        {
          label: 'Real-Time Messaging',
          value: 'Live',
          caption: 'Instant Socket.io chat',
          icon: SparklesIcon,
          tone: 'border-[#F3E8EF]',
          iconBg: 'bg-[#FFF9F6] text-[#D96B88]',
        },
        {
          label: 'Verified Profiles',
          value: 'Safe',
          caption: 'Moderation & privacy',
          icon: CheckCircleIcon,
          tone: 'border-[#E9DCE5]',
          iconBg: 'bg-[#F3E8EF] text-[#29202B]',
        },
      ];

  return (
    <section
      aria-label="Platform highlights"
      className="max-w-6xl mx-auto px-4 sm:px-6 -mt-8 relative z-20"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`rounded-3xl bg-white border ${item.tone} p-5 shadow-[0_14px_34px_-18px_rgba(41,32,43,0.16)] flex items-center gap-3.5 hover:-translate-y-0.5 transition-transform`}
            >
              <span className={`w-11 h-11 rounded-2xl ${item.iconBg} flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-2xl sm:text-3xl font-bold leading-none text-[#56344F] tabular-nums">
                  {loaded ? item.value : '—'}
                </p>
                <p className="text-[11.5px] font-semibold text-[#29202B]/75 mt-1 truncate">
                  {item.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default HomeStats;
