import { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useMotionCapabilities } from './useMotionCapabilities';

/**
 * 6. MAGNETIC BUTTON
 * Subtly attracts towards cursor on desktop; cleanly disabled on touch or reduced-motion.
 */
function MagneticButton({
  children,
  strength = 0.28,
  maxOffset = 8,
  className = '',
}) {
  const ref = useRef(null);
  const { reducedMotion, coarsePointer } = useMotionCapabilities();
  const enabled = !reducedMotion && !coarsePointer;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 22, mass: 0.45 });
  const springY = useSpring(y, { stiffness: 320, damping: 22, mass: 0.45 });

  const handleMouseMove = (e) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    x.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
    y.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={enabled ? { x: springX, y: springY } : undefined}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

export default MagneticButton;
