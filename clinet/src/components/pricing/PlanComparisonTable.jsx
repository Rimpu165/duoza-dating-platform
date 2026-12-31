import { CheckIcon } from '../signup/AuthIcons';

const COMPARISON_ROWS = [
  { label: 'Standard Discovery', free: true, plus: true, gold: true },
  { label: 'Standard Likes', free: true, plus: true, gold: true },
  { label: 'Real-Time Chat', free: true, plus: true, gold: true },
  { label: 'Unlimited Rewinds', free: false, plus: true, gold: true },
  { label: 'Profile Boosts', free: false, plus: '5 / mo', gold: '5 / mo' },
  { label: 'Ad-free Discovery', free: false, plus: true, gold: true },
  { label: 'See Who Liked You', free: false, plus: false, gold: true },
  { label: 'Priority Match Placement', free: false, plus: false, gold: true },
  { label: 'Gold Badge', free: false, plus: false, gold: true },
];

function CellValue({ value, highlight = false }) {
  if (typeof value === 'string') {
    return (
      <span
        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
          highlight
            ? 'bg-[#FFF9F6] text-[#D96B88]'
            : 'bg-[#F3E8EF] text-[#29202B]'
        }`}
      >
        {value}
      </span>
    );
  }

  if (value) {
    return (
      <span
        className={`w-6 h-6 mx-auto rounded-full flex items-center justify-center ${
          highlight
            ? 'bg-[#E3C3B0] text-white'
            : 'bg-emerald-50 text-emerald-600'
        }`}
        aria-label="Included"
      >
        <CheckIcon className="w-3.5 h-3.5" />
      </span>
    );
  }

  return (
    <span
      className="w-6 h-6 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center"
      aria-label="Not included"
    >
      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </span>
  );
}

function PlanComparisonTable() {
  return (
    <section aria-labelledby="compare-plans-heading" className="space-y-6">
      <div className="text-center max-w-xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-[10.5px] font-bold uppercase tracking-[0.14em]">
          Side by Side
        </span>
        <h2
          id="compare-plans-heading"
          className="font-display text-2xl sm:text-3xl font-bold text-[#29202B] mt-2.5"
        >
          Compare Membership Plans
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          Every feature reflects your actual Duoza plan entitlements.
        </p>
      </div>

      <div className="bg-white rounded-[28px] border border-[#F3E8EF] shadow-[0_16px_40px_-24px_rgba(41,32,43,0.14)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#F3E8EF] bg-gradient-to-r from-[#FFF9F6]/55 via-white to-[#F3E8EF]/60">
                <th className="py-4 px-5 sm:px-6 text-xs font-bold uppercase tracking-wider text-[#706472]">
                  Features
                </th>
                <th className="py-4 px-4 text-center text-sm font-display font-bold text-[#29202B] w-28">
                  Free
                </th>
                <th className="py-4 px-4 text-center text-sm font-display font-bold text-[#29202B] w-28">
                  Plus
                </th>
                <th className="py-4 px-4 text-center text-sm font-display font-bold bg-[#FFF9F6] text-[#B98E76] w-28">
                  Gold
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E8EF]/75">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.label}
                  className="hover:bg-[#FFF9F6]/25 transition-colors"
                >
                  <td className="py-3.5 px-5 sm:px-6 text-sm font-medium text-[#29202B]">
                    {row.label}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <CellValue value={row.free} />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <CellValue value={row.plus} />
                  </td>
                  <td className="py-3.5 px-4 text-center bg-[#FFF9F6]/30">
                    <CellValue value={row.gold} highlight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default PlanComparisonTable;
