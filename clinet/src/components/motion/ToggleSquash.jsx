import { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 4. TOGGLE SQUASH
 * Interactive switch with spring squash-and-stretch thumb release.
 */
function ToggleSquash({
  checked = false,
  onChange,
  label,
  disabled = false,
  tone = 'rose', // 'rose' | 'plum' | 'gold'
}) {
  const [pressing, setPressing] = useState(false);

  const trackActiveClass =
    tone === 'plum'
      ? 'bg-[#56344F]'
      : tone === 'gold'
      ? 'bg-[#E3C3B0]'
      : 'bg-[#D96B88]';

  const handleToggle = () => {
    if (disabled) return;
    onChange?.(!checked);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={handleToggle}
      onPointerDown={() => setPressing(true)}
      onPointerUp={() => setPressing(false)}
      onPointerLeave={() => setPressing(false)}
      onPointerCancel={() => setPressing(false)}
      className={`relative w-12 h-7 rounded-full p-1 transition-colors duration-200 flex items-center shrink-0 cursor-pointer disabled:opacity-50 focus:outline-none focus:ring-3 focus:ring-[#D96B88]/25 ${
        checked ? `${trackActiveClass} justify-end` : 'bg-[#F3E8EF] justify-start'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        animate={{
          width: pressing ? 26 : 20,
          scaleY: pressing ? 0.88 : 1,
        }}
        className="h-5 rounded-full bg-white shadow-[0_2px_6px_rgba(41,32,43,0.22)] block"
      />
    </button>
  );
}

export default ToggleSquash;
