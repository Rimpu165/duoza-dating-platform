import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { sendSwipeAction } from '../api/discoveryService';
import MatchModal from '../components/MatchModal';
import LiquidHeart from '../components/motion/LiquidHeart';
import VelocityTiltCard from '../components/motion/VelocityTiltCard';
import { CheckCircleIcon, MapPinIcon } from '../components/signup/AuthIcons';
import { resolveRealisticPhoto } from '../utils/profilePhotos';

const DEFAULT_FILTERS = {
  q: '',
  city: '',
  gender: '',
  minAge: '',
  maxAge: '',
  interests: '',
  verifiedOnly: false,
  sortBy: 'newest',
};

function SearchUsers() {
  const hasToken = Boolean(localStorage.getItem('token'));
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(hasToken);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState(null);
  const [likedIds, setLikedIds] = useState([]);
  const [matchedUser, setMatchedUser] = useState(null);

  const runSearch = async (activeFilters, targetPage = 1) => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get('/users/search', {
        params: {
          ...activeFilters,
          verifiedOnly: activeFilters.verifiedOnly ? 'true' : undefined,
          page: targetPage,
          limit: 6,
        },
      });
      setResults(data.users || []);
      setPage(data.page || 1);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasToken) return;
    let active = true;

    api
      .get('/users/preferences')
      .then(({ data }) => {
        const prefs = data.preferences || {};
        const initial = {
          ...DEFAULT_FILTERS,
          city: prefs.city || '',
          gender: prefs.gender || '',
          minAge: prefs.minAge ? String(prefs.minAge) : '',
          maxAge: prefs.maxAge ? String(prefs.maxAge) : '',
          interests: Array.isArray(prefs.interests) ? prefs.interests.join(', ') : '',
        };
        if (active) setFilters(initial);
        return api.get('/users/search', { params: { ...initial, page: 1, limit: 6 } });
      })
      .then(({ data }) => {
        if (!active) return;
        setResults(data.users || []);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to search profiles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasToken]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setStatusMsg('');
    runSearch(filters, 1);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setStatusMsg('');
    runSearch(DEFAULT_FILTERS, 1);
  };

  const handleSavePrefs = async () => {
    try {
      await api.put('/users/preferences', filters);
      setStatusMsg('Search preferences saved!');
      toast.success('Preferences saved!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save preferences.');
    }
  };

  const handleLikeUser = async (user) => {
    if (likedIds.includes(user._id)) return;
    try {
      setLikedIds((prev) => [...prev, user._id]);
      const res = await sendSwipeAction(user._id, 'right');
      if (res.isMatch && res.matchedUser) {
        setMatchedUser(res.matchedUser);
      } else {
        toast.success(`Liked ${user.name}!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to like profile.');
    }
  };

  if (!hasToken) {
    return (
      <main className="max-w-md mx-auto mt-16 px-4 text-center">
        <div className="p-8 bg-white rounded-3xl shadow-sm border border-[#F3E8EF]">
          <h1 className="font-display text-2xl font-bold text-[#29202B]">Sign in to Search</h1>
          <Link
            to="/login"
            className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#D96B88] text-white text-sm font-semibold"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFF9F6] py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <MatchModal matchedUser={matchedUser} onClose={() => setMatchedUser(null)} />

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#F3E8EF] text-[#56344F] text-[10.5px] font-bold uppercase tracking-[0.14em] mb-2">
              Browse People
            </span>
            <h1 className="font-display text-3xl sm:text-4xl text-[#29202B]">
              Find Your Type.
            </h1>
            <p className="text-sm text-[#706472] mt-1">
              Explore profiles by city, shared interests, age, and compatibility.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#56344F] bg-white border border-[#E9DCE5] px-4 py-1.5 rounded-full self-start">
            {total} profile{total === 1 ? '' : 's'} found
          </span>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="bg-white border border-[#F3E8EF] rounded-3xl p-6 shadow-xs mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <input
            name="q"
            value={filters.q}
            onChange={handleChange}
            placeholder="Search name, city, bio..."
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
          />
          <input
            name="city"
            value={filters.city}
            onChange={handleChange}
            placeholder="City (e.g. Mumbai)"
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
          />
          <select
            name="gender"
            value={filters.gender}
            onChange={handleChange}
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm bg-white"
          >
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <select
            name="sortBy"
            value={filters.sortBy}
            onChange={handleChange}
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm bg-white"
          >
            <option value="newest">Newest First</option>
            <option value="ageAsc">Age: Low to High</option>
            <option value="ageDesc">Age: High to Low</option>
          </select>

          <input
            name="minAge"
            type="number"
            min="13"
            max="100"
            value={filters.minAge}
            onChange={handleChange}
            placeholder="Min Age"
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
          />
          <input
            name="maxAge"
            type="number"
            min="13"
            max="100"
            value={filters.maxAge}
            onChange={handleChange}
            placeholder="Max Age"
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
          />
          <input
            name="interests"
            value={filters.interests}
            onChange={handleChange}
            placeholder="Interests (Travel, Music)"
            className="px-4 py-2.5 border border-[#F3E8EF] rounded-full text-sm"
          />
          <label className="flex items-center gap-2 px-3 text-xs font-semibold text-[#29202B] cursor-pointer">
            <input
              type="checkbox"
              name="verifiedOnly"
              checked={filters.verifiedOnly}
              onChange={handleChange}
              className="accent-[#29202B]"
            />
            Verified Profiles Only
          </label>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#D96B88] text-white text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleSavePrefs}
              className="px-5 py-2.5 rounded-full bg-[#F3E8EF] text-[#56344F] text-sm font-semibold hover:bg-[#56344F] hover:text-white transition cursor-pointer"
            >
              Save Preferences
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 rounded-full bg-white border border-[#F3E8EF] text-[#29202B]/75 text-sm font-medium hover:bg-slate-50 transition cursor-pointer"
            >
              Reset
            </button>
            {statusMsg && (
              <span className="text-xs font-semibold text-emerald-700">{statusMsg}</span>
            )}
          </div>
        </form>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-[#29202B]/65">Searching profiles...</p>
        ) : results.length === 0 ? (
          <div className="bg-white border border-[#F3E8EF] rounded-3xl p-10 text-center">
            <p className="font-display text-lg font-bold text-[#29202B]">
              No matching users found.
            </p>
            <p className="text-xs text-[#29202B]/60 mt-1">
              Try broadening or resetting filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((u) => {
              const isLiked = likedIds.includes(u._id);
              return (
                <VelocityTiltCard key={u._id} maxTilt={4} className="h-full">
                  <article className="group bg-white border border-[#E9DCE5] rounded-[28px] overflow-hidden shadow-[0_14px_34px_-20px_rgba(41,32,43,0.16)] hover:shadow-[0_24px_48px_-20px_rgba(86,52,79,0.25)] transition-all duration-300 flex flex-col h-full">
                    {/* Portrait Photo Header */}
                    <div className="relative aspect-[4/4.3] overflow-hidden bg-[#F3E8EF]">
                      <img
                        src={resolveRealisticPhoto(u)}
                        alt={u.name}
                        className="w-full h-full object-cover object-[center_22%] group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#29202B]/86 via-[#29202B]/15 to-transparent" />

                      <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                        {u.isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#56344F] text-[10.5px] font-bold shadow-xs">
                            <CheckCircleIcon className="w-3 h-3 text-[#D96B88]" />
                            Verified
                          </span>
                        ) : (
                          <span />
                        )}
                        {typeof u.compatibilityScore === 'number' && (
                          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#29202B] text-[10.5px] font-bold shadow-xs">
                            <span className="text-[#D96B88]">{u.compatibilityScore}%</span> Match
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-3.5 left-4 right-4 text-white">
                        <h2 className="font-display text-2xl leading-tight truncate">
                          {u.name}
                          {u.age ? `, ${u.age}` : ''}
                        </h2>
                        {(u.city || u.profession) && (
                          <p className="text-xs text-white/90 flex items-center gap-1 truncate mt-0.5">
                            <MapPinIcon className="w-3 h-3 text-[#E3C3B0] shrink-0" />
                            <span className="truncate">
                              {[u.city, u.profession].filter(Boolean).join(' • ')}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Details + Liquid Heart */}
                    <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                      <div className="space-y-2.5">
                        <p className="text-xs text-[#706472] line-clamp-2 leading-relaxed min-h-[2.4rem]">
                          {u.bio || 'Open to meaningful conversations and genuine connections.'}
                        </p>
                        {(u.interests || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {u.interests.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="text-[10.5px] px-2.5 py-0.5 rounded-full bg-[#F3E8EF]/80 text-[#56344F] border border-[#E9DCE5] font-medium"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#E9DCE5] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#706472]">
                          {u.gender || 'Member'}
                        </span>
                        <LiquidHeart
                          liked={isLiked}
                          size={18}
                          disabled={isLiked}
                          onClick={() => handleLikeUser(u)}
                          ariaLabel={isLiked ? `Liked ${u.name}` : `Like ${u.name}`}
                          title={isLiked ? 'Liked' : `Like ${u.name}`}
                          fillColor="#D96B88"
                          strokeColor="#D96B88"
                          className="w-10 h-9 rounded-xl bg-[#FFF9F6] border border-[#E9DCE5] hover:border-[#D96B88]/50 shrink-0"
                        />
                      </div>
                    </div>
                  </article>
                </VelocityTiltCard>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => runSearch(filters, page - 1)}
              className="px-5 py-2 rounded-full border border-[#F3E8EF] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs text-[#29202B]/70 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => runSearch(filters, page + 1)}
              className="px-5 py-2 rounded-full border border-[#F3E8EF] bg-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

export default SearchUsers;
