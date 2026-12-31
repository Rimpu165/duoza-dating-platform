import { AnimatePresence, motion } from 'framer-motion';

/**
 * 2. SKELETON HANDOFF
 * Smooth cross-fade from skeleton placeholder to actual loaded content without layout jumps.
 */
function SkeletonHandoff({
  loading = false,
  skeleton,
  children,
  className = '',
}) {
  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="skeleton"
            className="w-full"
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            className="w-full"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SkeletonHandoff;
