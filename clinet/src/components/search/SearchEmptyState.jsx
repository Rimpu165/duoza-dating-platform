function SearchEmptyState({ onClearSearch, onResetFilters, hasQuery, hasFilters }) {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center">
      <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#FFF9F6] to-[#F3E8EF] border border-[#F3E8EF] flex items-center justify-center text-[#D96B88] shadow-sm mb-4">
        <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <h3 className="font-display text-2xl font-bold text-[#29202B]">
        No connections found.
      </h3>
      <p className="text-xs sm:text-sm text-[#706472] mt-1.5 max-w-sm leading-relaxed">
        Try changing your search or adjusting your filters to discover more people.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {hasQuery && (
          <button
            type="button"
            onClick={onClearSearch}
            className="px-5 py-2.5 rounded-2xl bg-[#D96B88] text-white text-xs font-semibold shadow-xs hover:opacity-95 transition cursor-pointer"
          >
            Clear Search
          </button>
        )}
        {hasFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-5 py-2.5 rounded-2xl bg-[#F3E8EF] text-[#29202B] text-xs font-semibold hover:bg-[#29202B] hover:text-white transition cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}

export default SearchEmptyState;
