import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { INTEREST_SUGGESTIONS } from '../../utils/signupValidation';

/**
 * 1. SEARCH EXPAND
 * Smoothly expands an inline search input directly in the Navbar with quick suggestions,
 * Escape/outside close, and submit to Discover results (plus button to open full Search Modal).
 */
function SearchExpand({ onOpenFullModal, dark = false }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [value, setValue] = useState('');
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!expanded) return undefined;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 60);

    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    const onEscape = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };

    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEscape);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEscape);
    };
  }, [expanded]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = value.trim();
    setExpanded(false);
    if (q) {
      navigate(`/discover?q=${encodeURIComponent(q)}`);
      setValue('');
    } else {
      onOpenFullModal?.();
    }
  };

  return (
    <div ref={wrapperRef} className="relative flex items-center">
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className={`flex items-center rounded-full border transition-colors ${
          expanded
            ? dark
              ? 'bg-[#56344F] border-[#E3C3B0]/40 pl-3 pr-1.5 py-1'
              : 'bg-white border-[#D96B88]/45 shadow-[0_6px_18px_-10px_rgba(41,32,43,0.2)] pl-3 pr-1.5 py-1'
            : dark
            ? 'bg-transparent border-transparent hover:bg-white/10'
            : 'bg-transparent border-transparent hover:bg-[#FFF9F6]'
        }`}
      >
        <button
          type="button"
          onClick={() => (expanded ? onOpenFullModal?.() : setExpanded(true))}
          aria-label={expanded ? 'Open full search modal' : 'Expand search'}
          className={`inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
            expanded
              ? dark
                ? 'text-[#E3C3B0]'
                : 'text-[#D96B88]'
              : dark
              ? 'px-3.5 py-1.5 text-[#FFF9F6]/75 hover:text-[#FFF9F6]'
              : 'px-3.5 py-1.5 text-[#29202B]/75 hover:text-[#29202B]'
          }`}
        >
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.1} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {!expanded && <span>Search</span>}
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.form
              onSubmit={handleSubmit}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 170, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center overflow-hidden"
            >
              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Name, city..."
                className={`w-full px-2 py-0.5 text-xs bg-transparent focus:outline-none ${
                  dark ? 'text-[#FFF9F6] placeholder:text-[#FFF9F6]/50' : 'text-[#29202B] placeholder:text-[#706472]/70'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  setValue('');
                  setExpanded(false);
                }}
                aria-label="Close search"
                className={`w-5.5 h-5.5 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                  dark ? 'text-[#FFF9F6]/70 hover:bg-white/10 hover:text-white' : 'text-[#706472] hover:bg-[#FFF9F6] hover:text-[#29202B]'
                }`}
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.3} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Compact expandable suggestions */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            style={{ transformOrigin: 'top center' }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-64 p-3 rounded-2xl bg-white border border-[#F3E8EF] shadow-[0_18px_40px_-16px_rgba(41,32,43,0.24)] z-50"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#706472] mb-2">
              Quick Interests
            </p>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {INTEREST_SUGGESTIONS.slice(0, 4).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    navigate(`/discover?interests=${encodeURIComponent(tag)}`);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#FFF9F6] border border-[#F3E8EF] text-[10.5px] font-semibold text-[#29202B] hover:bg-[#D96B88] hover:text-white hover:border-transparent transition cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                onOpenFullModal?.();
              }}
              className="w-full py-1.5 rounded-xl bg-[#29202B] text-white text-[11px] font-semibold hover:bg-[#56344F] transition cursor-pointer"
            >
              Open Full Search Modal
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SearchExpand;
