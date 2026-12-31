import { motion } from 'framer-motion';
import { SparklesIcon } from '../signup/AuthIcons';

const EXPERIENCE_QUOTES = [
  {
    quote:
      'Instead of endless noise, Duoza puts shared interests and thoughtful profiles front and center so conversations start naturally.',
    label: 'Thoughtful Discovery',
    accent: 'Meaningful matching over mindless swiping',
  },
  {
    quote:
      'Real-time chat, typing indicators, and instant match alerts keep the momentum alive from the very first hello.',
    label: 'Effortless Conversations',
    accent: 'Private, real-time messaging built in',
  },
  {
    quote:
      'Choosing who sees my age, city, and online status makes exploring new connections feel comfortable and genuinely respectful.',
    label: 'Privacy-First Comfort',
    accent: 'Full visibility, block, and report controls',
  },
];

function HomeTestimonials() {
  return (
    <section
      aria-labelledby="duoza-experience-heading"
      className="bg-gradient-to-br from-[#56344F] via-[#462940] to-[#56344F] py-20 sm:py-24 text-[#FFF9F6] relative overflow-x-clip"
    >
      <div className="pointer-events-none absolute top-0 left-1/3 w-96 h-96 rounded-full bg-[#E3C3B0]/10 blur-3xl" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-[#E3C3B0]/30 text-[#E3C3B0] text-[10.5px] font-bold uppercase tracking-[0.16em]">
            <SparklesIcon className="w-3.5 h-3.5" />
            The Experience
          </span>
          <h2
            id="duoza-experience-heading"
            className="font-display text-3xl sm:text-4xl text-[#FFF9F6] mt-3 leading-tight"
          >
            Designed for Real Chemistry.
          </h2>
          <p className="text-sm text-[#FFF9F6]/68 mt-2">
            Illustrative highlights of what defines the Duoza experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {EXPERIENCE_QUOTES.map((item, idx) => (
            <motion.blockquote
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="rounded-[28px] bg-white/6 backdrop-blur-xs border border-[#E3C3B0]/22 p-7 flex flex-col justify-between gap-6"
            >
              <div>
                <span className="font-display text-4xl text-[#E3C3B0] leading-none block mb-2">
                  &ldquo;
                </span>
                <p className="text-sm sm:text-[15px] text-[#FFF9F6]/88 leading-relaxed">
                  {item.quote}
                </p>
              </div>
              <footer className="pt-4 border-t border-[#E3C3B0]/15">
                <p className="font-display text-lg text-[#FFF9F6]">{item.label}</p>
                <p className="text-xs text-[#E3C3B0]/85 mt-0.5">{item.accent}</p>
              </footer>
            </motion.blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HomeTestimonials;
