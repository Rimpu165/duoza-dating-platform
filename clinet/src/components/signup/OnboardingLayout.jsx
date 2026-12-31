import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  DuozaBrandMark,
  SpinnerIcon,
} from './AuthIcons';
import OnboardingProgress from './OnboardingProgress';

function OnboardingLayout({
  currentStep,
  maxReachedStep,
  onStepClick,
  onBack,
  onContinue,
  continueLabel = 'Continue',
  isLastStep = false,
  canContinue = true,
  submitting = false,
  error = '',
  children,
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-[#FFF9F6]/85 via-white to-[#F3E8EF]/85 py-6 sm:py-10 px-3.5 sm:px-6 pb-28 sm:pb-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#FFF9F6] blur-3xl opacity-90" />
      <div className="pointer-events-none absolute bottom-0 -right-24 w-80 h-80 rounded-full bg-[#F3E8EF] blur-3xl opacity-90" />

      <div className="relative max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-5 px-1">
          <DuozaBrandMark size="sm" />
          <span className="text-[11px] font-semibold text-[#706472] bg-white/85 px-3 py-1 rounded-full border border-[#F3E8EF]">
            Profile Setup
          </span>
        </div>

        <div className="bg-white rounded-[28px] sm:rounded-[32px] border border-[#F3E8EF] shadow-[0_24px_60px_-20px_rgba(41,32,43,0.14)] p-5 sm:p-8 lg:p-9">
          <OnboardingProgress
            currentStep={currentStep}
            maxReachedStep={maxReachedStep}
            onStepClick={onStepClick}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="mt-5 flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
              >
                <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop Action Bar */}
          <div className="hidden sm:flex items-center justify-between gap-3 mt-8 pt-6 border-t border-[#F3E8EF]">
            <button
              type="button"
              onClick={onBack}
              disabled={currentStep === 1 || submitting}
              className="px-5 py-3 rounded-2xl border border-[#F3E8EF] bg-white text-sm font-semibold text-[#29202B] hover:border-[#D96B88]/40 hover:bg-[#FFF9F6]/50 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Back
            </button>

            <button
              type="button"
              onClick={onContinue}
              disabled={!canContinue || submitting}
              className="min-w-[190px] px-7 py-3.5 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
            >
              {submitting ? (
                <>
                  <SpinnerIcon className="w-4 h-4" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <span>{isLastStep ? 'Complete My Profile' : continueLabel}</span>
                  {!isLastStep && <ArrowRightIcon className="w-4 h-4" />}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#F3E8EF] px-4 py-3 shadow-[0_-10px_28px_-12px_rgba(41,32,43,0.16)] flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={currentStep === 1 || submitting}
          aria-label="Back"
          className="px-4 py-3 rounded-2xl border border-[#F3E8EF] bg-white text-sm font-semibold text-[#29202B] flex items-center justify-center disabled:opacity-35"
        >
          <ArrowLeftIcon className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onContinue}
          disabled={!canContinue || submitting}
          className="flex-1 py-3.5 px-5 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold shadow-[0_10px_24px_-10px_rgba(217,107,136,0.55)] flex items-center justify-center gap-2 disabled:opacity-45"
        >
          {submitting ? (
            <>
              <SpinnerIcon className="w-4 h-4" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <span>{isLastStep ? 'Complete My Profile' : continueLabel}</span>
              {!isLastStep && <ArrowRightIcon className="w-4 h-4" />}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default OnboardingLayout;
