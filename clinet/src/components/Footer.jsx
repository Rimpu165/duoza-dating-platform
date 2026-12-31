import { useState } from 'react';
import { Link } from 'react-router-dom';

function Footer() {
  const [legalDoc, setLegalDoc] = useState(null);

  return (
    <footer className="bg-[#F3E8EF] border-t border-[#E9DCE5] mt-auto text-[#29202B]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Duoza Brand */}
          <div>
            <Link to="/" className="flex items-center gap-2.5 group">
              <span className="w-9 h-9 rounded-full bg-[#56344F] text-[#FFF9F6] flex items-center justify-center group-hover:bg-[#D96B88] transition-colors">
                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </span>
              <span className="font-display text-[24px] text-[#29202B] tracking-tight leading-none">
                Duoza<span className="text-[#D96B88]">.</span>
              </span>
            </Link>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D96B88] mt-3.5">
              Where Chemistry Meets Connection.
            </p>
            <p className="text-xs text-[#706472] mt-2 leading-relaxed">
              A modern dating experience crafted for genuine chemistry, shared interests,
              and meaningful conversations.
            </p>
          </div>

          {/* Column 2: Explore */}
          <div>
            <h3 className="font-display text-base text-[#56344F] mb-3.5">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#706472]">
              <li>
                <Link to="/discover" className="hover:text-[#D96B88] transition-colors">
                  Discover Profiles
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:text-[#D96B88] transition-colors">
                  Search &amp; Filters
                </Link>
              </li>
              <li>
                <Link to="/matches" className="hover:text-[#D96B88] transition-colors">
                  Your Matches
                </Link>
              </li>
              <li>
                <Link to="/chat" className="hover:text-[#D96B88] transition-colors">
                  Real-Time Chat
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Membership & Safety */}
          <div>
            <h3 className="font-display text-base text-[#56344F] mb-3.5">
              Membership &amp; Safety
            </h3>
            <ul className="space-y-2.5 text-sm text-[#706472]">
              <li>
                <Link to="/pricing" className="hover:text-[#D96B88] transition-colors">
                  Membership Plans
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-[#D96B88] transition-colors">
                  Safety &amp; Privacy
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-[#D96B88] transition-colors">
                  My Profile
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-[#D96B88] transition-colors">
                  Create Free Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Support & Legal */}
          <div>
            <h3 className="font-display text-base text-[#56344F] mb-3.5">
              Support &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-[#706472]">
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc('terms')}
                  className="hover:text-[#D96B88] transition-colors cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalDoc('privacy')}
                  className="hover:text-[#D96B88] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <a
                  href="mailto:support@duoza.app"
                  className="hover:text-[#D96B88] transition-colors"
                >
                  Contact Us
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#D96B88] transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-[#E9DCE5] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#706472]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <p>&copy; {new Date().getFullYear()} Duoza. All rights reserved.</p>
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="hover:text-[#E3C3B0] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="hover:text-[#E3C3B0] transition-colors cursor-pointer"
            >
              Terms
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="w-8 h-8 rounded-full bg-white border border-[#E9DCE5] flex items-center justify-center text-[#56344F] hover:text-[#D96B88] hover:border-[#D96B88]/40 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="w-8 h-8 rounded-full bg-white border border-[#E9DCE5] flex items-center justify-center text-[#56344F] hover:text-[#D96B88] hover:border-[#D96B88]/40 transition-colors"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {legalDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#56344F]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalDoc(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#E9DCE5] shadow-2xl text-[#29202B]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-[#56344F]">
              {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </h3>
            <p className="text-sm text-[#706472] mt-3 leading-relaxed">
              {legalDoc === 'privacy'
                ? 'Your profile details, contact visibility, and private conversations on Duoza are protected and controlled directly through your Safety & Privacy settings.'
                : 'By joining Duoza, you agree to communicate respectfully, represent yourself authentically, and follow community safety guidelines.'}
            </p>
            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="mt-5 w-full py-2.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold cursor-pointer transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}

export default Footer;
