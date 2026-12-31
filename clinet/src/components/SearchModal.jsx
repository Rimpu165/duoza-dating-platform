import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { sendSwipeAction } from '../api/discoveryService';
import MatchModal from './MatchModal';
import ProfileDetailModal from './discover/ProfileDetailModal';
import SearchAdvancedFilters from './search/SearchAdvancedFilters';
import SearchEmptyState from './search/SearchEmptyState';
import SearchResultCard from './search/SearchResultCard';
import SearchSuggestions from './search/SearchSuggestions';
import {
  AlertCircleIcon,
  HeartGlyph,
  SpinnerIcon,
} from './signup/AuthIcons';
import { getActiveFilterChips } from '../utils/discoverHelpers';

const RECENT_SEARCHES_KEY = 'duoza_recent_searches';
const PAGE_LIMIT = 12;

const EMPTY_FILTERS = {
  city: '',
  maxDistance: '',
  gender: '',
  minAge: '',
  maxAge: '',
  relationshipGoal: '',
  interests: '',
  education: '',
  occupation: '',
  verifiedOnly: false,
  recentlyActive: false,
};

const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'newest', label: 'Newest Members' },
  { value: 'recent', label: 'Recently Active' },
  { value: 'compatible', label: 'Compatibility' },
  { value: 'ageAsc', label: 'Age: Low to High' },
  { value: 'ageDesc', label: 'Age: High to Low' },
];

function readRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  const cleaned = term.trim();
  if (!cleaned || cleaned.length < 2) return readRecentSearches();
  const prev = readRecentSearches().filter((t) => t.toLowerCase() !== cleaned.toLowerCase());
  const next = [cleaned, ...prev].slice(0, 5);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

/**
 * Strictly deduplicate user records by MongoDB _id and exclude the current viewer.
 */
function dedupeUsersById(list = [], excludeId = '') {
  const seen = new Set();
  const excludeKey = excludeId ? String(excludeId) : '';
  const out = [];
  for (const item of list) {
    if (!item?._id) continue;
    const id = String(item._id);
    if (id === excludeKey || seen.has(id)) continue;
    seen.add(id);
    out.push(item);
  }
  return out;
}

function buildDiscoverSearchUrl(query, filters, focusUserId = '') {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (filters.city.trim()) params.set('city', filters.city.trim());
  if (filters.gender) params.set('gender', filters.gender);
  if (filters.minAge) params.set('minAge', String(filters.minAge));
  if (filters.maxAge) params.set('maxAge', String(filters.maxAge));
  if (filters.interests.trim()) params.set('interests', filters.interests.trim());
  if (filters.verifiedOnly) params.set('verifiedOnly', 'true');
  if (focusUserId) params.set('focus', focusUserId);
  const qs = params.toString();
  return qs ? `/discover?${qs}` : '/discover';
}

function SearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const openerFocusRef = useRef(null);
  const inFlightLikesRef = useRef(new Set());
  const hasToken = Boolean(localStorage.getItem('token'));

  const [query, setQuery] = useState('');
  const [userFocusedInput, setUserFocusedInput] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState('recommended');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [myProfile, setMyProfile] = useState(null);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [likedIds, setLikedIds] = useState([]);
  const [likePulseMap, setLikePulseMap] = useState({});
  const [busyId, setBusyId] = useState('');
  const [previewProfile, setPreviewProfile] = useState(null);
  const [matchedData, setMatchedData] = useState(null);

  // Restore focus on close, lock background scroll, Escape key handling
  useEffect(() => {
    if (!open) return undefined;
    openerFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (previewProfile) {
          setPreviewProfile(null);
        } else if (showAdvanced) {
          setShowAdvanced(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (openerFocusRef.current && typeof openerFocusRef.current.focus === 'function') {
        openerFocusRef.current.focus();
      }
    };
  }, [open, onClose, showAdvanced, previewProfile]);

  const handleCloseModal = useCallback(() => {
    setUserFocusedInput(false);
    setShowAdvanced(false);
    setPreviewProfile(null);
    onClose();
  }, [onClose]);

  // Fetch current user profile once for shared interests / exclusion / liked state
  useEffect(() => {
    if (!open || !hasToken || myProfile) return undefined;
    let active = true;
    api
      .get('/users/profile')
      .then(({ data }) => {
        if (active && data?.user) {
          setMyProfile(data.user);
          setLikedIds((data.user.likedUsers || []).map((id) => String(id)));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, hasToken, myProfile]);

  const buildApiParams = useCallback(
    (targetPage = 1) => {
      const resolvedSort =
        filters.recentlyActive
          ? 'recent'
          : sortBy === 'compatible'
          ? 'recommended'
          : sortBy;
      return {
        q: query.trim() || undefined,
        city: filters.city.trim() || undefined,
        gender: filters.gender || undefined,
        minAge: filters.minAge || undefined,
        maxAge: filters.maxAge || undefined,
        interests: filters.interests.trim() || undefined,
        verifiedOnly: filters.verifiedOnly ? 'true' : undefined,
        sortBy: resolvedSort,
        page: targetPage,
        limit: PAGE_LIMIT,
      };
    },
    [query, filters, sortBy]
  );

  // Debounced live search (page 1)
  useEffect(() => {
    if (!open || !hasToken) return undefined;
    let active = true;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const { data } = await api.get('/users/search', { params: buildApiParams(1) });
        if (!active) return;
        const unique = dedupeUsersById(data.users || [], myProfile?._id);
        setResults(unique);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotal(typeof data.total === 'number' ? data.total : unique.length);
        setHasLoadedOnce(true);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load search results. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }, 260);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, hasToken, buildApiParams, myProfile?._id, retryTick]);

  // Load More pagination with strict _id deduplication
  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    try {
      setLoadingMore(true);
      const { data } = await api.get('/users/search', { params: buildApiParams(nextPage) });
      setResults((prev) => dedupeUsersById([...prev, ...(data.users || [])], myProfile?._id));
      setPage(data.page || nextPage);
      setTotalPages(data.totalPages || totalPages);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load more profiles.');
    } finally {
      setLoadingMore(false);
    }
  };

  // Client refinements for optional fields & compatibility sorting
  const displayedResults = useMemo(() => {
    let list = dedupeUsersById(results, myProfile?._id);
    if (filters.occupation.trim()) {
      const needle = filters.occupation.trim().toLowerCase();
      list = list.filter((u) => (u.profession || '').toLowerCase().includes(needle));
    }
    if (filters.education.trim()) {
      const needle = filters.education.trim().toLowerCase();
      list = list.filter((u) => (u.bio || '').toLowerCase().includes(needle));
    }
    if (filters.relationshipGoal.trim()) {
      const needle = filters.relationshipGoal.trim().toLowerCase().split(' ')[0];
      list = list.filter((u) =>
        `${u.bio || ''} ${(u.interests || []).join(' ')}`.toLowerCase().includes(needle)
      );
    }
    if (sortBy === 'compatible' || sortBy === 'recommended') {
      list.sort((a, b) => (b.compatibilityScore || 0) - (a.compatibilityScore || 0));
    }
    return list;
  }, [results, myProfile?._id, filters.occupation, filters.education, filters.relationshipGoal, sortBy]);

  const activeFilterChips = useMemo(() => {
    const base = getActiveFilterChips(
      { ...filters, distanceKm: filters.maxDistance },
      ''
    );
    if (filters.occupation.trim()) {
      base.push({ key: 'occupation', label: filters.occupation.trim() });
    }
    if (filters.education.trim()) {
      base.push({ key: 'education', label: filters.education.trim() });
    }
    return base;
  }, [filters]);

  const activeFilterCount = activeFilterChips.length;
  const showSuggestions = userFocusedInput && !query.trim() && activeFilterCount === 0;

  const handleRemoveFilterChip = (chip) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (chip.key === 'gender') next.gender = '';
      else if (chip.key === 'age') {
        next.minAge = '';
        next.maxAge = '';
      } else if (chip.key === 'city') next.city = '';
      else if (chip.key === 'distanceKm') next.maxDistance = '';
      else if (chip.key === 'relationshipGoal') next.relationshipGoal = '';
      else if (chip.key === 'occupation') next.occupation = '';
      else if (chip.key === 'education') next.education = '';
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
    });
  };

  const handleOpenInDiscover = (e, focusUserId = '') => {
    if (e) e.preventDefault();
    if (query.trim()) {
      setRecentSearches(saveRecentSearch(query));
    }
    const url = buildDiscoverSearchUrl(query, filters, focusUserId);
    handleCloseModal();
    navigate(url);
  };

  const handleLike = useCallback(async (person, direction = 'right') => {
    if (!person?._id) return;
    const id = String(person._id);
    if (inFlightLikesRef.current.has(id)) return;

    inFlightLikesRef.current.add(id);
    setBusyId(id);
    setLikePulseMap((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

    try {
      const res = await sendSwipeAction(id, direction);
      setLikedIds((prev) => Array.from(new Set([...prev, id])));
      if (res.isMatch && res.matchedUser) {
        setMatchedData({
          user: res.matchedUser,
          matchId: res.matchId || res.match?._id || null,
        });
      } else {
        toast.success(
          direction === 'super' ? `Super Liked ${person.name}!` : `Liked ${person.name}!`
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed. Please try again.');
    } finally {
      inFlightLikesRef.current.delete(id);
      setBusyId('');
    }
  }, []);

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSortBy('recommended');
    setError('');
  };

  const myInterests = useMemo(
    () => (Array.isArray(myProfile?.interests) ? myProfile.interests : []),
    [myProfile]
  );

  const modalContent = (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-0 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Explore More profiles"
        >
          {/* Blurred Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-[#29202B]/58 backdrop-blur-xs"
            onClick={handleCloseModal}
          />

          {/* Modal Shell: Desktop max-w-[1000px] max-h-[85vh], Mobile full-screen */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full h-[100dvh] sm:h-auto sm:max-w-[1000px] sm:max-h-[85vh] ${
              showAdvanced ? 'sm:min-h-[560px]' : ''
            } bg-white sm:rounded-[28px] sm:border border-[#E9DCE5] shadow-[0_32px_90px_-24px_rgba(41,32,43,0.45)] flex flex-col overflow-hidden`}
          >
            {/* Sticky Search Header */}
            <header className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E9DCE5] bg-white flex items-center gap-2.5">
              <form
                onSubmit={(e) => handleOpenInDiscover(e)}
                className="relative flex-1 min-w-0"
              >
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
                  ref={inputRef}
                  type="text"
                  value={query}
                  onMouseDown={() => setUserFocusedInput(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (e.target.value) setUserFocusedInput(false);
                  }}
                  placeholder="Search by name, city, interests or profession..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#E9DCE5] bg-[#FFF9F6] text-sm text-[#29202B] placeholder:text-[#746A75]/80 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-3 focus:ring-[#D96B88]/15 transition"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5.5 h-5.5 rounded-full bg-[#F3E8EF] text-[#56344F] hover:bg-[#D96B88] hover:text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </form>

              <button
                type="button"
                onClick={() => setShowAdvanced(true)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-[#56344F] border-[#56344F] text-white'
                    : 'bg-white border-[#E9DCE5] text-[#56344F] hover:border-[#D96B88]/50 hover:text-[#D96B88]'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                </svg>
                <span className="hidden sm:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-4.5 h-4.5 rounded-full bg-[#D96B88] text-white text-[10px] font-bold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close search modal"
                className="shrink-0 w-10 h-10 rounded-xl bg-white border border-[#E9DCE5] text-[#746A75] hover:text-[#D96B88] hover:border-[#D96B88]/40 flex items-center justify-center transition cursor-pointer"
              >
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </header>

            {/* Sticky Meta + Sort Bar + Removable Filter Chips */}
            {hasToken && (
              <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-[#E9DCE5] bg-[#FFF9F6]/75 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#746A75] min-w-0">
                    <span className="font-bold text-[#29202B] tabular-nums whitespace-nowrap">
                      {displayedResults.length}
                      {total > displayedResults.length ? ` of ${total}` : ''}{' '}
                      {total === 1 ? 'profile' : 'profiles'}
                    </span>
                    {activeFilterCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F3E8EF] text-[#56344F] text-[10.5px] font-semibold whitespace-nowrap">
                        {activeFilterCount} active
                      </span>
                    )}
                    {loading && hasLoadedOnce && (
                      <SpinnerIcon className="w-3.5 h-3.5 text-[#D96B88] shrink-0" />
                    )}
                  </div>

                  <select
                    aria-label="Sort search results"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#E9DCE5] bg-white text-[11.5px] font-semibold text-[#29202B] focus:outline-none focus:border-[#D96B88] cursor-pointer"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {activeFilterChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeFilterChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => handleRemoveFilterChip(chip)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#E9DCE5] text-[11px] font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition cursor-pointer"
                      >
                        <span>{chip.label}</span>
                        <span aria-hidden="true" className="opacity-70">&times;</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Single Scrollable Results Area */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4 bg-[#FFF9F6]">
              {!hasToken ? (
                <div className="py-12 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3E8EF] text-[#D96B88] flex items-center justify-center mb-3">
                    <HeartGlyph className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-2xl text-[#29202B]">
                    Sign in to explore profiles
                  </h3>
                  <p className="text-xs text-[#746A75] mt-1">
                    Search Duoza members by name, city, interests, and compatibility.
                  </p>
                  <Link
                    to="/login"
                    onClick={handleCloseModal}
                    className="inline-block mt-4 px-6 py-2.5 rounded-xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold"
                  >
                    Sign In
                  </Link>
                </div>
              ) : (
                <>
                  {showSuggestions && (
                    <SearchSuggestions
                      recentSearches={recentSearches}
                      onSelectQuery={(term) => {
                        setQuery(term);
                        setRecentSearches(saveRecentSearch(term));
                        setUserFocusedInput(false);
                      }}
                      onSelectInterest={(interest) => {
                        setFilters((prev) => ({ ...prev, interests: interest }));
                        setUserFocusedInput(false);
                      }}
                      onClearRecent={() => {
                        localStorage.removeItem(RECENT_SEARCHES_KEY);
                        setRecentSearches([]);
                      }}
                    />
                  )}

                  {error ? (
                    <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2.5">
                      <AlertCircleIcon className="w-6 h-6 text-rose-500 mx-auto" />
                      <p className="text-xs font-semibold text-rose-700">{error}</p>
                      <button
                        type="button"
                        onClick={() => setRetryTick((t) => t + 1)}
                        className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : !hasLoadedOnce && loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {[1, 2, 3, 4].map((n) => (
                        <div
                          key={n}
                          className="rounded-[22px] border border-[#E9DCE5] bg-white p-3.5 flex gap-3.5 animate-pulse"
                        >
                          <div className="w-[104px] h-[132px] rounded-2xl bg-[#F3E8EF] shrink-0" />
                          <div className="flex-1 space-y-2.5 py-1">
                            <div className="h-4 w-2/3 rounded bg-[#F3E8EF]" />
                            <div className="h-3 w-1/2 rounded bg-[#FFF9F6]" />
                            <div className="h-3 w-full rounded bg-[#F3E8EF]/70" />
                            <div className="h-8 w-full rounded-xl bg-[#F3E8EF]/70 mt-3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : displayedResults.length === 0 ? (
                    <SearchEmptyState
                      hasQuery={Boolean(query.trim())}
                      hasFilters={activeFilterCount > 0}
                      onClearSearch={() => setQuery('')}
                      onResetFilters={handleResetFilters}
                    />
                  ) : (
                    <>
                      <div
                        className={`grid grid-cols-1 md:grid-cols-2 gap-3.5 transition-opacity duration-150 ${
                          loading ? 'opacity-65' : 'opacity-100'
                        }`}
                      >
                        {displayedResults.map((person) => {
                          const id = String(person._id);
                          return (
                            <SearchResultCard
                              key={id}
                              profile={person}
                              liked={likedIds.includes(id)}
                              likePulseKey={likePulseMap[id] || 0}
                              busy={busyId === id}
                              onViewProfile={(p) => setPreviewProfile(p)}
                              onLike={(p) => handleLike(p, 'right')}
                            />
                          );
                        })}
                      </div>

                      {/* Load More Pagination */}
                      {page < totalPages && (
                        <div className="flex justify-center pt-2">
                          <button
                            type="button"
                            disabled={loadingMore}
                            onClick={handleLoadMore}
                            className="px-6 py-2.5 rounded-full bg-white border border-[#E9DCE5] text-xs font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition cursor-pointer disabled:opacity-50"
                          >
                            {loadingMore ? 'Loading more...' : 'Load More Profiles'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            {/* Sticky Footer */}
            <footer className="shrink-0 px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#E9DCE5] bg-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-[#E9DCE5] text-xs font-semibold text-[#56344F] hover:bg-[#FFF9F6] transition cursor-pointer"
                >
                  Close
                </button>
                {(query.trim() || activeFilterCount > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      handleResetFilters();
                    }}
                    className="text-xs font-semibold text-[#746A75] hover:text-[#D96B88] cursor-pointer"
                  >
                    Reset all
                  </button>
                )}
              </div>

              {hasToken && (
                <button
                  type="button"
                  onClick={(e) => handleOpenInDiscover(e)}
                  className="px-5 py-2.5 rounded-xl bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-bold shadow-[0_8px_20px_-8px_rgba(217,107,136,0.5)] transition cursor-pointer"
                >
                  Open in Discover &rarr;
                </button>
              )}
            </footer>

            {/* Advanced Filter Panel */}
            <AnimatePresence>
              {showAdvanced && (
                <SearchAdvancedFilters
                  filters={filters}
                  onApply={(nextFilters) => setFilters(nextFilters)}
                  onReset={handleResetFilters}
                  onClose={() => setShowAdvanced(false)}
                />
              )}
            </AnimatePresence>
          </motion.div>

          {/* Exact-User Profile Detail Modal */}
          <ProfileDetailModal
            profile={previewProfile}
            myInterests={myInterests}
            myCity={myProfile?.city || ''}
            myAge={myProfile?.age || null}
            onClose={() => setPreviewProfile(null)}
            onAction={(profile, dir) => {
              if (dir === 'right' || dir === 'super') {
                handleLike(profile, dir);
              }
            }}
            busy={Boolean(busyId)}
          />

          {/* Genuine Mutual Match Celebration */}
          <MatchModal
            matchedUser={matchedData?.user}
            matchId={matchedData?.matchId}
            currentUser={myProfile}
            onClose={() => setMatchedData(null)}
          />
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}

export default SearchModal;
