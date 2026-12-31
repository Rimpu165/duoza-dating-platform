import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 9. HOLD TO CONFIRM
 * For destructive/sensitive actions (Cancel Subscription, Unmatch, Unblock).
 * Circular progress ring fills over `durationMs`; releasing early cancels safely.
 */
function HoldToConfirmButton({
  children,
  onConfirm,
  durationMs = 1100,
  disabled = false,
  className = '',
  ringColor = '#BE4D5C',
  title = 'Hold to confirm',
}) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const completedRef = useRef(false);

  const radius = 8;
  const circumference = 2 * Math.PI * radius;

  const stop = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  };

  const start = () => {
    if (disabled) return;
    completedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);

      if (pct >= 1) {
        completedRef.current = true;
        stop();
        onConfirm?.();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => stop, []);

  return (
    <motion.button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={`${title}: ${typeof children === 'string' ? children : 'action'}`}
      onPointerDown={start}
      onPointerUp={() => !completedRef.current && stop()}
      onPointerLeave={() => !completedRef.current && stop()}
      onPointerCancel={() => !completedRef.current && stop()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          if (!completedRef.current) stop();
        }
      }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      className={`relative select-none touch-none inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${className}`}
    >
      <svg className="w-4.5 h-4.5 -rotate-90 shrink-0" viewBox="0 0 20 20" aria-hidden="true">
        <circle
          cx="10"
          cy="10"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.22}
          strokeWidth="2.2"
        />
        <circle
          cx="10"
          cy="10"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <span>{holding ? 'Keep holding...' : children}</span>
    </motion.button>
  );
}

export default HoldToConfirmButton;
