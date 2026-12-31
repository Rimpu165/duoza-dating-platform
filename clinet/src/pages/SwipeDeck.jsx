import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  blockUserApi,
  fetchDiscoveryFeed,
  fetchSmartRecommendations,
  reportUserApi,
  sendSwipeAction,
  undoSwipeAction,
} from '../api/discoveryService';
import MatchModal from '../components/MatchModal';
import SwipeCard from '../components/SwipeCard';
import DiscoveryFilterDrawer from '../components/discover/DiscoveryFilterDrawer';
import DiscoveryFilterSidebar from '../components/discover/DiscoveryFilterSidebar';
import DiscoverEmptyState from '../components/discover/DiscoverEmptyState';
import ProfileDetailModal from '../components/discover/ProfileDetailModal';
import TopPickCard from '../components/discover/TopPickCard';
import TopPicksSection from '../components/discover/TopPicksSection';
import {
  CheckCircleIcon,
  HeartGlyph,
  MapPinIcon,
  SparklesIcon,
  StarIcon,
} from '../components/signup/AuthIcons';
import LiquidHeart from '../components/motion/LiquidHeart';
import SkeletonHandoff from '../components/motion/SkeletonHandoff';
import TabPillGlide from '../components/motion/TabPillGlide';
import SearchExpand from '../components/motion/SearchExpand';
import OriginAwareMenu from '../components/motion/OriginAwareMenu';
import HoldToConfirmButton from '../components/motion/HoldToConfirmButton';
import { isProfileRecentlyActive } from '../utils/connectionHelpers';
import {
  computeMatchReasons,
  deriveLifestyleBadges,
  filterDatingInterests,
  getActiveFilterChips,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../utils/discoverHelpers';

const DISCOVERY_CHIPS = [
  { id: 'forYou', label: 'For You' },
  { id: 'nearby', label: 'Nearby' },
  { id: 'recent', label: 'Recently Active' },
  { id: 'compatible', label: 'Compatible' },
];

const DEFAULT_FILTERS = {
  city: '',
  distanceKm: '',
  gender: '',
  minAge: '',
  maxAge: '',
  interests: '',
  relationshipGoal: '',
  recentlyActive: false,
  verifiedOnly: false,
};

const REPORT_REASONS = [
  'Fake profile or impersonation',
  'Inappropriate photos or bio',
  'Harassment or spam',
  'Underage or safety concern',
];

const SUPER_SPARKS = [
  { x: -22, y: -30, delay: 0.02 },
  { x: 22, y: -32, delay: 0.05 },
  { x: 0, y: -40, delay: 0.08 },
  { x: -12, y: -44, delay: 0.04 },
];

const FAVOURITES_STORAGE_KEY = 'duoza_favourites';

function getOppositeGender(gender = '') {
  const clean = String(gender).trim().toLowerCase();
  if (clean === 'male' || clean === 'men') return 'Female';
  if (clean === 'female' || clean === 'women') return 'Male';
  return '';
}

function readSavedFavourites() {
  try {
    const raw = localStorage.getItem(FAVOURITES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function SwipeDeck() {
  const [searchParams, setSearchParams] = useSearchParams();
  const hasToken = Boolean(localStorage.getItem('token'));

  const [cards, setCards] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [history, setHistory] = useState([]);
  const [myCity, setMyCity] = useState('');
  const [myGender, setMyGender] = useState('');
  const [myAge, setMyAge] = useState(null);
  const [myInterests, setMyInterests] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [favourites, setFavourites] = useState(readSavedFavourites);
  const [searchResults, setSearchResults] = useState(null);
  const searchActiveRef = useRef(false);

  const [activeChip, setActiveChip] = useState('forYou');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [applyingFilters, setApplyingFilters] = useState(false);
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const searchCriteria = useMemo(() => {
    const q = searchParams.get('q') || '';
    const city = searchParams.get('city') || '';
    const gender = searchParams.get('gender') || '';
    const minAge = searchParams.get('minAge') || '';
    const maxAge = searchParams.get('maxAge') || '';
    const interests = searchParams.get('interests') || '';
    const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
    const focus = searchParams.get('focus') || '';
    const isActive = Boolean(
      q || city || gender || minAge || maxAge || interests || verifiedOnly || focus
    );
    return { q, city, gender, minAge, maxAge, interests, verifiedOnly, focus, isActive };
  }, [searchParams]);

  const [loading, setLoading] = useState(hasToken);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [matchedData, setMatchedData] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // 'right' | 'left' | 'super' | null
  const [exitDirection, setExitDirection] = useState('left');
  const [likePulseKey, setLikePulseKey] = useState(0);
  const [passPulseKey, setPassPulseKey] = useState(0);
  const [superPulseKey, setSuperPulseKey] = useState(0);
  const inFlightIdsRef = useRef(new Set());
  const pendingTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current);
    };
  }, []);

  const defaultGender = useMemo(() => getOppositeGender(myGender), [myGender]);

  const buildFeedParams = useCallback((chip, filterValues, fallbackCity) => {
    const resolvedSort =
      filterValues.recentlyActive || chip === 'recent'
        ? 'recent'
        : chip === 'compatible'
        ? 'compatible'
        : undefined;

    const resolvedCity =
      filterValues.city.trim() ||
      ((chip === 'nearby' || filterValues.distanceKm) && fallbackCity
        ? fallbackCity
        : undefined);

    return {
      city: resolvedCity,
      gender: filterValues.gender ? filterValues.gender : 'all',
      minAge: filterValues.minAge || undefined,
      maxAge: filterValues.maxAge || undefined,
      interests: filterValues.interests.trim() || undefined,
      verifiedOnly: filterValues.verifiedOnly ? 'true' : undefined,
      sortBy: resolvedSort,
    };
  }, []);

  const applyClientRefinements = useCallback((list, filterValues) => {
    const goal = filterValues.relationshipGoal?.trim().toLowerCase();
    if (!goal) return list;
    const keyword = goal.split(' ')[0];
    const goalMatches = list.filter((u) => {
      const haystack = `${u.bio || ''} ${(u.interests || []).join(' ')}`.toLowerCase();
      return haystack.includes(keyword);
    });
    return goalMatches.length > 0 ? goalMatches : list;
  }, []);

  const loadProfiles = useCallback(
    async (chip = activeChip, filterValues = filters, fallbackCity = myCity) => {
      try {
        setLoading(true);
        setApplyingFilters(true);
        setError(null);
        const queryParams = buildFeedParams(chip, filterValues, fallbackCity);
        const [profiles, recs] = await Promise.all([
          fetchDiscoveryFeed(queryParams),
          fetchSmartRecommendations(queryParams).catch(() => []),
        ]);
        setCards(applyClientRefinements(profiles, filterValues));
        setRecommendations(recs);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load profiles.');
      } finally {
        setLoading(false);
        setApplyingFilters(false);
      }
    },
    [activeChip, filters, myCity, buildFeedParams, applyClientRefinements]
  );

  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    Promise.all([
      api.get('/users/profile').catch(() => ({ data: { user: null } })),
      api.get('/users/preferences').catch(() => ({ data: { preferences: {} } })),
    ])
      .then(([profRes, prefRes]) => {
        if (!active) return null;
        const user = profRes.data?.user;
        const userCity = user?.city || '';
        const userGender = user?.gender || '';
        const userAge = user?.age || null;
        const userInterests = Array.isArray(user?.interests) ? user.interests : [];
        const prefs = prefRes.data?.preferences || {};
        const initialGender = prefs.gender || getOppositeGender(userGender);
        const initialFilters = {
          ...DEFAULT_FILTERS,
          city: prefs.city || '',
          gender: initialGender,
          minAge: prefs.minAge ? String(prefs.minAge) : '',
          maxAge: prefs.maxAge ? String(prefs.maxAge) : '',
          interests: Array.isArray(prefs.interests) ? prefs.interests.join(', ') : '',
        };
        setCurrentUser(user || null);
        setMyCity(userCity);
        setMyGender(userGender);
        setMyAge(userAge);
        setMyInterests(userInterests);
        setFilters(initialFilters);

        const initialQuery = buildFeedParams('forYou', initialFilters, userCity);
        return Promise.all([
          fetchDiscoveryFeed(initialQuery),
          fetchSmartRecommendations(initialQuery).catch(() => []),
        ]);
      })
      .then((res) => {
        if (!active || !res) return;
        const [profiles, recs] = res;
        if (!searchActiveRef.current) {
          setCards(profiles);
        }
        setRecommendations(recs);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load profiles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasToken, buildFeedParams]);

  // Run search when arriving from Navbar search modal or inline search bar
  useEffect(() => {
    searchActiveRef.current = searchCriteria.isActive;
    if (!hasToken || !searchCriteria.isActive) return undefined;

    let active = true;
    const runModalSearch = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await api.get('/users/search', {
          params: {
            q: searchCriteria.q || undefined,
            city: searchCriteria.city || undefined,
            gender: searchCriteria.gender || undefined,
            minAge: searchCriteria.minAge || undefined,
            maxAge: searchCriteria.maxAge || undefined,
            interests: searchCriteria.interests || undefined,
            verifiedOnly: searchCriteria.verifiedOnly ? 'true' : undefined,
            page: 1,
            limit: 24,
          },
        });
        if (!active) return;

        let found = data.users || [];
        if (searchCriteria.focus) {
          const focused = found.find((u) => String(u._id) === String(searchCriteria.focus));
          if (focused) {
            found = [...found.filter((u) => String(u._id) !== String(searchCriteria.focus)), focused];
          }
        }
        setSearchResults(found);
        setCards(found);
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Unable to run search.');
      } finally {
        if (active) setLoading(false);
      }
    };

    runModalSearch();
    return () => {
      active = false;
    };
  }, [hasToken, searchCriteria]);

  const handleOpenSearchModal = () => {
    window.dispatchEvent(new Event('duoza:open-search'));
  };

  const handleClearSearch = () => {
    setSearchParams({}, { replace: true });
    setSearchResults(null);
    loadProfiles(activeChip, filters, myCity);
  };

  const handleToggleFavourite = useCallback((user) => {
    if (!user?._id) return;
    setFavourites((prev) => {
      const exists = prev.includes(user._id);
      const next = exists ? prev.filter((id) => id !== user._id) : [...prev, user._id];
      try {
        localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      toast.info(exists ? `Removed ${user.name} from saved profiles.` : `Saved ${user.name}!`);
      return next;
    });
  }, []);

  const handleChipSelect = (chipId) => {
    setActiveChip(chipId);
    if (chipId === 'nearby' && !filters.city.trim() && !myCity) {
      toast.info('Add your city in Profile or Filters to narrow nearby matches.');
    }
    loadProfiles(chipId, filters, myCity);
  };

  const handleSavePreferences = async () => {
    try {
      await api.put('/users/preferences', {
        city: filters.city,
        gender: filters.gender,
        minAge: filters.minAge,
        maxAge: filters.maxAge,
        interests: filters.interests,
      });
      toast.success('Discovery preferences saved!');
    } catch {
      toast.error('Unable to save preferences.');
    }
  };

  const handleResetFilters = () => {
    const resetValues = {
      ...DEFAULT_FILTERS,
      gender: getOppositeGender(myGender),
    };
    setFilters(resetValues);
    setActiveChip('forYou');
    loadProfiles('forYou', resetValues, myCity);
    toast.info('Filters reset.');
  };

  const handleRemoveFilterChip = (chip) => {
    let next = { ...filters };
    if (chip.key === 'gender') next.gender = defaultGender;
    else if (chip.key === 'age') {
      next.minAge = '';
      next.maxAge = '';
    } else if (chip.key === 'city') next.city = '';
    else if (chip.key === 'distanceKm') next.distanceKm = '';
    else if (chip.key === 'relationshipGoal') next.relationshipGoal = '';
    else if (chip.key === 'verifiedOnly') next.verifiedOnly = false;
    else if (chip.key === 'recentlyActive') next.recentlyActive = false;
    else if (chip.interest) {
      const remaining = filters.interests
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t && t.toLowerCase() !== chip.interest.toLowerCase());
      next.interests = remaining.join(', ');
    }
    setFilters(next);
    loadProfiles(activeChip, next, myCity);
  };

  const removeCardLocally = useCallback((targetUserId) => {
    setCards((prev) => prev.filter((c) => c._id !== targetUserId));
    setRecommendations((prev) => prev.filter((c) => c._id !== targetUserId));
    setSearchResults((prev) =>
      Array.isArray(prev) ? prev.filter((c) => c._id !== targetUserId) : prev
    );
  }, []);

  const handleSwipe = useCallback(
    async (targetUserId, direction, { immediate = false } = {}) => {
      if (!targetUserId || inFlightIdsRef.current.has(targetUserId)) return;

      const swipedCard =
        cards.find((c) => c._id === targetUserId) ||
        recommendations.find((r) => r._id === targetUserId) ||
        cards[cards.length - 1];
      if (!swipedCard) return;

      inFlightIdsRef.current.add(targetUserId);
      setBusyAction(true);
      setSafetyMenuOpen(false);
      setExitDirection(direction);

      if (direction === 'right') setLikePulseKey((k) => k + 1);
      else if (direction === 'left') setPassPulseKey((k) => k + 1);
      else if (direction === 'super') setSuperPulseKey((k) => k + 1);

      const isTopActiveCard = Boolean(cards[cards.length - 1]?._id === targetUserId);
      const runCommit = () => {
        setPendingAction(null);
        setHistory((prev) => [...prev, { card: swipedCard, direction }]);
        removeCardLocally(targetUserId);
      };

      if (!immediate && isTopActiveCard) {
        setPendingAction(direction);
        pendingTimerRef.current = setTimeout(runCommit, 180);
      } else {
        runCommit();
      }

      const actionLabel =
        direction === 'super'
          ? `Super Liked ${swipedCard.name}!`
          : direction === 'right'
          ? `Liked ${swipedCard.name}`
          : `Passed on ${swipedCard.name}`;
      setFeedback(actionLabel);

      try {
        const res = await sendSwipeAction(targetUserId, direction);
        if (res.isMatch && res.matchedUser) {
          setMatchedData({
            user: res.matchedUser,
            matchId: res.matchId || res.match?._id || null,
          });
        } else if (direction === 'super') {
          toast.success(`Super Like sent to ${swipedCard.name}!`);
        } else if (direction === 'right') {
          toast.success(`Liked ${swipedCard.name}!`);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to record action.');
      } finally {
        inFlightIdsRef.current.delete(targetUserId);
        setBusyAction(false);
      }
    },
    [cards, recommendations, removeCardLocally]
  );

  const handleHideProfile = useCallback(
    (profile) => {
      if (!profile?._id) return;
      handleSwipe(profile._id, 'left');
      toast.info(`${profile.name} hidden from your deck.`);
    },
    [handleSwipe]
  );

  const handleBlockProfile = useCallback(
    async (profile) => {
      if (!profile?._id) return;
      try {
        await blockUserApi(profile._id);
        removeCardLocally(profile._id);
        setSafetyMenuOpen(false);
        toast.info(`${profile.name} blocked safely.`);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to block user.');
      }
    },
    [removeCardLocally]
  );

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget?._id) return;
    try {
      setReportSubmitting(true);
      await reportUserApi(reportTarget._id, reportReason);
      toast.success('Report submitted to our safety team.');
      removeCardLocally(reportTarget._id);
      setReportTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to submit report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleProfileAction = useCallback(
    (profile, direction) => {
      if (!profile?._id) return;
      handleSwipe(profile._id, direction);
    },
    [handleSwipe]
  );

  const handleUndo = useCallback(async () => {
    if (!history.length || busyAction) return;
    const last = history[history.length - 1];

    setHistory((prev) => prev.slice(0, -1));
    setCards((prev) => [...prev, last.card]);
    setFeedback(`Brought back ${last.card.name}`);

    try {
      await undoSwipeAction(last.card._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to undo swipe.');
    }
  }, [history, busyAction]);

  const topCard = cards[cards.length - 1];
  const visibleCards = cards.slice(-2);

  // Keyboard shortcuts
  useEffect(() => {
    if (!hasToken || showFilters || selectedProfile || matchedData || reportTarget) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!topCard || loading || busyAction) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSwipe(topCard._id, 'left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSwipe(topCard._id, 'right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleSwipe(topCard._id, 'super');
      } else if (e.key.toLowerCase() === 'z' && history.length > 0) {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hasToken,
    showFilters,
    selectedProfile,
    matchedData,
    reportTarget,
    topCard,
    loading,
    busyAction,
    history.length,
    handleSwipe,
    handleUndo,
  ]);

  const appliedChips = useMemo(
    () => getActiveFilterChips(filters, defaultGender),
    [filters, defaultGender]
  );

  const activeFilterCount = appliedChips.length;

  const { topPicks, recentlyActiveList, nearbySinglesList } = useMemo(() => {
    const usedIds = new Set(visibleCards.map((c) => String(c._id)));
    if (currentUser?._id) usedIds.add(String(currentUser._id));

    const picks = [];
    for (const r of recommendations) {
      if (!r?._id) continue;
      const id = String(r._id);
      if (usedIds.has(id)) continue;
      usedIds.add(id);
      picks.push(r);
      if (picks.length === 3) break;
    }

    const fallbackPool = cards.slice(0, -2);
    if (picks.length < 3) {
      const sortedFallback = fallbackPool
        .slice()
        .sort((a, b) => (b.compatibilityScore || 0) - (a.compatibilityScore || 0));
      for (const c of sortedFallback) {
        if (!c?._id) continue;
        const id = String(c._id);
        if (usedIds.has(id)) continue;
        usedIds.add(id);
        picks.push(c);
        if (picks.length === 3) break;
      }
    }

    const enrichedPicks = picks.slice(0, 3);

    const remaining = fallbackPool.filter((c) => !usedIds.has(String(c._id)));

    const nearby = myCity
      ? remaining
          .filter((c) => (c.city || '').toLowerCase() === myCity.toLowerCase())
          .slice(0, 3)
      : [];
    nearby.forEach((p) => usedIds.add(String(p._id)));

    const recent = remaining
      .filter((c) => !usedIds.has(String(c._id)))
      .slice()
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.updatedAt || a.createdAt || 0).getTime()
      )
      .slice(0, 3);

    return {
      topPicks: enrichedPicks,
      nearbySinglesList: nearby,
      recentlyActiveList: recent,
    };
  }, [visibleCards, recommendations, cards, myCity, currentUser]);

  const topCardMeta = useMemo(() => {
    if (!topCard) return null;
    const { sharedInterests, reasons } = computeMatchReasons(topCard, {
      myInterests,
      myCity,
      myAge,
    });
    return {
      visibleAge: getVisibleAge(topCard),
      visibleCity: getVisibleCity(topCard),
      onlineNow: isProfileRecentlyActive(topCard),
      sharedInterests,
      reasons,
      cleanInterests: filterDatingInterests(topCard.interests).slice(0, 6),
      lifestyleBadges: deriveLifestyleBadges(topCard),
    };
  }, [topCard, myInterests, myCity, myAge]);

  if (!hasToken) {
    return (
      <main className="min-h-[calc(100vh-8rem)] bg-[#FFF9F6] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full p-8 sm:p-10 bg-white rounded-[32px] shadow-[0_24px_60px_-20px_rgba(86,52,79,0.18)] border border-[#E9DCE5] text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D96B88] text-white flex items-center justify-center shadow-md shadow-[#D96B88]/30 mb-4">
            <HeartGlyph className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl text-[#29202B]">
            Find Someone Worth Knowing.
          </h1>
          <p className="text-sm text-[#746A75] mt-2 leading-relaxed">
            Sign in to discover genuine people, explore shared interests, and spark meaningful connections.
          </p>
          <div className="mt-7 flex flex-col gap-2.5">
            <Link
              to="/login"
              className="w-full py-3.5 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_10px_24px_-10px_rgba(217,107,136,0.5)] transition"
            >
              Sign In to Continue
            </Link>
            <Link
              to="/signup"
              className="w-full py-3 rounded-2xl bg-[#F3E8EF] text-[#56344F] text-sm font-semibold hover:bg-[#56344F] hover:text-white transition"
            >
              Create Free Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFF9F6] pb-20 relative overflow-x-clip">
      <div className="pointer-events-none absolute top-0 left-1/4 w-96 h-96 rounded-full bg-[#F3E8EF]/90 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
        {/* 1. Discovery Header */}
        <header className="flex flex-col gap-5 pb-6 border-b border-[#E9DCE5]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E9DCE5] text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.14em]">
                <SparklesIcon className="w-3.5 h-3.5" />
                Curated Discovery
              </span>
              <h1 className="font-display text-3xl sm:text-5xl text-[#29202B] tracking-tight mt-3 leading-[1.08]">
                Find Someone{' '}
                <span className="italic text-[#D96B88]">Worth Knowing.</span>
              </h1>
              <p className="text-sm sm:text-[15px] text-[#746A75] mt-2 leading-relaxed">
                Discover people who share your interests, values and lifestyle.
              </p>
            </div>

            {/* Expandable Search + Filters + Clear */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="bg-white border border-[#E9DCE5] rounded-full shadow-2xs">
                <SearchExpand onOpenFullModal={handleOpenSearchModal} />
              </div>

              <button
                type="button"
                onClick={() => setShowFilters(true)}
                className={`lg:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-[#56344F] border-[#56344F] text-white'
                    : 'bg-white border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/50'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                </svg>
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 w-4.5 h-4.5 rounded-full bg-[#D96B88] text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {(activeFilterCount > 0 || searchCriteria.isActive) && (
                <button
                  type="button"
                  onClick={() => {
                    if (searchCriteria.isActive) handleClearSearch();
                    if (activeFilterCount > 0) handleResetFilters();
                  }}
                  className="px-3.5 py-2 rounded-full text-xs font-semibold text-[#D96B88] hover:bg-[#F3E8EF] transition cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Animated Discovery Tabs */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <TabPillGlide
                items={DISCOVERY_CHIPS}
                activeId={activeChip}
                onSelect={handleChipSelect}
                layoutId="discover-filter-pill"
              />
            </div>

            <p className="hidden sm:block text-xs text-[#746A75]">
              Showing <strong className="text-[#29202B]">{cards.length}</strong> profile{cards.length === 1 ? '' : 's'}
            </p>
          </div>

          {/* Applied Filter Chips */}
          {appliedChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#746A75]">
                Active:
              </span>
              {appliedChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleRemoveFilterChip(chip)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E9DCE5] text-[11.5px] font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true" className="text-xs leading-none opacity-70">&times;</span>
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Search Results Notice */}
        {searchCriteria.isActive && (
          <div className="mt-5 p-4 rounded-2xl bg-white border border-[#D96B88]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#D96B88]">
                Active Search
              </p>
              <p className="text-xs sm:text-sm font-semibold text-[#29202B] truncate mt-0.5">
                {[
                  searchCriteria.q && `"${searchCriteria.q}"`,
                  searchCriteria.city,
                  searchCriteria.gender,
                  (searchCriteria.minAge || searchCriteria.maxAge) &&
                    `Ages ${searchCriteria.minAge || '18'}–${searchCriteria.maxAge || '99'}`,
                  searchCriteria.interests,
                  searchCriteria.verifiedOnly && 'Verified only',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Filtered search'}{' '}
                <span className="font-normal text-[#746A75]">
                  ({Array.isArray(searchResults) ? searchResults.length : 0} shown)
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenSearchModal}
                className="px-3.5 py-2 rounded-full bg-[#F3E8EF] text-[#56344F] text-xs font-bold hover:bg-[#56344F] hover:text-white transition cursor-pointer"
              >
                Refine
              </button>
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3.5 py-2 rounded-full border border-[#E9DCE5] text-[#746A75] text-xs font-semibold hover:text-[#D96B88] transition cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Error Banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-5 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2.5"
            >
              <p className="text-rose-700 font-semibold text-xs">{error}</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => loadProfiles(activeChip, filters, myCity)}
                  className="px-4 py-1.5 rounded-full bg-white border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  Try Again
                </button>
                <Link
                  to="/login"
                  className="px-4 py-1.5 rounded-full bg-[#D96B88] text-white text-xs font-semibold"
                >
                  Sign In
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 2. Two-Column Desktop Layout: Filter Sidebar + Main Profile Discovery */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[286px_1fr] gap-8 items-start">
          {/* Desktop Compact Filter Sidebar */}
          <DiscoveryFilterSidebar
            filters={filters}
            myCity={myCity}
            activeCount={activeFilterCount}
            applying={applyingFilters}
            onChange={setFilters}
            onApply={() => loadProfiles(activeChip, filters, myCity)}
            onReset={handleResetFilters}
            onSavePreferences={handleSavePreferences}
          />

          {/* Main Discovery Stage */}
          <section className="min-w-0 flex flex-col items-center">
            <SkeletonHandoff
              loading={loading}
              className="w-full"
              skeleton={
                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,430px)_minmax(240px,1fr)] gap-6 items-stretch max-w-[430px] xl:max-w-none mx-auto">
                  <div className="w-full h-[540px] rounded-[32px] bg-white border border-[#E9DCE5] animate-pulse" />
                  <div className="hidden xl:block rounded-[32px] bg-white border border-[#E9DCE5] animate-pulse" />
                </div>
              }
            >
              {visibleCards.length > 0 && topCard ? (
                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,430px)_minmax(260px,1fr)] gap-6 items-stretch max-w-[430px] xl:max-w-none mx-auto">
                  {/* Large Portrait Swipe Card */}
                  <div className="relative w-full h-[520px] sm:h-[560px]">
                    <AnimatePresence initial={false} custom={exitDirection}>
                      {visibleCards.map((user, idx) => {
                        const isTopCard = idx === visibleCards.length - 1;
                        return (
                          <SwipeCard
                            key={user._id}
                            user={user}
                            onSwipe={(id, dir) => handleSwipe(id, dir, { immediate: true })}
                            isTop={isTopCard}
                            exitDirection={exitDirection}
                            pendingAction={isTopCard ? pendingAction : null}
                            myInterests={myInterests}
                            myCity={myCity}
                            myAge={myAge}
                            isFavourite={favourites.includes(user._id)}
                            onToggleFavourite={handleToggleFavourite}
                            onOpenDetails={(profile) => setSelectedProfile(profile)}
                            disabled={busyAction}
                          />
                        );
                      })}
                    </AnimatePresence>
                  </div>

                  {/* Desktop Companion Context Panel (Replaces Empty Whitespace) */}
                  <aside className="hidden xl:flex flex-col justify-between rounded-[30px] bg-white border border-[#E9DCE5] p-6 shadow-[0_14px_38px_-24px_rgba(86,52,79,0.2)]">
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="font-display text-2xl text-[#29202B] truncate">
                              {topCard.name}
                              {topCardMeta?.visibleAge ? `, ${topCardMeta.visibleAge}` : ''}
                            </h2>
                            {topCard.isVerified && (
                              <CheckCircleIcon className="w-4.5 h-4.5 text-[#D96B88] shrink-0" />
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#746A75]">
                            {topCardMeta?.visibleCity && (
                              <span className="inline-flex items-center gap-1">
                                <MapPinIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                                {topCardMeta.visibleCity}
                              </span>
                            )}
                            {topCardMeta?.onlineNow && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Recently active
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Trust & Safety Menu */}
                        <OriginAwareMenu
                          open={safetyMenuOpen}
                          onClose={() => setSafetyMenuOpen(false)}
                          align="right"
                          menuClassName="w-44"
                          trigger={
                            <button
                              type="button"
                              aria-label="Safety and privacy options"
                              onClick={() => setSafetyMenuOpen((prev) => !prev)}
                              className="w-8.5 h-8.5 rounded-full border border-[#E9DCE5] text-[#746A75] hover:text-[#29202B] hover:bg-[#FFF9F6] flex items-center justify-center cursor-pointer"
                            >
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 6a1.75 1.75 0 110-3.5A1.75 1.75 0 0112 6zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5zm0 7.75a1.75 1.75 0 110-3.5 1.75 1.75 0 010 3.5z" />
                              </svg>
                            </button>
                          }
                        >
                          <div className="bg-white rounded-2xl border border-[#E9DCE5] shadow-[0_18px_40px_-14px_rgba(41,32,43,0.24)] p-1.5 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSafetyMenuOpen(false);
                                handleHideProfile(topCard);
                              }}
                              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                            >
                              Hide from deck
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSafetyMenuOpen(false);
                                setReportTarget(topCard);
                              }}
                              className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                            >
                              Report profile
                            </button>
                            <HoldToConfirmButton
                              durationMs={900}
                              ringColor="#BE485E"
                              title="Hold to block user"
                              onConfirm={() => handleBlockProfile(topCard)}
                              className="w-full justify-start px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Block user
                            </HoldToConfirmButton>
                          </div>
                        </OriginAwareMenu>
                      </div>

                      {/* Personal Story / Bio */}
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-1.5">
                          In Their Words
                        </p>
                        <p className="text-sm text-[#29202B]/85 leading-relaxed">
                          {getSafeBioSnippet(topCard)}
                        </p>
                      </div>

                      {/* Shared Reasons */}
                      {topCardMeta?.reasons?.length > 0 && (
                        <div className="p-4 rounded-2xl bg-[#FFF9F6] border border-[#E9DCE5]">
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                            Why You Might Click
                          </p>
                          <ul className="space-y-1.5 text-xs text-[#29202B]/85">
                            {topCardMeta.reasons.map((reason) => (
                              <li key={reason} className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] shrink-0" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Interests (Dating Only) */}
                      {topCardMeta?.cleanInterests?.length > 0 && (
                        <div>
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                            Interests
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {topCardMeta.cleanInterests.map((tag) => {
                              const isShared = topCardMeta.sharedInterests.some(
                                (s) => s.toLowerCase() === tag.toLowerCase()
                              );
                              return (
                                <span
                                  key={tag}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                    isShared
                                      ? 'bg-[#D96B88] text-white border-[#D96B88]'
                                      : 'bg-[#F3E8EF]/75 text-[#56344F] border-[#E9DCE5]'
                                  }`}
                                >
                                  {tag}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Lifestyle Badges */}
                      {topCardMeta?.lifestyleBadges?.length > 0 && (
                        <div>
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                            Lifestyle
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {topCardMeta.lifestyleBadges.map((item) => (
                              <span
                                key={item.key}
                                className="px-2.5 py-1 rounded-full bg-white border border-[#E9DCE5] text-[11px] font-medium text-[#746A75]"
                              >
                                {item.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-5 mt-5 border-t border-[#E9DCE5] flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedProfile(topCard)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#56344F] hover:bg-[#3E2339] text-white text-xs font-semibold transition cursor-pointer"
                      >
                        View Full Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFavourite(topCard)}
                        className={`py-2.5 px-4 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                          favourites.includes(topCard._id)
                            ? 'bg-[#F3E8EF] border-[#D96B88]/40 text-[#D96B88]'
                            : 'bg-white border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/40'
                        }`}
                      >
                        {favourites.includes(topCard._id) ? 'Saved' : 'Save'}
                      </button>
                    </div>
                  </aside>
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[460px]">
                  <DiscoverEmptyState
                    onRefresh={() => loadProfiles(activeChip, filters, myCity)}
                    onAdjustFilters={() => setShowFilters(true)}
                    activeFilterCount={activeFilterCount}
                  />
                </div>
              )}
            </SkeletonHandoff>

            {/* Premium Floating Action Dock: Undo, Pass, Super Like, Like (Larger), Save */}
            {(visibleCards.length > 0 || history.length > 0 || loading) && (
              <div className="mt-7 flex flex-col items-center gap-3 w-full max-w-[430px] xl:max-w-none xl:items-start">
                <div className="relative flex items-center justify-center gap-3.5 sm:gap-4.5 px-5 py-3 rounded-full bg-white/95 backdrop-blur-xs border border-[#E9DCE5] shadow-[0_18px_40px_-16px_rgba(86,52,79,0.26)]">
                  {history.length > 0 && (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.07 }}
                      whileTap={{ scale: 0.9 }}
                      aria-label="Undo last swipe"
                      title="Undo (Z)"
                      onClick={handleUndo}
                      disabled={busyAction}
                      className="w-11 h-11 rounded-full bg-[#FFF9F6] border border-[#E9DCE5] text-[#746A75] hover:text-[#56344F] hover:bg-[#F3E8EF] flex items-center justify-center transition cursor-pointer disabled:opacity-40"
                    >
                      <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
                      </svg>
                    </motion.button>
                  )}

                  {/* Pass with subtle squash */}
                  <motion.button
                    key={passPulseKey > 0 ? `pass-${passPulseKey}` : 'pass-idle'}
                    type="button"
                    whileHover={busyAction ? undefined : { scale: 1.07 }}
                    whileTap={busyAction ? undefined : { scale: 0.84 }}
                    animate={passPulseKey > 0 ? { scale: [1, 0.84, 1.06, 1] } : undefined}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    aria-label="Pass profile"
                    title="Pass (←)"
                    onClick={() => topCard && handleSwipe(topCard._id, 'left')}
                    disabled={!topCard || loading || busyAction}
                    className="w-13 h-13 rounded-full bg-white border border-[#E9DCE5] text-[#56344F] hover:bg-[#F3E8EF] hover:border-[#56344F]/35 flex items-center justify-center shadow-[0_8px_20px_-10px_rgba(86,52,79,0.22)] transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2.3} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </motion.button>

                  {/* Super Like with champagne glow & subtle star sparks */}
                  <div className="relative">
                    <motion.button
                      key={superPulseKey > 0 ? `super-${superPulseKey}` : 'super-idle'}
                      type="button"
                      whileHover={busyAction ? undefined : { scale: 1.08 }}
                      whileTap={busyAction ? undefined : { scale: 0.86 }}
                      animate={
                        superPulseKey > 0
                          ? { scale: [1, 1.22, 0.94, 1], rotate: [0, -10, 8, 0] }
                          : undefined
                      }
                      transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                      aria-label="Super Like profile"
                      title="Super Like (↑)"
                      onClick={() => topCard && handleSwipe(topCard._id, 'super')}
                      disabled={!topCard || loading || busyAction}
                      className="w-13 h-13 rounded-full bg-[#FFF9F6] border border-[#E3C3B0] text-[#B98E76] hover:bg-[#E3C3B0]/28 hover:text-[#56344F] flex items-center justify-center shadow-[0_10px_24px_-10px_rgba(200,154,103,0.5)] transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                    >
                      <StarIcon className="w-5.5 h-5.5" />
                    </motion.button>

                    <AnimatePresence>
                      {superPulseKey > 0 && (
                        <span
                          key={`sparks-${superPulseKey}`}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          aria-hidden="true"
                        >
                          {SUPER_SPARKS.map((s, idx) => (
                            <motion.span
                              key={idx}
                              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                              animate={{
                                x: s.x,
                                y: s.y,
                                scale: [0, 1.15, 0],
                                opacity: [0, 1, 0],
                              }}
                              transition={{ duration: 0.65, delay: s.delay, ease: 'easeOut' }}
                              className="absolute w-2 h-2 rounded-xs rotate-45 bg-[#E3C3B0]"
                            />
                          ))}
                        </span>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Primary Like — larger visual priority with Liquid Heart burst */}
                  <LiquidHeart
                    liked={false}
                    pulseKey={likePulseKey}
                    size={30}
                    disabled={!topCard || loading || busyAction}
                    onClick={() => topCard && handleSwipe(topCard._id, 'right')}
                    ariaLabel="Like profile"
                    title="Like (→)"
                    fillColor="#D96B88"
                    strokeColor="#D96B88"
                    className="w-16 h-16 rounded-full bg-white border-2 border-[#D96B88]/55 hover:border-[#D96B88] shadow-[0_14px_30px_-10px_rgba(217,107,136,0.48)] transition-colors"
                  />

                  {/* Save Profile Bookmark */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.84 }}
                    animate={
                      topCard && favourites.includes(topCard._id)
                        ? { scale: [1, 1.16, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.25 }}
                    onClick={() => topCard && handleToggleFavourite(topCard)}
                    disabled={!topCard || loading}
                    aria-label={
                      topCard && favourites.includes(topCard._id)
                        ? 'Remove saved profile'
                        : 'Save profile'
                    }
                    title={
                      topCard && favourites.includes(topCard._id)
                        ? 'Saved'
                        : 'Save profile'
                    }
                    className={`w-12 h-12 rounded-full border flex items-center justify-center shadow-[0_8px_20px_-10px_rgba(86,52,79,0.2)] transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
                      topCard && favourites.includes(topCard._id)
                        ? 'bg-[#D96B88] border-[#D96B88] text-white'
                        : 'bg-[#FFF9F6] border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/50 hover:text-[#D96B88]'
                    }`}
                  >
                    {topCard && favourites.includes(topCard._id) ? (
                      <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M6.32 2.577a49.255 49.255 0 0111.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 01-1.085.67L12 18.089l-7.165 3.583A.75.75 0 013.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93z" />
                      </svg>
                    ) : (
                      <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                      </svg>
                    )}
                  </motion.button>
                </div>

                <div className="text-[11px] text-[#746A75] px-1">
                  {feedback ? (
                    <span className="px-3 py-1 rounded-full bg-[#F3E8EF] text-[#56344F] font-semibold">
                      {feedback}
                    </span>
                  ) : (
                    <span className="hidden sm:inline">
                      Swipe or use keys: <strong className="text-[#29202B]">←</strong> Pass &middot;{' '}
                      <strong className="text-[#29202B]">↑</strong> Super Like &middot;{' '}
                      <strong className="text-[#D96B88]">→</strong> Like
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Search Results Grid */}
        {searchCriteria.isActive && Array.isArray(searchResults) && searchResults.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E9DCE5]">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#29202B]">
                  Matching Profiles
                </h2>
                <p className="text-xs text-[#746A75] mt-0.5">
                  Profiles matching your current search.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-4 py-2 rounded-full bg-white border border-[#E9DCE5] text-xs font-semibold text-[#D96B88] hover:bg-[#F3E8EF] transition cursor-pointer"
              >
                Show Full Deck
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {searchResults.map((person) => (
                <TopPickCard
                  key={person._id}
                  profile={person}
                  myInterests={myInterests}
                  myCity={myCity}
                  myAge={myAge}
                  disabled={busyAction}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onSuperLike={(p) => handleProfileAction(p, 'super')}
                  onLike={(p) => handleProfileAction(p, 'right')}
                />
              ))}
            </div>
          </section>
        )}

        {/* Curated 3-Card Top Picks Section */}
        {!searchCriteria.isActive && (
          <TopPicksSection
            profiles={topPicks}
            loading={loading}
            myInterests={myInterests}
            myCity={myCity}
            myAge={myAge}
            busy={busyAction}
            onLike={(p) => handleProfileAction(p, 'right')}
          />
        )}

        {/* Nearby Singles */}
        {!searchCriteria.isActive && nearbySinglesList.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#E9DCE5]">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#29202B]">
                  Nearby Singles
                </h2>
                <p className="text-xs text-[#746A75] mt-0.5">
                  Members right in {myCity}.
                </p>
              </div>
              <Link to="/discover/all" className="text-xs font-semibold text-[#D96B88] hover:underline">
                View All &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbySinglesList.map((person) => (
                <TopPickCard
                  key={person._id}
                  profile={person}
                  myInterests={myInterests}
                  myCity={myCity}
                  myAge={myAge}
                  disabled={busyAction}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onSuperLike={(p) => handleProfileAction(p, 'super')}
                  onLike={(p) => handleProfileAction(p, 'right')}
                />
              ))}
            </div>
          </section>
        )}

        {/* Recently Active */}
        {!searchCriteria.isActive && recentlyActiveList.length > 0 && (
          <section className="mt-14 pt-10 border-t border-[#E9DCE5]">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#29202B]">
                  Recently Active
                </h2>
                <p className="text-xs text-[#746A75] mt-0.5">
                  Members ready to spark a genuine conversation.
                </p>
              </div>
              <Link to="/discover/all" className="text-xs font-semibold text-[#56344F] hover:underline">
                View All &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentlyActiveList.map((person) => (
                <TopPickCard
                  key={person._id}
                  profile={person}
                  myInterests={myInterests}
                  myCity={myCity}
                  myAge={myAge}
                  disabled={busyAction}
                  onViewProfile={(p) => setSelectedProfile(p)}
                  onSuperLike={(p) => handleProfileAction(p, 'super')}
                  onLike={(p) => handleProfileAction(p, 'right')}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Tablet/Mobile Filter Drawer */}
      <DiscoveryFilterDrawer
        open={showFilters}
        filters={filters}
        myCity={myCity}
        activeCount={activeFilterCount}
        onChange={setFilters}
        onApply={() => loadProfiles(activeChip, filters, myCity)}
        onReset={handleResetFilters}
        onSavePreferences={handleSavePreferences}
        onClose={() => setShowFilters(false)}
      />

      {/* Profile Detail View */}
      <ProfileDetailModal
        profile={selectedProfile}
        myInterests={myInterests}
        myCity={myCity}
        myAge={myAge}
        isFavourite={Boolean(selectedProfile && favourites.includes(selectedProfile._id))}
        onToggleFavourite={handleToggleFavourite}
        onClose={() => setSelectedProfile(null)}
        onAction={handleProfileAction}
        onHide={handleHideProfile}
        onReport={(p) => setReportTarget(p)}
        onBlock={handleBlockProfile}
        busy={busyAction}
      />

      {/* Report Modal */}
      <AnimatePresence>
        {reportTarget && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Report profile"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReportTarget(null)}
              className="absolute inset-0 bg-[#29202B]/55 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleSubmitReport}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[26px] bg-white border border-[#E9DCE5] p-6 shadow-2xl space-y-4"
            >
              <div>
                <h2 className="font-display text-2xl text-[#29202B]">
                  Report {reportTarget.name}
                </h2>
                <p className="text-xs text-[#746A75] mt-1">
                  Tell our safety team what happened. Reports are private.
                </p>
              </div>
              <div className="space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer transition ${
                      reportReason === reason
                        ? 'bg-[#FFF9F6] border-[#D96B88] text-[#29202B]'
                        : 'bg-white border-[#E9DCE5] text-[#746A75]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={reason}
                      checked={reportReason === reason}
                      onChange={() => setReportReason(reason)}
                      className="accent-[#D96B88]"
                    />
                    {reason}
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E9DCE5] text-xs font-semibold text-[#746A75] hover:bg-[#FFF9F6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Mutual Match Celebration */}
      <MatchModal
        matchedUser={matchedData?.user}
        matchId={matchedData?.matchId}
        currentUser={currentUser}
        onClose={() => setMatchedData(null)}
      />
    </main>
  );
}

export default SwipeDeck;
