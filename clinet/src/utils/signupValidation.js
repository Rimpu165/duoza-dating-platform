export const PASSWORD_RULES = [
  {
    id: 'length',
    label: 'At least 8 characters',
    test: (pw) => pw.length >= 8,
  },
  {
    id: 'upper',
    label: 'One uppercase letter (A-Z)',
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: 'lower',
    label: 'One lowercase letter (a-z)',
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    id: 'number',
    label: 'One number (0-9)',
    test: (pw) => /[0-9]/.test(pw),
  },
  {
    id: 'special',
    label: 'One special character (!@#$...)',
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

export function evaluatePassword(password = '') {
  const checks = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(password),
  }));

  const score = checks.filter((c) => c.passed).length;

  let strength = 'Weak';
  let color = 'text-rose-600';
  let barColor = 'bg-rose-500';
  let level = 1;

  if (!password) {
    strength = '';
    level = 0;
  } else if (score === 5) {
    strength = 'Strong';
    color = 'text-emerald-600';
    barColor = 'bg-gradient-to-r from-emerald-500 to-teal-500';
    level = 3;
  } else if (score >= 3) {
    strength = 'Medium';
    color = 'text-amber-600';
    barColor = 'bg-gradient-to-r from-amber-400 to-orange-500';
    level = 2;
  }

  return {
    checks,
    score,
    level,
    strength,
    color,
    barColor,
    isValid: score === PASSWORD_RULES.length,
  };
}

export function isValidEmail(email = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());
}

export function calculateAgeFromDob(dobString) {
  if (!dobString) return null;
  const dob = new Date(`${dobString}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function getMaxAdultDob() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().split('T')[0];
}

export const GENDER_OPTIONS = [
  { value: 'Female', label: 'Woman', desc: 'She / Her' },
  { value: 'Male', label: 'Man', desc: 'He / Him' },
  { value: 'Other', label: 'Non-binary / Other', desc: 'They / Them & more' },
];

export const INTERESTED_IN_OPTIONS = [
  { value: 'Female', label: 'Women', desc: 'Discover women on Duoza' },
  { value: 'Male', label: 'Men', desc: 'Discover men on Duoza' },
  { value: 'Everyone', label: 'Everyone', desc: 'Open to all genders' },
];

export const LOOKING_FOR_OPTIONS = [
  {
    value: 'Long-term relationship',
    label: 'Long-term relationship',
    desc: 'Building something lasting & committed',
  },
  {
    value: 'Meaningful dating',
    label: 'Meaningful dating',
    desc: 'Getting to know someone intentionally',
  },
  {
    value: 'Friendship first',
    label: 'Friendship first',
    desc: 'Letting real chemistry grow naturally',
  },
  {
    value: 'Still figuring it out',
    label: 'Still figuring it out',
    desc: 'Open to seeing where conversations lead',
  },
];

export const RELATIONSHIP_PREF_OPTIONS = [
  'Monogamous',
  'Marriage-minded',
  'Slow-paced',
  'Adventure partner',
  'Deep conversations',
  'Family-oriented',
];

export const INTEREST_SUGGESTIONS = [
  'Travel',
  'Coffee',
  'Music',
  'Fitness',
  'Photography',
  'Cooking',
  'Art & Design',
  'Movies',
  'Reading',
  'Hiking',
  'Yoga',
  'Foodie',
  'Dancing',
  'Pets',
  'Gaming',
  'Startups',
  'Podcasts',
  'Road Trips',
];

export const QUICK_CITIES = [
  'Mumbai',
  'Bengaluru',
  'Delhi',
  'Pune',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Jaipur',
];

export const ONBOARDING_STEPS = [
  { id: 1, title: 'Basics', subtitle: 'Tell us who you are' },
  { id: 2, title: 'Preferences', subtitle: 'Who & what you seek' },
  { id: 3, title: 'Photos', subtitle: 'Show your best self' },
  { id: 4, title: 'About You', subtitle: 'Share your vibe' },
  { id: 5, title: 'Location', subtitle: 'Matches near you' },
  { id: 6, title: 'Preview', subtitle: 'Review & launch' },
];

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // Matches server/middleware/upload.js
export const MAX_BIO_LENGTH = 300; // Matches server/models/User.js
