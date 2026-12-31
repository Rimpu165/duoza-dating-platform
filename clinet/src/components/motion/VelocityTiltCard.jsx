import { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useMotionCapabilities } from './useMotionCapabilities';

/**
 * 8. VELOCITY TILT
 * Subtle cursor-velocity-responsive 3D card tilt.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
function VelocityTiltCard({
  children,
  className = '',
  maxTilt = 6,
}) {
  const ref = useRef(null);
  const lastRef = useRef({ x: 0, y: 0, t: 0 });
  const { reducedMotion, coarsePointer } = useMotionCapabilities();
  const enabled = !reducedMotion && !coarsePointer;

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const smoothRX = useSpring(rotateX, { stiffness: 260, damping: 24, mass: 0.5 });
  const smoothRY = useSpring(rotateY, { stiffness: 260, damping: 24, mass: 0.5 });

  const handleMouseMove = (e) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    const now = performance.now();
    const dt = Math.max(16, now - (lastRef.current.t || now));
    const vx = Math.max(-1.5, Math.min(1.5, (e.clientX - lastRef.current.x) / dt));
    lastRef.current = { x: e.clientX, y: e.clientY, t: now };

    const targetY = Math.max(-maxTilt, Math.min(maxTilt, nx * maxTilt + vx * 1.4));
    const targetX = Math.max(-maxTilt, Math.min(maxTilt, -ny * maxTilt));

    rotateX.set(targetX);
    rotateY.set(targetY);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: smoothRX,
        rotateY: smoothRY,
        transformPerspective: 900,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default VelocityTiltCard;
