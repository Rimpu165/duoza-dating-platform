import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { HeartGlyph, SparklesIcon } from './signup/AuthIcons';
import { resolveRealisticPhoto } from '../utils/profilePhotos';
import { useMotionCapabilities } from './motion/useMotionCapabilities';

const PETALS = [
  { x: -102, y: -64, delay: 0.04, size: 'w-2.5 h-2.5', color: 'bg-[#D96B88]', shape: 'rounded-full' },
  { x: 105, y: -58, delay: 0.08, size: 'w-2.5 h-2.5', color: 'bg-[#E3C3B0]', shape: 'rounded-xs rotate-45' },
  { x: -116, y: 6, delay: 0.12, size: 'w-2 h-2', color: 'bg-[#F3E8EF]', shape: 'rounded-full' },
  { x: 116, y: 10, delay: 0.1, size: 'w-2.5 h-2.5', color: 'bg-[#D96B88]/80', shape: 'rounded-xs rotate-12' },
  { x: -66, y: -92, delay: 0.15, size: 'w-2 h-2', color: 'bg-[#E3C3B0]', shape: 'rounded-full' },
  { x: 68, y: -88, delay: 0.14, size: 'w-2 h-2', color: 'bg-[#D96B88]', shape: 'rounded-full' },
  { x: -30, y: -104, delay: 0.18, size: 'w-2 h-2', color: 'bg-[#56344F]/70', shape: 'rounded-xs rotate-45' },
  { x: 34, y: -102, delay: 0.16, size: 'w-2 h-2', color: 'bg-[#E3C3B0]', shape: 'rounded-xs rotate-12' },
];

function MatchModal({ matchedUser, currentUser, matchId, onClose }) {
  const reduxUser = useSelector((state) => state.auth.user);
  const { reducedMotion } = useMotionCapabilities();
  const me = currentUser || reduxUser;
  const chatTarget = matchId ? `/chat/${matchId}` : '/matches';

  return (
    <AnimatePresence>
      {matchedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="It is a match"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#29202B]/65 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 10 }}
            transition={{ type: 'spring', damping: 22, stiffness: 280 }}
            className="relative z-10 bg-white rounded-[32px] max-w-sm w-full p-8 text-center shadow-[0_30px_70px_-18px_rgba(86,52,79,0.45)] border border-[#E9DCE5] overflow-hidden"
          >
            {/* Soft Blush glow */}
            <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-[#F3E8EF] blur-3xl" />

            <div className="relative">
              {/* Dual Profile Photos with Spring Celebration & Petals */}
              <div className="relative flex items-center justify-center py-2">
                {!reducedMotion &&
                  PETALS.map((p, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                      animate={{
                        x: p.x,
                        y: p.y,
                        scale: [0, 1.2, 0.85],
                        opacity: [0, 1, 0],
                      }}
                      transition={{ duration: 0.95, delay: p.delay, ease: 'easeOut' }}
                      className={`pointer-events-none absolute ${p.size} ${p.shape} ${p.color}`}
                      aria-hidden="true"
                    />
                  ))}

                <motion.div
                  initial={reducedMotion ? undefined : { x: -24, rotate: -10, opacity: 0 }}
                  animate={{ x: 0, rotate: -4, opacity: 1 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 240, delay: 0.05 }}
                  className="relative -mr-4 z-10"
                >
                  <img
                    src={resolveRealisticPhoto(me || { name: 'You' })}
                    alt={me?.name || 'You'}
                    className="w-22 h-22 rounded-full object-cover object-top border-4 border-white shadow-lg"
                  />
                </motion.div>

                <motion.span
                  initial={reducedMotion ? undefined : { scale: 0 }}
                  animate={{ scale: [0, 1.25, 1] }}
                  transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-20 w-10.5 h-10.5 -mx-2 rounded-full bg-[#D96B88] text-white flex items-center justify-center border-2 border-white shadow-md"
                >
                  <HeartGlyph className="w-4.5 h-4.5" />
                </motion.span>

                <motion.div
                  initial={reducedMotion ? undefined : { x: 24, rotate: 10, opacity: 0 }}
                  animate={{ x: 0, rotate: 4, opacity: 1 }}
                  transition={{ type: 'spring', damping: 20, stiffness: 240, delay: 0.05 }}
                  className="relative -ml-4 z-10"
                >
                  <img
                    src={resolveRealisticPhoto(matchedUser)}
                    alt={matchedUser.name}
                    className="w-22 h-22 rounded-full object-cover object-top border-4 border-white shadow-lg"
                  />
                </motion.div>
              </div>

              <span className="inline-flex items-center gap-1 mt-5 px-3 py-1 rounded-full bg-[#F3E8EF] text-[#56344F] text-[10.5px] font-bold uppercase tracking-[0.14em]">
                <SparklesIcon className="w-3 h-3 text-[#D96B88]" />
                Mutual Spark
              </span>

              <h2 className="font-display text-3xl text-[#29202B] mt-2">
                It&apos;s a Match!
              </h2>
              <p className="text-sm text-[#706472] mt-1.5 leading-relaxed">
                You both liked each other.
              </p>

              <div className="mt-7 flex flex-col gap-2.5">
                <Link
                  to={chatTarget}
                  state={{ partner: matchedUser }}
                  onClick={onClose}
                  className="w-full py-3.5 bg-[#D96B88] hover:bg-[#C55774] text-white rounded-2xl font-semibold transition text-sm shadow-[0_12px_26px_-10px_rgba(217,107,136,0.55)]"
                >
                  Start a Conversation
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 bg-[#F3E8EF] text-[#56344F] rounded-2xl font-semibold hover:bg-[#E9DCE5] transition text-sm cursor-pointer"
                >
                  Keep Discovering
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default MatchModal;
