import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import api from '../api/axios';
import { setCredentials, setProfileData } from '../store/authSlice';
import signupHero from '../assets/signup-hero.jpg';
import {
  CheckCircleIcon,
  DuozaBrandMark,
  HeartGlyph,
  ShieldCheckIcon,
} from '../components/signup/AuthIcons';
import SignupForm from '../components/signup/SignupForm';
import EmailVerification from '../components/signup/EmailVerification';
import OnboardingLayout from '../components/signup/OnboardingLayout';
import BasicInformation from '../components/signup/BasicInformation';
import DatingPreferences from '../components/signup/DatingPreferences';
import ProfilePhotoUpload from '../components/signup/ProfilePhotoUpload';
import AboutYourself from '../components/signup/AboutYourself';
import LocationSetup from '../components/signup/LocationSetup';
import ProfilePreview from '../components/signup/ProfilePreview';
import { calculateAgeFromDob } from '../utils/signupValidation';

const HERO_FEATURES = [
  {
    id: 'verified',
    title: 'Verified Profiles',
    subtitle: 'Real people, real stories',
    icon: CheckCircleIcon,
    accent: 'text-[#29202B] bg-[#F3E8EF]',
    position: 'top-20 -right-3 xl:-right-5',
    anim: 'animate-float-slow',
  },
  {
    id: 'matches',
    title: 'Meaningful Matches',
    subtitle: 'Curated by shared values',
    icon: HeartGlyph,
    accent: 'text-[#D96B88] bg-[#FFF9F6]',
    position: 'top-1/2 -left-3 xl:-left-5 -translate-y-1/2',
    anim: 'animate-float-gentle',
  },
  {
    id: 'safe',
    title: 'Safe & Secure Dating',
    subtitle: 'Privacy-first controls',
    icon: ShieldCheckIcon,
    accent: 'text-emerald-600 bg-emerald-50',
    position: 'bottom-44 -right-3 xl:-right-5',
    anim: 'animate-float-slow',
  },
];

