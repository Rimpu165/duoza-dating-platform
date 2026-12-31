import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChatBubbleIcon,
  CheckCircleIcon,
  ClockIcon,
  HeartGlyph,
  LockIcon,
  MapPinIcon,
  StarIcon,
} from './MatchIcons';
import {
  formatRelativeDate,
  isNewMatch,
  isProfileRecentlyActive,
} from '../../utils/connectionHelpers';
import OriginAwareMenu from '../motion/OriginAwareMenu';
import HoldToConfirmButton from '../motion/HoldToConfirmButton';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';

function ConnectionCard({
  variant = 'match', // 'match' | 'received' | 'sent' | 'super'
  profile,
  matchId,
  matchedAt,
  compatibilityScore,
  isSuper = false,
  isMatched = false,
  unreadCount = 0,
  lastMessage = null,
  locked = false,
  busy = false,
  onViewProfile,
  onLikeBack,
  onUndoLike,
  onUnmatch,
  onReport,
  onBlock,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const fallback = resolveRealisticPhoto({ ...profile, avatarUrl: '' });
  const photoSrc = !imgFailed ? resolveRealisticPhoto(profile) : fallback;
  const recentMatch = variant === 'match' && isNewMatch(matchedAt);
  const onlineNow = !locked && isProfileRecentlyActive(profile);

  return (
    <article
      className={`group relative bg-white rounded-[26px] border overflow-hidden shadow-[0_12px_32px_-18px_rgba(41,32,43,0.16)] hover:shadow-[0_22px_44px_-18px_rgba(217,107,136,0.24)] hover:-translate-y-1 transition-all duration-300 flex flex-col h-full ${
        variant === 'super' || isSuper
          ? 'border-[#E9DCE5] ring-1 ring-[#29202B]/15'
          : 'border-[#F3E8EF]'
      }`}
    >
      {/* Photo Container */}
      <div className="relative aspect-[4/4.2] bg-[#F3E8EF] overflow-hidden">
        {locked ? (
          <div className="w-full h-full bg-gradient-to-br from-[#FFF9F6] via-[#F3E8EF] to-[#F3E8EF] flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-white/85 backdrop-blur-md border border-white flex items-center justify-center text-[#29202B] shadow-md mb-3">
              <LockIcon className="w-7 h-7" />
            </div>
            <p className="font-display text-lg font-bold text-[#29202B]">
              Hidden Admirer
            </p>
            <p className="text-xs text-[#706472] mt-1 max-w-[180px]">
              Upgrade to Plus or Gold to reveal this profile
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onViewProfile?.(profile)}
            className="w-full h-full block cursor-pointer text-left"
            aria-label={`View ${profile?.name || 'member'}'s profile`}
          >
            <img
              src={photoSrc}
              alt={profile?.name || 'Member'}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
            />
          </button>
        )}

        {!locked && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#56344F]/88 via-[#29202B]/12 to-transparent" />
        )}

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap items-center gap-1.5">
            {recentMatch && (
              <span className="px-2.5 py-1 rounded-full bg-[#D96B88] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                New Match
              </span>
            )}
            {(variant === 'super' || isSuper) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-[#29202B] text-[10px] font-bold shadow-sm">
                <StarIcon className="w-3 h-3" />
                Super Like
              </span>
            )}
            {!locked && profile?.isVerified && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-xs text-[#29202B] text-[10px] font-bold shadow-xs">
                <CheckCircleIcon className="w-3 h-3" />
                Verified
              </span>
            )}
            {onlineNow && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#29202B]/60 backdrop-blur-xs text-white text-[10px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Active
              </span>
            )}
          </div>

          {typeof compatibilityScore === 'number' && (
            <span className="px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-xs text-[#29202B] text-[10.5px] font-bold shadow-xs shrink-0">
              <span className="text-[#D96B88]">{compatibilityScore}%</span>
            </span>
          )}
        </div>

        {/* Bottom Photo Text Overlay */}
        {!locked && (
          <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 text-white">
            <h3 className="font-display text-xl font-bold leading-snug truncate">
              {profile?.name || 'Duoza Member'}
              {profile?.age ? `, ${profile.age}` : ''}
            </h3>
            {profile?.city && (
              <p className="text-[11.5px] text-white/90 flex items-center gap-1 truncate mt-0.5">
                <MapPinIcon className="w-3 h-3 text-[#E3C3B0] shrink-0" />
                <span className="truncate">{profile.city}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-2">
          {locked ? (
            <div className="text-center">
              <p className="text-sm font-bold text-[#29202B]">
                Someone in {profile?.city || 'Nearby'}
                {profile?.age ? `, ${profile.age}` : ''}
              </p>
              <p className="text-xs text-[#706472] mt-0.5">
                {isSuper ? 'Sent you a Super Like!' : 'Already liked your profile.'}
              </p>
            </div>
          ) : variant === 'match' ? (
            <>
              <p className="text-xs text-[#29202B]/75 line-clamp-2 leading-relaxed min-h-[2.25rem]">
                {lastMessage?.text ||
                  (lastMessage?.imageUrl
                    ? 'Shared a photo in chat'
                    : profile?.bio || 'Say hello and spark a conversation!')}
              </p>
              <p className="text-[11px] text-[#706472] flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5 text-[#29202B]" />
                Matched {formatRelativeDate(matchedAt)}
              </p>
            </>
          ) : variant === 'received' ? (
            <p className="text-xs text-[#29202B]/75 line-clamp-2 leading-relaxed min-h-[2.25rem]">
              {profile?.bio || 'Liked your profile and wants to connect.'}
            </p>
          ) : variant === 'sent' ? (
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  isMatched
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-[#FFF9F6] text-[#D96B88] border-[#D96B88]/20'
                }`}
              >
                {isMatched ? '✓ Matched' : 'Like Sent · Pending'}
              </span>
              <span className="text-[11px] text-[#706472]">
                {isMatched ? 'Mutual' : 'Awaiting reply'}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  isMatched
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {isMatched ? '✓ Super Match!' : '★ Super Like Sent'}
              </span>
              <span className="text-[11px] text-[#706472]">
                {isMatched ? 'Mutual' : 'Standout'}
              </span>
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="pt-3 border-t border-[#F3E8EF] flex items-center gap-2 relative">
          {locked ? (
            <Link
              to="/pricing"
              className="w-full py-2.5 rounded-xl bg-[#D96B88] text-white text-xs font-bold text-center hover:opacity-95 transition"
            >
              Unlock with Plus / Gold
            </Link>
          ) : variant === 'match' ? (
            <>
              <button
                type="button"
                onClick={() => onViewProfile?.(profile)}
                className="px-3 py-2.5 rounded-xl border border-[#F3E8EF] text-[#29202B]/80 hover:border-[#29202B]/40 hover:text-[#29202B] text-xs font-semibold transition cursor-pointer"
              >
                Profile
              </button>
              <Link
                to={`/chat/${matchId}`}
                state={{ partner: profile }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#D96B88] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 transition"
              >
                <ChatBubbleIcon className="w-3.5 h-3.5" />
                <span>Start Chat</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-white text-[#D96B88] font-extrabold leading-none">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <OriginAwareMenu
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                align="right"
                menuClassName="w-44"
                trigger={
                  <button
                    type="button"
                    aria-label="More options"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="w-9 h-9 rounded-xl border border-[#F3E8EF] text-[#706472] hover:text-[#29202B] hover:bg-[#FFF9F6] flex items-center justify-center transition cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 6a1.75 1.75 0 110-3.5A1.75 1.75 0 0112 6zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5z" />
                    </svg>
                  </button>
                }
              >
                <div className="bg-white rounded-2xl border border-[#F3E8EF] shadow-[0_18px_40px_-14px_rgba(41,32,43,0.24)] p-1.5 space-y-0.5">
                  <HoldToConfirmButton
                    durationMs={950}
                    ringColor="#D96B88"
                    title="Hold to unmatch"
                    onConfirm={() => {
                      setMenuOpen(false);
                      onUnmatch?.(matchId, profile);
                    }}
                    className="w-full justify-start px-3 py-2 rounded-xl text-xs font-semibold text-[#29202B] hover:bg-[#FFF9F6]"
                  >
                    Unmatch
                  </HoldToConfirmButton>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport?.(profile);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                  >
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onBlock?.(profile);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    Block
                  </button>
                </div>
              </OriginAwareMenu>
            </>
          ) : variant === 'received' ? (
            <>
              <button
                type="button"
                onClick={() => onViewProfile?.(profile)}
                className="px-3.5 py-2.5 rounded-xl border border-[#F3E8EF] text-[#29202B]/80 hover:border-[#29202B]/40 hover:text-[#29202B] text-xs font-semibold transition cursor-pointer"
              >
                View
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onLikeBack?.(profile)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#D96B88] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-45"
              >
                <HeartGlyph className="w-3.5 h-3.5" />
                Like Back
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onViewProfile?.(profile)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-[#F3E8EF] text-[#29202B]/80 hover:border-[#29202B]/40 hover:text-[#29202B] text-xs font-semibold transition cursor-pointer"
              >
                View Profile
              </button>
              {isMatched && matchId ? (
                <Link
                  to={`/chat/${matchId}`}
                  state={{ partner: profile }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#D96B88] text-white text-xs font-bold text-center hover:opacity-95 transition"
                >
                  Chat
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onUndoLike?.(profile)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#FFF9F6] text-[#D96B88] hover:bg-rose-50 hover:text-rose-600 text-xs font-semibold transition cursor-pointer disabled:opacity-45"
                >
                  Undo
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default ConnectionCard;
