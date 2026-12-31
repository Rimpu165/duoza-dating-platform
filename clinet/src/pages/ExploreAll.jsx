import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { sendSwipeAction } from '../api/discoveryService';
import MatchModal from '../components/MatchModal';
import DiscoveryFilterDrawer from '../components/discover/DiscoveryFilterDrawer';
import DiscoveryFilterSidebar from '../components/discover/DiscoveryFilterSidebar';
import TopPickCard from '../components/discover/TopPickCard';
import TabPillGlide from '../components/motion/TabPillGlide';
import { AlertCircleIcon, HeartGlyph, SparklesIcon } from '../components/signup/AuthIcons';
import { getActiveFilterChips } from '../utils/discoverHelpers';

const PAGE_LIMIT = 9;
const FAVOURITES_STORAGE_KEY = 'duoza_favourites';

const SORT_TABS = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'newest', label: 'Newest Members' },
  { id: 'recent', label: 'Recently Active' },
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

function readSavedFavourites() {
  try {
    const raw = localStorage.getItem(FAVOURITES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function dedupeById(list = [], excludeId = '') {
  const seen = new Set();
  const excluded = excludeId ? String(excludeId) : '';
  const out = [];
  for (const item of list) {
    if (!item?._id) continue;
    const id = String(item._id);
    if (id === excluded || seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

function parseFiltersFromParams(sp) {
  return {
    city: sp.get('city') || '',
    distanceKm: sp.get('distanceKm') || '',
    gender: sp.get('gender') || '',
    minAge: sp.get('minAge') || '',
    maxAge: sp.get('maxAge') || '',
    interests: sp.get('interests') || '',
    relationshipGoal: sp.get('relationshipGoal') || '',
    recentlyActive: sp.get('recentlyActive') === 'true',
    verifiedOnly: sp.get('verifiedOnly') === 'true',
  };
}

function buildSearchParamsFromState(q, sortBy, filters) {
  const next = new URLSearchParams();
  if (q.trim()) next.set('q', q.trim());
  if (sortBy && sortBy !== 'recommended') next.set('sortBy', sortBy);
  if (filters.city.trim()) next.set('city', filters.city.trim());
  if (filters.distanceKm) next.set('distanceKm', String(filters.distanceKm));
  if (filters.gender) next.set('gender', filters.gender);
  if (filters.minAge) next.set('minAge', String(filters.minAge));
  if (filters.maxAge) next.set('maxAge', String(filters.maxAge));
  if (filters.interests.trim()) next.set('interests', filters.interests.trim());
  if (filters.relationshipGoal) next.set('relationshipGoal', filters.relationshipGoal);
  if (filters.recentlyActive) next.set('recentlyActive', 'true');
  if (filters.verifiedOnly) next.set('verifiedOnly', 'true');
  return next;
}

function ExploreAll() {
  const [searchParams, setSearchParams] = useSearchParams();
  const hasToken = Boolean(localStorage.getItem('token'));
  const inFlightRef = useRef(new Set());

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState(() => searchParams.get('sortBy') || 'recommended');
  const [filters, setFilters] = useState(() => parseFiltersFromParams(searchParams));
  const [draftFilters, setDraftFilters] = useState(() => parseFiltersFromParams(searchParams));
  const [showDrawer, setShowDrawer] = useState(false);

  const [myProfile, setMyProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(hasToken);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const [favourites, setFavourites] = useState(readSavedFavourites);
  const [likedIds, setLikedIds] = useState([]);
  const [likePulseMap, setLikePulseMap] = useState({});
  const [busyId, setBusyId] = useState('');
  const [matchedData, setMatchedData] = useState(null);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 280);
    return () => clearTimeout(timer);
  }, [query]);

  // Keep URL synced for direct link access & refresh persistence
  useEffect(() => {
    const nextParams = buildSearchParamsFromState(debouncedQuery, sortBy, filters);
    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [debouncedQuery, sortBy, filters, searchParams, setSearchParams]);

  // Load current viewer profile once
  useEffect(() => {
    if (!hasToken) return undefined;
    let active = true;
    api
      .get('/users/profile')
      .then(({ data }) => {
        if (!active || !data?.user) return;
        setMyProfile(data.user);
        setLikedIds((data.user.likedUsers || []).map((id) => String(id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [hasToken]);

  const buildApiParams = useCallback(
    (targetPage = 1) => ({
      q: debouncedQuery.trim() || undefined,
      city: filters.city.trim() || undefined,
      gender: filters.gender || undefined,
      minAge: filters.minAge || undefined,
      maxAge: filters.maxAge || undefined,
      interests: filters.interests.trim() || undefined,
      verifiedOnly: filters.verifiedOnly ? 'true' : undefined,
      sortBy: filters.recentlyActive ? 'recent' : sortBy,
      page: targetPage,
      limit: PAGE_LIMIT,
    }),
    [debouncedQuery, filters, sortBy]
  );

  // Fetch page 1 on filter/search/sort changes
  useEffect(() => {
    if (!hasToken) return undefined;
    let active = true;

    const loadFirstPage = async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await api.get('/users/search', { params: buildApiParams(1) });
        if (!active) return;
        const unique = dedupeById(data.users || [], myProfile?._id);
        setProfiles(unique);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotal(typeof data.total === 'number' ? data.total : unique.length);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load profiles right now.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFirstPage();
    return () => {
      active = false;
    };
  }, [hasToken, buildApiParams, myProfile?._id, retryTick]);

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    try {
      setLoadingMore(true);
      const { data } = await api.get('/users/search', { params: buildApiParams(nextPage) });
      setProfiles((prev) => dedupeById([...prev, ...(data.users || [])], myProfile?._id));
      setPage(data.page || nextPage);
      setTotalPages(data.totalPages || totalPages);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load more profiles.');
    } finally {
      setLoadingMore(false);
    }
  };

  // Client-side goal keyword refinement when selected
  const visibleProfiles = useMemo(() => {
    let list = dedupeById(profiles, myProfile?._id);
    if (filters.relationshipGoal) {
      const needle = filters.relationshipGoal.toLowerCase().split(' ')[0];
      list = list.filter((u) =>
        `${u.bio || ''} ${(u.interests || []).join(' ')}`.toLowerCase().includes(needle)
      );
    }
    return list;
  }, [profiles, myProfile?._id, filters.relationshipGoal]);

  const appliedChips = useMemo(() => getActiveFilterChips(filters, ''), [filters]);
  const activeCount = appliedChips.length;

  const handleApplyFilters = () => {
    setFilters(draftFilters);
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
    setQuery('');
    setDebouncedQuery('');
    setSortBy('recommended');
  };

  const handleRemoveChip = (chip) => {
    const applyNext = (prev) => {
      const next = { ...prev };
      if (chip.key === 'gender') next.gender = '';
      else if (chip.key === 'age') {
        next.minAge = '';
        next.maxAge = '';
      } else if (chip.key === 'city') next.city = '';
      else if (chip.key === 'distanceKm') next.distanceKm = '';
      else if (chip.key === 'relationshipGoal') next.relationshipGoal = '';
      else if (chip.key === 'verifiedOnly') next.verifiedOnly = false;
      else if (chip.key === 'recentlyActive') next.recentlyActive = false;
      else if (chip.interest) {
        next.interests = prev.interests
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t && t.toLowerCase() !== chip.interest.toLowerCase())
          .join(', ');
      }
      return next;
    };
    setFilters(applyNext);
    setDraftFilters(applyNext);
  };

  const handleSavePreferences = async () => {
    try {
      await api.put('/users/preferences', {
        city: draftFilters.city,
        gender: draftFilters.gender,
        minAge: draftFilters.minAge,
        maxAge: draftFilters.maxAge,
        interests: draftFilters.interests,
      });
      setFilters(draftFilters);
      toast.success('Preferences saved as default!');
    } catch {
      toast.error('Unable to save preferences.');
    }
  };

  const handleToggleSave = useCallback((user) => {
    if (!user?._id) return;
    const id = String(user._id);
    setFavourites((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      toast.info(exists ? `Removed ${user.name} from saved profiles.` : `Saved ${user.name}!`);
      return next;
    });
  }, []);

  const handleAction = useCallback(async (user, direction) => {
    if (!user?._id) return;
    const id = String(user._id);
    if (inFlightRef.current.has(id)) return;

    inFlightRef.current.add(id);
    setBusyId(id);
    if (direction === 'right') {
      setLikePulseMap((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    }

    try {
      const res = await sendSwipeAction(id, direction);
      if (direction === 'left') {
        setProfiles((prev) => prev.filter((p) => String(p._id) !== id));
        toast.info(`Passed on ${user.name}`);
      } else {
        setLikedIds((prev) => Array.from(new Set([...prev, id])));
        if (res.isMatch && res.matchedUser) {
          setMatchedData({
            user: res.matchedUser,
            matchId: res.matchId || res.match?._id || null,
          });
        } else if (direction === 'super') {
          toast.success(`Super Like sent to ${user.name}!`);
        } else {
          toast.success(`Liked ${user.name}!`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      inFlightRef.current.delete(id);
      setBusyId('');
    }
  }, []);

  if (!hasToken) {
    return (
      <main className="min-h-[calc(100vh-8rem)] bg-[#FFF9F6] py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full p-8 sm:p-10 bg-white rounded-[32px] border border-[#E9DCE5] shadow-[0_24px_60px_-20px_rgba(86,52,79,0.16)] text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D96B88] text-white flex items-center justify-center mb-4">
            <HeartGlyph className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl text-[#29202B]">Explore People</h1>
          <p className="text-sm text-[#746A75] mt-2">
            Sign in to browse genuine profiles, filter by interests, and connect on Duoza.
          </p>
          <Link
            to="/login"
            className="inline-block mt-6 px-7 py-3 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold transition"
          >
            Sign In to Continue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFF9F6] pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
        {/* 1. Page Header */}
        <header className="pb-6 border-b border-[#E9DCE5] space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <Link
                to="/discover"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#56344F] hover:text-[#D96B88] transition mb-3"
              >
                &larr; Back to Discover
              </Link>
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-[#E9DCE5] text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.14em]">
                  <SparklesIcon className="w-3.5 h-3.5" />
                  Duoza Directory
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl text-[#29202B] leading-[1.08]">
                Explore <span className="italic text-[#D96B88]">People.</span>
              </h1>
              <p className="text-sm sm:text-[15px] text-[#746A75] mt-2">
                Browse genuine profiles by city, interests, and shared vibe.
              </p>
            </div>

            {/* 2. Search Bar + Mobile/Tablet Filter Trigger */}
            <div className="flex items-center gap-2.5 w-full md:w-auto md:min-w-[360px]">
              <div className="relative flex-1">
                <svg
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#D96B88]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search names, cities or interests..."
                  aria-label="Search profiles"
                  className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-[#E9DCE5] bg-white text-sm text-[#29202B] placeholder:text-[#746A75]/80 focus:outline-none focus:border-[#D96B88] focus:ring-3 focus:ring-[#D96B88]/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5.5 h-5.5 rounded-full bg-[#F3E8EF] text-[#56344F] hover:bg-[#D96B88] hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    &times;
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraftFilters(filters);
                  setShowDrawer(true);
                }}
                className={`lg:hidden shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  activeCount > 0
                    ? 'bg-[#56344F] border-[#56344F] text-white'
                    : 'bg-white border-[#E9DCE5] text-[#56344F]'
                }`}
              >
                Filters
                {activeCount > 0 && (
                  <span className="w-4.5 h-4.5 rounded-full bg-[#D96B88] text-white text-[10px] font-bold flex items-center justify-center">
                    {activeCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* 5. Sorting Tabs & Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <TabPillGlide
                items={SORT_TABS}
                activeId={sortBy}
                onSelect={setSortBy}
                layoutId="explore-all-sort-pill"
              />
            </div>

            <p className="text-xs text-[#746A75] shrink-0">
              Showing <strong className="text-[#29202B]">{visibleProfiles.length}</strong>
              {total > visibleProfiles.length ? ` of ${total}` : ''}{' '}
              {total === 1 ? 'profile' : 'profiles'}
            </p>
          </div>

          {/* Active Filter Chips */}
          {appliedChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {appliedChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleRemoveChip(chip)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E9DCE5] text-[11px] font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true" className="opacity-70">&times;</span>
                </button>
              ))}
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] font-semibold text-[#D96B88] hover:underline ml-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}
        </header>

        {/* Main Content: Desktop Sidebar + 3-Col Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[286px_1fr] gap-8 items-start">
          <DiscoveryFilterSidebar
            filters={draftFilters}
            myCity={myProfile?.city || ''}
            activeCount={activeCount}
            applying={loading}
            onChange={setDraftFilters}
            onApply={handleApplyFilters}
            onReset={handleResetFilters}
            onSavePreferences={handleSavePreferences}
          />

          <section className="min-w-0">
            {error ? (
              <div className="p-8 rounded-[28px] bg-rose-50 border border-rose-200 text-center space-y-3">
                <AlertCircleIcon className="w-7 h-7 text-rose-500 mx-auto" />
                <p className="text-sm font-semibold text-rose-700">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryTick((t) => t + 1)}
                  className="px-5 py-2 rounded-full bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="rounded-[26px] bg-white border border-[#E9DCE5] overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/4.4] bg-[#F3E8EF]" />
                    <div className="p-4 space-y-2.5">
                      <div className="h-4 w-2/3 rounded bg-[#F3E8EF]" />
                      <div className="h-3 w-full rounded bg-[#FFF9F6]" />
                      <div className="h-9 w-full rounded-xl bg-[#F3E8EF]/80 mt-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleProfiles.length === 0 ? (
              <div className="p-10 rounded-[28px] bg-white border border-[#E9DCE5] text-center max-w-lg mx-auto">
                <h2 className="font-display text-2xl text-[#29202B]">
                  No profiles match right now.
                </h2>
                <p className="text-sm text-[#746A75] mt-2">
                  Try clearing a filter or broadening your search query to see more members.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 px-6 py-2.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {visibleProfiles.map((person) => {
                    const id = String(person._id);
                    return (
                      <TopPickCard
                        key={id}
                        profile={person}
                        myInterests={myProfile?.interests || []}
                        myCity={myProfile?.city || ''}
                        myAge={myProfile?.age || null}
                        viewProfileTo={`/profile/${id}`}
                        saved={favourites.includes(id)}
                        onToggleSave={handleToggleSave}
                        liked={likedIds.includes(id)}
                        likePulseKey={likePulseMap[id] || 0}
                        disabled={busyId === id}
                        onPass={(p) => handleAction(p, 'left')}
                        onSuperLike={(p) => handleAction(p, 'super')}
                        onLike={(p) => handleAction(p, 'right')}
                      />
                    );
                  })}
                </div>

                {/* Pagination / Load More */}
                {page < totalPages && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={handleLoadMore}
                      className="px-8 py-3 rounded-full bg-white border border-[#E9DCE5] text-sm font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      {loadingMore ? 'Loading more people...' : 'Load More Profiles'}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Tablet / Mobile Filter Drawer */}
      <DiscoveryFilterDrawer
        open={showDrawer}
        filters={draftFilters}
        myCity={myProfile?.city || ''}
        activeCount={activeCount}
        onChange={setDraftFilters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        onSavePreferences={handleSavePreferences}
        onClose={() => setShowDrawer(false)}
      />

      {/* Genuine Mutual Match Celebration */}
      <MatchModal
        matchedUser={matchedData?.user}
        matchId={matchedData?.matchId}
        currentUser={myProfile}
        onClose={() => setMatchedData(null)}
      />
    </main>
  );
}

export default ExploreAll;
