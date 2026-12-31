import { useId } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMotionCapabilities } from './useMotionCapabilities';

const MINI_HEARTS = [
  { x: -20, y: -38, delay: 0.02, scale: 0.65 },
  { x: 18, y: -42, delay: 0.06, scale: 0.72 },
  { x: -8, y: -52, delay: 0.1, scale: 0.55 },
  { x: 26, y: -26, delay: 0.08, scale: 0.52 },
  { x: -26, y: -24, delay: 0.05, scale: 0.5 },
];

/**
 * 10. LIQUID HEART
 * Fluid SVG clip-path Dusty Rose fill with spring scale, subtle circular ripple,
 * and delicate floating heart particles on click or when liked.
 */
function LiquidHeart({
  liked = false,
  pulseKey = 0,
  onClick,
  size = 24,
  className = '',
  disabled = false,
  ariaLabel,
  title,
  fillColor = '#D96B88',
  strokeColor = 'currentColor',
}) {
  const clipId = useId();
  const { reducedMotion } = useMotionCapabilities();
  const showBurst = !reducedMotion && (liked || pulseKey > 0);
  const activeFill = liked || pulseKey > 0;
  const heartPath =
    'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel || (liked ? 'Unlike profile' : 'Like profile')}
      aria-pressed={liked}
      title={title}
      whileHover={disabled || reducedMotion ? undefined : { scale: 1.07 }}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.86 }}
      animate={
        reducedMotion
          ? undefined
          : activeFill
          ? { scale: [1, 1.24, 0.96, 1] }
          : { scale: 1 }
      }
      key={pulseKey > 0 ? `lh-${pulseKey}` : 'lh-static'}
      transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
      className={`relative inline-flex items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="overflow-visible relative z-10"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={heartPath} />
          </clipPath>
        </defs>

        {/* Liquid fill clipped inside heart silhouette */}
        <g clipPath={`url(#${clipId})`}>
          <motion.rect
            x="0"
            width="24"
            height="26"
            fill={fillColor}
            initial={pulseKey > 0 ? { y: 25 } : false}
            animate={{ y: liked || pulseKey > 0 ? 0 : 25 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.ellipse
            cx="12"
            rx="14"
            ry="3"
            fill="#E891AA"
            initial={false}
            animate={{
              cy: liked || pulseKey > 0 ? -2 : 26,
              opacity: liked || pulseKey > 0 ? [0.9, 0] : 0,
            }}
            transition={{ duration: 0.52, ease: 'easeOut' }}
          />
        </g>

        {/* Crisp outline */}
        <path
          d={heartPath}
          stroke={liked || pulseKey > 0 ? fillColor : strokeColor}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {/* Expanding soft circular ripple */}
      <AnimatePresence>
        {showBurst && (
          <motion.span
            key={`ripple-${pulseKey || liked}`}
            initial={{ scale: 0.72, opacity: 0.55 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#D96B88]/70"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Subtle floating mini hearts */}
      <AnimatePresence>
        {!reducedMotion && pulseKey > 0 && (
          <span
            key={`particles-${pulseKey}`}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            {MINI_HEARTS.map((p, idx) => (
              <motion.svg
                key={idx}
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill={idx % 2 === 0 ? '#D96B88' : '#E3C3B0'}
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: p.x,
                  y: p.y,
                  scale: [0, p.scale * 1.15, p.scale * 0.7],
                  opacity: [0, 0.95, 0],
                }}
                transition={{ duration: 0.75, delay: p.delay, ease: 'easeOut' }}
                className="absolute"
              >
                <path d={heartPath} />
              </motion.svg>
            ))}
          </span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export default LiquidHeart;
