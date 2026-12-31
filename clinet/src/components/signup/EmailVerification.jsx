import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  MailIcon,
  SpinnerIcon,
} from './AuthIcons';
import OTPInput from './OTPInput';

function EmailVerification({
  email,
  devCodeHint = '',
  onVerify,
  onResend,
  onChangeEmail,
  loading = false,
  resending = false,
  error = '',
  success = '',
}) {
  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(45);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (code.replace(/\D/g, '').length !== 6) return;
    onVerify(code.trim());
  };

  const handleResendClick = async () => {
    if (secondsLeft > 0 || resending) return;
    const ok = await onResend();
    if (ok) {
      setSecondsLeft(45);
      setCode('');
    }
  };

  const isCodeComplete = code.replace(/\D/g, '').length === 6;

  return (
    <div className="w-full text-center">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35 }}
        className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-[#FFF9F6] to-[#F3E8EF] border border-[#F3E8EF] text-[#D96B88] flex items-center justify-center shadow-[0_14px_30px_-14px_rgba(217,107,136,0.45)] mb-5"
      >
        <MailIcon className="w-7 h-7" />
      </motion.div>

      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-[10.5px] font-bold uppercase tracking-[0.12em]">
        Step 1 of 2 &middot; Security Check
      </span>

      <h2 className="font-display text-3xl font-bold text-[#29202B] mt-3">
        Verify Your Email
      </h2>

      <p className="text-sm text-[#706472] mt-2 leading-relaxed">
        We sent a 6-digit verification code to{' '}
        <strong className="text-[#29202B] font-semibold break-all">{email}</strong>
      </p>

      <button
        type="button"
        onClick={onChangeEmail}
        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B88] hover:text-[#29202B] transition-colors cursor-pointer"
      >
        <ArrowLeftIcon className="w-3.5 h-3.5" />
        Change email address
      </button>

      {devCodeHint && (
        <div className="mt-5 p-3 rounded-2xl bg-[#F3E8EF]/75 border border-[#29202B]/30 text-xs text-[#29202B] flex items-center justify-between gap-3">
          <span className="text-left">
            Local dev OTP (SMTP skipped):{' '}
            <strong className="font-mono text-sm tracking-widest text-[#29202B]">
              {devCodeHint}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setCode(String(devCodeHint).slice(0, 6))}
            className="shrink-0 px-2.5 py-1 rounded-full bg-white text-[#29202B] border border-[#29202B]/30 text-[11px] font-semibold hover:bg-[#29202B] hover:text-white transition-colors cursor-pointer"
          >
            Auto-fill
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <OTPInput
          value={code}
          onChange={setCode}
          length={6}
          error={Boolean(error)}
          disabled={loading}
        />

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
            >
              <AlertCircleIcon className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium"
            >
              <CheckCircleIcon className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="submit"
          disabled={!isCodeComplete || loading}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(217,107,136,0.55)] hover:opacity-95 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          {loading ? (
            <>
              <SpinnerIcon className="w-4 h-4" />
              <span>Verifying Email...</span>
            </>
          ) : (
            <>
              <span>Verify Email</span>
              <ArrowRightIcon className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#F3E8EF] text-xs text-[#706472]">
        Didn&apos;t receive the code?{' '}
        {secondsLeft > 0 ? (
          <span className="font-semibold text-[#29202B]">
            Resend OTP in <span className="tabular-nums text-[#29202B]">{secondsLeft}s</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResendClick}
            disabled={resending}
            className="font-semibold text-[#D96B88] hover:text-[#29202B] hover:underline transition-colors cursor-pointer disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend OTP'}
          </button>
        )}
      </div>
    </div>
  );
}

export default EmailVerification;
