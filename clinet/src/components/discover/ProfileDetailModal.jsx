import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BriefcaseIcon,
  CheckCircleIcon,
  HeartGlyph,
  MapPinIcon,
  SparklesIcon,
  StarIcon,
} from '../signup/AuthIcons';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import { isProfileRecentlyActive } from '../../utils/connectionHelpers';
import {
  computeMatchReasons,
  deriveLifestyleBadges,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../../utils/discoverHelpers';
import OriginAwareMenu from '../motion/OriginAwareMenu';
import HoldToConfirmButton from '../motion/HoldToConfirmButton';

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

function ProfileDetailModal({
  profile,
  myInterests = [],
  myCity = '',
  myAge = null,
  isFavourite = false,
  onToggleFavourite,
  onClose,
  onAction,
  onReport,
  onBlock,
  onHide,
  busy = false,
}) {
  const [failedProfileId, setFailedProfileId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const imgFailed = Boolean(profile?._id && failedProfileId === profile._id);

  useEffect(() => {
    if (!profile) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profile, onClose, menuOpen]);

  const photoSrc = profile
    ? !imgFailed
      ? resolveRealisticPhoto(profile)
      : resolveRealisticPhoto({ ...profile, avatarUrl: '' })
    : '';

  const visibleAge = getVisibleAge(profile);
  const visibleCity = getVisibleCity(profile);
  const onlineNow = isProfileRecentlyActive(profile);
  const cleanInterests = filterDatingInterests(profile?.interests);
  const { sharedInterests, reasons } = computeMatchReasons(profile, {
    myInterests,
    myCity,
    myAge,
  });
  const sharedSet = new Set(sharedInterests.map((s) => s.toLowerCase()));
  const lifestyleBadges = deriveLifestyleBadges(profile);

  return (
    <AnimatePresence>
      {profile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${profile.name}'s profile`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#29202B]/58 backdrop-blur-[2px]"
            onClick={() => {
              setMenuOpen(false);
              onClose();
            }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] bg-white rounded-[30px] overflow-hidden shadow-2xl border border-[#E9DCE5] flex flex-col"
          >
            {/* Photo Gallery Header (uses real uploaded avatarUrl with graceful fallback) */}
            <div className="relative h-80 sm:h-[340px] shrink-0 bg-[#F3E8EF] overflow-hidden">
              <motion.img
                key={profile._id}
                src={photoSrc}
                alt={profile.name}
                onError={() => setFailedProfileId(profile._id)}
                initial={{ scale: 1.04 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full object-cover object-[center_22%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#29202B]/88 via-[#29202B]/18 to-transparent" />

              {/* Top Left Badges */}
              <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                {profile.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#56344F] text-[11px] font-bold shadow-xs">
                    <CheckCircleIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                    Verified
                  </span>
                )}
                {onlineNow && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#29202B]/65 text-white text-[11px] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Recently active
                  </span>
                )}
              </div>

              {/* Top Right Actions: Save, Safety Menu, Close */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                {onToggleFavourite && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    onClick={() => onToggleFavourite(profile)}
                    aria-label={isFavourite ? 'Remove saved profile' : 'Save profile'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center shadow-md cursor-pointer transition ${
                      isFavourite
                        ? 'bg-[#D96B88] text-white'
                        : 'bg-white/95 text-[#56344F] hover:text-[#D96B88]'
                    }`}
                  >
                    <BookmarkIcon filled={isFavourite} className="w-4 h-4" />
                  </motion.button>
                )}

                {(onReport || onBlock || onHide) && (
                  <OriginAwareMenu
                    open={menuOpen}
                    onClose={() => setMenuOpen(false)}
                    align="right"
                    menuClassName="w-44"
                    trigger={
                      <button
                        type="button"
                        aria-label="Safety and privacy options"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="w-9 h-9 rounded-full bg-white/95 text-[#56344F] hover:text-[#29202B] flex items-center justify-center shadow-md cursor-pointer"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 6a1.75 1.75 0 110-3.5A1.75 1.75 0 0112 6zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5z" />
                        </svg>
                      </button>
                    }
                  >
                    <div className="bg-white rounded-2xl border border-[#E9DCE5] shadow-[0_18px_40px_-14px_rgba(41,32,43,0.28)] p-1.5 space-y-0.5">
                      {onHide && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onHide(profile);
                            onClose();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                        >
                          Hide from deck
                        </button>
                      )}
                      {onReport && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onReport(profile);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                        >
                          Report profile
                        </button>
                      )}
                      {onBlock && (
                        <HoldToConfirmButton
                          durationMs={900}
                          ringColor="#BE485E"
                          title="Hold to block user"
                          onConfirm={() => {
                            setMenuOpen(false);
                            onBlock(profile);
                            onClose();
                          }}
                          className="w-full justify-start px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Block user
                        </HoldToConfirmButton>
                      )}
                    </div>
                  </OriginAwareMenu>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onClose();
                  }}
                  aria-label="Close profile preview"
                  className="w-9 h-9 rounded-full bg-white/95 text-[#29202B] hover:text-[#D96B88] flex items-center justify-center shadow-md cursor-pointer"
                >
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Bottom Name Overlay */}
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <h2 className="font-display text-3xl leading-tight">
                  {profile.name}
                  {visibleAge ? `, ${visibleAge}` : ''}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/92 mt-1">
                  {profile.profession && !/^(mern|full[- ]?stack|node|react)\b/i.test(profile.profession.trim()) && (
                    <span className="inline-flex items-center gap-1">
                      <BriefcaseIcon className="w-3.5 h-3.5 text-[#E9DCE5]" />
                      {profile.profession}
                    </span>
                  )}
                  {visibleCity && (
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="w-3.5 h-3.5 text-[#E3C3B0]" />
                      {visibleCity}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* About / Story */}
              <div>
                <h3 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F]">
                  About {profile.name?.split(' ')[0]}
                </h3>
                <p className="text-sm text-[#29202B]/88 mt-1.5 leading-relaxed">
                  {getSafeBioSnippet(profile)}
                </p>
              </div>

              {/* Why You Might Click (Real Shared Data) */}
              {reasons.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-[#E9DCE5]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <SparklesIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                    <h3 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F]">
                      What You Have in Common
                    </h3>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#29202B]/85">
                    {reasons.map((reason) => (
                      <li key={reason} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Dating Interests (No Tech Stack Tags) */}
              {cleanInterests.length > 0 && (
                <div>
                  <h3 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                    Interests &amp; Passions
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {cleanInterests.map((tag) => {
                      const isShared = sharedSet.has(tag.toLowerCase());
                      return (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${
                            isShared
                              ? 'bg-[#D96B88] text-white border-[#D96B88]'
                              : 'bg-[#F3E8EF]/75 text-[#56344F] border-[#E9DCE5]'
                          }`}
                        >
                          {isShared && <HeartGlyph className="w-3 h-3 text-white" />}
                          {tag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Lifestyle Snapshot (Real Backend Fields Only) */}
              {lifestyleBadges.length > 0 && (
                <div>
                  <h3 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                    Lifestyle Snapshot
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {lifestyleBadges.map((item) => (
                      <span
                        key={item.key}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                          item.key === 'plan'
                            ? 'bg-[#56344F] text-[#E3C3B0] border-[#56344F] capitalize'
                            : 'bg-[#FFF9F6] text-[#56344F] border-[#E9DCE5]'
                        }`}
                      >
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Action Dock */}
            <div className="p-4 border-t border-[#E9DCE5] bg-[#FFF9F6] flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onAction(profile, 'left');
                  onClose();
                }}
                aria-label="Pass"
                className="w-12 h-12 rounded-full bg-white border border-[#E9DCE5] text-[#29202B] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center shadow-xs transition cursor-pointer disabled:opacity-40"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onAction(profile, 'super');
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#F3E8EF] text-[#56344F] hover:bg-[#56344F] hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40"
              >
                <StarIcon className="w-4 h-4" />
                Super Like
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onAction(profile, 'right');
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-40"
              >
                <HeartGlyph className="w-4 h-4" />
                <span>Like</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default ProfileDetailModal;
