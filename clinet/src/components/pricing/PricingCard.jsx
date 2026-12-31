import { Link } from 'react-router-dom';
import {
  CheckCircleIcon,
  CheckIcon,
  HeartGlyph,
  StarIcon,
} from '../signup/AuthIcons';
import ProgressButton from '../motion/ProgressButton';
import VelocityTiltCard from '../motion/VelocityTiltCard';

function CrownIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 18h18M5 15l-2-8 5 4 4-6 4 6 5-4-2 8H5z" />
    </svg>
  );
}

const TIER_META = {
  free: {
    icon: HeartGlyph,
    description: 'Start exploring and meeting genuine people.',
    duration: 'Forever free',
    ctaLabel: 'Continue Free',
    iconClass: 'bg-[#F3E8EF]/70 text-[#29202B]',
  },
  plus: {
    icon: StarIcon,
    description: 'Enjoy more control over your discovery experience.',
    duration: '/ 30 days',
    ctaLabel: 'Upgrade to Plus',
    iconClass: 'bg-white text-[#29202B] shadow-xs',
  },
  gold: {
    icon: CrownIcon,
    description: 'Unlock admirers, priority placement, and premium visibility.',
    duration: '/ 30 days',
    ctaLabel: 'Upgrade to Gold',
    iconClass: 'bg-[#E3C3B0] text-[#56344F] shadow-[0_8px_20px_-6px_rgba(233,191,165,0.6)]',
  },
};

function PricingCard({
  tier = 'free',
  name,
  price,
  perks = [],
  isCurrent = false,
  processing = false,
  onSelect,
  linkTo,
}) {
  const meta = TIER_META[tier] || TIER_META.free;
  const Icon = meta.icon;
  const isGold = tier === 'gold';
  const isPlus = tier === 'plus';

  const cardInner = (
    <article
      className={`relative w-full h-full rounded-[26px] p-6 sm:p-7 flex flex-col transition-all duration-300 ${
        isGold
          ? 'bg-gradient-to-b from-[#56344F] via-[#462940] to-[#56344F] text-[#FFF9F6]'
          : isPlus
          ? 'bg-white border border-[#E9DCE5] shadow-[0_14px_34px_-20px_rgba(41,32,43,0.16)] hover:shadow-[0_22px_44px_-20px_rgba(217,107,136,0.22)] hover:-translate-y-1'
          : 'bg-white border border-[#E9DCE5] shadow-[0_12px_30px_-20px_rgba(41,32,43,0.12)] hover:shadow-[0_20px_40px_-20px_rgba(41,32,43,0.18)] hover:-translate-y-1'
      }`}
    >
      {isGold && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#E3C3B0] text-[#56344F] text-[10.5px] font-extrabold uppercase tracking-[0.14em] shadow-[0_8px_18px_-6px_rgba(233,191,165,0.6)] whitespace-nowrap">
          Most Popular
        </span>
      )}

      {/* Plan Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className={`font-display text-2xl ${isGold ? 'text-[#FFF9F6]' : 'text-[#29202B]'}`}>{name}</h2>
          <p className={`text-xs mt-1 leading-relaxed min-h-[2.25rem] ${isGold ? 'text-[#FFF9F6]/72' : 'text-[#706472]'}`}>
            {meta.description}
          </p>
        </div>
        <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconClass}`}>
          <Icon className="w-5 h-5" />
        </span>
      </div>

      {/* Price */}
      <div className={`mt-5 pb-5 border-b flex items-baseline gap-1.5 ${isGold ? 'border-[#E3C3B0]/22' : 'border-[#E9DCE5]'}`}>
        <span
          className={`font-display text-4xl tracking-tight tabular-nums ${
            isGold ? 'text-[#E3C3B0]' : 'text-[#29202B]'
          }`}
        >
          ₹{price}
        </span>
        <span className={`text-xs font-medium ${isGold ? 'text-[#FFF9F6]/65' : 'text-[#706472]'}`}>{meta.duration}</span>
      </div>

      {/* Feature List */}
      <ul className="mt-5 space-y-3 flex-1">
        {perks.map((perk) => (
          <li key={perk} className={`flex items-start gap-2.5 text-sm ${isGold ? 'text-[#FFF9F6]/88' : 'text-[#29202B]/85'}`}>
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                isGold
                  ? 'bg-[#E3C3B0] text-[#56344F]'
                  : isPlus
                  ? 'bg-[#D96B88]/15 text-[#D96B88]'
                  : 'bg-[#F3E8EF] text-[#56344F]'
              }`}
            >
              <CheckIcon className="w-3 h-3" />
            </span>
            <span className="leading-snug">{perk}</span>
          </li>
        ))}
      </ul>

      {/* Bottom-aligned CTA */}
      <div className="mt-7 pt-2">
        {linkTo ? (
          <Link
            to={linkTo}
            className="w-full py-3.5 px-5 rounded-2xl border border-[#E9DCE5] bg-white hover:bg-[#FFF9F6] hover:border-[#D96B88]/40 text-sm font-semibold text-[#29202B] flex items-center justify-center transition-all"
          >
            {meta.ctaLabel}
          </Link>
        ) : (
          <ProgressButton
            type="button"
            status={processing ? 'loading' : 'idle'}
            loadingLabel="Processing..."
            disabled={isCurrent || processing}
            onClick={onSelect}
            className={`w-full py-3.5 px-5 rounded-2xl text-sm font-semibold transition-all disabled:opacity-65 disabled:cursor-default ${
              isCurrent
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : isGold
                ? 'bg-[#D96B88] text-white shadow-[0_12px_28px_-10px_rgba(217,107,136,0.6)] hover:bg-[#C55774]'
                : 'bg-[#56344F] text-[#FFF9F6] shadow-[0_10px_24px_-10px_rgba(41,32,43,0.45)] hover:bg-[#462940]'
            }`}
          >
            {isCurrent ? (
              <>
                <CheckCircleIcon className="w-4 h-4" />
                Current Plan
              </>
            ) : (
              meta.ctaLabel
            )}
          </ProgressButton>
        )}
      </div>
    </article>
  );

  if (isGold) {
    return (
      <VelocityTiltCard
        maxTilt={4}
        className="flex rounded-[28px] p-[2px] bg-gradient-to-br from-[#E3C3B0] via-[#F0DDD1] to-[#B98E76] shadow-[0_26px_60px_-20px_rgba(41,32,43,0.45)] md:-mt-2 md:mb-2"
      >
        {cardInner}
      </VelocityTiltCard>
    );
  }

  return <div className="flex">{cardInner}</div>;
}

export default PricingCard;
