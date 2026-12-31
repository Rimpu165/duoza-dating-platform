import { useState } from 'react';
import { motion } from 'framer-motion';
import ToggleSquash from '../motion/ToggleSquash';
import { INTEREST_SUGGESTIONS, QUICK_CITIES } from '../../utils/signupValidation';

const GENDER_OPTIONS = [
  { value: '', label: 'Everyone' },
  { value: 'Female', label: 'Women' },
  { value: 'Male', label: 'Men' },
  { value: 'Other', label: 'Other' },
];

const RELATIONSHIP_GOALS = [
  'Long-term',
  'Meaningful dating',
  'Friendship first',
  'Serious',
];

function SearchAdvancedFilters({
  filters,
  onApply,
  onReset,
  onClose,
}) {
  const [draft, setDraft] = useState(filters);
  const [customInterest, setCustomInterest] = useState('');

  const selectedInterests = draft.interests
    ? draft.interests
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const toggleInterest = (tag) => {
    const exists = selectedInterests.some((t) => t.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? selectedInterests.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...selectedInterests, tag];
    setDraft((prev) => ({ ...prev, interests: next.join(', ') }));
  };

  const addCustomInterest = () => {
    const cleaned = customInterest.trim();
    if (!cleaned) return;
    if (!selectedInterests.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setDraft((prev) => ({
        ...prev,
        interests: [...selectedInterests, cleaned].join(', '),
      }));
    }
    setCustomInterest('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-20 bg-white flex flex-col"
      role="region"
      aria-label="Advanced Search Filters"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#F3E8EF] flex items-center justify-between gap-3 bg-gradient-to-r from-[#FFF9F6]/70 via-white to-[#F3E8EF]/65">
        <div>
          <h3 className="font-display text-xl font-bold text-[#29202B]">
            Advanced Filters
          </h3>
          <p className="text-[11.5px] text-[#706472]">
            Refine your search without losing your query
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to search results"
          className="px-3.5 py-2 rounded-xl bg-white border border-[#F3E8EF] text-xs font-semibold text-[#29202B] hover:border-[#D96B88]/35 hover:text-[#D96B88] transition cursor-pointer"
        >
          ← Back
        </button>
      </div>

      {/* Scrollable Filter Fields */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {/* Age Range */}
        <div className="p-4 rounded-2xl bg-[#FFF9F6]/45 border border-[#F3E8EF]">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#29202B]">
              Age Range
            </span>
            <span className="text-xs font-bold text-[#D96B88] tabular-nums">
              {draft.minAge || '18'} – {draft.maxAge || '65+'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10.5px] text-[#706472] mb-1">Minimum age</label>
              <input
                type="number"
                min="18"
                max="99"
                placeholder="18"
                value={draft.minAge}
                onChange={(e) => setDraft((prev) => ({ ...prev, minAge: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#F3E8EF] bg-white text-xs focus:outline-none focus:border-[#D96B88]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] text-[#706472] mb-1">Maximum age</label>
              <input
                type="number"
                min="18"
                max="99"
                placeholder="65"
                value={draft.maxAge}
                onChange={(e) => setDraft((prev) => ({ ...prev, maxAge: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#F3E8EF] bg-white text-xs focus:outline-none focus:border-[#29202B]"
              />
            </div>
          </div>
        </div>

        {/* Gender Preference */}
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-2">
            Gender Preference
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GENDER_OPTIONS.map((opt) => {
              const active = draft.gender === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, gender: opt.value }))}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#D96B88] text-white border-transparent'
                      : 'bg-white text-[#29202B]/80 border-[#F3E8EF] hover:border-[#D96B88]/35'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* City & Maximum Distance */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-2">
              City
            </label>
            <input
              type="text"
              value={draft.city}
              onChange={(e) => setDraft((prev) => ({ ...prev, city: e.target.value }))}
              placeholder="e.g. Mumbai, Bengaluru"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] bg-[#FFFFFF] text-xs focus:outline-none focus:border-[#D96B88]"
            />
            <div className="flex flex-wrap gap-1 mt-2">
              {QUICK_CITIES.slice(0, 4).map((city) => {
                const active = draft.city.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, city: active ? '' : city }))
                    }
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-[#D96B88] text-white border-transparent'
                        : 'bg-white text-[#706472] border-[#F3E8EF] hover:text-[#D96B88]'
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#29202B]">
                Max Distance
              </span>
              <span className="text-xs font-bold text-[#29202B] tabular-nums">
                {draft.maxDistance ? `${draft.maxDistance} km` : 'Any'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={250}
              step={10}
              value={Number(draft.maxDistance || 0)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setDraft((prev) => ({ ...prev, maxDistance: val > 0 ? String(val) : '' }));
              }}
              className="w-full accent-[#29202B] cursor-pointer mt-1"
            />
            <p className="text-[10.5px] text-[#706472] mt-1">
              Matches by city until GPS distance search is added on the server.
            </p>
          </div>
        </div>

        {/* Occupation & Education */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-1.5">
              Occupation
            </label>
            <input
              type="text"
              value={draft.occupation}
              onChange={(e) => setDraft((prev) => ({ ...prev, occupation: e.target.value }))}
              placeholder="e.g. Designer, Engineer"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] bg-[#FFFFFF] text-xs focus:outline-none focus:border-[#D96B88]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-1.5">
              Education <span className="normal-case font-normal text-[#706472]">(bio match)</span>
            </label>
            <input
              type="text"
              value={draft.education}
              onChange={(e) => setDraft((prev) => ({ ...prev, education: e.target.value }))}
              placeholder="e.g. IIT, MBA, Design"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] bg-[#FFFFFF] text-xs focus:outline-none focus:border-[#29202B]"
            />
          </div>
        </div>

        {/* Relationship Goals */}
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-2">
            Relationship Goals <span className="normal-case font-normal text-[#706472]">(keyword filter)</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {RELATIONSHIP_GOALS.map((goal) => {
              const active = draft.relationshipGoal === goal;
              return (
                <button
                  key={goal}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, relationshipGoal: active ? '' : goal }))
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
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B] mb-2">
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[#D96B88] text-white border-transparent'
                      : 'bg-white text-[#29202B]/75 border-[#F3E8EF] hover:border-[#D96B88]/35'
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
              value={customInterest}
              onChange={(e) => setCustomInterest(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomInterest();
                }
              }}
              placeholder="Add custom interest..."
              className="flex-1 px-3 py-2 rounded-xl border border-[#F3E8EF] text-xs focus:outline-none focus:border-[#29202B]"
            />
            <button
              type="button"
              onClick={addCustomInterest}
              className="px-3.5 py-2 rounded-xl bg-[#F3E8EF] text-[#29202B] text-xs font-bold hover:bg-[#29202B] hover:text-white transition cursor-pointer"
            >
              Add
            </button>
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              key: 'verifiedOnly',
              title: 'Verified profiles only',
              desc: 'Only show verified Duoza badges',
            },
            {
              key: 'recentlyActive',
              title: 'Recently active',
              desc: 'Prioritize newest / recently active members',
            },
          ].map((item) => {
            const checked = Boolean(draft[item.key]);
            return (
              <div
                key={item.key}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition ${
                  checked
                    ? 'bg-[#FFF9F6] border-[#D96B88]/40'
                    : 'bg-white border-[#E9DCE5]'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-[#29202B]">{item.title}</p>
                  <p className="text-[10.5px] text-[#746A75]">{item.desc}</p>
                </div>
                <ToggleSquash
                  label={item.title}
                  checked={checked}
                  onChange={() => setDraft((prev) => ({ ...prev, [item.key]: !checked }))}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-5 py-4 border-t border-[#F3E8EF] bg-[#FFFFFF] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            onReset();
            onClose();
          }}
          className="px-4 py-2.5 rounded-2xl border border-[#F3E8EF] text-xs font-semibold text-[#29202B]/75 hover:bg-[#FFF9F6] hover:text-[#D96B88] transition cursor-pointer"
        >
          Reset Filters
        </button>

        <button
          type="button"
          onClick={() => {
            onApply(draft);
            onClose();
          }}
          className="px-6 py-2.5 rounded-2xl bg-[#D96B88] text-white text-xs sm:text-sm font-semibold shadow-[0_10px_22px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 transition cursor-pointer"
        >
          Apply Filters
        </button>
      </div>
    </motion.div>
  );
}

export default SearchAdvancedFilters;
