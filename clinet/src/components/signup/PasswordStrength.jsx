import { motion } from 'framer-motion';
import { CheckIcon } from './AuthIcons';
import { evaluatePassword } from '../../utils/signupValidation';

function PasswordStrength({ password, showChecklist = true }) {
  const { checks, level, strength, color, barColor } = evaluatePassword(password);

  if (!password) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mt-2.5 p-3.5 rounded-2xl bg-gradient-to-br from-[#FFF9F6]/75 via-white to-[#F3E8EF]/70 border border-[#F3E8EF]"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[11px] font-semibold text-[#706472] uppercase tracking-wider">
          Password strength
        </span>
        <span className={`text-[11.5px] font-bold ${color}`}>{strength}</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5" role="progressbar" aria-valuenow={level} aria-valuemin={0} aria-valuemax={3}>
        {[1, 2, 3].map((segment) => (
          <div
            key={segment}
            className="h-1.5 rounded-full bg-[#F3E8EF] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                segment <= level ? barColor : 'bg-transparent'
              }`}
              style={{ width: segment <= level ? '100%' : '0%' }}
            />
          </div>
        ))}
      </div>

      {showChecklist && (
        <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5">
          {checks.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                rule.passed ? 'text-emerald-700 font-medium' : 'text-[#706472]'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                  rule.passed
                    ? 'bg-emerald-500 text-white scale-100'
                    : 'bg-[#F3E8EF] text-[#706472]/70'
                }`}
              >
                {rule.passed ? (
                  <CheckIcon className="w-2.5 h-2.5" />
                ) : (
                  <span className="w-1 h-1 rounded-full bg-current" />
                )}
              </span>
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}

export default PasswordStrength;
