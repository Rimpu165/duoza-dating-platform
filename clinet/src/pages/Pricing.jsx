import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { showPremiumToast } from '../utils/duozaToast';
import PricingCard from '../components/pricing/PricingCard';
import PlanComparisonTable from '../components/pricing/PlanComparisonTable';
import PremiumBenefits from '../components/pricing/PremiumBenefits';
import PricingFAQ from '../components/pricing/PricingFAQ';
import {
  CheckCircleIcon,
  LockIcon,
  ShieldCheckIcon,
} from '../components/signup/AuthIcons';
import HoldToConfirmButton from '../components/motion/HoldToConfirmButton';

const FREE_PLAN = {
  id: 'free',
  name: 'Free',
  priceInINR: 0,
  perks: [
    'Standard Swipe Deck',
    'Profile & Cloudinary Avatar',
    'Real-Time Socket.io Chat',
  ],
};

function Pricing() {
  const hasToken = Boolean(localStorage.getItem('token'));
  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [profile, setProfile] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [perkResult, setPerkResult] = useState('');
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState('');

  useEffect(() => {
    let active = true;

    const requests = [
      api
        .get('/payments/plans')
        .then(({ data }) => {
          if (active) setPlans(data.plans || []);
        })
        .catch(() => {
          if (active) setError('Unable to load membership plans right now.');
        })
        .finally(() => {
          if (active) setLoadingPlans(false);
        }),
    ];

    if (hasToken) {
      requests.push(
        api
          .get('/users/profile')
          .then(({ data }) => {
            if (active) setProfile(data.user || null);
          })
          .catch(() => {})
      );
    }

    return () => {
      active = false;
    };
  }, [hasToken]);

  const handleUpgrade = async (planId) => {
    if (!hasToken) {
      setError('Please sign in first to upgrade your membership.');
      return;
    }

    try {
      setProcessingId(planId);
      setError(null);
      setStatusMsg('');

      const checkout = await api.post('/payments/create-checkout', { planId });
      if (checkout.data.mode === 'stripe' && checkout.data.checkoutUrl) {
        window.location.assign(checkout.data.checkoutUrl);
        return;
      }

      const confirmed = await api.post('/payments/confirm', {
        planId,
        sessionId: checkout.data.sessionId,
      });
      setProfile(confirmed.data.user);
      setStatusMsg(confirmed.data.message);
      showPremiumToast(confirmed.data.user?.plan || planId);
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed.');
    } finally {
      setProcessingId('');
    }
  };

  const handleCancelSubscription = async () => {
    try {
      setProcessingId('cancel');
      setError(null);
      const { data } = await api.post('/payments/cancel');
      setProfile(data.user);
      setPerkResult('');
      setStatusMsg(data.message);
      toast.info(data.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel subscription.');
    } finally {
      setProcessingId('');
    }
  };

  const handleCheckPerks = async () => {
    try {
      setError(null);
      const { data } = await api.get('/payments/premium-perks');
      setPerkResult(data.message);
    } catch (err) {
      setPerkResult('');
      setError(err.response?.data?.message || 'Premium plan required.');
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#FFF9F6]/75 via-white to-[#F3E8EF]/60 pt-10 sm:pt-14 pb-20 px-4 sm:px-6 relative overflow-x-clip">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#D96B88]/10 blur-3xl" />
      <div className="pointer-events-none absolute top-40 right-1/4 w-96 h-96 rounded-full bg-[#29202B]/10 blur-3xl" />

      <div className="relative max-w-6xl mx-auto space-y-16 sm:space-y-20">
        {/* Hero Section */}
        <section className="space-y-8">
          <header className="text-center max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#F3E8EF] text-[#D96B88] text-[11px] font-bold uppercase tracking-[0.16em] shadow-2xs">
              Duoza Membership
            </span>
            <h1 className="font-display text-3xl sm:text-5xl text-[#29202B] leading-[1.1] tracking-tight mt-4">
              Your Connection,{' '}
              <span className="italic text-[#D96B88]">Your Way.</span>
            </h1>
            <p className="text-sm sm:text-base text-[#706472] mt-3 leading-relaxed">
              Start for free and unlock more possibilities when you&apos;re ready.
            </p>

            {/* Current Subscription Status Bar */}
            {profile?.isPremium && (
              <div className="inline-flex flex-wrap items-center justify-center gap-3 mt-6 px-5 py-2.5 rounded-full bg-white border border-[#D96B88]/25 shadow-[0_10px_28px_-14px_rgba(217,107,136,0.3)]">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#D96B88]">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
                  ACTIVE: {String(profile.plan || 'gold').toUpperCase()} PLAN
                </span>
                {profile.premiumUntil && (
                  <span className="text-[11.5px] text-[#706472]">
                    Valid until {new Date(profile.premiumUntil).toLocaleDateString()}
                  </span>
                )}
                <HoldToConfirmButton
                  disabled={processingId === 'cancel'}
                  onConfirm={handleCancelSubscription}
                  title="Hold to cancel subscription"
                  className="text-[11.5px] font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-full"
                >
                  {processingId === 'cancel' ? 'Downgrading...' : 'Cancel'}
                </HoldToConfirmButton>
              </div>
            )}
          </header>

          {/* Status & Error Alerts */}
          {statusMsg && (
            <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium text-center">
              {statusMsg}
            </div>
          )}

          {error && (
            <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-700 text-center">
              {error}{' '}
              {!hasToken && (
                <Link to="/login" className="underline font-bold ml-1 text-[#D96B88]">
                  Sign In now
                </Link>
              )}
            </div>
          )}

          {/* 3-Column Equal-Height Membership Cards */}
          {loadingPlans ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-[430px] rounded-[26px] bg-white border border-[#F3E8EF] p-7 animate-pulse flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="h-6 w-24 rounded-full bg-[#F3E8EF]" />
                    <div className="h-10 w-32 rounded-xl bg-[#FFF9F6]" />
                    <div className="space-y-2.5 pt-4">
                      <div className="h-4 w-full rounded-full bg-[#F3E8EF]/70" />
                      <div className="h-4 w-5/6 rounded-full bg-[#F3E8EF]/70" />
                      <div className="h-4 w-4/5 rounded-full bg-[#F3E8EF]/70" />
                    </div>
                  </div>
                  <div className="h-12 w-full rounded-2xl bg-[#F3E8EF]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch pt-6">
              <PricingCard
                tier="free"
                name={FREE_PLAN.name}
                price={FREE_PLAN.priceInINR}
                perks={FREE_PLAN.perks}
                linkTo="/discover"
              />

              {plans.map((p) => {
                const isCurrent = Boolean(profile?.isPremium && profile?.plan === p.id);
                return (
                  <PricingCard
                    key={p.id}
                    tier={p.id}
                    name={p.name}
                    price={p.priceInINR}
                    perks={p.perks || []}
                    isCurrent={isCurrent}
                    processing={processingId === p.id}
                    onSelect={() => handleUpgrade(p.id)}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Feature Comparison Matrix */}
        <PlanComparisonTable />

        {/* Why Choose Duoza Premium */}
        <PremiumBenefits />

        {/* Frequently Asked Questions */}
        <PricingFAQ />

        {/* Trust & Payment Info (strictly factual) */}
        <section className="rounded-[28px] bg-white border border-[#F3E8EF] p-6 sm:p-8 shadow-[0_14px_38px_-24px_rgba(41,32,43,0.14)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#FFF9F6] text-[#D96B88] flex items-center justify-center shrink-0">
                <LockIcon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#29202B]">
                  Server-Verified Checkout
                </h3>
                <p className="text-xs text-[#706472] mt-1 leading-relaxed">
                  Plan prices and duration are validated server-side via Stripe Checkout (when configured) or local test checkout.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center md:items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#F3E8EF] text-[#29202B] flex items-center justify-center shrink-0">
                <ShieldCheckIcon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#29202B]">
                  30-Day One-Time Plans
                </h3>
                <p className="text-xs text-[#706472] mt-1 leading-relaxed">
                  Upgrades activate for 30 days from confirmation. No hidden charges or forced renewals.
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center md:items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircleIcon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#29202B]">
                  Easy Downgrade Anytime
                </h3>
                <p className="text-xs text-[#706472] mt-1 leading-relaxed">
                  Switch back to the Free plan directly from your active membership bar whenever you like.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Preserved Server Feature Gate Verification (Signed-in Users) */}
        {hasToken && (
          <section className="rounded-3xl bg-gradient-to-r from-[#FFF9F6]/65 via-white to-[#F3E8EF]/65 border border-[#F3E8EF] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#29202B]">
                Verify Server Feature Gate
              </h3>
              <p className="text-xs text-[#706472] mt-0.5">
                Tests live entitlement via{' '}
                <code className="text-[#D96B88] font-mono">GET /api/payments/premium-perks</code>.
              </p>
              {perkResult && (
                <p className="mt-2 text-xs font-semibold text-emerald-700">{perkResult}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleCheckPerks}
              className="shrink-0 px-5 py-2.5 rounded-2xl bg-white border border-[#29202B]/35 text-[#29202B] hover:bg-[#29202B] hover:text-white text-xs font-bold transition cursor-pointer"
            >
              Test Premium Access
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

export default Pricing;
