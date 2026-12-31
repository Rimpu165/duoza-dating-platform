import { useState } from 'react';
import { AcademicCapIcon, BriefcaseIcon, SparklesIcon } from './AuthIcons';
import {
  INTEREST_SUGGESTIONS,
  MAX_BIO_LENGTH,
} from '../../utils/signupValidation';

function AboutYourself({ data, onChange }) {
  const [customInterest, setCustomInterest] = useState('');
  const interests = data.interests || [];

  const toggleInterest = (tag) => {
    const exists = interests.some((i) => i.toLowerCase() === tag.toLowerCase());
    const next = exists
      ? interests.filter((i) => i.toLowerCase() !== tag.toLowerCase())
      : interests.length < 8
      ? [...interests, tag]
      : interests;
    onChange('interests', next);
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const cleaned = customInterest.trim();
    if (!cleaned || interests.length >= 8) return;
    if (!interests.some((i) => i.toLowerCase() === cleaned.toLowerCase())) {
      onChange('interests', [...interests, cleaned]);
    }
    setCustomInterest('');
  };

  const bioLength = (data.bio || '').length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
          Let your personality shine
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          A thoughtful bio and a few interests help spark better conversations.
        </p>
      </div>

      {/* Bio */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="onboard-bio"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80"
          >
            Short Bio
          </label>
          <span
            className={`text-[11px] font-semibold tabular-nums ${
              bioLength > MAX_BIO_LENGTH - 25 ? 'text-[#D96B88]' : 'text-[#706472]'
            }`}
          >
            {bioLength}/{MAX_BIO_LENGTH}
          </span>
        </div>
        <textarea
          id="onboard-bio"
          rows={3}
          maxLength={MAX_BIO_LENGTH}
          value={data.bio}
          onChange={(e) => onChange('bio', e.target.value)}
          placeholder="Tell potential matches what lights you up, your ideal weekend, or a fun fact..."
          className="w-full px-4 py-3 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-4 focus:ring-[#D96B88]/15 transition-all resize-none"
        />
      </div>

      {/* Occupation & Education */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="onboard-profession"
            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5"
          >
            Occupation
          </label>
          <div className="relative group">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#706472] group-focus-within:text-[#D96B88] transition-colors">
              <BriefcaseIcon className="w-4 h-4" />
            </span>
            <input
              id="onboard-profession"
              type="text"
              maxLength={80}
              value={data.profession}
              onChange={(e) => onChange('profession', e.target.value)}
              placeholder="e.g. Product Designer"
              className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-4 focus:ring-[#D96B88]/15 transition-all"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="onboard-education"
            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5"
          >
            Education
          </label>
          <div className="relative group">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#706472] group-focus-within:text-[#29202B] transition-colors">
              <AcademicCapIcon className="w-4 h-4" />
            </span>
            <input
              id="onboard-education"
              type="text"
              maxLength={80}
              value={data.education}
              onChange={(e) => onChange('education', e.target.value)}
              placeholder="e.g. B.Tech, IIT Bombay"
              className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:bg-white focus:border-[#29202B] focus:ring-4 focus:ring-[#29202B]/15 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Hobbies & Interests */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80">
            <SparklesIcon className="w-3.5 h-3.5 text-[#D96B88]" />
            Hobbies &amp; interests
          </span>
          <span className="text-[11px] font-semibold text-[#29202B] tabular-nums">
            {interests.length}/8 selected
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {Array.from(new Set([...INTEREST_SUGGESTIONS, ...interests])).map((tag) => {
            const active = interests.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                aria-pressed={active}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#D96B88] text-white border-transparent shadow-[0_6px_14px_-6px_rgba(217,107,136,0.5)]'
                    : 'bg-white text-[#29202B]/80 border-[#F3E8EF] hover:border-[#D96B88]/45 hover:bg-[#FFF9F6]/50'
                }`}
              >
                {active ? `✓ ${tag}` : tag}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddCustom} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={customInterest}
            maxLength={24}
            onChange={(e) => setCustomInterest(e.target.value)}
            placeholder="Add a custom interest (e.g. Pottery)"
            className="flex-1 px-3.5 py-2.5 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-xs text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:border-[#29202B] focus:ring-3 focus:ring-[#29202B]/15"
          />
          <button
            type="submit"
            disabled={!customInterest.trim() || interests.length >= 8}
            className="px-4 py-2.5 rounded-2xl bg-[#F3E8EF] text-[#29202B] text-xs font-bold hover:bg-[#29202B] hover:text-white transition-colors cursor-pointer disabled:opacity-45"
          >
            + Add
          </button>
        </form>
      </div>
    </div>
  );
}

export default AboutYourself;
