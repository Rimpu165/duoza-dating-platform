import ToggleSquash from '../motion/ToggleSquash';
import ProgressButton from '../motion/ProgressButton';
import { INTEREST_SUGGESTIONS, QUICK_CITIES } from '../../utils/signupValidation';

const GENDER_CHOICES = [
  { value: 'Female', label: 'Women' },
  { value: 'Male', label: 'Men' },
  { value: '', label: 'Everyone' },
  { value: 'Other', label: 'Other' },
];

const RELATIONSHIP_GOALS = [
  'Long-term relationship',
  'Meaningful dating',
  'Friendship first',
  'Casual dates',
];

function DiscoveryFilterSidebar({
  filters,
  myCity = '',
  activeCount = 0,
  applying = false,
  onChange,
  onApply,
  onReset,
  onSavePreferences,
}) {
  const selectedInterests = filters.interests
    ? filters.interests
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const toggleInterest = (tag) => {
    const exists = selectedInterests.some((t) => t.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? selectedInterests.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...selectedInterests, tag];
    onChange({ ...filters, interests: next.join(', ') });
  };

  return (
    <aside
      aria-label="Discovery filter sidebar"
      className="hidden lg:flex flex-col gap-5 sticky top-24 w-[286px] shrink-0 rounded-[28px] bg-white border border-[#E9DCE5] p-5 shadow-[0_14px_38px_-24px_rgba(86,52,79,0.2)] max-h-[calc(100vh-7.5rem)] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#E9DCE5]">
        <div>
          <h2 className="font-display text-xl text-[#29202B] leading-none">
            Preferences
          </h2>
          <p className="text-[11px] text-[#746A75] mt-1">
            Tailor your discovery deck
          </p>
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] font-semibold text-[#D96B88] hover:text-[#C55774] cursor-pointer"
          >
            Reset ({activeCount})
          </button>
        )}
      </div>

      {/* Show Me */}
      <div>
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
          Show Me
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {GENDER_CHOICES.map((opt) => {
            const active = filters.gender === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => onChange({ ...filters, gender: opt.value })}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#56344F] text-white border-[#56344F] shadow-2xs'
                    : 'bg-[#FFF9F6] text-[#29202B]/80 border-[#E9DCE5] hover:border-[#D96B88]/50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Age Range */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F]">
            Age Range
          </span>
          <span className="text-xs font-bold text-[#D96B88] tabular-nums">
            {filters.minAge || '18'} – {filters.maxAge || '60+'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            aria-label="Minimum age"
            type="number"
            min="18"
            max="99"
            placeholder="Min 18"
            value={filters.minAge}
            onChange={(e) => onChange({ ...filters, minAge: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#E9DCE5] bg-[#FFF9F6] text-xs text-[#29202B] focus:outline-none focus:bg-white focus:border-[#D96B88]"
          />
          <input
            aria-label="Maximum age"
            type="number"
            min="18"
            max="99"
            placeholder="Max 60"
            value={filters.maxAge}
            onChange={(e) => onChange({ ...filters, maxAge: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-[#E9DCE5] bg-[#FFF9F6] text-xs text-[#29202B] focus:outline-none focus:bg-white focus:border-[#D96B88]"
          />
        </div>
      </div>

      {/* Location & Distance */}
      <div className="space-y-2">
        <label htmlFor="sidebar-city" className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F]">
          Location
        </label>
        <input
          id="sidebar-city"
          type="text"
          value={filters.city}
          onChange={(e) => onChange({ ...filters, city: e.target.value })}
          placeholder={myCity || 'Any city...'}
          className="w-full px-3 py-2 rounded-xl border border-[#E9DCE5] bg-[#FFF9F6] text-xs text-[#29202B] placeholder:text-[#746A75]/75 focus:outline-none focus:bg-white focus:border-[#D96B88]"
        />
        <div className="flex flex-wrap gap-1">
          {QUICK_CITIES.slice(0, 4).map((city) => {
            const active = filters.city.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => onChange({ ...filters, city: active ? '' : city })}
                className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-[#D96B88] text-white border-[#D96B88]'
                    : 'bg-white text-[#746A75] border-[#E9DCE5] hover:border-[#D96B88]/50 hover:text-[#29202B]'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        <div className="pt-1">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="text-[#746A75] font-medium">Distance</span>
            <span className="font-semibold text-[#29202B] tabular-nums">
              {filters.distanceKm ? `${filters.distanceKm} km` : 'Any'}
            </span>
          </div>
          <input
            aria-label="Maximum distance in kilometers"
            type="range"
            min={0}
            max={200}
            step={10}
            value={Number(filters.distanceKm || 0)}
            onChange={(e) => {
              const val = Number(e.target.value);
              onChange({ ...filters, distanceKm: val > 0 ? String(val) : '' });
            }}
            className="w-full accent-[#D96B88] cursor-pointer"
          />
        </div>
      </div>

      {/* Relationship Goals */}
      <div>
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
          Intention
        </span>
        <div className="flex flex-wrap gap-1.5">
          {RELATIONSHIP_GOALS.map((goal) => {
            const active = filters.relationshipGoal === goal;
            return (
              <button
                key={goal}
                type="button"
                onClick={() => onChange({ ...filters, relationshipGoal: active ? '' : goal })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#F3E8EF] text-[#56344F] border-[#56344F]/35'
                    : 'bg-white text-[#746A75] border-[#E9DCE5] hover:border-[#D96B88]/40'
                }`}
              >
                {goal}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interests */}
      <div>
        <span className="block text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
          Shared Interests
        </span>
        <div className="flex flex-wrap gap-1.5">
          {Array.from(new Set([...INTEREST_SUGGESTIONS.slice(0, 8), ...selectedInterests])).map((tag) => {
            const active = selectedInterests.some((t) => t.toLowerCase() === tag.toLowerCase());
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#D96B88] text-white border-[#D96B88]'
                    : 'bg-[#FFF9F6] text-[#29202B]/80 border-[#E9DCE5] hover:border-[#D96B88]/50'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-1 border-t border-[#E9DCE5]">
        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            <p className="text-xs font-semibold text-[#29202B]">Verified only</p>
            <p className="text-[10.5px] text-[#746A75]">Duoza badge members</p>
          </div>
          <ToggleSquash
            label="Verified profiles only"
            checked={Boolean(filters.verifiedOnly)}
            onChange={() => onChange({ ...filters, verifiedOnly: !filters.verifiedOnly })}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#29202B]">Recently active</p>
            <p className="text-[10.5px] text-[#746A75]">Prioritize active users</p>
          </div>
          <ToggleSquash
            label="Recently active"
            tone="plum"
            checked={Boolean(filters.recentlyActive)}
            onChange={() => onChange({ ...filters, recentlyActive: !filters.recentlyActive })}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="pt-2 space-y-2">
        <ProgressButton
          type="button"
          status={applying ? 'loading' : 'idle'}
          loadingLabel="Applying..."
          onClick={onApply}
          className="w-full py-2.5 rounded-xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold shadow-[0_10px_22px_-10px_rgba(217,107,136,0.5)]"
        >
          Apply Filters
        </ProgressButton>
        <button
          type="button"
          onClick={onSavePreferences}
          className="w-full py-2 rounded-xl bg-[#F3E8EF] text-[#56344F] hover:bg-[#56344F] hover:text-white text-xs font-semibold transition cursor-pointer"
        >
          Save as Default
        </button>
      </div>
    </aside>
  );
}

export default DiscoveryFilterSidebar;
