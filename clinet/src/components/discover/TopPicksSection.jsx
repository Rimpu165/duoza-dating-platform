import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircleIcon, MapPinIcon, SparklesIcon } from '../signup/AuthIcons';
import LiquidHeart from '../motion/LiquidHeart';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import {
  computeMatchReasons,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../../utils/discoverHelpers';

function CuratedPickCard({
  profile,
  myInterests = [],
  myCity = '',
  myAge = null,
  liked = false,
  likePulseKey = 0,
  disabled = false,
  onLike,
}) {
  const [failedId, setFailedId] = useState(null);
  const [loadedId, setLoadedId] = useState(null);

  const id = String(profile._id);
  const imgFailed = failedId === id;
  const imgLoaded = loadedId === id;
  const photoSrc = !imgFailed
    ? resolveRealisticPhoto(profile)
    : resolveRealisticPhoto({ ...profile, avatarUrl: '' });

  const visibleAge = getVisibleAge(profile);
  const visibleCity = getVisibleCity(profile);
  const { sharedInterests } = computeMatchReasons(profile, { myInterests, myCity, myAge });
  const sharedSet = new Set(sharedInterests.map((t) => t.toLowerCase()));
  const cleanTags = filterDatingInterests(profile.interests);
  const displayTags = [
    ...sharedInterests,
    ...cleanTags.filter((t) => !sharedSet.has(t.toLowerCase())),
  ].slice(0, 3);

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="group bg-white rounded-[18px] border border-[#E9DCE5] overflow-hidden shadow-[0_10px_26px_-18px_rgba(86,52,79,0.2)] hover:shadow-[0_18px_36px_-18px_rgba(217,107,136,0.26)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col w-full"
    >
      {/* Compact Portrait Image (190–210px height) */}
      <Link
        to={`/profile/${id}`}
        aria-label={`View ${profile.name}'s profile`}
        className="relative block h-[196px] overflow-hidden bg-[#F3E8EF] shrink-0"
      >
        {!imgLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#F3E8EF] via-[#FFF9F6] to-[#E9DCE5] animate-pulse" />
        )}
        <img
          key={`${id}-${photoSrc}`}
          src={photoSrc}
          alt={profile.name}
          loading="lazy"
          onLoad={() => setLoadedId(id)}
          onError={() => {
            setFailedId(id);
            setLoadedId(id);
          }}
          className="w-full h-full object-cover object-[center_22%] group-hover:scale-105 transition-transform duration-500 ease-out"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#29202B]/84 via-[#29202B]/15 to-transparent" />

        {/* Small Top Badges */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
          {profile.isVerified ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 text-[#56344F] text-[10px] font-bold shadow-xs">
              <CheckCircleIcon className="w-3 h-3 text-[#D96B88]" />
              Verified
            </span>
          ) : (
            <span />
          )}

          {sharedInterests.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-white/95 text-[#29202B] text-[10px] font-bold shadow-xs">
              <span className="text-[#D96B88]">{sharedInterests.length}</span> shared
            </span>
          )}
        </div>

        {/* Name, Age & Location Overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 text-white">
          <h3 className="font-display text-lg leading-tight truncate">
            {profile.name}
            {visibleAge ? `, ${visibleAge}` : ''}
          </h3>
          {visibleCity && (
            <p className="text-[11px] text-white/90 flex items-center gap-1 truncate mt-0.5">
              <MapPinIcon className="w-3 h-3 text-[#E3C3B0] shrink-0" />
              <span className="truncate">{visibleCity}</span>
            </p>
          )}
        </div>
      </Link>

      {/* Compact Content (~140–155px) */}
      <div className="p-3.5 flex flex-col flex-1 justify-between gap-2.5">
        <div className="space-y-2">
          <p className="text-[11.5px] text-[#746A75] line-clamp-2 leading-snug min-h-[2rem]">
            {getSafeBioSnippet(profile)}
          </p>

          {displayTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-hidden">
              {displayTags.map((tag) => {
                const isShared = sharedSet.has(tag.toLowerCase());
                return (
                  <span
                    key={tag}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border truncate max-w-[100px] ${
                      isShared
                        ? 'bg-[#FFF9F6] text-[#D96B88] border-[#D96B88]/30'
                        : 'bg-[#F3E8EF]/80 text-[#56344F] border-[#E9DCE5]'
                    }`}
                  >
                    {isShared ? `♥ ${tag}` : tag}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Compact Horizontal Actions */}
        <div className="pt-2.5 border-t border-[#E9DCE5] flex items-center gap-2">
          <Link
            to={`/profile/${id}`}
            className="flex-1 py-1.5 px-3 rounded-full border border-[#E9DCE5] text-[#56344F] hover:border-[#56344F]/45 hover:bg-[#FFF9F6] text-[11.5px] font-semibold text-center transition"
          >
            View Profile
          </Link>
          <LiquidHeart
            liked={liked}
            pulseKey={likePulseKey}
            size={16}
            disabled={disabled || liked}
            onClick={() => onLike(profile)}
            ariaLabel={liked ? `Liked ${profile.name}` : `Like ${profile.name}`}
            title={liked ? 'Liked' : `Like ${profile.name}`}
            fillColor="#D96B88"
            strokeColor="#D96B88"
            className={`w-8.5 h-8.5 rounded-full border shrink-0 transition-colors ${
              liked
                ? 'bg-[#F3E8EF] border-[#D96B88]/40'
                : 'bg-[#FFF9F6] border-[#E9DCE5] hover:border-[#D96B88]/55'
            }`}
          />
        </div>
      </div>
    </motion.article>
  );
}

function TopPicksSection({
  profiles = [],
  loading = false,
  myInterests = [],
  myCity = '',
  myAge = null,
  likedIds = [],
  likePulseMap = {},
  busy = false,
  onLike,
}) {
  // Always cap strictly at 3 curated profiles
  const curated = profiles.slice(0, 3);

  return (
    <section
      aria-labelledby="top-picks-heading"
      className="mt-16 pt-12 border-t border-[#E9DCE5]"
    >
      {/* Curated Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#56344F]">
            <SparklesIcon className="w-3.5 h-3.5 text-[#D96B88]" />
            Handpicked For You
          </span>
          <h2
            id="top-picks-heading"
            className="font-display text-3xl sm:text-4xl text-[#29202B] mt-1.5 leading-tight"
          >
            People You Might Connect With
          </h2>
          <p className="text-sm text-[#746A75] mt-1">
            Discover people who share your interests and preferences.
          </p>
        </div>

        <Link
          to="/discover/all"
          className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-[#E9DCE5] text-xs font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] shadow-2xs transition"
        >
          Explore All Profiles &rarr;
        </Link>
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-[1140px]">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-[18px] bg-white border border-[#E9DCE5] overflow-hidden animate-pulse"
            >
              <div className="h-[196px] bg-[#F3E8EF]" />
              <div className="p-3.5 space-y-2">
                <div className="h-3 w-full rounded bg-[#FFF9F6]" />
                <div className="h-3 w-3/4 rounded bg-[#F3E8EF]/80" />
                <div className="flex gap-2 pt-2">
                  <div className="h-8 flex-1 rounded-full bg-[#F3E8EF]/70" />
                  <div className="h-8 w-8 rounded-full bg-[#FFF9F6]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : curated.length === 0 ? (
        /* Compact Empty State */
        <div className="rounded-[18px] bg-white border border-[#E9DCE5] p-7 text-center max-w-[1140px]">
          <p className="font-display text-2xl text-[#29202B]">
            No fresh picks right now.
          </p>
          <p className="text-sm text-[#746A75] mt-1.5 max-w-md mx-auto">
            Update your preferences or explore everyone currently active on Duoza.
          </p>
          <Link
            to="/discover/all"
            className="inline-flex items-center gap-1.5 mt-5 px-6 py-2.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold transition"
          >
            Explore All Profiles &rarr;
          </Link>
        </div>
      ) : (
        /* Strictly 3 Compact Cards in One Row on Desktop, 2 Tablet, 1 Mobile */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-[1140px]">
          {curated.map((person) => {
            const id = String(person._id);
            return (
              <CuratedPickCard
                key={id}
                profile={person}
                myInterests={myInterests}
                myCity={myCity}
                myAge={myAge}
                liked={likedIds.includes(id)}
                likePulseKey={likePulseMap[id] || 0}
                disabled={busy}
                onLike={onLike}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

export default TopPicksSection;
