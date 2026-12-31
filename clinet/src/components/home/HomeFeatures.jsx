import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  CompassIcon,
  HeartGlyph,
  LockIcon,
  SparklesIcon,
  StarIcon,
} from '../signup/AuthIcons';

const FEATURES = [
  {
    title: 'Meaningful Matches',
    desc: 'Discover people based on shared interests and compatibility.',
    icon: HeartGlyph,
    surface: 'bg-[#FFF9F6]/70 border-[#F3E8EF]',
    iconColor: 'text-[#D96B88]',
  },
  {
    title: 'Smart Discovery',
    desc: 'Find relevant profiles through personalized discovery preferences.',
    icon: CompassIcon,
    surface: 'bg-[#F3E8EF]/70 border-[#E9DCE5]',
    iconColor: 'text-[#29202B]',
  },
  {
    title: 'Real-Time Conversations',
    desc: 'Connect and communicate through real-time messaging.',
    icon: SparklesIcon,
    surface: 'bg-[#FFF9F6]/70 border-[#F3E8EF]',
    iconColor: 'text-[#D96B88]',
  },
  {
    title: 'Verified Profiles',
    desc: 'Discover profiles with available verification indicators.',
    icon: CheckCircleIcon,
    surface: 'bg-[#F3E8EF]/70 border-[#E9DCE5]',
    iconColor: 'text-[#29202B]',
  },
  {
    title: 'User Privacy Matters',
    desc: 'Manage your visibility and personal information through privacy controls.',
    icon: LockIcon,
    surface: 'bg-[#FFF9F6]/70 border-[#F3E8EF]',
    iconColor: 'text-[#D96B88]',
  },
  {
    title: 'Premium Experience',
    desc: 'Unlock additional discovery features through membership plans.',
    icon: StarIcon,
    surface: 'bg-[#F3E8EF]/70 border-[#E9DCE5]',
    iconColor: 'text-[#29202B]',
  },
];

function HomeFeatures() {
  return (
    <section aria-labelledby="why-choose-duoza" className="max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-24">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-block px-3.5 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-[10.5px] font-bold uppercase tracking-[0.14em]">
          The Duoza Difference
        </span>
        <h2
          id="why-choose-duoza"
          className="font-display text-3xl sm:text-4xl font-bold text-[#29202B] mt-3"
        >
          Why Choose Duoza?
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {FEATURES.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.35, delay: (idx % 3) * 0.05 }}
              className={`rounded-[28px] border p-6 sm:p-7 ${item.surface} hover:-translate-y-1 hover:shadow-[0_18px_36px_-20px_rgba(41,32,43,0.18)] transition-all duration-300`}
            >
              <span className={`w-12 h-12 rounded-2xl bg-white ${item.iconColor} flex items-center justify-center shadow-2xs mb-5`}>
                <Icon className="w-5.5 h-5.5" />
              </span>
              <h3 className="font-display text-xl font-bold text-[#29202B]">
                {item.title}
              </h3>
              <p className="text-sm text-[#29202B]/75 mt-2 leading-relaxed">
                {item.desc}
              </p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export default HomeFeatures;
