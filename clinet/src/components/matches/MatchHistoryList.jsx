import { Link } from 'react-router-dom';
import {
  ChatBubbleIcon,
  ClockIcon,
  StarIcon,
} from './MatchIcons';
import { formatRelativeDate } from '../../utils/connectionHelpers';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';

function MatchHistoryList({ activeMatches = [], unmatchedHistory = [], onUnmatch, onViewProfile }) {
  const entries = [
    ...activeMatches.map((m) => ({
      id: `active-${m.matchId}`,
      matchId: m.matchId,
      partner: m.user || m.partner,
      matchedAt: m.matchedAt,
      status: 'active',
      isSuperMatch: Boolean(m.isSuperMatch),
      compatibilityScore: m.compatibilityScore,
    })),
    ...unmatchedHistory.map((u) => ({
      id: `unmatched-${u.matchId}`,
      matchId: u.matchId,
      partner: u.partner,
      matchedAt: u.matchedAt,
      endedAt: u.endedAt,
      status: 'unmatched',
      isSuperMatch: Boolean(u.isSuperMatch),
      compatibilityScore: u.compatibilityScore,
    })),
  ].sort(
    (a, b) =>
      new Date(b.endedAt || b.matchedAt || 0).getTime() -
      new Date(a.endedAt || a.matchedAt || 0).getTime()
  );

  return (
    <div className="space-y-3">
      {entries.map((entry) => {
        const partner = entry.partner || {};
        const isUnmatched = entry.status === 'unmatched';
        return (
          <article
            key={entry.id}
            className={`p-4 sm:p-5 rounded-3xl border bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
              isUnmatched
                ? 'border-[#F3E8EF] opacity-80'
                : 'border-[#F3E8EF] hover:border-[#D96B88]/30 shadow-[0_10px_28px_-18px_rgba(41,32,43,0.14)]'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={resolveRealisticPhoto(partner)}
                alt={partner.name || 'Connection'}
                className={`w-14 h-14 rounded-2xl object-cover object-top border border-[#F3E8EF] shrink-0 ${
                  isUnmatched ? 'grayscale-[40%]' : ''
                }`}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display font-bold text-lg text-[#29202B] truncate">
                    {partner.name || 'Duoza Member'}
                    {partner.age ? `, ${partner.age}` : ''}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                      isUnmatched
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {isUnmatched ? 'Unmatched' : 'Active Match'}
                  </span>
                  {entry.isSuperMatch && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                      <StarIcon className="w-2.5 h-2.5" />
                      Super
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#706472]">
                  <span className="inline-flex items-center gap-1">
                    <ClockIcon className="w-3.5 h-3.5 text-[#29202B]" />
                    Matched {formatRelativeDate(entry.matchedAt)}
                  </span>
                  {partner.city && <span>{partner.city}</span>}
                  {typeof entry.compatibilityScore === 'number' && (
                    <span className="font-semibold text-[#D96B88]">
                      {entry.compatibilityScore}% Match
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {!isUnmatched && (
                <>
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(partner)}
                    className="px-3.5 py-2 rounded-xl border border-[#F3E8EF] text-xs font-semibold text-[#29202B]/80 hover:border-[#29202B]/40 hover:text-[#29202B] transition cursor-pointer"
                  >
                    View
                  </button>
                  <Link
                    to={`/chat/${entry.matchId}`}
                    state={{ partner }}
                    className="px-4 py-2 rounded-xl bg-[#D96B88] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-95 transition"
                  >
                    <ChatBubbleIcon className="w-3.5 h-3.5" />
                    Chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => onUnmatch?.(entry.matchId, partner)}
                    className="px-3 py-2 rounded-xl bg-[#FFF9F6] text-[#D96B88] text-xs font-semibold hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                  >
                    Unmatch
                  </button>
                </>
              )}
              {isUnmatched && (
                <span className="text-[11px] font-medium text-[#706472]">
                  Removed {formatRelativeDate(entry.endedAt)}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default MatchHistoryList;
