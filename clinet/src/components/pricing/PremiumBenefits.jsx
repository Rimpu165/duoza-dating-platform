import {
  CheckCircleIcon,
  HeartGlyph,
  SparklesIcon,
  StarIcon,
} from '../signup/AuthIcons';

const BENEFITS = [
  {
    title: 'More Control',
    desc: 'Manage your discovery experience with Unlimited Rewinds and ad-free swiping.',
    icon: SparklesIcon,
    tone: 'bg-[#FFF9F6] text-[#D96B88]',
  },
  {
    title: 'Better Visibility',
    desc: 'Improve profile exposure through the 5 monthly boosts included with Plus and Gold.',
    icon: StarIcon,
    tone: 'bg-[#F3E8EF] text-[#29202B]',
  },
  {
    title: 'Discover Admirers',
    desc: 'See who already liked your profile with Gold and match back instantly.',
    icon: HeartGlyph,
    tone: 'bg-[#FFF9F6] text-[#D96B88]',
  },
  {
    title: 'Premium Experience',
    desc: 'Enjoy Priority Match Placement and the Gold Verified Badge on your profile.',
    icon: CheckCircleIcon,
    tone: 'bg-[#F3E8EF] text-[#29202B]',
  },
];

function PremiumBenefits() {
  return (
    <section aria-labelledby="why-premium-heading" className="space-y-6">
      <div className="text-center max-w-xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[#FFF9F6] text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.14em]">
          Built for Connections
        </span>
        <h2
          id="why-premium-heading"
          className="font-display text-2xl sm:text-3xl font-bold text-[#29202B] mt-2.5"
        >
          Why Choose Duoza Premium?
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {BENEFITS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-3xl bg-white border border-[#F3E8EF] p-5 sm:p-6 shadow-[0_12px_30px_-22px_rgba(41,32,43,0.16)] hover:shadow-[0_18px_38px_-20px_rgba(217,107,136,0.2)] hover:-translate-y-0.5 transition-all duration-200"
            >
              <span className={`w-11 h-11 rounded-2xl ${item.tone} flex items-center justify-center mb-4`}>
                <Icon className="w-5 h-5" />
              </span>
              <h3 className="font-display text-lg font-bold text-[#29202B]">
                {item.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-[#706472] mt-1.5 leading-relaxed">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default PremiumBenefits;
