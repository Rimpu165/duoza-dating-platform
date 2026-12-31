import { Link } from 'react-router-dom';
import {
  CheckCircleIcon,
  LockIcon,
  ShieldCheckIcon,
} from '../signup/AuthIcons';

const SAFETY_PILLARS = [
  {
    title: 'Privacy Controls',
    desc: 'Choose who sees your age, city, email, and discovery profile.',
    icon: LockIcon,
  },
  {
    title: 'Profile Verification',
    desc: 'Request admin verification to display a trusted verified badge.',
    icon: CheckCircleIcon,
  },
  {
    title: 'Block & Unblock',
    desc: 'Remove unwanted accounts from matches, search, and chat anytime.',
    icon: ShieldCheckIcon,
  },
  {
    title: 'User Reporting',
    desc: 'Flag suspicious or inappropriate behavior directly to moderation.',
    icon: ShieldCheckIcon,
  },
];

function HomeSafetySection() {
  return (
    <section
      id="safety-privacy"
      aria-labelledby="safety-heading"
      className="bg-gradient-to-br from-[#F3E8EF]/70 via-[#FFF9F6]/45 to-[#F3E8EF]/65 border-y border-[#F3E8EF] py-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-[#F3E8EF] text-[#29202B] text-[10.5px] font-bold uppercase tracking-[0.14em]">
            Safety &amp; Privacy
          </span>
          <h2
            id="safety-heading"
            className="font-display text-3xl sm:text-4xl font-bold text-[#29202B] mt-3 leading-tight"
          >
            Your Comfort. Your Choice. Your Duoza.
          </h2>
          <p className="text-sm sm:text-base text-[#706472] mt-3 leading-relaxed">
            Your connections should feel safe. Stay in control of your experience with
            privacy options, reporting tools and verification features.
          </p>
          <Link
            to="/settings"
            className="inline-flex items-center gap-2 mt-7 px-7 py-3.5 rounded-full bg-[#D96B88] text-white text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(217,107,136,0.5)] hover:opacity-95 hover:-translate-y-0.5 transition-all"
          >
            Explore Safety &amp; Privacy &rarr;
          </Link>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SAFETY_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl bg-white border border-[#F3E8EF] p-5 sm:p-6 shadow-[0_12px_30px_-20px_rgba(41,32,43,0.14)]"
              >
                <span className="w-10 h-10 rounded-2xl bg-[#F3E8EF] text-[#29202B] flex items-center justify-center mb-3.5">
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
      </div>
    </section>
  );
}

export default HomeSafetySection;
