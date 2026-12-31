import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import signupHero from '../../assets/signup-hero.jpg';
import MagneticButton from '../motion/MagneticButton';
import {
  CheckCircleIcon,
  HeartGlyph,
  SparklesIcon,
} from '../signup/AuthIcons';

function HomeHero({
  activeMembersCount = null,
  verifiedCount = null,
  isLoggedIn = false,
}) {
  return (
    <section className="relative bg-gradient-to-br from-[#FFF9F6] via-[#FFFFFF] to-[#F3E8EF] border-b border-[#E9DCE5] overflow-x-clip text-[#29202B]">
      {/* Soft warm romantic ambiance */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#F3E8EF]/80 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -right-24 w-[420px] h-[420px] rounded-full bg-[#D96B88]/10 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* LEFT COLUMN: Warm Romantic Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 text-center lg:text-left"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#E9DCE5] text-[#56344F] text-[11px] font-bold tracking-[0.16em] uppercase shadow-[0_6px_18px_-12px_rgba(41,32,43,0.14)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88]" />
            Soft Midnight Romance
          </span>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] text-[#29202B] leading-[1.05] tracking-tight mt-6">
            Real Connections.{' '}
            <span className="block italic text-[#D96B88] mt-1">
              Beyond First Impressions.
            </span>
          </h1>

          <p className="text-[15.5px] sm:text-[17px] text-[#706472] mt-5 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Meet people who share your energy, understand your interests and make every
            conversation feel effortlessly meaningful.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
            <MagneticButton>
              <Link
                to={isLoggedIn ? '/discover' : '/signup'}
                className="px-8 py-3.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(217,107,136,0.55)] hover:-translate-y-0.5 transition-all inline-flex"
              >
                Find Your Connection
              </Link>
            </MagneticButton>
            <MagneticButton strength={0.22}>
              <Link
                to="/discover"
                className="px-8 py-3.5 rounded-full bg-white border border-[#56344F]/25 text-[#56344F] text-sm font-semibold hover:border-[#56344F] hover:bg-[#F3E8EF]/60 transition-all inline-flex"
              >
                Explore Profiles
              </Link>
            </MagneticButton>
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs text-[#706472]">
            {typeof activeMembersCount === 'number' && activeMembersCount > 0 ? (
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E9DCE5]">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <strong className="text-[#29202B] font-bold">{activeMembersCount}</strong>{' '}
                active members
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#56344F]">
                <HeartGlyph className="w-3.5 h-3.5 text-[#D96B88]" />
                Duoza &mdash; Where Chemistry Meets Connection.
              </span>
            )}
            {typeof verifiedCount === 'number' && verifiedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E9DCE5]">
                <CheckCircleIcon className="w-3.5 h-3.5 text-[#56344F]" />
                <strong className="text-[#29202B] font-bold">{verifiedCount}</strong>{' '}
                verified profiles
              </span>
            )}
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Dedicated Couple Lifestyle Portrait */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 flex items-center justify-center"
        >
          <div className="relative w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[420px] px-2 sm:px-0">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -inset-3 rounded-[36px] border border-[#56344F]/15 bg-[#F3E8EF]/55 translate-x-2.5 translate-y-2.5"
            />

            <div className="relative z-10 rounded-[28px] overflow-hidden aspect-[4/5] bg-[#F3E8EF] border-[5px] border-white shadow-[0_28px_60px_-24px_rgba(86,52,79,0.28)]">
              <img
                src={signupHero}
                alt="Young couple smiling warmly together over coffee at golden hour"
                className="w-full h-full object-cover object-[center_35%]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#29202B]/35 to-transparent" />

              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#56344F] text-[11px] font-bold shadow-xs border border-[#E9DCE5]">
                <CheckCircleIcon className="w-3.5 h-3.5 text-[#D96B88]" />
                Verified Community
              </span>
            </div>

            <div className="hidden sm:flex absolute -left-10 bottom-12 z-20 items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white border border-[#E9DCE5] shadow-[0_16px_34px_-14px_rgba(86,52,79,0.22)] animate-float-slow">
              <span className="w-9 h-9 rounded-xl bg-[#F3E8EF] text-[#D96B88] flex items-center justify-center shrink-0">
                <HeartGlyph className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[11.5px] font-bold text-[#29202B]">Shared Interests</p>
                <p className="text-[10.5px] text-[#706472] mt-0.5">Coffee &middot; Travel &middot; Music</p>
              </div>
            </div>

            <div className="hidden sm:flex absolute -right-8 top-14 z-20 items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white border border-[#E9DCE5] shadow-[0_16px_34px_-14px_rgba(86,52,79,0.22)] animate-float-gentle">
              <span className="w-9 h-9 rounded-xl bg-[#56344F] text-[#FFF9F6] flex items-center justify-center shrink-0">
                <SparklesIcon className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[11.5px] font-bold text-[#29202B]">Compatibility</p>
                <p className="text-[10.5px] text-[#706472] mt-0.5">Matched by shared values</p>
              </div>
            </div>

            <div className="sm:hidden mt-4 grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white border border-[#E9DCE5] shadow-xs">
                <HeartGlyph className="w-4 h-4 text-[#D96B88] shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold text-[#29202B] truncate">Shared Interests</p>
                  <p className="text-[10px] text-[#706472] truncate">Coffee &middot; Travel</p>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white border border-[#E9DCE5] shadow-xs">
                <SparklesIcon className="w-4 h-4 text-[#56344F] shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold text-[#29202B] truncate">Compatibility</p>
                  <p className="text-[10px] text-[#706472] truncate">Shared values</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default HomeHero;
