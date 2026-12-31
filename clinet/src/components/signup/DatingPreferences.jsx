import { CheckIcon } from './AuthIcons';
import {
  LOOKING_FOR_OPTIONS,
  RELATIONSHIP_PREF_OPTIONS,
} from '../../utils/signupValidation';

function DatingPreferences({ data, onChange }) {
  const toggleRelationshipPref = (pref) => {
    const current = data.relationshipPreferences || [];
    const next = current.includes(pref)
      ? current.filter((item) => item !== pref)
      : [...current, pref];
    onChange('relationshipPreferences', next);
  };

  const handleMinAge = (val) => {
    const num = Number(val);
    onChange('minAge', Math.min(num, data.maxAge - 1));
  };

  const handleMaxAge = (val) => {
    const num = Number(val);
    onChange('maxAge', Math.max(num, data.minAge + 1));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
          Your dating preferences
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          Set your intentions so we can introduce you to people on the same wavelength.
        </p>
      </div>

      {/* What are you looking for */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-2.5">
          What are you looking for?
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LOOKING_FOR_OPTIONS.map((opt) => {
            const selected = data.lookingFor === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange('lookingFor', opt.value)}
                aria-pressed={selected}
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#D96B88] bg-gradient-to-br from-[#FFF9F6] to-[#F3E8EF]/60 shadow-[0_8px_20px_-10px_rgba(217,107,136,0.4)]'
                    : 'border-[#F3E8EF] bg-white hover:border-[#D96B88]/35 hover:bg-[#FFF9F6]/30'
                }`}
              >
                {selected && (
                  <span className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-[#D96B88] text-white flex items-center justify-center">
                    <CheckIcon className="w-3 h-3" />
                  </span>
                )}
                <p className="text-sm font-bold text-[#29202B] pr-7">{opt.label}</p>
                <p className="text-[11.5px] text-[#706472] mt-0.5 leading-snug">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Relationship preferences chips */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-2.5">
          Relationship preferences <span className="normal-case font-normal text-[#706472]">(select any)</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {RELATIONSHIP_PREF_OPTIONS.map((pref) => {
            const active = (data.relationshipPreferences || []).includes(pref);
            return (
              <button
                key={pref}
                type="button"
                onClick={() => toggleRelationshipPref(pref)}
                aria-pressed={active}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[#D96B88] text-white border-transparent shadow-[0_6px_16px_-6px_rgba(217,107,136,0.5)]'
                    : 'bg-white text-[#29202B]/80 border-[#F3E8EF] hover:border-[#D96B88]/45 hover:bg-[#FFF9F6]/50'
                }`}
              >
                {active ? `✓ ${pref}` : pref}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preferred Age Range & Distance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFF9F6]/45 border border-[#F3E8EF]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80">
              Preferred age range
            </span>
            <span className="text-sm font-bold text-[#D96B88] tabular-nums">
              {data.minAge} – {data.maxAge}
            </span>
          </div>

          <div className="space-y-3">
            <label className="block">
              <div className="flex justify-between text-[11px] text-[#706472] mb-1">
                <span>Minimum age</span>
                <span className="font-semibold text-[#29202B] tabular-nums">{data.minAge} yrs</span>
              </div>
              <input
                type="range"
                min={18}
                max={65}
                value={data.minAge}
                onChange={(e) => handleMinAge(e.target.value)}
                className="w-full accent-[#D96B88] cursor-pointer"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-[11px] text-[#706472] mb-1">
                <span>Maximum age</span>
                <span className="font-semibold text-[#29202B] tabular-nums">{data.maxAge} yrs</span>
              </div>
              <input
                type="range"
                min={18}
                max={75}
                value={data.maxAge}
                onChange={(e) => handleMaxAge(e.target.value)}
                className="w-full accent-[#29202B] cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#F3E8EF]/45 border border-[#F3E8EF] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80">
                Preferred distance
              </span>
              <span className="text-sm font-bold text-[#29202B] tabular-nums">
                {data.distance} km
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={data.distance}
              onChange={(e) => onChange('distance', Number(e.target.value))}
              className="w-full accent-[#29202B] cursor-pointer mt-2"
            />
            <div className="flex justify-between text-[10.5px] text-[#706472] mt-1.5">
              <span>5 km</span>
              <span>100 km</span>
              <span>200 km</span>
            </div>
          </div>
          <p className="text-[11px] text-[#706472] mt-3 leading-relaxed">
            Age range &amp; gender preferences sync directly to your Duoza discovery filters.
          </p>
        </div>
      </div>
    </div>
  );
}

export default DatingPreferences;
