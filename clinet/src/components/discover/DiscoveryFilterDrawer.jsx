import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ToggleSquash from '../motion/ToggleSquash';
import { INTEREST_SUGGESTIONS, QUICK_CITIES } from '../../utils/signupValidation';

const GENDER_CHOICES = [
  { value: '', label: 'Everyone' },
  { value: 'Female', label: 'Women' },
  { value: 'Male', label: 'Men' },
  { value: 'Other', label: 'Other' },
];

const RELATIONSHIP_GOALS = [
  'Long-term relationship',
  'Meaningful dating',
  'Friendship first',
  'Casual dates',
];

function DiscoveryFilterDrawer({
  open,
  filters,
  myCity = '',
  activeCount = 0,
  onChange,
  onApply,
  onReset,
  onSavePreferences,
  onClose,
}) {
  const [customTag, setCustomTag] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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

  const handleAddCustomInterest = (e) => {
    e.preventDefault();
    const cleaned = customTag.trim();
    if (!cleaned) return;
    if (!selectedInterests.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onChange({ ...filters, interests: [...selectedInterests, cleaned].join(', ') });
    }
    setCustomTag('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Discovery Filters">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-[#29202B]/45 backdrop-blur-[2px]"
            onClick={onClose}
          />

          {/* Slide-over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="relative z-10 w-full max-w-md bg-white h-full shadow-[-20px_0_60px_-20px_rgba(41,32,43,0.28)] flex flex-col border-l border-[#F3E8EF]"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#F3E8EF] flex items-center justify-between gap-3 bg-gradient-to-r from-[#FFF9F6]/70 via-white to-[#F3E8EF]/60">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#29202B]">
                    Discovery Filters
                  </h2>
                  {activeCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#D96B88] text-white text-[10.5px] font-bold">
                      {activeCount} active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#706472] mt-0.5">
                  Fine-tune who appears in your discovery deck
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="w-9 h-9 rounded-full bg-white border border-[#F3E8EF] text-[#29202B]/75 hover:text-[#D96B88] hover:border-[#D96B88]/35 flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Scrollable Body */}
            <form id="discover-filters-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Age Range */}
              <div className="p-4 rounded-2xl bg-[#FFF9F6]/45 border border-[#F3E8EF]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#29202B]">
                    Age Range
                  </span>
                  <span className="text-sm font-bold text-[#D96B88] tabular-nums">
                    {filters.minAge || '18'} – {filters.maxAge || '60+'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="filter-min-age" className="block text-[11px] text-[#706472] mb-1">
                      Minimum age
                    </label>
                    <input
                      id="filter-min-age"
                      type="number"
                      min="18"
                      max="99"
                      placeholder="18"
                      value={filters.minAge}
                      onChange={(e) => onChange({ ...filters, minAge: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] bg-white text-sm text-[#29202B] focus:outline-none focus:border-[#D96B88] focus:ring-3 focus:ring-[#D96B88]/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="filter-max-age" className="block text-[11px] text-[#706472] mb-1">
                      Maximum age
                    </label>
                    <input
                      id="filter-max-age"
                      type="number"
                      min="18"
                      max="99"
                      placeholder="60"
                      value={filters.maxAge}
                      onChange={(e) => onChange({ ...filters, maxAge: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] bg-white text-sm text-[#29202B] focus:outline-none focus:border-[#29202B] focus:ring-3 focus:ring-[#29202B]/15"
                    />
                  </div>
                </div>
              </div>

              {/* Location & Distance */}
              <div className="space-y-3">
                <label htmlFor="filter-city" className="block text-[11px] font-bold uppercase tracking-[0.09em] text-[#29202B]">
                  Location / City
                </label>
                <input
                  id="filter-city"
                  type="text"
                  value={filters.city}
                  onChange={(e) => onChange({ ...filters, city: e.target.value })}
                  placeholder={myCity || 'e.g. Mumbai, Bengaluru, Delhi...'}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-3 focus:ring-[#D96B88]/15"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CITIES.slice(0, 6).map((city) => {
                    const active = filters.city.toLowerCase() === city.toLowerCase();
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => onChange({ ...filters, city: active ? '' : city })}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#D96B88] text-white border-transparent'
                            : 'bg-white text-[#29202B]/75 border-[#F3E8EF] hover:border-[#D96B88]/40'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-semibold text-[#706472]">
                      Maximum distance
                    </span>
                    <span className="text-xs font-bold text-[#29202B] tabular-nums">
                      {filters.distanceKm ? `Within ${filters.distanceKm} km` : 'Any distance'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={10}
                    value={Number(filters.distanceKm || 0)}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChange({ ...filters, distanceKm: val > 0 ? String(val) : '' });
                    }}
                    className="w-full accent-[#29202B] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[#706472] mt-0.5">
                    <span>Any</span>
                    <span>50 km</span>
                    <span>100 km</span>
                    <span>200 km</span>
                  </div>
                </div>
              </div>

              {/* Gender Preference */}
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-[0.09em] text-[#29202B] mb-2.5">
                  Gender Preference
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {GENDER_CHOICES.map((opt) => {
                    const active = filters.gender === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onChange({ ...filters, gender: opt.value })}
                        className={`py-2.5 px-3.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#D96B88] text-white border-transparent shadow-xs'
                            : 'bg-white text-[#29202B]/80 border-[#F3E8EF] hover:border-[#D96B88]/40 hover:bg-[#FFF9F6]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Relationship Goals (client preference filter ready for backend schema) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#29202B]">
                    Relationship Goals
                  </span>
                  <span className="text-[10px] text-[#706472]">Keyword match</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {RELATIONSHIP_GOALS.map((goal) => {
                    const active = filters.relationshipGoal === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            relationshipGoal: active ? '' : goal,
                          })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#F3E8EF] text-[#29202B] border-[#29202B]/40'
                            : 'bg-white text-[#29202B]/75 border-[#F3E8EF] hover:border-[#29202B]/35'
                        }`}
                      >
                        {active ? `✓ ${goal}` : goal}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interests */}
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-[0.09em] text-[#29202B] mb-2">
                  Interests
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...INTEREST_SUGGESTIONS.slice(0, 12), ...selectedInterests])).map((tag) => {
                    const active = selectedInterests.some((t) => t.toLowerCase() === tag.toLowerCase());
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[#D96B88] text-white border-transparent'
                            : 'bg-white text-[#29202B]/75 border-[#F3E8EF] hover:border-[#D96B88]/40 hover:bg-[#FFF9F6]/40'
                        }`}
                      >
                        {active ? `✓ ${tag}` : tag}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder="Add interest keyword..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#F3E8EF] text-xs focus:outline-none focus:border-[#29202B]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomInterest}
                    className="px-3.5 py-2 rounded-xl bg-[#F3E8EF] text-[#29202B] text-xs font-bold hover:bg-[#29202B] hover:text-white transition cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 pt-1">
                {[
                  {
                    key: 'verifiedOnly',
                    title: 'Verified profiles only',
                    desc: 'Show members with a Duoza verified badge',
                  },
                  {
                    key: 'recentlyActive',
                    title: 'Recently active',
                    desc: 'Prioritize members active most recently',
                  },
                ].map((toggle) => {
                  const checked = Boolean(filters[toggle.key]);
                  return (
                    <div
                      key={toggle.key}
                      className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all text-left ${
                        checked
                          ? 'bg-[#FFF9F6] border-[#D96B88]/35'
                          : 'bg-white border-[#F3E8EF]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#29202B]">{toggle.title}</p>
                        <p className="text-[11px] text-[#706472]">{toggle.desc}</p>
                      </div>
                      <ToggleSquash
                        label={toggle.title}
                        checked={checked}
                        onChange={() => onChange({ ...filters, [toggle.key]: !checked })}
                      />
                    </div>
                  );
                })}
              </div>
            </form>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-[#F3E8EF] bg-white space-y-2.5">
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={onReset}
                  className="px-4 py-3 rounded-2xl border border-[#F3E8EF] text-xs font-semibold text-[#29202B]/75 hover:bg-[#FFF9F6]/60 hover:text-[#D96B88] transition cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={onSavePreferences}
                  className="flex-1 px-4 py-3 rounded-2xl bg-[#F3E8EF] text-[#29202B] text-xs font-bold hover:bg-[#F3E8EF] transition cursor-pointer"
                >
                  Save Defaults
                </button>
              </div>
              <button
                type="submit"
                form="discover-filters-form"
                className="w-full py-3.5 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 transition cursor-pointer"
              >
                Apply Filters{activeCount > 0 ? ` (${activeCount})` : ''}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default DiscoveryFilterDrawer;
