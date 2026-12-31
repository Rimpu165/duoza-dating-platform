import { motion } from 'framer-motion';

/**
 * 3. TAB PILL GLIDE
 * Smoothly glides the active pill background between tabs using Framer Motion layoutId.
 */
function TabPillGlide({
  items = [],
  activeId,
  onSelect,
  layoutId = 'duoza-pill-glide',
  className = '',
  activePillClass = 'bg-[#56344F] text-[#FFF9F6] shadow-[0_8px_18px_-8px_rgba(41,32,43,0.5)]',
  inactiveTextClass = 'text-[#29202B]/75 hover:text-[#56344F]',
  activeTextClass = 'text-[#FFF9F6]',
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#F3E8EF] overflow-x-auto max-w-full ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.id)}
            className={`relative shrink-0 px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 ${
              isActive ? activeTextClass : inactiveTextClass
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`absolute inset-0 rounded-full ${activePillClass}`}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`relative z-10 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#FFF9F6] text-[#29202B]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default TabPillGlide;
