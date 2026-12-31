import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import MatchModal from '../components/MatchModal';
import PricingCard from '../components/pricing/PricingCard';
import PricingFAQ from '../components/pricing/PricingFAQ';
import HomeHero from '../components/home/HomeHero';
import HomeStats from '../components/home/HomeStats';
import HomeHowItWorks from '../components/home/HomeHowItWorks';
import HomeFeaturedProfiles from '../components/home/HomeFeaturedProfiles';
import HomeFeatures from '../components/home/HomeFeatures';
import HomeTestimonials from '../components/home/HomeTestimonials';
import HomeSafetySection from '../components/home/HomeSafetySection';
import MagneticButton from '../components/motion/MagneticButton';
import { showPremiumToast } from '../utils/duozaToast';

const FREE_PLAN = {
  id: 'free',
  name: 'Free',
  priceInINR: 0,
  perks: [
    'Standard Swipe Deck',
    'Profile & Photo Uploads',
    'Real-Time Private Chat',
  ],
};

function Home() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const isLoggedIn = Boolean(token);

  const [communityUsers, setCommunityUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [currentProfile, setCurrentProfile] = useState(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  const [processingPlan, setProcessingPlan] = useState('');
  const [matchedData, setMatchedData] = useState(null);

  useEffect(() => {
    let active = true;

    const requests = [
      api.get('/users').catch(() => ({ data: { users: [] } })),
      api.get('/payments/plans').catch(() => ({ data: { plans: [] } })),
    ];

    if (isLoggedIn) {
      requests.push(api.get('/users/profile').catch(() => ({ data: { user: null } })));
    }

    Promise.all(requests).then(([usersRes, plansRes, profileRes]) => {
      if (!active) return;
      setCommunityUsers(usersRes?.data?.users || []);
      setPlans(plansRes?.data?.plans || []);
      if (isLoggedIn) {
        setCurrentProfile(profileRes?.data?.user || null);
      }
      setDataLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [isLoggedIn]);

  const realStats = useMemo(() => {
    const activeMembersList = communityUsers.filter((u) => !u.isBlocked);
    const activeMembers = activeMembersList.length;
    const verifiedProfiles = activeMembersList.filter((u) => Boolean(u.isVerified)).length;

    let dailyLikes = 0;
    const likeSetByUser = new Map();
    activeMembersList.forEach((u) => {
      const likes = (u.likedUsers || []).map((id) => String(id));
      dailyLikes += likes.length;
      likeSetByUser.set(String(u._id), new Set(likes));
    });

    let successfulConnections = 0;
    const ids = Array.from(likeSetByUser.keys());
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        if (
          likeSetByUser.get(ids[i])?.has(ids[j]) &&
          likeSetByUser.get(ids[j])?.has(ids[i])
        ) {
          successfulConnections += 1;
        }
      }
    }

    return { activeMembers, successfulConnections, dailyLikes, verifiedProfiles };
  }, [communityUsers]);

  const handlePlanCheckout = async (planId) => {
    if (!isLoggedIn) {
      toast.info('Please sign in first to upgrade your membership.');
      navigate('/login');
      return;
    }

    try {
      setProcessingPlan(planId);
      const checkout = await api.post('/payments/create-checkout', { planId });
      if (checkout.data.mode === 'stripe' && checkout.data.checkoutUrl) {
        window.location.assign(checkout.data.checkoutUrl);
        return;
      }

      const confirmed = await api.post('/payments/confirm', {
        planId,
        sessionId: checkout.data.sessionId,
      });
      setCurrentProfile(confirmed.data.user);
      showPremiumToast(confirmed.data.user?.plan || planId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Checkout failed.');
    } finally {
      setProcessingPlan('');
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="bg-[#FFF9F6] text-[#29202B] overflow-x-clip">
        {/* 1. Soft Midnight Romance Hero */}
        <HomeHero
          activeMembersCount={dataLoaded ? realStats.activeMembers : null}
          verifiedCount={dataLoaded ? realStats.verifiedProfiles : null}
          isLoggedIn={isLoggedIn}
        />

        {/* 2. Real Platform Statistics */}
        <HomeStats stats={realStats} loaded={dataLoaded} />

        {/* 3. How Duoza Works */}
        <HomeHowItWorks />

        {/* 4. Editorial Lifestyle Moments Showcase */}
        <HomeFeaturedProfiles isLoggedIn={isLoggedIn} />

        {/* 5. Why Choose Duoza */}
        <HomeFeatures />

        {/* 6. Editorial Experience Highlights / Testimonials */}
        <HomeTestimonials />

        {/* 7. Membership Pricing Section */}
        <section
          aria-labelledby="home-pricing-heading"
          className="bg-[#FFF9F6] border-b border-[#E9DCE5] py-20 sm:py-24"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-[#E9DCE5] text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.16em]">
                Duoza Membership
              </span>
              <h2
                id="home-pricing-heading"
                className="font-display text-3xl sm:text-5xl text-[#29202B] mt-3"
              >
                Your Connection, <span className="italic text-[#D96B88]">Your Way.</span>
              </h2>
              <p className="text-sm sm:text-base text-[#706472] mt-2">
                Start for free and unlock more possibilities when you&apos;re ready.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch pt-4">
              <PricingCard
                tier="free"
                name={FREE_PLAN.name}
                price={FREE_PLAN.priceInINR}
                perks={FREE_PLAN.perks}
                linkTo="/discover"
              />

              {plans.map((plan) => (
                <PricingCard
                  key={plan.id}
                  tier={plan.id}
                  name={plan.name}
                  price={plan.priceInINR}
                  perks={plan.perks || []}
                  isCurrent={Boolean(currentProfile?.isPremium && currentProfile?.plan === plan.id)}
                  processing={processingPlan === plan.id}
                  onSelect={() => handlePlanCheckout(plan.id)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 8. Safety & Privacy */}
        <HomeSafetySection />

        {/* 9. Frequently Asked Questions */}
        <section className="bg-white border-b border-[#E9DCE5] py-20 px-4 sm:px-6">
          <PricingFAQ />
        </section>

        {/* 10. Muted Plum Final CTA */}
        <section className="bg-[#FFF9F6] max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
          <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-[#56344F] via-[#462940] to-[#56344F] p-10 sm:p-16 text-center text-[#FFF9F6] shadow-[0_28px_65px_-22px_rgba(41,32,43,0.55)] border border-[#E3C3B0]/20">
            <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-[#D96B88]/22 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-[#E3C3B0]/16 blur-3xl" />

            <div className="relative z-10 max-w-2xl mx-auto">
              <span className="inline-block w-14 h-[2px] bg-[#E3C3B0] mb-6" aria-hidden="true" />
              <h2 className="font-display text-3xl sm:text-5xl text-[#FFF9F6] leading-[1.1] tracking-tight">
                Your Next Great Connection Could Start Here.
              </h2>
              <p className="text-sm sm:text-base text-[#FFF9F6]/78 mt-4 leading-relaxed">
                Stop wondering who&apos;s out there. Join Duoza, meet genuine people and create
                connections worth remembering.
              </p>
              <div className="mt-9">
                <MagneticButton>
                  <Link
                    to={isLoggedIn ? '/discover' : '/signup'}
                    className="inline-flex items-center gap-2 px-9 py-4 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_14px_30px_-8px_rgba(217,107,136,0.6)] hover:-translate-y-0.5 transition-all"
                  >
                    Start Your Journey &rarr;
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </div>
        </section>

        <MatchModal
          matchedUser={matchedData?.user}
          matchId={matchedData?.matchId}
          currentUser={currentProfile}
          onClose={() => setMatchedData(null)}
        />
      </main>
    </MotionConfig>
  );
}

export default Home;
