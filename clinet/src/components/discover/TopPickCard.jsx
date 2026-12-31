import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircleIcon,
  MapPinIcon,
  StarIcon,
} from '../signup/AuthIcons';
import LiquidHeart from '../motion/LiquidHeart';
import VelocityTiltCard from '../motion/VelocityTiltCard';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import { isProfileRecentlyActive } from '../../utils/connectionHelpers';
import {
  computeMatchReasons,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../../utils/discoverHelpers';

function TopPickCard({
  profile,
  myInterests = [],
  myCity = '',
  myAge = null,
  viewProfileTo = '',
  liked = false,
  likePulseKey = 0,
  saved = false,
  onToggleSave,
  onPass,
  onLike,
  onSuperLike,
  onViewProfile,
  disabled = false,
}) {
  const fallback = resolveRealisticPhoto({ ...profile, avatarUrl: '' });
  const [failedId, setFailedId] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const imgFailed = Boolean(profile?._id && failedId === String(profile._id));
  const imgLoaded = Boolean(profile?._id && loadedId === String(profile._id));
  const photoSrc = !imgFailed ? resolveRealisticPhoto(profile) : fallback;

  const visibleAge = getVisibleAge(profile);
  const visibleCity = getVisibleCity(profile);
  const onlineNow = isProfileRecentlyActive(profile);

  const cleanInterests = filterDatingInterests(profile.interests);
  const { sharedInterests } = computeMatchReasons(profile, { myInterests, myCity, myAge });
  const sharedSet = new Set(sharedInterests.map((i) => i.toLowerCase()));
  const displayTags = [
    ...sharedInterests,
    ...cleanInterests.filter((i) => !sharedSet.has(i.toLowerCase())),
  ].slice(0, 3);

  const showProfession =
    profile.profession && !/^(mern|full[- ]?stack|node|react)\b/i.test(profile.profession.trim());

  const photoContent = (
    <>
      {!imgLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#F3E8EF] via-[#FFF9F6] to-[#E9DCE5] animate-pulse" />
      )}
      <img
        key={`${profile._id}-${photoSrc}`}
        src={photoSrc}
        alt={profile.name}
        loading="lazy"
        onLoad={() => setLoadedId(String(profile._id))}
        onError={() => {
          setFailedId(String(profile._id));
          setLoadedId(String(profile._id));
        }}
        className="w-full h-full object-cover object-[center_22%] group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#29202B]/86 via-[#29202B]/14 to-transparent" />

      {/* Top Badges */}
      <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {profile.isVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#56344F] text-[10.5px] font-bold shadow-xs">
              <CheckCircleIcon className="w-3 h-3 text-[#D96B88]" />
              Verified
            </span>
          )}
          {onlineNow && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#29202B]/65 text-white text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {sharedInterests.length > 0 ? (
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#29202B] text-[10.5px] font-bold shadow-xs">
              <span className="text-[#D96B88]">{sharedInterests.length}</span> shared
            </span>
          ) : typeof profile.compatibilityScore === 'number' ? (
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#29202B] text-[10.5px] font-bold shadow-xs">
              <span className="text-[#D96B88]">{profile.compatibilityScore}%</span> match
            </span>
          ) : null}
        </div>
      </div>

      {/* Bottom Overlay */}
      <div className="absolute bottom-3.5 left-4 right-4 text-white">
        <h3 className="font-display text-2xl leading-snug truncate">
          {profile.name}
          {visibleAge ? `, ${visibleAge}` : ''}
        </h3>
        {(visibleCity || showProfession) && (
          <p className="text-[11.5px] text-white/90 flex items-center gap-1 truncate mt-0.5">
            <MapPinIcon className="w-3 h-3 text-[#E3C3B0] shrink-0" />
            <span className="truncate">
              {[visibleCity, showProfession ? profile.profession : ''].filter(Boolean).join(' • ')}
            </span>
          </p>
        )}
      </div>
    </>
  );

  return (
    <VelocityTiltCard maxTilt={4} className="h-full">
      <article className="group bg-white rounded-[26px] border border-[#E9DCE5] overflow-hidden shadow-[0_12px_32px_-20px_rgba(86,52,79,0.18)] hover:shadow-[0_24px_48px_-20px_rgba(217,107,136,0.25)] transition-all duration-300 flex flex-col h-full">
        {/* Portrait Header */}
        <div className="relative aspect-[4/4.4] overflow-hidden bg-[#F3E8EF]">
          {viewProfileTo ? (
            <Link
              to={viewProfileTo}
              aria-label={`View ${profile.name}'s profile`}
              className="block w-full h-full"
            >
              {photoContent}
            </Link>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => onViewProfile?.(profile)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onViewProfile?.(profile);
                }
              }}
              className="w-full h-full cursor-pointer"
            >
              {photoContent}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col flex-1 justify-between gap-3.5">
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs text-[#746A75] line-clamp-2 leading-relaxed min-h-[2.4rem]">
                {getSafeBioSnippet(profile)}
              </p>
              {onToggleSave && (
                <button
                  type="button"
                  onClick={() => onToggleSave(profile)}
                  aria-label={saved ? `Unsave ${profile.name}` : `Save ${profile.name}`}
                  title={saved ? 'Saved' : 'Save'}
                  className={`shrink-0 w-7.5 h-7.5 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                    saved
                      ? 'bg-[#D96B88] border-[#D96B88] text-white'
                      : 'bg-[#FFF9F6] border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/50 hover:text-[#D96B88]'
                  }`}
                >
                  {saved ? (
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.089l-7.165 3.583A.75.75 0 013.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                    </svg>
                  )}
                </button>
              )}
            </div>

            {displayTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {displayTags.map((tag) => {
                  const isShared = sharedSet.has(tag.toLowerCase());
                  return (
                    <span
                      key={tag}
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                        isShared
                          ? 'bg-[#FFF9F6] text-[#D96B88] border-[#D96B88]/30'
                          : 'bg-[#F3E8EF]/75 text-[#56344F] border-[#E9DCE5]'
                      }`}
                    >
                      {isShared ? `♥ ${tag}` : tag}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#E9DCE5] flex items-center gap-2">
            {viewProfileTo ? (
              <Link
                to={viewProfileTo}
                className="px-3 py-2 rounded-xl border border-[#E9DCE5] text-[#56344F] hover:border-[#56344F]/40 hover:bg-[#FFF9F6] text-[11.5px] font-semibold transition"
              >
                View Profile
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onViewProfile?.(profile)}
                className="px-3 py-2 rounded-xl border border-[#E9DCE5] text-[#56344F] hover:border-[#56344F]/40 hover:bg-[#FFF9F6] text-[11.5px] font-semibold transition cursor-pointer"
              >
                View Profile
              </button>
            )}

            {onPass && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPass(profile)}
                aria-label={`Pass on ${profile.name}`}
                title="Pass"
                className="w-8.5 h-8.5 rounded-xl border border-[#E9DCE5] bg-white text-[#56344F] hover:bg-[#F3E8EF] flex items-center justify-center transition cursor-pointer disabled:opacity-45 shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.3} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}

            <button
              type="button"
              disabled={disabled || liked}
              onClick={() => onSuperLike?.(profile)}
              aria-label={`Super Like ${profile.name}`}
              title="Super Like"
              className="flex-1 py-2 px-2.5 rounded-xl bg-[#F3E8EF] text-[#56344F] hover:bg-[#56344F] hover:text-white text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-45"
            >
              <StarIcon className="w-3.5 h-3.5" />
              <span className="truncate">Super</span>
            </button>

            <LiquidHeart
              liked={liked}
              pulseKey={likePulseKey}
              size={18}
              disabled={disabled || liked}
              onClick={() => onLike?.(profile)}
              ariaLabel={liked ? `Liked ${profile.name}` : `Like ${profile.name}`}
              title={liked ? 'Liked' : `Like ${profile.name}`}
              fillColor="#D96B88"
              strokeColor="#D96B88"
              className={`w-10 h-9 rounded-xl border shrink-0 transition-colors ${
                liked
                  ? 'bg-[#F3E8EF] border-[#D96B88]/40'
                  : 'bg-[#FFF9F6] border-[#E9DCE5] hover:border-[#D96B88]/50'
              }`}
            />
          </div>
        </div>
      </article>
    </VelocityTiltCard>
  );
}

export default TopPickCard;
