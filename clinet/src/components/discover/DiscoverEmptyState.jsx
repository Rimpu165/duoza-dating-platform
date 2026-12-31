import { CompassIcon, HeartGlyph, SparklesIcon } from '../signup/AuthIcons';

function DiscoverEmptyState({ onRefresh, onAdjustFilters, activeFilterCount = 0 }) {
  return (
    <div className="w-full rounded-[32px] bg-gradient-to-br from-white via-[#FFF9F6]/55 to-[#F3E8EF]/65 border border-[#F3E8EF] shadow-[0_20px_50px_-22px_rgba(41,32,43,0.16)] p-7 sm:p-10 text-center flex flex-col items-center justify-center min-h-[380px]">
      {/* Illustration Cluster */}
      <div className="relative w-24 h-24 mb-5 flex items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-[#F3E8EF] animate-pulse" />
        <span className="absolute inset-2.5 rounded-full bg-white shadow-md border border-[#F3E8EF] flex items-center justify-center text-[#D96B88]">
          <HeartGlyph className="w-8 h-8" />
        </span>
        <span className="absolute -top-0.5 right-0 w-7 h-7 rounded-full bg-[#56344F] text-white flex items-center justify-center shadow-sm">
          <SparklesIcon className="w-3.5 h-3.5" />
        </span>
      </div>

      <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#F3E8EF] text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#29202B]">
        Deck Complete
      </span>

      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B] mt-3">
        You&apos;ve Seen Everyone For Now.
      </h2>
      <p className="text-sm text-[#706472] mt-2 max-w-sm leading-relaxed">
        New members join Duoza every day. Refresh your deck or broaden your preferences to discover more genuine connections.
      </p>

      {/* Primary Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 w-full max-w-sm">
        <button
          type="button"
          onClick={onRefresh}
          className="flex-1 min-w-[140px] py-3 px-5 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs sm:text-sm font-semibold shadow-[0_10px_24px_-10px_rgba(217,107,136,0.5)] transition cursor-pointer"
        >
          Refresh Deck
        </button>
        <button
          type="button"
          onClick={onAdjustFilters}
          className="flex-1 min-w-[140px] py-3 px-5 rounded-2xl bg-white border border-[#F3E8EF] text-[#29202B] text-xs sm:text-sm font-semibold hover:border-[#D96B88]/40 hover:bg-[#FFF9F6]/50 transition cursor-pointer"
        >
          Adjust Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
      </div>

      {/* Helpful Expansion Tips */}
      <div className="mt-6 pt-5 border-t border-[#F3E8EF] w-full max-w-md flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#706472]">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#F3E8EF]">
          <CompassIcon className="w-3 h-3 text-[#29202B]" />
          Try widening age range
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#F3E8EF]">
          Clear city filter
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#F3E8EF]">
          Turn off Verified-only
        </span>
      </div>
    </div>
  );
}

export default DiscoverEmptyState;
