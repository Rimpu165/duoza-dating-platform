import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  MailIcon,
  UserIcon,
} from './AuthIcons';
import ProgressButton from '../motion/ProgressButton';
import PasswordInput from './PasswordInput';
import PasswordStrength from './PasswordStrength';
import SocialLogin from './SocialLogin';
import { evaluatePassword, isValidEmail } from '../../utils/signupValidation';

function FieldInput({
  id,
  name,
  type = 'text',
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  icon,
  error,
  autoComplete,
  success = false,
}) {
  return (
    <div className="text-left">
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5"
      >
        {label}
      </label>
      <div className="relative group">
        <span
          className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
            error
              ? 'text-rose-500'
              : success
              ? 'text-emerald-500'
              : 'text-[#706472] group-focus-within:text-[#D96B88]'
          }`}
        >
          {icon}
        </span>
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pl-10 pr-4 py-3 rounded-2xl border bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 transition-all duration-200 focus:outline-none focus:ring-4 ${
            error
              ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-200/60'
              : success
              ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500 focus:ring-emerald-200/50'
              : 'border-[#F3E8EF] hover:border-[#D96B88]/35 focus:border-[#D96B88] focus:bg-white focus:ring-[#D96B88]/15'
          }`}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[11.5px] text-rose-600 mt-1.5 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