function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Top-level phase: 'signup' | 'verify' | 'onboarding'
  const [phase, setPhase] = useState('signup');

  // Registration form state
  const [formValues, setFormValues] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  // Auth & verification state
  const [authLoading, setAuthLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');

  // Onboarding state (Steps 1–6)
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);
  const [onboardingError, setOnboardingError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [onboarding, setOnboarding] = useState({
    dob: '',
    gender: '',
    interestedIn: '',
    lookingFor: 'Meaningful dating',
    relationshipPreferences: [],
    minAge: 21,
    maxAge: 32,
    distance: 50,
    photos: [],
    bio: '',
    profession: '',
    education: '',
    interests: [],
    city: '',
    locationGranted: false,
    coords: null,
  });

  const fullName = `${formValues.firstName.trim()} ${formValues.lastName.trim()}`.trim();

  const updateFormField = (field, value) => {
    setAuthError('');
    setFormValues((prev) => ({ ...prev, [field]: value }));
  };

  const updateOnboardingField = (field, value) => {
    setOnboardingError('');
    setOnboarding((prev) => ({ ...prev, [field]: value }));
  };

  // Phase 1: Register account via existing POST /api/users/register contract
  const handleRegister = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const { data } = await api.post('/users/register', {
        name: fullName,
        email: formValues.email.trim(),
        password: formValues.password,
      });

      setDevCodeHint(data.devVerificationCode || '');
      toast.success('Account created! Please verify your email.');
      setPhase('verify');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not create your account right now.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  // Phase 2: Verify 6-digit OTP & obtain real JWT for seamless onboarding
  const handleVerifyEmail = async (code) => {
    setAuthLoading(true);
    setAuthError('');
    setVerifySuccess('');
    try {
      const { data } = await api.post('/users/verify-email/confirm', {
        email: formValues.email.trim(),
        code,
      });

      setVerifySuccess(data.message || 'Email verified successfully!');
      toast.success('Email verified! Let’s personalize your profile.');

      // Exchange credentials for a real JWT via existing POST /api/users/login
      try {
        const loginRes = await api.post('/users/login', {
          email: formValues.email.trim(),
          password: formValues.password,
        });
        dispatch(
          setCredentials({
            token: loginRes.data.token,
            user: loginRes.data.user,
          })
        );
        setTimeout(() => {
          setPhase('onboarding');
        }, 450);
      } catch {
        toast.info('Email verified! Please sign in to finish setting up your profile.');
        setTimeout(() => navigate('/login'), 700);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired verification code.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setAuthLoading(false);
    }
  };

  // Resend OTP via existing POST /api/users/verify-email/send
  const handleResendOtp = async () => {
    setResending(true);
    setAuthError('');
    setVerifySuccess('');
    try {
      const { data } = await api.post('/users/verify-email/send', {
        email: formValues.email.trim(),
      });
      if (data.devVerificationCode) {
        setDevCodeHint(data.devVerificationCode);
      }
      toast.success(data.message || 'A new verification code has been sent.');
      return true;
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not resend verification code.';
      setAuthError(msg);
      toast.error(msg);
      return false;
    } finally {
      setResending(false);
    }
  };

  const handleChangeEmail = () => {
    setAuthError('');
    setVerifySuccess('');
    setDevCodeHint('');
    setPhase('signup');
  };

  // Validate each onboarding step before proceeding
  const validateStep = (step) => {
    if (step === 1) {
      if (!onboarding.dob) return 'Please select your date of birth.';
      const age = calculateAgeFromDob(onboarding.dob);
      if (age === null || age < 18) {
        return 'You must be at least 18 years old to join Duoza.';
      }
      if (!onboarding.gender) return 'Please select how you identify.';
      if (!onboarding.interestedIn) return 'Please choose who you are interested in meeting.';
    }

    if (step === 2) {
      if (!onboarding.lookingFor) return 'Please select what you are looking for.';
      if (onboarding.minAge >= onboarding.maxAge) {
        return 'Minimum age must be lower than maximum age.';
      }
    }

    if (step === 3) {
      if ((onboarding.photos || []).length === 0) {
        return 'Please upload at least one profile photo to continue.';
      }
    }

    if (step === 4) {
      if (!onboarding.bio.trim() || onboarding.bio.trim().length < 15) {
        return 'Write a short bio (at least 15 characters) so matches can get to know you.';
      }
      if ((onboarding.interests || []).length === 0) {
        return 'Pick at least one hobby or interest.';
      }
    }

    if (step === 5) {
      if (!onboarding.city.trim()) {
        return 'Please enter or select your city.';
      }
    }

    return '';
  };

  const goToStep = (nextStep) => {
    setOnboardingError('');
    setOnboardingStep(nextStep);
    setMaxReachedStep((prev) => Math.max(prev, nextStep));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Phase 3 final submit: Save supported fields to real MongoDB endpoints
  const handleCompleteOnboarding = async () => {
    setSavingProfile(true);
    setOnboardingError('');

    try {
      const age = calculateAgeFromDob(onboarding.dob);
      const profileForm = new FormData();
      profileForm.append('name', fullName);
      if (age) profileForm.append('age', String(age));
      profileForm.append('gender', onboarding.gender);
      profileForm.append('city', onboarding.city.trim());
      profileForm.append('profession', onboarding.profession.trim());
      profileForm.append('bio', onboarding.bio.trim());
      profileForm.append('interests', onboarding.interests.join(', '));

      // Primary photo uploaded through existing upload.single('avatar') contract
      const primaryPhoto = onboarding.photos[0];
      if (primaryPhoto?.file) {
        profileForm.append('avatar', primaryPhoto.file);
      }

      const [profileRes] = await Promise.all([
        api.put('/users/profile', profileForm),
        api.put('/users/preferences', {
          city: onboarding.city.trim(),
          gender: onboarding.interestedIn === 'Everyone' ? '' : onboarding.interestedIn,
          minAge: onboarding.minAge,
          maxAge: onboarding.maxAge,
          interests: onboarding.interests,
        }),
      ]);

      dispatch(setProfileData(profileRes.data));
      toast.success('Welcome to Duoza! Your profile is live.');
      navigate('/discover');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Could not save your profile right now. Please try again.';
      setOnboardingError(msg);
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleContinueStep = () => {
    if (onboardingStep === 6) {
      handleCompleteOnboarding();
      return;
    }
    const err = validateStep(onboardingStep);
    if (err) {
      setOnboardingError(err);
      return;
    }
    goToStep(onboardingStep + 1);
  };

  // Render 6-step Onboarding Phase
  if (phase === 'onboarding') {
    return (
      <main>
        <OnboardingLayout
          currentStep={onboardingStep}
          maxReachedStep={maxReachedStep}
          onStepClick={(step) => goToStep(step)}
          onBack={() => goToStep(Math.max(1, onboardingStep - 1))}
          onContinue={handleContinueStep}
          isLastStep={onboardingStep === 6}
          submitting={savingProfile}
          error={onboardingError}
        >
          {onboardingStep === 1 && (
            <BasicInformation data={onboarding} onChange={updateOnboardingField} />
          )}
          {onboardingStep === 2 && (
            <DatingPreferences data={onboarding} onChange={updateOnboardingField} />
          )}
          {onboardingStep === 3 && (
            <ProfilePhotoUpload
              photos={onboarding.photos}
              onChange={(nextPhotos) => updateOnboardingField('photos', nextPhotos)}
            />
          )}
          {onboardingStep === 4 && (
            <AboutYourself data={onboarding} onChange={updateOnboardingField} />
          )}
          {onboardingStep === 5 && (
            <LocationSetup data={onboarding} onChange={updateOnboardingField} />
          )}
          {onboardingStep === 6 && (
            <ProfilePreview
              fullName={fullName}
              data={onboarding}
              onEditStep={(step) => goToStep(step)}
            />
          )}
        </OnboardingLayout>
      </main>
    );
  }

  // Render Soft Midnight Romance 2-Column Signup / Email Verification Experience
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-gradient-to-br from-[#FFF9F6] via-[#FFFFFF] to-[#F3E8EF] relative overflow-x-clip py-6 sm:py-10 lg:py-12 px-4 sm:px-6 flex items-center justify-center">
      {/* Ambient background glow orbs */}
      <div className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full bg-[#D96B88]/12 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-24 w-[420px] h-[420px] rounded-full bg-[#29202B]/14 blur-3xl" />

      <div className="relative w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* LEFT SECTION: Romantic Editorial Hero (Desktop/Tablet emphasis, compact strip on mobile) */}
        <section className="hidden lg:block lg:col-span-6 xl:col-span-6">
          <div className="relative mx-auto max-w-[520px]">
            <div className="relative rounded-[36px] overflow-hidden aspect-[4/5] shadow-[0_32px_70px_-24px_rgba(41,32,43,0.34)] border-4 border-white bg-[#F3E8EF]">
              <img
                src={signupHero}
                alt="Couple laughing together over coffee at golden hour"
                className="w-full h-full object-cover object-center"
              />

              {/* Soft romantic dusk gradient overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#29202B]/92 via-[#29202B]/22 to-[#D96B88]/10" />
              <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#29202B]/40 to-transparent" />

              {/* Top brand mark */}
              <div className="absolute top-6 left-6 right-6 flex items-center justify-between">
                <DuozaBrandMark light />
                <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-[11px] font-semibold text-white">
                  18+ Trusted Community
                </span>
              </div>

              {/* Bottom Hero Copy */}
              <div className="absolute bottom-7 left-7 right-7 text-white">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/16 backdrop-blur-md border border-white/25 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#FFF9F6]">
                  <HeartGlyph className="w-3 h-3 text-[#E3C3B0]" />
                  Where Chemistry Meets Connection
                </span>
                <h1 className="font-display text-4xl xl:text-[44px] font-bold leading-[1.08] tracking-tight mt-3">
                  Your Story Starts Here.
                </h1>
                <p className="text-sm xl:text-[15px] text-white/88 mt-2.5 leading-relaxed max-w-md">
                  Meet genuine people, discover meaningful connections and find someone special.
                </p>
              </div>
            </div>

            {/* 3 Floating Feature Cards */}
            {HERO_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.id}
                  className={`absolute ${feat.position} ${feat.anim} z-20 flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#F3E8EF] shadow-[0_18px_36px_-14px_rgba(41,32,43,0.22)]`}
                >
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${feat.accent}`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#29202B] whitespace-nowrap">
                      {feat.title}
                    </p>
                    <p className="text-[10.5px] text-[#706472] whitespace-nowrap mt-0.5">
                      {feat.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT SECTION: White Registration / Verification Card */}
        <section className="lg:col-span-6 xl:col-span-6 w-full max-w-[490px] mx-auto">
          {/* Compact mobile brand banner */}
          <div className="lg:hidden flex flex-col items-center text-center mb-5">
            <DuozaBrandMark />
            <p className="font-display text-xl text-[#29202B] mt-3">
              Your Story Starts Here.
            </p>
            <p className="text-xs text-[#706472] mt-1 max-w-xs">
              Meet genuine people and discover meaningful connections.
            </p>
          </div>

          <div className="bg-white rounded-[30px] sm:rounded-[34px] border border-[#F3E8EF] shadow-[0_26px_65px_-22px_rgba(41,32,43,0.16)] p-6 sm:p-8 lg:p-9">
            <AnimatePresence mode="wait">
              {phase === 'signup' ? (
                <motion.div
                  key="phase-signup"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                >
                  <SignupForm
                    values={formValues}
                    onChange={updateFormField}
                    onSubmit={handleRegister}
                    loading={authLoading}
                    serverError={authError}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="phase-verify"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                >
                  <EmailVerification
                    email={formValues.email.trim()}
                    devCodeHint={devCodeHint}
                    onVerify={handleVerifyEmail}
                    onResend={handleResendOtp}
                    onChangeEmail={handleChangeEmail}
                    loading={authLoading}
                    resending={resending}
                    error={authError}
                    success={verifySuccess}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>
    </main>
  );
}

export default Signup;
