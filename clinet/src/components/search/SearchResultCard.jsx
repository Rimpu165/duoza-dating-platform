import { useState } from 'react';
import {
  CheckCircleIcon,
  MapPinIcon,
} from '../signup/AuthIcons';
import LiquidHeart from '../motion/LiquidHeart';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import { isProfileRecentlyActive } from '../../utils/connectionHelpers';
import {
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../../utils/discoverHelpers';

function SearchResultCard({
  profile,
  liked = false,
  likePulseKey = 0,
  busy = false,
  onViewProfile,
  onLike,
}) {
  const [failedId, setFailedId] = useState(null);
  const imgFailed = Boolean(profile?._id && failedId === String(profile._id));
  const fallback = resolveRealisticPhoto({ ...profile, avatarUrl: '' });
  const photoSrc = !imgFailed ? resolveRealisticPhoto(profile) : fallback;

  const visibleAge = getVisibleAge(profile);
  const visibleCity = getVisibleCity(profile);
  const onlineNow = isProfileRecentlyActive(profile);
  const interestTags = filterDatingInterests(profile?.interests).slice(0, 3);
  const showProfession =
    profile?.profession &&
    !/^(mern|full[- ]?stack|node|react)\b/i.test(profile.profession.trim());

  return (
    <article className="group bg-white rounded-[22px] border border-[#E9DCE5] p-3.5 shadow-[0_8px_22px_-16px_rgba(86,52,79,0.18)] hover:border-[#D96B88]/45 hover:shadow-[0_14px_30px_-16px_rgba(217,107,136,0.22)] transition-all duration-200 flex items-stretch gap-3.5">
      {/* Bound Portrait Thumbnail */}
      <button
        type="button"
        onClick={() => onViewProfile(profile)}
        className="relative w-[104px] sm:w-[116px] h-[132px] sm:h-[144px] rounded-2xl overflow-hidden bg-[#F3E8EF] shrink-0 cursor-pointer"
        aria-label={`View ${profile.name}'s profile`}
      >
        <img
          key={`${profile._id}-${photoSrc}`}
          src={photoSrc}
          alt={profile.name}
          loading="lazy"
          onError={() => setFailedId(String(profile._id))}
          className="w-full h-full object-cover object-[center_22%] group-hover:scale-105 transition-transform duration-300"
        />
        {onlineNow && (
          <span
            className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white shadow-xs"
            title="Recently active"
            aria-label="Recently active"
          />
        )}
        {typeof profile.compatibilityScore === 'number' && (
          <span className="absolute bottom-2 left-2 right-2 text-center py-0.5 rounded-lg bg-[#29202B]/78 text-white text-[10px] font-bold">
            {profile.compatibilityScore}% match
          </span>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-display text-lg text-[#29202B] truncate leading-tight">
              {profile.name}
              {visibleAge ? `, ${visibleAge}` : ''}
            </h3>
            {profile.isVerified && (
              <CheckCircleIcon className="w-4 h-4 text-[#D96B88] shrink-0" />
            )}
          </div>

          <p className="text-[11.5px] text-[#746A75] flex items-center gap-1 truncate mt-0.5">
            <MapPinIcon className="w-3 h-3 text-[#D96B88] shrink-0" />
            <span className="truncate">
              {visibleCity || 'Location private'}
              {showProfession ? ` • ${profile.profession}` : ''}
            </span>
          </p>

          <p className="text-xs text-[#29202B]/78 line-clamp-2 leading-snug mt-1.5">
            {getSafeBioSnippet(profile)}
          </p>

          {interestTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {interestTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full bg-[#F3E8EF]/80 border border-[#E9DCE5] text-[10px] font-semibold text-[#56344F]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-[#E9DCE5]/80">
          <button
            type="button"
            onClick={() => onViewProfile(profile)}
            className="flex-1 py-1.5 px-3 rounded-xl border border-[#E9DCE5] text-[#56344F] hover:border-[#56344F]/40 hover:bg-[#FFF9F6] text-[11.5px] font-semibold transition cursor-pointer"
          >
            View Profile
          </button>
          <LiquidHeart
            liked={liked}
            pulseKey={likePulseKey}
            size={18}
            disabled={liked || busy}
            onClick={() => onLike(profile)}
            ariaLabel={liked ? `Liked ${profile.name}` : `Like ${profile.name}`}
            title={liked ? 'Liked' : `Like ${profile.name}`}
            fillColor="#D96B88"
            strokeColor="#D96B88"
            className={`w-10 h-8.5 rounded-xl border shrink-0 transition-colors ${
              liked
                ? 'bg-[#F3E8EF] border-[#D96B88]/40'
                : 'bg-[#FFF9F6] border-[#E9DCE5] hover:border-[#D96B88]/50'
            }`}
          />
        </div>
      </div>
    </article>
  );
}

export default SearchResultCard;
