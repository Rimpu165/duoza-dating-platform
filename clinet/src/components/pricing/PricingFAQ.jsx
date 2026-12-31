import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const FAQS = [
  {
    q: 'What is included in the Free plan?',
    a: 'The Free plan includes the standard Discovery swipe deck, profile editing with Cloudinary avatar upload, and real-time Socket.io chat with your mutual matches at ₹0.',
  },
  {
    q: 'What is the difference between Plus and Gold?',
    a: 'Plus (₹199 / 30 days) adds Unlimited Rewinds (Undo), 5 Profile Boosts per month, and an ad-free Discovery deck. Gold (₹499 / 30 days) includes everything in Plus plus See Who Liked You, Priority Match Placement, and the Gold Verified Badge.',
  },
  {
    q: 'How long does a membership last?',
    a: 'Both Plus and Gold plans are activated for 30 days from confirmation. Your active expiry date is shown at the top of this page while your membership is active.',
  },
  {
    q: 'How can I upgrade my plan?',
    a: 'Sign in to your Duoza account, choose Plus or Gold above, and click the upgrade button. The backend creates a checkout session and activates your plan once confirmed.',
  },
  {
    q: 'Can I cancel my membership?',
    a: 'Yes. While a paid plan is active, use the Cancel Subscription button in your status bar above to downgrade your account back to the Free plan immediately.',
  },
  {
    q: 'How are payments processed?',
    a: 'Payments are routed through POST /api/payments/create-checkout. When a Stripe secret key is configured on the server, you are redirected to Stripe Checkout; otherwise, local development mode uses a mock checkout session and records a payment receipt in MongoDB.',
  },
];

function PricingFAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section aria-labelledby="pricing-faq-heading" className="max-w-3xl mx-auto space-y-6">
      <div className="text-center">
        <span className="inline-block px-3 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-[10.5px] font-bold uppercase tracking-[0.14em]">
          Got Questions?
        </span>
        <h2
          id="pricing-faq-heading"
          className="font-display text-2xl sm:text-3xl font-bold text-[#29202B] mt-2.5"
        >
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={`rounded-2xl border bg-white transition-colors ${
                isOpen
                  ? 'border-[#D96B88]/35 shadow-[0_12px_28px_-20px_rgba(217,107,136,0.28)]'
                  : 'border-[#F3E8EF] hover:border-[#29202B]/35'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-display text-base sm:text-[17px] font-bold text-[#29202B]">
                  {item.q}
                </span>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                    isOpen
                      ? 'bg-[#FFF9F6] text-[#D96B88] rotate-45'
                      : 'bg-[#F3E8EF] text-[#29202B]'
                  }`}
                  aria-hidden="true"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.3} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-4 text-sm text-[#706472] leading-relaxed">
                      {item.a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default PricingFAQ;
