import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  blockUserApi,
  fetchActivityStats,
  fetchLikesReceived,
  fetchMatches,
  removeMatchApi,
  reportUserApi,
  sendSwipeAction,
  undoSwipeAction,
} from '../api/discoveryService';
import { useUnread } from '../context/unreadContext';
import MatchModal from '../components/MatchModal';
import ProfileDetailModal from '../components/discover/ProfileDetailModal';
import ConnectionCard from '../components/matches/ConnectionCard';
import ConnectionEmptyState from '../components/matches/ConnectionEmptyState';
import ConnectionStats from '../components/matches/ConnectionStats';
import MatchHistoryList from '../components/matches/MatchHistoryList';
import { HeartGlyph } from '../components/matches/MatchIcons';
import SkeletonHandoff from '../components/motion/SkeletonHandoff';
import TabPillGlide from '../components/motion/TabPillGlide';

const REPORT_REASONS = [
  'Spam or Fake',
  'Inappropriate Content',
  'Harassment',
  'Underage',
  'Other',
];

const UNMATCH_HISTORY_KEY = 'duoza_match_history_log';

function readUnmatchHistory() {
  try {
    const raw = localStorage.getItem(UNMATCH_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function Matches() {
  const hasToken = Boolean(localStorage.getItem('token'));
  const { unreadByMatch } = useUnread();

  const [activeTab, setActiveTab] = useState('matches'); // 'matches' | 'received' | 'sent' | 'super' | 'history'
  const [currentUser, setCurrentUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [stats, setStats] = useState({
    totalLikes: 0,
    totalDislikes: 0,
    totalSuperLikes: 0,
    totalMatches: 0,
  });
  const [likesData, setLikesData] = useState({ isPremium: false, count: 0, likes: [] });
  const [unmatchedHistory, setUnmatchedHistory] = useState(readUnmatchHistory);

  const [loading, setLoading] = useState(hasToken);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState('');

  const [matchedModalData, setMatchedModalData] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');

  // Single deduplicated fetch on mount using existing real backend endpoints
  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    Promise.all([
      fetchMatches(),
      fetchActivityStats(),
      fetchLikesReceived().catch(() => ({ isPremium: false, count: 0, likes: [] })),
      api.get('/users/profile').catch(() => ({ data: { user: null } })),
      api.get('/users').catch(() => ({ data: { users: [] } })),
    ])
      .then(([matchList, activityStats, admirerRes, profileRes, usersRes]) => {
        if (!active) return;
        setMatches(matchList || []);
        setStats(
          activityStats || {
            totalLikes: 0,
            totalDislikes: 0,
            totalSuperLikes: 0,
            totalMatches: 0,
          }
        );
        setLikesData(admirerRes || { isPremium: false, count: 0, likes: [] });
        setCurrentUser(profileRes?.data?.user || null);
        setAllUsers(usersRes?.data?.users || []);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load connections.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasToken]);

  // Build real lookup maps from MongoDB results
  const matchByPartnerId = useMemo(() => {
    const map = new Map();
    matches.forEach((m) => {
      const partner = m.user || m.partner;
      if (partner?._id) map.set(String(partner._id), m);
    });
    return map;
  }, [matches]);

  const usersById = useMemo(() => {
    const map = new Map();
    allUsers.forEach((u) => {
      if (u?._id) map.set(String(u._id), u);
    });
    matches.forEach((m) => {
      const p = m.user || m.partner;
      if (p?._id && !map.has(String(p._id))) map.set(String(p._id), p);
    });
    return map;
  }, [allUsers, matches]);

  const sentLikesProfiles = useMemo(() => {
    const likedIds = (currentUser?.likedUsers || []).map((id) => String(id));
    const uniqueIds = Array.from(new Set(likedIds));
    return uniqueIds
      .map((id) => {
        const profile = usersById.get(id);
        if (!profile) return null;
        const match = matchByPartnerId.get(id);
        const isSuper = (currentUser?.superLikedUsers || []).some(
          (sid) => String(sid) === id
        );
        return {
          profile,
          isMatched: Boolean(match),
          matchId: match?.matchId || null,
          compatibilityScore: match?.compatibilityScore,
          isSuper,
        };
      })
      .filter(Boolean);
  }, [currentUser, usersById, matchByPartnerId]);

  const superLikesProfiles = useMemo(() => {
    const superIds = (currentUser?.superLikedUsers || []).map((id) => String(id));
    const uniqueIds = Array.from(new Set(superIds));
    return uniqueIds
      .map((id) => {
        const profile = usersById.get(id);
        if (!profile) return null;
        const match = matchByPartnerId.get(id);
        return {
          profile,
          isMatched: Boolean(match),
          matchId: match?.matchId || null,
          compatibilityScore: match?.compatibilityScore,
        };
      })
      .filter(Boolean);
  }, [currentUser, usersById, matchByPartnerId]);

  const handleUnmatch = async (matchId, partner) => {
    const existing = matches.find((m) => m.matchId === matchId);
    setBusyId(matchId);
    try {
      await removeMatchApi(matchId);
      setMatches((prev) => prev.filter((m) => m.matchId !== matchId));
      setStats((prev) => ({
        ...prev,
        totalMatches: Math.max(0, (prev.totalMatches || 0) - 1),
      }));

      // Keep local history record (since backend DELETE removes the Match doc)
      if (existing) {
        const record = {
          matchId: existing.matchId,
          partner: partner || existing.user || existing.partner,
          matchedAt: existing.matchedAt,
          endedAt: new Date().toISOString(),
          isSuperMatch: existing.isSuperMatch,
          compatibilityScore: existing.compatibilityScore,
        };
        setUnmatchedHistory((prev) => {
          const next = [record, ...prev.filter((r) => r.matchId !== matchId)].slice(0, 30);
          try {
            localStorage.setItem(UNMATCH_HISTORY_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }
      toast.info(`Removed match with ${partner?.name || 'member'}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove match.');
    } finally {
      setBusyId('');
    }
  };

  const handleBlock = async (partner) => {
    if (!partner?._id) return;
    setBusyId(partner._id);
    try {
      await blockUserApi(partner._id);
      setMatches((prev) =>
        prev.filter((m) => String(m.user?._id || m.partner?._id) !== String(partner._id))
      );
      toast.info(`${partner.name} blocked safely.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to block user.');
    } finally {
      setBusyId('');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      await reportUserApi(reportTarget._id, reportReason, reportDetails);
      toast.success('Report submitted to moderation team.');
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit report.');
    }
  };

  const handleLikeBack = async (admirer) => {
    if (!admirer?._id) return;
    setBusyId(admirer._id);
    try {
      const res = await sendSwipeAction(admirer._id, 'right');
      setLikesData((prev) => ({
        ...prev,
        count: Math.max(0, prev.count - 1),
        likes: prev.likes.filter((l) => String(l._id) !== String(admirer._id)),
      }));
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              likedUsers: Array.from(new Set([...(prev.likedUsers || []), admirer._id])),
            }
          : prev
      );
      setStats((prev) => ({
        ...prev,
        totalLikes: (prev.totalLikes || 0) + 1,
        totalMatches: res.isMatch ? (prev.totalMatches || 0) + 1 : prev.totalMatches,
      }));

      if (res.isMatch && res.matchedUser) {
        setMatchedModalData({
          user: res.matchedUser,
          matchId: res.match?._id || null,
        });
      }

      const updatedMatches = await fetchMatches();
      setMatches(updatedMatches);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to match back.');
    } finally {
      setBusyId('');
    }
  };

  const handleUndoLike = async (profile) => {
    if (!profile?._id) return;
    setBusyId(profile._id);
    try {
      await undoSwipeAction(profile._id);
      const removedWasSuper = (currentUser?.superLikedUsers || []).some(
        (id) => String(id) === String(profile._id)
      );
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              likedUsers: (prev.likedUsers || []).filter(
                (id) => String(id) !== String(profile._id)
              ),
              superLikedUsers: (prev.superLikedUsers || []).filter(
                (id) => String(id) !== String(profile._id)
              ),
            }
          : prev
      );
      setStats((prev) => ({
        ...prev,
        totalLikes: Math.max(0, (prev.totalLikes || 0) - 1),
        totalSuperLikes: removedWasSuper
          ? Math.max(0, (prev.totalSuperLikes || 0) - 1)
          : prev.totalSuperLikes,
      }));
      toast.info(`Removed like on ${profile.name}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not undo like.');
    } finally {
      setBusyId('');
    }
  };

  const handleModalAction = async (profile, direction) => {
    if (!profile?._id) return;
    if (direction === 'right' || direction === 'super') {
      setBusyId(profile._id);
      try {
        const res = await sendSwipeAction(profile._id, direction);
        if (res.isMatch && res.matchedUser) {
          setMatchedModalData({
            user: res.matchedUser,
            matchId: res.match?._id || null,
          });
          const updatedMatches = await fetchMatches();
          setMatches(updatedMatches);
        } else {
          toast.success(
            direction === 'super'
              ? `Super Liked ${profile.name}!`
              : `Liked ${profile.name}!`
          );
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Action failed.');
      } finally {
        setBusyId('');
      }
    }
  };

  const getSharedInterests = (profile) => {
    const mySet = new Set((currentUser?.interests || []).map((i) => i.toLowerCase()));
    return (profile?.interests || []).filter((i) => mySet.has(i.toLowerCase()));
  };

  const tabs = [
    { id: 'matches', label: 'All Matches', count: matches.length },
    { id: 'received', label: 'Likes Received', count: likesData.count },
    { id: 'sent', label: 'Likes Sent', count: sentLikesProfiles.length || stats.totalLikes },
    {
      id: 'super',
      label: 'Super Likes',
      count: superLikesProfiles.length || stats.totalSuperLikes,
    },
    {
      id: 'history',
      label: 'Match History',
      count: matches.length + unmatchedHistory.length,
    },
  ];

  if (!hasToken) {
    return (
      <main className="min-h-[calc(100vh-8rem)] bg-gradient-to-br from-[#FFF9F6] via-white to-[#F3E8EF] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full p-8 sm:p-10 bg-white rounded-[32px] shadow-[0_24px_60px_-20px_rgba(41,32,43,0.16)] border border-[#F3E8EF] text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D96B88] text-white flex items-center justify-center shadow-md shadow-[#D96B88]/30 mb-4">
            <HeartGlyph className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#29202B]">
            Sign in to View Connections
          </h1>
          <p className="text-sm text-[#706472] mt-2 leading-relaxed">
            Login to see your mutual matches, admirers, Super Likes, and conversation shortcuts.
          </p>
          <Link
            to="/login"
            className="inline-block mt-6 px-7 py-3 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold shadow-sm"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#FFF9F6]/65 via-white to-[#F3E8EF]/50 py-8 sm:py-10 px-4 sm:px-6 pb-16 relative overflow-x-clip">
      <div className="pointer-events-none absolute -top-20 right-10 w-80 h-80 rounded-full bg-[#D96B88]/8 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -left-20 w-80 h-80 rounded-full bg-[#29202B]/10 blur-3xl" />

      <div className="relative max-w-6xl mx-auto space-y-7">
        {/* Page Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-3xl bg-[#D96B88] text-white flex items-center justify-center shrink-0 shadow-[0_14px_30px_-10px_rgba(217,107,136,0.55)]">
              <HeartGlyph className="w-6 h-6 sm:w-7 sm:h-7" />
            </span>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl text-[#29202B] tracking-tight leading-tight">
                Every Connection Has a Beginning.
              </h1>
              <p className="text-sm text-[#706472] mt-1">
                Every meaningful connection starts with a little spark.
              </p>
            </div>
          </div>

          <Link
            to="/discover"
            className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-[#D96B88] text-white text-xs sm:text-sm font-semibold shadow-[0_10px_24px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 hover:-translate-y-0.5 transition-all"
          >
            Back to Discover
          </Link>
        </header>

        {/* Four Compact Real-Data Statistics Cards */}
        <ConnectionStats
          likesSent={stats.totalLikes}
          likesReceived={likesData.count}
          mutualMatches={matches.length}
          superLikes={stats.totalSuperLikes || 0}
          onSelectTab={(tabId) => setActiveTab(tabId)}
        />

        {/* Connection Tabs Navigation with Tab Pill Glide */}
        <div className="overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-[#F3E8EF]">
          <TabPillGlide
            items={tabs}
            activeId={activeTab}
            onSelect={setActiveTab}
            layoutId="matches-tab-pill"
          />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Loading Skeleton Handoff */}
        <SkeletonHandoff
          loading={loading}
          skeleton={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="rounded-[26px] border border-[#F3E8EF] bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/4.2] bg-[#F3E8EF]/65" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-2/3 rounded-full bg-[#F3E8EF]" />
                    <div className="h-3 w-full rounded-full bg-[#FFF9F6]" />
                    <div className="h-9 w-full rounded-xl bg-[#F3E8EF]/70 mt-3" />
                  </div>
                </div>
              ))}
            </div>
          }
        >
          <AnimatePresence mode="wait">
            <motion.section
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {/* TAB 1: ALL MATCHES */}
              {activeTab === 'matches' &&
                (matches.length === 0 ? (
                  <ConnectionEmptyState tab="matches" />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {matches.map((m) => {
                      const partner = m.user || m.partner;
                      return (
                        <ConnectionCard
                          key={m.matchId}
                          variant="match"
                          profile={partner}
                          matchId={m.matchId}
                          matchedAt={m.matchedAt}
                          compatibilityScore={m.compatibilityScore}
                          isSuper={Boolean(m.isSuperMatch)}
                          unreadCount={unreadByMatch[m.matchId] || 0}
                          lastMessage={m.lastMessage}
                          busy={busyId === m.matchId || busyId === partner?._id}
                          onViewProfile={(p) => setSelectedProfile(p)}
                          onUnmatch={handleUnmatch}
                          onReport={(p) => setReportTarget(p)}
                          onBlock={handleBlock}
                        />
                      );
                    })}
                  </div>
                ))}

              {/* TAB 2: LIKES RECEIVED */}
              {activeTab === 'received' &&
                (likesData.likes.length === 0 ? (
                  <ConnectionEmptyState tab="received" />
                ) : (
                  <div className="space-y-5">
                    <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#FFF9F6] to-[#F3E8EF] border border-[#F3E8EF] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#29202B]">
                          People Who Like You ({likesData.count})
                        </h2>
                        <p className="text-xs text-[#706472] mt-0.5">
                          {likesData.isPremium
                            ? 'Tap Like Back on any admirer to create an instant match.'
                            : 'Privacy protected — upgrade to Plus or Gold to reveal admirers.'}
                        </p>
                      </div>
                      {!likesData.isPremium && (
                        <Link
                          to="/pricing"
                          className="px-4 py-2 rounded-full bg-[#D96B88] text-white text-xs font-bold shadow-xs"
                        >
                          Unlock Admirers
                        </Link>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {likesData.likes.map((admirer) => (
                        <ConnectionCard
                          key={admirer._id}
                          variant="received"
                          profile={admirer}
                          locked={Boolean(admirer.locked)}
                          isSuper={Boolean(admirer.isSuperLiked)}
                          compatibilityScore={admirer.compatibilityScore}
                          busy={busyId === admirer._id}
                          onViewProfile={(p) => setSelectedProfile(p)}
                          onLikeBack={handleLikeBack}
                        />
                      ))}
                    </div>
                  </div>
                ))}

              {/* TAB 3: LIKES SENT */}
              {activeTab === 'sent' &&
                (sentLikesProfiles.length === 0 ? (
                  <ConnectionEmptyState tab="sent" />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {sentLikesProfiles.map((item) => (
                      <ConnectionCard
                        key={item.profile._id}
                        variant="sent"
                        profile={item.profile}
                        matchId={item.matchId}
                        isMatched={item.isMatched}
                        isSuper={item.isSuper}
                        compatibilityScore={item.compatibilityScore}
                        busy={busyId === item.profile._id}
                        onViewProfile={(p) => setSelectedProfile(p)}
                        onUndoLike={handleUndoLike}
                      />
                    ))}
                  </div>
                ))}

              {/* TAB 4: SUPER LIKES */}
              {activeTab === 'super' &&
                (superLikesProfiles.length === 0 ? (
                  <ConnectionEmptyState tab="super" />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {superLikesProfiles.map((item) => (
                      <ConnectionCard
                        key={item.profile._id}
                        variant="super"
                        profile={item.profile}
                        matchId={item.matchId}
                        isMatched={item.isMatched}
                        isSuper
                        compatibilityScore={item.compatibilityScore}
                        busy={busyId === item.profile._id}
                        onViewProfile={(p) => setSelectedProfile(p)}
                        onUndoLike={handleUndoLike}
                      />
                    ))}
                  </div>
                ))}

              {/* TAB 5: MATCH HISTORY */}
              {activeTab === 'history' &&
                (matches.length === 0 && unmatchedHistory.length === 0 ? (
                  <ConnectionEmptyState tab="history" />
                ) : (
                  <MatchHistoryList
                    activeMatches={matches}
                    unmatchedHistory={unmatchedHistory}
                    onUnmatch={handleUnmatch}
                    onViewProfile={(p) => setSelectedProfile(p)}
                  />
                ))}
            </motion.section>
          </AnimatePresence>
        </SkeletonHandoff>
      </div>

      {/* Match Celebration Modal (Both Profile Photos) */}
      <MatchModal
        matchedUser={matchedModalData?.user}
        matchId={matchedModalData?.matchId}
        currentUser={currentUser}
        onClose={() => setMatchedModalData(null)}
      />

      {/* Profile Detail Preview Modal */}
      <ProfileDetailModal
        profile={selectedProfile}
        sharedInterests={getSharedInterests(selectedProfile)}
        onClose={() => setSelectedProfile(null)}
        onAction={handleModalAction}
        busy={Boolean(busyId)}
      />

      {/* Report Modal */}
      <AnimatePresence>
        {reportTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#29202B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setReportTarget(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitReport}
              className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#F3E8EF] shadow-2xl space-y-4"
            >
              <h3 className="font-display text-xl font-bold text-[#29202B]">
                Report {reportTarget.name}
              </h3>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B]/75 mb-1.5">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#F3E8EF] rounded-2xl text-sm bg-white focus:outline-none focus:border-[#D96B88]"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#29202B]/75 mb-1.5">
                  Additional Details (optional)
                </label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#F3E8EF] rounded-2xl text-sm focus:outline-none focus:border-[#D96B88]"
                  placeholder="Describe what happened..."
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="flex-1 py-2.5 rounded-2xl border border-[#F3E8EF] text-xs font-semibold cursor-pointer hover:bg-[#FFF9F6]/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-2xl bg-[#D96B88] text-white text-xs font-semibold cursor-pointer hover:opacity-95"
                >
                  Submit Report
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default Matches;
