import { useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from './AuthIcons';

function PasswordInput({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  placeholder = 'Create a strong password',
  error,
  autoComplete = 'new-password',
  success = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="text-left">
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5"
      >
        {label}
      </label>
      <div className="relative group">
        <span
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
            error
              ? 'text-rose-500'
              : success
              ? 'text-emerald-500'
              : 'text-[#706472] group-focus-within:text-[#D96B88]'
          }`}
        >
          <LockIcon className="w-4 h-4" />
        </span>
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pl-10 pr-11 py-3 rounded-2xl border bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 transition-all duration-200 focus:outline-none focus:ring-4 ${
            error
              ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-200/60'
              : success
              ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500 focus:ring-emerald-200/50'
              : 'border-[#F3E8EF] hover:border-[#D96B88]/35 focus:border-[#D96B88] focus:bg-white focus:ring-[#D96B88]/15'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-[#706472] hover:text-[#D96B88] hover:bg-[#FFF9F6] transition-colors cursor-pointer"
        >
          {visible ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[11.5px] text-rose-600 mt-1.5 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

export default PasswordInput;
