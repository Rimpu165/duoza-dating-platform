import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CompassIcon,
  HeartGlyph,
  UserIcon,
} from '../signup/AuthIcons';

const STEPS = [
  {
    number: '01',
    title: 'Create Your Story',
    desc: 'Build your profile, share your interests and show the world what makes you unique.',
    icon: UserIcon,
    to: '/signup',
    cta: 'Get Started',
    tone: 'bg-[#FFF9F6] text-[#D96B88]',
  },
  {
    number: '02',
    title: 'Discover Your People',
    desc: 'Explore profiles, discover shared interests and find people who match your preferences.',
    icon: CompassIcon,
    to: '/discover',
    cta: 'Explore Discovery',
    tone: 'bg-[#F3E8EF] text-[#29202B]',
  },
  {
    number: '03',
    title: 'Make It Meaningful',
    desc: 'Start conversations, build connections and let something beautiful begin.',
    icon: HeartGlyph,
    to: '/matches',
    cta: 'View Matches',
    tone: 'bg-[#FFF9F6] text-[#D96B88]',
  },
];

function HomeHowItWorks() {
  return (
    <section aria-labelledby="how-duoza-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFF9F6] text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.14em]">
          How It Works
        </span>
        <h2
          id="how-duoza-works"
          className="font-display text-3xl sm:text-4xl font-bold text-[#29202B] mt-3 leading-tight"
        >
          Your Story Starts With Three Simple Steps.
        </h2>
      </div>

      <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Subtle horizontal flow connector on desktop */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute top-14 left-[16%] right-[16%] h-[2px] bg-gradient-to-r from-[#FFF9F6] via-[#D96B88]/30 to-[#F3E8EF]"
        />

        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
            >
              <Link
                to={step.to}
                className="group relative h-full rounded-[28px] bg-white border border-[#F3E8EF] p-7 flex flex-col justify-between shadow-[0_12px_34px_-22px_rgba(41,32,43,0.16)] hover:border-[#D96B88]/35 hover:shadow-[0_22px_44px_-20px_rgba(217,107,136,0.2)] hover:-translate-y-1 transition-all duration-300"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className={`w-12 h-12 rounded-2xl ${step.tone} flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display text-3xl font-bold text-[#D96B88]">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#29202B]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#706472] mt-2 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#D96B88] group-hover:text-[#29202B] transition-colors">
                  {step.cta} &rarr;
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export default HomeHowItWorks;
