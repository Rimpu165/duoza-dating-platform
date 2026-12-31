import { CalendarIcon, CheckIcon } from './AuthIcons';
import {
  calculateAgeFromDob,
  GENDER_OPTIONS,
  getMaxAdultDob,
  INTERESTED_IN_OPTIONS,
} from '../../utils/signupValidation';

function BasicInformation({ data, onChange }) {
  const age = calculateAgeFromDob(data.dob);
  const isUnderage = age !== null && age < 18;
  const maxAdultDob = getMaxAdultDob();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
          Tell us the basics
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          This helps us personalize your matches and keep Duoza an 18+ community.
        </p>
      </div>

      {/* Date of Birth */}
      <div className="text-left">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor="onboard-dob"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80"
          >
            Date of Birth
          </label>
          {age !== null && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                isUnderage
                  ? 'bg-rose-50 text-rose-600 border border-rose-200'
                  : 'bg-[#FFF9F6] text-[#D96B88] border border-[#D96B88]/20'
              }`}
            >
              {isUnderage ? `Age ${age} · Must be 18+` : `${age} years old`}
            </span>
          )}
        </div>
        <div className="relative group">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#706472] group-focus-within:text-[#D96B88] transition-colors">
            <CalendarIcon className="w-4 h-4" />
          </span>
          <input
            id="onboard-dob"
            type="date"
            value={data.dob}
            max={maxAdultDob}
            min="1926-01-01"
            onChange={(e) => onChange('dob', e.target.value)}
            className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FFFFFF] text-sm text-[#29202B] transition-all focus:outline-none focus:ring-4 ${
              isUnderage
                ? 'border-rose-400 bg-rose-50/30 focus:ring-rose-200/60'
                : 'border-[#F3E8EF] hover:border-[#D96B88]/35 focus:border-[#D96B88] focus:bg-white focus:ring-[#D96B88]/15'
            }`}
          />
        </div>
        <p className="text-[11.5px] text-[#706472] mt-1.5">
          {isUnderage
            ? 'You must be at least 18 years old to join Duoza.'
            : 'Only your age will be shown on your profile — never your birthday.'}
        </p>
      </div>

      {/* Gender */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-2.5">
          I identify as
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {GENDER_OPTIONS.map((opt) => {
            const selected = data.gender === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange('gender', opt.value)}
                aria-pressed={selected}
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#D96B88] bg-gradient-to-br from-[#FFF9F6] to-[#F3E8EF]/60 shadow-[0_8px_20px_-10px_rgba(217,107,136,0.45)]'
                    : 'border-[#F3E8EF] bg-white hover:border-[#D96B88]/35 hover:bg-[#FFF9F6]/30'
                }`}
              >
                {selected && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#D96B88] text-white flex items-center justify-center">
                    <CheckIcon className="w-3 h-3" />
                  </span>
                )}
                <p className="text-sm font-bold text-[#29202B] pr-6">{opt.label}</p>
                <p className="text-[11.5px] text-[#706472] mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interested In */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-2.5">
          Interested in meeting
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {INTERESTED_IN_OPTIONS.map((opt) => {
            const selected = data.interestedIn === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange('interestedIn', opt.value)}
                aria-pressed={selected}
                className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-[#29202B] bg-gradient-to-br from-[#F3E8EF] to-[#FFF9F6]/60 shadow-[0_8px_20px_-10px_rgba(41,32,43,0.45)]'
                    : 'border-[#F3E8EF] bg-white hover:border-[#29202B]/40 hover:bg-[#F3E8EF]/30'
                }`}
              >
                {selected && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#56344F] text-white flex items-center justify-center">
                    <CheckIcon className="w-3 h-3" />
                  </span>
                )}
                <p className="text-sm font-bold text-[#29202B] pr-6">{opt.label}</p>
                <p className="text-[11.5px] text-[#706472] mt-0.5">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default BasicInformation;
