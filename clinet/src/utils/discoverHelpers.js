const DEV_SKILL_TAGS = new Set([
  'mern',
  'react',
  'reactjs',
  'node',
  'node.js',
  'nodejs',
  'mongodb',
  'express',
  'expressjs',
  'tailwind',
  'tailwindcss',
  'ui/ux',
  'javascript',
  'typescript',
  'python',
  'java',
  'html',
  'css',
  'api',
  'apis',
  'git',
  'github',
  'sql',
  'postgres',
  'postgresql',
  'full-stack',
  'fullstack',
  'backend',
  'frontend',
  'next.js',
  'nextjs',
  'redux',
  'vite',
  'docker',
  'aws',
  'c++',
  'php',
  'laravel',
  'flutter',
  'react native',
  'socket.io',
  'cloudinary',
]);

/**
 * Exclude technical/programming skill tags so Discover profiles stay dating-focused.
 */
export function filterDatingInterests(interests = []) {
  if (!Array.isArray(interests)) return [];
  return interests
    .map((tag) => String(tag || '').trim())
    .filter((tag) => tag.length > 0 && !DEV_SKILL_TAGS.has(tag.toLowerCase()));
}

/**
 * Explain compatibility from real shared attributes rather than showing unexplained percentages alone.
 */
export function computeMatchReasons(profile, { myInterests = [], myCity = '', myAge = null } = {}) {
  if (!profile) return { sharedInterests: [], reasons: [] };

  const cleanMine = new Set(filterDatingInterests(myInterests).map((t) => t.toLowerCase()));
  const profileInterests = filterDatingInterests(profile.interests);
  const sharedInterests = profileInterests.filter((t) => cleanMine.has(t.toLowerCase()));
  const reasons = [];

  if (sharedInterests.length > 0) {
    const preview = sharedInterests.slice(0, 3).join(', ');
    reasons.push(
      `${sharedInterests.length} shared interest${sharedInterests.length > 1 ? 's' : ''}: ${preview}`
    );
  }

  if (
    profile.showCity !== false &&
    myCity &&
    profile.city &&
    myCity.trim().toLowerCase() === profile.city.trim().toLowerCase()
  ) {
    reasons.push(`Both based in ${profile.city}`);
  }

  if (profile.showAge !== false && myAge && profile.age) {
    const diff = Math.abs(Number(myAge) - Number(profile.age));
    if (diff <= 3) reasons.push('Close in age');
  }

  if (profile.isVerified) {
    reasons.push('Verified Duoza profile');
  }

  return { sharedInterests, reasons };
}

/**
 * Build real lifestyle/snapshot badges strictly from populated backend profile fields.
 */
export function deriveLifestyleBadges(profile) {
  if (!profile) return [];
  const items = [];
  if (profile.showCity !== false && profile.city) {
    items.push({ key: 'city', label: profile.city });
  }
  if (profile.profession && !/^(mern|full[- ]?stack|node|react)\b/i.test(profile.profession.trim())) {
    items.push({ key: 'profession', label: profile.profession.trim() });
  }
  if (profile.gender) {
    items.push({ key: 'gender', label: profile.gender });
  }
  if (profile.isPremium) {
    items.push({ key: 'plan', label: `Duoza ${profile.plan || 'Plus'}` });
  }
  return items;
}

/**
 * Extract safe, displayable display location/age honoring user privacy flags.
 */
export function getVisibleAge(profile) {
  if (!profile || profile.showAge === false || !profile.age) return null;
  return profile.age;
}

export function getVisibleCity(profile) {
  if (!profile || profile.showCity === false || !profile.city) return '';
  return profile.city;
}

/**
 * Build removable filter chips for the active Discover filters bar.
 */
export function getActiveFilterChips(filters = {}, defaultGender = '') {
  const chips = [];

  if (filters.gender && filters.gender !== defaultGender) {
    const labelMap = { Female: 'Women', Male: 'Men', Other: 'Other' };
    chips.push({
      key: 'gender',
      label: labelMap[filters.gender] || filters.gender,
    });
  } else if (!filters.gender && defaultGender) {
    chips.push({ key: 'gender', label: 'Everyone' });
  }

  if (filters.minAge || filters.maxAge) {
    chips.push({
      key: 'age',
      label: `Ages ${filters.minAge || '18'}–${filters.maxAge || '60+'}`,
    });
  }

  if (filters.city && filters.city.trim()) {
    chips.push({ key: 'city', label: filters.city.trim() });
  }

  if (filters.distanceKm) {
    chips.push({ key: 'distanceKm', label: `Within ${filters.distanceKm} km` });
  }

  if (filters.relationshipGoal) {
    chips.push({ key: 'relationshipGoal', label: filters.relationshipGoal });
  }

  if (filters.interests && filters.interests.trim()) {
    filters.interests
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .forEach((tag) => {
        chips.push({ key: `interest:${tag}`, label: tag, interest: tag });
      });
  }

  if (filters.verifiedOnly) {
    chips.push({ key: 'verifiedOnly', label: 'Verified only' });
  }

  if (filters.recentlyActive) {
    chips.push({ key: 'recentlyActive', label: 'Recently active' });
  }

  return chips;
}

/**
 * Normalize a bio into a clean personal prompt/story snippet without altering the underlying text.
 */
export function getSafeBioSnippet(profile, fallback = 'Here for thoughtful conversations and genuine connections.') {
  const raw = String(profile?.bio || '').trim();
  if (!raw) return fallback;
  return raw;
}
