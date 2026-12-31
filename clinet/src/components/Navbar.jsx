import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import NotificationBell from './NotificationBell';
import SearchModal from './SearchModal';
import SearchExpand from './motion/SearchExpand';
import { useUnread } from '../context/unreadContext';
import { logoutUser } from '../store/authSlice';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { totalUnread } = useUnread();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSelector((state) => state.auth.token) || localStorage.getItem('token');

  useEffect(() => {
    const handleOpenSearch = () => {
      setMenuOpen(false);
      setSearchOpen(true);
    };
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('duoza:open-search', handleOpenSearch);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('duoza:open-search', handleOpenSearch);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `relative px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors duration-200 ${
      isActive
        ? 'text-[#56344F] font-semibold'
        : 'text-[#29202B]/72 hover:text-[#56344F]'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `block px-3.5 py-2 rounded-full text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-[#F3E8EF] text-[#56344F] font-semibold'
        : 'text-[#29202B]/80 hover:bg-[#FFF9F6] hover:text-[#56344F]'
    }`;

  const renderDesktopLink = (to, label, end = false) => (
    <NavLink key={to} to={to} end={end} className={navLinkClass}>
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="duoza-nav-active-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-full bg-[#F3E8EF] ring-1 ring-[#D96B88]/25"
              aria-hidden="true"
            />
          )}
          <span className="relative z-10">{label}</span>
        </>
      )}
    </NavLink>
  );

  const handleLogout = () => {
    dispatch(logoutUser());
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E9DCE5] shadow-[0_4px_20px_-14px_rgba(41,32,43,0.12)]">
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Soft Midnight Romance Brand Mark */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="w-9 h-9 rounded-full bg-[#56344F] text-[#FFF9F6] flex items-center justify-center shadow-xs group-hover:bg-[#D96B88] transition-colors duration-200">
              <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </span>
            <span className="font-display text-[24px] text-[#29202B] tracking-tight leading-none">
              Duoza<span className="text-[#D96B88]">.</span>
            </span>
          </Link>

          {/* Center: Navigation Links with Tab Pill Glide & Search Expand */}
          <div className="hidden lg:flex items-center gap-1">
            {renderDesktopLink('/', 'Home', true)}
            {renderDesktopLink('/discover', 'Discover')}
            <SearchExpand onOpenFullModal={() => setSearchOpen(true)} />
            {renderDesktopLink('/matches', 'Matches')}
            <NavLink to="/chat" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="duoza-nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#F3E8EF] ring-1 ring-[#D96B88]/25"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    Chat
                    {totalUnread > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#D96B88] text-white leading-none">
                        {totalUnread}
                      </span>
                    )}
                  </span>
                </>
              )}
            </NavLink>
            {renderDesktopLink('/pricing', 'Pricing')}
          </div>

          {/* Right: Mobile Search + Notifications + Desktop Utility + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search profiles"
              className="lg:hidden p-2 rounded-full text-[#29202B]/75 hover:text-[#D96B88] hover:bg-[#F3E8EF] transition cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            <NotificationBell />

            <div className="hidden lg:flex items-center gap-2">
              <NavLink to="/profile" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="duoza-nav-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#F3E8EF] ring-1 ring-[#D96B88]/25"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 0115 0" />
                      </svg>
                      Profile
                    </span>
                  </>
                )}
              </NavLink>

              {token ? (
                <>
                  <NavLink
                    to="/settings"
                    title="Safety & Settings"
                    aria-label="Settings"
                    className={({ isActive }) =>
                      `p-2 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'bg-[#F3E8EF] text-[#56344F]'
                          : 'text-[#29202B]/70 hover:text-[#56344F] hover:bg-[#F3E8EF]/70'
                      }`
                    }
                  >
                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
                      />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ml-1 px-4 py-1.5 rounded-full bg-[#F3E8EF] border border-[#E9DCE5] text-[13px] font-semibold text-[#56344F] hover:bg-[#56344F] hover:text-white transition-all cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-[13px] font-semibold text-[#29202B]/80 hover:text-[#56344F] hover:bg-[#F3E8EF]/70 transition px-3.5 py-1.5 rounded-full"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    className="px-5 py-2 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-[13px] font-semibold transition-all shadow-[0_6px_18px_-8px_rgba(217,107,136,0.55)] hover:-translate-y-0.5"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl text-[#56344F] bg-[#F3E8EF] hover:bg-[#E9DCE5] transition cursor-pointer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>

        {menuOpen && (
          <div className="lg:hidden border-t border-[#E9DCE5] bg-white px-4 py-3 space-y-1 shadow-xl">
            <NavLink to="/" end className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/discover" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              Discover
            </NavLink>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(true);
              }}
              className="w-full text-left flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium text-[#29202B]/80 hover:bg-[#FFF9F6] cursor-pointer"
            >
              <svg className="w-4 h-4 text-[#D96B88]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              Search Profiles
            </button>
            <NavLink to="/matches" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              Matches
            </NavLink>
            <NavLink to="/chat" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-1.5">
                Chat
                {totalUnread > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#D96B88] text-white leading-none">
                    {totalUnread}
                  </span>
                )}
              </span>
            </NavLink>
            <NavLink to="/pricing" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              Pricing
            </NavLink>
            <NavLink to="/profile" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
              Profile
            </NavLink>
            {token && (
              <NavLink to="/settings" className={mobileLinkClass} onClick={() => setMenuOpen(false)}>
                Settings
              </NavLink>
            )}
            <div className="pt-2.5 mt-2 border-t border-[#E9DCE5] flex items-center gap-2">
              {token ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-center py-2.5 rounded-full bg-[#F3E8EF] text-sm font-semibold text-[#56344F]"
                >
                  Logout
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-full border border-[#E9DCE5] text-sm font-semibold text-[#29202B]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center py-2.5 rounded-full bg-[#D96B88] text-sm font-semibold text-white"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export default Navbar;
