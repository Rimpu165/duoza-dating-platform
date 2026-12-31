import { motion } from 'framer-motion';
import { CheckIcon } from './AuthIcons';
import { ONBOARDING_STEPS } from '../../utils/signupValidation';

function OnboardingProgress({ currentStep, maxReachedStep, onStepClick }) {
  const total = ONBOARDING_STEPS.length;
  const percentage = Math.round((currentStep / total) * 100);
  const currentMeta = ONBOARDING_STEPS[currentStep - 1] || ONBOARDING_STEPS[0];

  return (
    <div className="mb-6">
      <div className="flex items-end justify-between gap-4 mb-2.5">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#29202B]">
            Step {currentStep} of {total} &middot; {currentMeta.title}
          </p>
          <p className="text-xs text-[#706472] mt-0.5">{currentMeta.subtitle}</p>
        </div>
        <span className="shrink-0 px-3 py-1 rounded-full bg-[#FFF9F6] border border-[#D96B88]/20 text-[11.5px] font-bold text-[#D96B88] tabular-nums">
          {percentage}% Complete
        </span>
      </div>

      {/* Gradient progress bar */}
      <div
        className="w-full h-2 rounded-full bg-[#F3E8EF] overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <motion.div
          className="h-full rounded-full bg-[#D96B88]"
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      {/* Compact step pills */}
      <div className="mt-4 grid grid-cols-6 gap-1.5 sm:gap-2">
        {ONBOARDING_STEPS.map((step) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;
          const isClickable = step.id <= maxReachedStep && step.id !== currentStep;

          return (
            <button
              key={step.id}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onStepClick(step.id)}
              className={`group flex flex-col items-center gap-1 transition-all ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              }`}
              aria-current={isActive ? 'step' : undefined}
            >
              <span
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] font-bold transition-all duration-200 ${
                  isActive
                    ? 'bg-[#D96B88] text-white shadow-[0_6px_16px_-6px_rgba(217,107,136,0.65)] scale-105'
                    : isCompleted
                    ? 'bg-[#FFF9F6] text-[#D96B88] border border-[#D96B88]/35 group-hover:bg-[#D96B88] group-hover:text-white'
                    : 'bg-[#F3E8EF]/70 text-[#706472]'
                }`}
              >
                {isCompleted ? <CheckIcon className="w-3.5 h-3.5" /> : step.id}
              </span>
              <span
                className={`hidden sm:block text-[10px] font-semibold truncate max-w-full ${
                  isActive
                    ? 'text-[#29202B]'
                    : isCompleted
                    ? 'text-[#D96B88]'
                    : 'text-[#706472]'
                }`}
              >
                {step.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default OnboardingProgress;
