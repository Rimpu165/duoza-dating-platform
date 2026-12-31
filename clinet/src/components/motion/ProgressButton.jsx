import { AnimatePresence, motion } from 'framer-motion';

/**
 * 7. BUTTON TO PROGRESS
 * Morphs cleanly between idle -> loading -> success -> error states while preventing double-submits.
 */
function ProgressButton({
  children,
  status = 'idle', // 'idle' | 'loading' | 'success' | 'error'
  loadingLabel = 'Working...',
  successLabel = 'Done',
  errorLabel = 'Try Again',
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  ariaLabel,
}) {
  const isBusy = status === 'loading';
  const isDisabled = disabled || isBusy;

  const stateClass =
    status === 'success'
      ? 'bg-emerald-600 text-white border-emerald-600'
      : status === 'error'
      ? 'bg-[#BE4D5C] text-white border-[#BE4D5C]'
      : '';

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-busy={isBusy}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className} ${stateClass}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {status === 'loading' ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span>{loadingLabel}</span>
          </motion.span>
        ) : status === 'success' ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.6} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            <span>{successLabel}</span>
          </motion.span>
        ) : status === 'error' ? (
          <motion.span
            key="error"
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 3.5h.01" />
            </svg>
            <span>{errorLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center justify-center gap-2"
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export default ProgressButton;
