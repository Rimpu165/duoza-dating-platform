import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import editorialCoffee from '../../assets/editorial-coffee.jpg';
import editorialEvening from '../../assets/editorial-evening.jpg';
import editorialWalk from '../../assets/editorial-walk.jpg';
import MagneticButton from '../motion/MagneticButton';
import VelocityTiltCard from '../motion/VelocityTiltCard';

const MOMENTS = [
  {
    id: 'coffee',
    eyebrow: '01 · Morning Chemistry',
    title: 'First Conversations',
    description:
      'Slow sunlit cafés, easy laughter, and the kind of warmth that makes an hour feel like a minute.',
    tags: ['Coffee Dates', 'Deep Talks'],
    image: editorialCoffee,
    alt: 'Couple smiling warmly across a sunlit wooden café table over coffee',
  },
  {
    id: 'evening',
    eyebrow: '02 · After Dusk',
    title: 'Midnight Romance',
    description:
      'Candlelit rooftops, soft city twilight, and conversations that linger well past the last toast.',
    tags: ['Dinner & Drinks', 'Live Music'],
    image: editorialEvening,
    alt: 'Couple sharing an intimate candlelit rooftop dinner at twilight',
  },
  {
    id: 'horizons',
    eyebrow: '03 · Shared Horizons',
    title: 'Built to Explore',
    description:
      'Quiet garden walks, spontaneous weekend escapes, and someone who sees the world your way.',
    tags: ['Travel', 'Weekends'],
    image: editorialWalk,
    alt: 'Couple walking hand-in-hand along a golden-hour stone garden promenade',
  },
];

function HomeFeaturedProfiles({ isLoggedIn = false }) {
  return (
    <section
      aria-labelledby="duoza-moments-heading"
      className="bg-white border-y border-[#E9DCE5] py-20 sm:py-24"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#F3E8EF] border border-[#E9DCE5] text-[#56344F] text-[10.5px] font-bold uppercase tracking-[0.16em]">
            The Duoza Vibe
          </span>
          <h2
            id="duoza-moments-heading"
            className="font-display text-3xl sm:text-5xl text-[#29202B] mt-3 leading-[1.1]"
          >
            Moments Worth{' '}
            <span className="italic text-[#D96B88]">Sharing.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#706472] mt-3 leading-relaxed">
            Because the best matches feel less like a profile card and more like the start of a story.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
          {MOMENTS.map((moment, idx) => (
            <motion.article
              key={moment.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="h-full"
            >
              <VelocityTiltCard maxTilt={4} className="h-full">
                <Link
                  to={isLoggedIn ? '/discover' : '/signup'}
                  className="group relative block h-full rounded-[28px] overflow-hidden aspect-[3/4] bg-[#56344F] border border-[#E9DCE5] shadow-[0_20px_50px_-24px_rgba(41,32,43,0.3)] hover:shadow-[0_28px_60px_-20px_rgba(41,32,43,0.42)] transition-shadow duration-300"
                >
                  <img
                    src={moment.image}
                    alt={moment.alt}
                    loading="lazy"
                    className="w-full h-full object-cover object-[center_28%] group-hover:scale-105 transition-transform duration-700 ease-out"
                  />

                  {/* Subtle warm editorial bottom scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#56344F]/92 via-[#56344F]/22 to-transparent" />

                  {/* Top subtle champagne hairline pill */}
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#56344F]/65 backdrop-blur-md border border-[#E3C3B0]/35 text-[#E3C3B0] text-[10.5px] font-semibold tracking-[0.12em] uppercase">
                    {moment.eyebrow}
                  </span>

                  {/* Editorial Content Overlay */}
                  <div className="absolute bottom-0 inset-x-0 p-6 text-[#FFF9F6]">
                    <h3 className="font-display text-2xl sm:text-[28px] text-[#FFF9F6] leading-tight">
                      {moment.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#FFF9F6]/82 mt-2 leading-relaxed">
                      {moment.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {moment.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-white/14 backdrop-blur-xs border border-[#E3C3B0]/25 text-[10.5px] font-semibold text-[#FFF9F6]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              </VelocityTiltCard>
            </motion.article>
          ))}
        </div>

        <div className="mt-12 text-center">
          <MagneticButton>
            <Link
              to={isLoggedIn ? '/discover' : '/signup'}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#56344F] hover:bg-[#462940] text-[#FFF9F6] text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(41,32,43,0.45)] transition-all"
            >
              {isLoggedIn ? 'Explore Real Profiles in Discover' : 'Join Duoza & Discover People'} &rarr;
            </Link>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}

export default HomeFeaturedProfiles;
