import { INTEREST_SUGGESTIONS } from '../../utils/signupValidation';

function SearchSuggestions({
  recentSearches = [],
  onSelectQuery,
  onSelectInterest,
  onClearRecent,
}) {
  return (
    <div className="p-3 rounded-2xl bg-[#FFF9F6]/45 border border-[#F3E8EF] space-y-2.5">
      {recentSearches.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#706472]">
              Recent Searches
            </span>
            <button
              type="button"
              onClick={onClearRecent}
              className="text-[10.5px] font-semibold text-[#D96B88] hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSelectQuery(term)}
                className="px-2.5 py-1 rounded-full bg-white border border-[#F3E8EF] text-[11px] font-medium text-[#29202B] hover:border-[#D96B88]/40 hover:text-[#D96B88] transition cursor-pointer"
              >
                ↺ {term}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#706472] mb-1.5">
          Popular Interests
        </span>
        <div className="flex flex-wrap gap-1.5">
          {INTEREST_SUGGESTIONS.slice(0, 6).map((interest) => (
            <button
              key={interest}
              type="button"
              onClick={() => onSelectInterest(interest)}
              className="px-2.5 py-1 rounded-full bg-white border border-[#F3E8EF] text-[11px] font-semibold text-[#D96B88] hover:bg-[#D96B88] hover:text-white transition cursor-pointer"
            >
              {interest}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SearchSuggestions;
