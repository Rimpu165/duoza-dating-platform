import { useRef } from 'react';

function OTPInput({
  value = '',
  onChange,
  length = 6,
  error = false,
  disabled = false,
}) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const focusIndex = (idx) => {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const updateAt = (index, char) => {
    const next = [...digits];
    next[index] = char;
    onChange(next.join(''));
  };

  const handleChange = (index, e) => {
    const cleaned = e.target.value.replace(/\D/g, '');
    if (!cleaned) {
      updateAt(index, '');
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned
        .slice(0, length - index)
        .split('')
        .forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      onChange(next.join(''));
      focusIndex(index + cleaned.length);
      return;
    }

    updateAt(index, cleaned);
    if (index < length - 1) {
      focusIndex(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        updateAt(index, '');
      } else if (index > 0) {
        updateAt(index - 1, '');
        focusIndex(index - 1);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusIndex(index - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      focusIndex(index + 1);
      e.preventDefault();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, length - 1));
  };

  return (
    <div
      className="flex items-center justify-center gap-2 sm:gap-3"
      role="group"
      aria-label={`${length}-digit verification code`}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          aria-label={`Digit ${index + 1} of ${length}`}
          className={`w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-bold rounded-2xl border-2 bg-[#FFFFFF] text-[#29202B] transition-all duration-200 focus:outline-none focus:ring-4 disabled:opacity-50 ${
            error
              ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60'
              : digit
              ? 'border-[#D96B88] bg-[#FFF9F6]/50 text-[#29202B] focus:ring-[#D96B88]/20 shadow-[0_6px_18px_-10px_rgba(217,107,136,0.45)]'
              : 'border-[#F3E8EF] hover:border-[#29202B]/45 focus:border-[#29202B] focus:bg-white focus:ring-[#29202B]/18'
          }`}
        />
      ))}
    </div>
  );
}

export default OTPInput;
