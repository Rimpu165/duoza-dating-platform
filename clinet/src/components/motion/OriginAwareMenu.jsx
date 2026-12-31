import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * 5. ORIGIN AWARE MENU
 * Measures trigger position against viewport and flips vertical direction naturally.
 */
function OriginAwareMenu({
  open,
  onClose,
  trigger,
  children,
  align = 'right', // 'right' | 'left'
  menuClassName = 'w-44',
}) {
  const containerRef = useRef(null);
  const [openUpward, setOpenUpward] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 220 && rect.top > 200);
    }

    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    const onEscape = (e) => {
      if (e.key === 'Escape') onClose?.();
    };

    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEscape);
    };
  }, [open, onClose]);

  const originY = openUpward ? 'bottom' : 'top';
  const originX = align === 'right' ? 'right' : 'left';

  return (
    <div ref={containerRef} className="relative inline-flex">
      {trigger}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: openUpward ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: openUpward ? 4 : -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: `${originY} ${originX}` }}
            className={`absolute z-50 ${align === 'right' ? 'right-0' : 'left-0'} ${
              openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
            } ${menuClassName}`}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default OriginAwareMenu;
