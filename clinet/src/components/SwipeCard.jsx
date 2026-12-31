import { useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import {
  BriefcaseIcon,
  CheckCircleIcon,
  HeartGlyph,
  MapPinIcon,
  StarIcon,
} from './signup/AuthIcons';
import { resolveRealisticPhoto } from '../utils/profilePhotos';
import { isProfileRecentlyActive } from '../utils/connectionHelpers';
import {
  computeMatchReasons,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../utils/discoverHelpers';
import { useMotionCapabilities } from './motion/useMotionCapabilities';

function BookmarkIcon({ filled = false, className = 'w-4 h-4' }) {
  return filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.089l-7.165 3.583A.75.75 0 013.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" />
    </svg>
  ) : (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
    </svg>
  );
}

const cardVariants = {
  initial: ({ reducedMotion }) =>
    reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 },
  animate: ({ isTop }) => ({
    opacity: isTop ? 1 : 0.78,
    scale: isTop ? 1 : 0.95,
    y: isTop ? 0 : 12,
    x: 0,
    rotate: 0,
    transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
  }),
  exit: (custom) => {
    const dir = typeof custom === 'string' ? custom : custom?.direction || 'left';
    const reduced = typeof custom === 'object' ? custom?.reducedMotion : false;
    if (reduced) {
      return { opacity: 0, transition: { duration: 0.16 } };
    }
    if (dir === 'right') {
      return {
        x: 380,
        y: -24,
        rotate: 16,
        opacity: 0,
        transition: { duration: 0.42, ease: [0.32, 0.72, 0, 1] },
      };
    }
    if (dir === 'super') {
      return {
        y: -400,
        scale: 0.96,
        opacity: 0,
        transition: { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
      };
    }
    return {
      x: -380,
      y: -14,
      rotate: -15,
      opacity: 0,
      transition: { duration: 0.4, ease: [0.32, 0.72, 0, 1] },
    };
  },
};

function SwipeCard({
  user,
  onSwipe,
  isTop = true,
  exitDirection = 'left',
  pendingAction = null, // 'right' | 'left' | 'super' | null
  myInterests = [],
  myCity = '',
  myAge = null,
  isFavourite = false,
  onToggleFavourite,
  onOpenDetails,
  disabled = false,
}) {
  const { reducedMotion, coarsePointer } = useMotionCapabilities();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-12, 12]);
  const likeOpacity = useTransform(x, [35, 115], [0, 1]);
  const nopeOpacity = useTransform(x, [-115, -35], [1, 0]);

  const fallbackPhoto = resolveRealisticPhoto({ ...user, avatarUrl: '' });
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const photoSrc = !imgFailed ? resolveRealisticPhoto(user) : fallbackPhoto;

  const visibleAge = getVisibleAge(user);
  const visibleCity = getVisibleCity(user);
  const onlineNow = isProfileRecentlyActive(user);

  const cleanInterests = filterDatingInterests(user.interests);
  const { sharedInterests } = computeMatchReasons(user, { myInterests, myCity, myAge });
  const sharedSet = new Set(sharedInterests.map((i) => i.toLowerCase()));
  const orderedInterests = [
    ...sharedInterests,
    ...cleanInterests.filter((i) => !sharedSet.has(i.toLowerCase())),
  ].slice(0, 4);

  const showProfession =
    user.profession && !/^(mern|full[- ]?stack|node|react)\b/i.test(user.profession.trim());

  const handleDragEnd = (_, info) => {
    if (!isTop || disabled) return;
    if (info.offset.x > 105 || info.velocity.x > 480) onSwipe(user._id, 'right');
    else if (info.offset.x < -105 || info.velocity.x < -480) onSwipe(user._id, 'left');
  };

  return (
    <motion.div
      variants={cardVariants}
      custom={{ direction: exitDirection, isTop, reducedMotion }}
      initial="initial"
      animate="animate"
      exit="exit"
      drag={isTop && !disabled ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      style={isTop ? { x, rotate } : undefined}
      onDragEnd={handleDragEnd}
      whileDrag={coarsePointer ? undefined : { scale: 1.015 }}
      className={`absolute inset-0 bg-[#F3E8EF] rounded-[32px] overflow-hidden select-none border-[3px] ${
        pendingAction === 'super'
          ? 'z-30 border-[#E3C3B0] shadow-[0_28px_70px_-18px_rgba(200,154,103,0.48)]'
          : isTop
          ? 'z-20 border-white shadow-[0_28px_65px_-22px_rgba(86,52,79,0.34)] cursor-grab active:cursor-grabbing'
          : 'z-10 border-[#E9DCE5] pointer-events-none'
      }`}
    >
      {/* Graceful Loading Shimmer */}
      {!imgLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#F3E8EF] via-[#FFF9F6] to-[#E9DCE5] animate-pulse" />
      )}

      {/* Portrait Reveal */}
      <motion.img
        src={photoSrc}
        alt={`${user.name}${visibleAge ? `, ${visibleAge}` : ''}`}
        onLoad={() => setImgLoaded(true)}
        onError={() => {
          setImgFailed(true);
          setImgLoaded(true);
        }}
        initial={reducedMotion ? undefined : { scale: 1.05, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="w-full h-full object-cover object-[center_22%] pointer-events-none"
      />

      {/* Subtle Top Vignette */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#29202B]/42 via-[#29202B]/10 to-transparent" />

      {/* Top Overlay Pills */}
      <div className="absolute top-4 inset-x-4 flex items-start justify-between gap-2 z-10">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-none">
          {user.isVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#56344F] text-[11px] font-bold shadow-xs">
              <CheckCircleIcon className="w-3.5 h-3.5 text-[#D96B88]" />
              Verified
            </span>
          )}
          {onlineNow && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#29202B]/65 backdrop-blur-xs border border-white/15 text-white text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Recently active
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {sharedInterests.length > 0 ? (
            <span className="pointer-events-none px-3 py-1 rounded-full bg-white/95 text-[#29202B] text-[11px] font-bold shadow-xs border border-[#E9DCE5]">
              <span className="text-[#D96B88]">{sharedInterests.length}</span> in common
            </span>
          ) : typeof user.compatibilityScore === 'number' ? (
            <span className="pointer-events-none px-3 py-1 rounded-full bg-white/95 text-[#29202B] text-[11px] font-bold shadow-xs border border-[#E9DCE5]">
              <span className="text-[#D96B88]">{user.compatibilityScore}%</span> match
            </span>
          ) : null}

          {isTop && onToggleFavourite && (
            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.82 }}
              animate={
                isFavourite && !reducedMotion
                  ? { scale: [1, 1.18, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.25 }}
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavourite(user);
              }}
              aria-label={isFavourite ? 'Remove saved profile' : 'Save profile'}
              title={isFavourite ? 'Saved' : 'Save profile'}
              className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                isFavourite
                  ? 'bg-[#D96B88] text-white'
                  : 'bg-white/95 text-[#56344F] hover:text-[#D96B88]'
              }`}
            >
              <BookmarkIcon filled={isFavourite} className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Drag Stamps */}
      {isTop && !pendingAction && (
        <>
          <motion.span
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute top-20 left-6 px-4 py-1.5 border-[3px] border-[#D96B88] text-[#D96B88] font-extrabold text-xl tracking-wider rounded-2xl -rotate-12 bg-white/95 shadow-lg z-20"
          >
            LIKE
          </motion.span>
          <motion.span
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute top-20 right-6 px-4 py-1.5 border-[3px] border-[#56344F] text-[#56344F] font-extrabold text-xl tracking-wider rounded-2xl rotate-12 bg-white/95 shadow-lg z-20"
          >
            PASS
          </motion.span>
        </>
      )}

      {/* Button-Triggered Temporary Action Stamp */}
      {isTop && pendingAction && (
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 bg-[#29202B]/12"
        >
          {pendingAction === 'right' && (
            <span className="inline-flex items-center gap-2 px-6 py-2.5 border-[3px] border-[#D96B88] text-[#D96B88] font-extrabold text-2xl tracking-[0.14em] rounded-2xl -rotate-12 bg-white/95 shadow-xl">
              <HeartGlyph className="w-6 h-6" />
              LIKE
            </span>
          )}
          {pendingAction === 'left' && (
            <span className="px-6 py-2.5 border-[3px] border-[#56344F] text-[#56344F] font-extrabold text-2xl tracking-[0.14em] rounded-2xl rotate-12 bg-white/95 shadow-xl">
              PASS
            </span>
          )}
          {pendingAction === 'super' && (
            <span className="inline-flex items-center gap-2 px-6 py-2.5 border-[3px] border-[#C89A67] text-[#56344F] font-extrabold text-xl tracking-[0.12em] rounded-2xl bg-[#FFF9F6]/96 shadow-[0_14px_38px_-10px_rgba(200,154,103,0.65)]">
              <StarIcon className="w-5.5 h-5.5 text-[#C89A67]" />
              SUPER LIKE
            </span>
          )}
        </motion.div>
      )}

      {/* Staggered Bottom Profile Reveal */}
      <motion.div
        initial={reducedMotion ? undefined : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-0 inset-x-0 px-5 sm:px-6 pb-5 pt-32 bg-gradient-to-t from-[#29202B]/94 via-[#29202B]/65 to-transparent text-white"
      >
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-3xl sm:text-[34px] text-white leading-none tracking-tight flex items-baseline gap-2">
              <span className="truncate">{user.name}</span>
              {visibleAge && (
                <span className="font-sans font-medium text-2xl text-white/88">
                  {visibleAge}
                </span>
              )}
            </h2>

            {(visibleCity || showProfession) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#FFF9F6]/92 font-medium">
                {visibleCity && (
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="w-3.5 h-3.5 text-[#E3C3B0]" />
                    {visibleCity}
                  </span>
                )}
                {showProfession && (
                  <span className="inline-flex items-center gap-1">
                    <BriefcaseIcon className="w-3.5 h-3.5 text-[#F3E8EF]/85" />
                    {user.profession}
                  </span>
                )}
              </div>
            )}
          </div>

          {isTop && onOpenDetails && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(user);
              }}
              aria-label={`View full profile for ${user.name}`}
              title="View full profile"
              className="shrink-0 w-9.5 h-9.5 rounded-full bg-white/18 hover:bg-white/30 backdrop-blur-xs border border-white/35 text-white flex items-center justify-center transition cursor-pointer"
            >
              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
              </svg>
            </button>
          )}
        </div>

        <p className="text-[13px] text-white/90 mt-2.5 line-clamp-2 leading-relaxed">
          {getSafeBioSnippet(user)}
        </p>

        {(orderedInterests.length > 0 || user.isPremium) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            {orderedInterests.map((tag) => {
              const isShared = sharedSet.has(tag.toLowerCase());
              return (
                <span
                  key={tag}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full border ${
                    isShared
                      ? 'bg-[#D96B88] border-[#D96B88] text-white'
                      : 'bg-white/16 border-white/25 text-white/95'
                  }`}
                >
                  {isShared && <HeartGlyph className="w-2.5 h-2.5 text-[#FFF9F6]" />}
                  {tag}
                </span>
              );
            })}
            {user.isPremium && (
              <span className="px-2.5 py-1 text-[10.5px] font-bold rounded-full bg-[#E3C3B0] text-[#29202B] capitalize">
                {user.plan || 'Plus'}
              </span>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

export default SwipeCard;