function SignupForm({
  values,
  onChange,
  onSubmit,
  loading = false,
  serverError = '',
}) {
  const [touched, setTouched] = useState({});
  const [legalDoc, setLegalDoc] = useState(null);

  const passwordMeta = evaluatePassword(values.password);
  const passwordsMatch =
    Boolean(values.confirmPassword) && values.password === values.confirmPassword;

  const getErrors = () => {
    const errs = {};
    if (!values.firstName.trim()) {
      errs.firstName = 'First name is required.';
    } else if (values.firstName.trim().length < 2) {
      errs.firstName = 'At least 2 characters.';
    }

    if (!values.lastName.trim()) {
      errs.lastName = 'Last name is required.';
    }

    if (!values.email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!isValidEmail(values.email)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!values.password) {
      errs.password = 'Please create a password.';
    } else if (!passwordMeta.isValid) {
      errs.password = 'Password must meet all 5 security requirements.';
    }

    if (!values.confirmPassword) {
      errs.confirmPassword = 'Please confirm your password.';
    } else if (values.password !== values.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    if (!values.agreeTerms) {
      errs.agreeTerms = 'Please accept the Terms of Service and Privacy Policy.';
    }

    return errs;
  };

  const errors = getErrors();
  const isFormValid = Object.keys(errors).length === 0;

  const markTouched = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({
      firstName: true,
      lastName: true,
      email: true,
      password: true,
      confirmPassword: true,
      agreeTerms: true,
    });
    if (!isFormValid) return;
    onSubmit();
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF9F6] border border-[#D96B88]/20 text-[#D96B88] text-[10.5px] font-bold uppercase tracking-[0.12em]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88]" />
          Free Membership
        </span>
        <h2 className="font-display text-3xl sm:text-[32px] font-bold text-[#29202B] tracking-tight mt-2.5">
          Create Your Account
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          Start building meaningful connections today.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FieldInput
            id="firstName"
            name="firstName"
            label="First Name"
            value={values.firstName}
            onChange={(e) => onChange('firstName', e.target.value)}
            onBlur={() => markTouched('firstName')}
            placeholder="Aarav"
            autoComplete="given-name"
            icon={<UserIcon className="w-4 h-4" />}
            error={touched.firstName ? errors.firstName : ''}
            success={Boolean(touched.firstName && !errors.firstName)}
          />
          <FieldInput
            id="lastName"
            name="lastName"
            label="Last Name"
            value={values.lastName}
            onChange={(e) => onChange('lastName', e.target.value)}
            onBlur={() => markTouched('lastName')}
            placeholder="Sharma"
            autoComplete="family-name"
            icon={<UserIcon className="w-4 h-4" />}
            error={touched.lastName ? errors.lastName : ''}
            success={Boolean(touched.lastName && !errors.lastName)}
          />
        </div>

        <FieldInput
          id="email"
          name="email"
          type="email"
          label="Email Address"
          value={values.email}
          onChange={(e) => onChange('email', e.target.value)}
          onBlur={() => markTouched('email')}
          placeholder="aarav@example.com"
          autoComplete="email"
          icon={<MailIcon className="w-4 h-4" />}
          error={touched.email ? errors.email : ''}
          success={Boolean(touched.email && !errors.email)}
        />

        <div>
          <PasswordInput
            id="password"
            name="password"
            label="Password"
            value={values.password}
            onChange={(e) => onChange('password', e.target.value)}
            onBlur={() => markTouched('password')}
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={touched.password && !passwordMeta.isValid ? errors.password : ''}
            success={Boolean(values.password && passwordMeta.isValid)}
          />
          <PasswordStrength password={values.password} />
        </div>

        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm Password"
          value={values.confirmPassword}
          onChange={(e) => onChange('confirmPassword', e.target.value)}
          onBlur={() => markTouched('confirmPassword')}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={
            touched.confirmPassword && !passwordsMatch ? errors.confirmPassword : ''
          }
          success={Boolean(values.confirmPassword && passwordsMatch)}
        />

        <div className="pt-0.5">
          <label className="flex items-start gap-2.5 cursor-pointer select-none group">
            <span className="relative mt-0.5 flex items-center justify-center shrink-0">
              <input
                type="checkbox"
                checked={values.agreeTerms}
                onChange={(e) => {
                  onChange('agreeTerms', e.target.checked);
                  markTouched('agreeTerms');
                }}
                className="sr-only"
              />
              <span
                className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all duration-200 ${
                  values.agreeTerms
                    ? 'bg-[#D96B88] border-transparent text-white shadow-xs shadow-[#D96B88]/30'
                    : touched.agreeTerms && errors.agreeTerms
                    ? 'border-rose-400 bg-rose-50'
                    : 'border-[#E9DCE5] bg-white group-hover:border-[#D96B88]'
                }`}
              >
                {values.agreeTerms && <CheckIcon className="w-3 h-3" />}
              </span>
            </span>
            <span className="text-xs text-[#706472] leading-relaxed">
              I agree to the{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="font-semibold text-[#D96B88] hover:underline cursor-pointer"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="font-semibold text-[#29202B] hover:underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>
          {touched.agreeTerms && errors.agreeTerms && (
            <p role="alert" className="text-[11.5px] text-rose-600 mt-1.5 font-medium">
              {errors.agreeTerms}
            </p>
          )}
        </div>

        <AnimatePresence>
          {serverError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium"
            >
              <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{serverError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <ProgressButton
          type="submit"
          status={loading ? 'loading' : serverError ? 'error' : 'idle'}
          loadingLabel="Creating Your Account..."
          errorLabel="Try Again"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(217,107,136,0.5)]"
        >
          <span>Create Free Account</span>
          <ArrowRightIcon className="w-4 h-4" />
        </ProgressButton>

        <SocialLogin disabled={loading} />

        <p className="pt-1 text-center text-[13px] text-[#706472]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#D96B88] hover:text-[#29202B] transition-colors hover:underline"
          >
            Sign In
          </Link>
        </p>
      </form>

      <AnimatePresence>
        {legalDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#29202B]/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setLegalDoc(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#F3E8EF] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-xl font-bold text-[#29202B]">
                {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h3>
              <p className="text-sm text-[#706472] mt-3 leading-relaxed">
                {legalDoc === 'privacy'
                  ? 'Your profile details, contact visibility, and private conversations on Duoza are protected and controlled directly through your Safety & Privacy settings.'
                  : 'By joining Duoza, you confirm you are at least 18 years old and agree to communicate respectfully, represent yourself authentically, and follow community safety guidelines.'}
              </p>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                className="mt-5 w-full py-2.5 rounded-2xl bg-[#D96B88] text-white text-sm font-semibold cursor-pointer hover:opacity-95 transition"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SignupForm;
