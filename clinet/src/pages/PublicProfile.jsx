import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  blockUserApi,
  reportUserApi,
  sendSwipeAction,
} from '../api/discoveryService';
import MatchModal from '../components/MatchModal';
import LiquidHeart from '../components/motion/LiquidHeart';
import HoldToConfirmButton from '../components/motion/HoldToConfirmButton';
import OriginAwareMenu from '../components/motion/OriginAwareMenu';
import {
  AlertCircleIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  HeartGlyph,
  MapPinIcon,
  SparklesIcon,
  StarIcon,
} from '../components/signup/AuthIcons';
import { resolveRealisticPhoto } from '../utils/profilePhotos';
import { isProfileRecentlyActive } from '../utils/connectionHelpers';
import {
  computeMatchReasons,
  deriveLifestyleBadges,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../utils/discoverHelpers';

const FAVOURITES_STORAGE_KEY = 'duoza_favourites';
const REPORT_REASONS = [
  'Fake profile or impersonation',
  'Inappropriate photos or bio',
  'Harassment or spam',
  'Underage or safety concern',
];

function readSavedFavourites() {
  try {
    const raw = localStorage.getItem(FAVOURITES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const hasToken = Boolean(localStorage.getItem('token'));

  const [profile, setProfile] = useState(null);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const [savedIds, setSavedIds] = useState(readSavedFavourites);
  const [liked, setLiked] = useState(false);
  const [likePulseKey, setLikePulseKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [matchedData, setMatchedData] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportBusy, setReportBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const requests = [api.get(`/users/public/${userId}`)];
    if (hasToken) {
      requests.push(api.get('/users/profile').catch(() => ({ data: { user: null } })));
    }

    Promise.all(requests)
      .then(([pubRes, meRes]) => {
        if (!active) return;
        const loadedUser = pubRes.data?.user || null;
        setProfile(loadedUser);
        setImgFailed(false);
        const viewer = meRes?.data?.user || null;
        setMe(viewer);
        if (viewer && loadedUser) {
          setLiked((viewer.likedUsers || []).map(String).includes(String(loadedUser._id)));
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Profile could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, hasToken]);

  const isSaved = Boolean(profile?._id && savedIds.includes(String(profile._id)));

  const handleToggleSave = () => {
    if (!profile?._id) return;
    const id = String(profile._id);
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      toast.info(prev.includes(id) ? 'Removed from saved profiles.' : `Saved ${profile.name}!`);
      return next;
    });
  };

  const handleSwipeAction = useCallback(
    async (direction) => {
      if (!hasToken) {
        toast.info('Sign in to interact with profiles.');
        navigate('/login');
        return;
      }
      if (!profile?._id || busy) return;
      setBusy(true);
      if (direction === 'right') setLikePulseKey((k) => k + 1);
      try {
        const res = await sendSwipeAction(profile._id, direction);
        if (direction === 'left') {
          toast.info(`Passed on ${profile.name}.`);
          navigate(-1);
          return;
        }
        setLiked(true);
        if (res.isMatch && res.matchedUser) {
          setMatchedData({
            user: res.matchedUser,
            matchId: res.matchId || res.match?._id || null,
          });
        } else if (direction === 'super') {
          toast.success(`Super Like sent to ${profile.name}!`);
        } else {
          toast.success(`Liked ${profile.name}!`);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Action failed.');
      } finally {
        setBusy(false);
      }
    },
    [hasToken, navigate, profile, busy]
  );

  const handleBlock = async () => {
    if (!profile?._id) return;
    try {
      await blockUserApi(profile._id);
      toast.info(`${profile.name} blocked safely.`);
      navigate('/discover/all');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to block user.');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!profile?._id) return;
    try {
      setReportBusy(true);
      await reportUserApi(profile._id, reportReason);
      toast.success('Report submitted to our safety team.');
      setShowReport(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit report.');
    } finally {
      setReportBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#FFF9F6] py-10 px-4">
        <div className="max-w-4xl mx-auto rounded-[32px] bg-white border border-[#E9DCE5] p-6 sm:p-8 animate-pulse grid grid-cols-1 md:grid-cols-[360px_1fr] gap-8">
          <div className="aspect-[4/5] rounded-[26px] bg-[#F3E8EF]" />
          <div className="space-y-4 py-4">
            <div className="h-9 w-2/3 rounded bg-[#F3E8EF]" />
            <div className="h-4 w-1/2 rounded bg-[#FFF9F6]" />
            <div className="h-24 w-full rounded-2xl bg-[#F3E8EF]/65" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !profile) {
    return (
      <main className="min-h-[calc(100vh-8rem)] bg-[#FFF9F6] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-[32px] border border-[#E9DCE5] p-8 text-center space-y-3">
          <AlertCircleIcon className="w-8 h-8 text-rose-500 mx-auto" />
          <h1 className="font-display text-2xl text-[#29202B]">Profile Unavailable</h1>
          <p className="text-sm text-[#746A75]">{error || 'This profile could not be loaded.'}</p>
          <Link
            to="/discover/all"
            className="inline-block mt-2 px-6 py-2.5 rounded-full bg-[#D96B88] text-white text-xs font-semibold"
          >
            Back to Explore People
          </Link>
        </div>
      </main>
    );
  }

  const photoSrc = !imgFailed
    ? resolveRealisticPhoto(profile)
    : resolveRealisticPhoto({ ...profile, avatarUrl: '' });
  const visibleAge = getVisibleAge(profile);
  const visibleCity = getVisibleCity(profile);
  const onlineNow = isProfileRecentlyActive(profile);
  const cleanInterests = filterDatingInterests(profile.interests);
  const { sharedInterests, reasons } = computeMatchReasons(profile, {
    myInterests: me?.interests || [],
    myCity: me?.city || '',
    myAge: me?.age || null,
  });
  const sharedSet = new Set(sharedInterests.map((s) => s.toLowerCase()));
  const lifestyleBadges = deriveLifestyleBadges(profile);
  const isSelf = Boolean(me?._id && String(me._id) === String(profile._id));

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFF9F6] py-8 sm:py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E9DCE5] text-xs font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition cursor-pointer"
          >
            &larr; Back
          </button>

          {!isSelf && hasToken && (
            <OriginAwareMenu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              align="right"
              menuClassName="w-44"
              trigger={
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="px-4 py-2 rounded-full bg-white border border-[#E9DCE5] text-xs font-semibold text-[#746A75] hover:text-[#29202B] cursor-pointer"
                >
                  Safety Options
                </button>
              }
            >
              <div className="bg-white rounded-2xl border border-[#E9DCE5] shadow-lg p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowReport(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                >
                  Report profile
                </button>
                <HoldToConfirmButton
                  durationMs={900}
                  ringColor="#BE485E"
                  title="Hold to block user"
                  onConfirm={() => {
                    setMenuOpen(false);
                    handleBlock();
                  }}
                  className="w-full justify-start px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Block user
                </HoldToConfirmButton>
              </div>
            </OriginAwareMenu>
          )}
        </div>

        <article className="rounded-[34px] bg-white border border-[#E9DCE5] shadow-[0_22px_58px_-24px_rgba(86,52,79,0.2)] overflow-hidden grid grid-cols-1 md:grid-cols-[400px_1fr]">
          {/* Left Portrait */}
          <div className="relative aspect-[4/5] md:aspect-auto md:min-h-[540px] bg-[#F3E8EF] overflow-hidden">
            <motion.img
              src={photoSrc}
              alt={profile.name}
              onError={() => setImgFailed(true)}
              initial={{ scale: 1.04 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full object-cover object-[center_22%]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#29202B]/70 via-transparent to-transparent md:hidden" />

            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              {profile.isVerified && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/95 text-[#56344F] text-xs font-bold shadow-xs">
                  <CheckCircleIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                  Verified
                </span>
              )}
              {onlineNow && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#29202B]/65 text-white text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Recently active
                </span>
              )}
            </div>
          </div>

          {/* Right Profile Details */}
          <div className="p-6 sm:p-9 flex flex-col justify-between gap-7">
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-5xl text-[#29202B] leading-tight">
                  {profile.name}
                  {visibleAge ? `, ${visibleAge}` : ''}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#746A75] mt-2">
                  {visibleCity && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPinIcon className="w-4 h-4 text-[#D96B88]" />
                      {visibleCity}
                    </span>
                  )}
                  {profile.profession && !/^(mern|full[- ]?stack|node|react)\b/i.test(profile.profession.trim()) && (
                    <span className="inline-flex items-center gap-1.5">
                      <BriefcaseIcon className="w-4 h-4 text-[#56344F]" />
                      {profile.profession}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#56344F] mb-2">
                  About {profile.name?.split(' ')[0]}
                </h2>
                <p className="text-sm sm:text-[15px] text-[#29202B]/88 leading-relaxed">
                  {getSafeBioSnippet(profile)}
                </p>
              </div>

              {reasons.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-[#E9DCE5]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <SparklesIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#56344F]">
                      What You Have in Common
                    </h2>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#29202B]/85">
                    {reasons.map((r) => (
                      <li key={r} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {cleanInterests.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#56344F] mb-2.5">
                    Interests &amp; Passions
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {cleanInterests.map((tag) => {
                      const shared = sharedSet.has(tag.toLowerCase());
                      return (
                        <span
                          key={tag}
                          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                            shared
                              ? 'bg-[#D96B88] text-white border-[#D96B88]'
                              : 'bg-[#F3E8EF]/80 text-[#56344F] border-[#E9DCE5]'
                          }`}
                        >
                          {shared && <HeartGlyph className="w-3 h-3 text-white" />}
                          {tag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {lifestyleBadges.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#56344F] mb-2.5">
                    Snapshot
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {lifestyleBadges.map((b) => (
                      <span
                        key={b.key}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          b.key === 'plan'
                            ? 'bg-[#56344F] text-[#E3C3B0] border-[#56344F] capitalize'
                            : 'bg-[#FFF9F6] text-[#56344F] border-[#E9DCE5]'
                        }`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!isSelf && (
              <div className="pt-5 border-t border-[#E9DCE5] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSwipeAction('left')}
                  className="px-5 py-3 rounded-2xl border border-[#E9DCE5] text-sm font-semibold text-[#56344F] hover:bg-[#F3E8EF] transition cursor-pointer disabled:opacity-45"
                >
                  Pass
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSwipeAction('super')}
                  className="px-5 py-3 rounded-2xl bg-[#FFF9F6] border border-[#E3C3B0] text-sm font-semibold text-[#56344F] hover:bg-[#E3C3B0]/30 inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-45"
                >
                  <StarIcon className="w-4 h-4 text-[#B98E76]" />
                  Super Like
                </button>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className={`px-4 py-3 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                      isSaved
                        ? 'bg-[#F3E8EF] border-[#D96B88]/40 text-[#D96B88]'
                        : 'bg-white border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/40'
                    }`}
                  >
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                  <LiquidHeart
                    liked={liked}
                    pulseKey={likePulseKey}
                    size={24}
                    disabled={liked || busy}
                    onClick={() => handleSwipeAction('right')}
                    ariaLabel={liked ? `Liked ${profile.name}` : `Like ${profile.name}`}
                    fillColor="#D96B88"
                    strokeColor="#D96B88"
                    className={`w-13 h-12 rounded-2xl border-2 transition ${
                      liked
                        ? 'bg-[#F3E8EF] border-[#D96B88]'
                        : 'bg-white border-[#D96B88]/50 hover:border-[#D96B88]'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Report Modal */}
      <AnimatePresence>
        {showReport && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReport(false)}
              className="absolute inset-0 bg-[#29202B]/55 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleReportSubmit}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[26px] bg-white border border-[#E9DCE5] p-6 shadow-2xl space-y-4"
            >
              <h2 className="font-display text-2xl text-[#29202B]">Report {profile.name}</h2>
              <div className="space-y-2">
                {REPORT_REASONS.map((r) => (
                  <label key={r} className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E9DCE5] text-xs cursor-pointer">
                    <input
                      type="radio"
                      name="pub-report"
                      checked={reportReason === r}
                      onChange={() => setReportReason(r)}
                      className="accent-[#D96B88]"
                    />
                    {r}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowReport(false)} className="flex-1 py-2.5 rounded-xl border border-[#E9DCE5] text-xs font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={reportBusy} className="flex-1 py-2.5 rounded-xl bg-[#D96B88] text-white text-xs font-semibold cursor-pointer">
                  {reportBusy ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      <MatchModal
        matchedUser={matchedData?.user}
        matchId={matchedData?.matchId}
        currentUser={me}
        onClose={() => setMatchedData(null)}
      />
    </main>
  );
}

export default PublicProfile;
