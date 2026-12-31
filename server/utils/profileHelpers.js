/**
 * Compute completion percentage (0-100) from filled profile fields.
 */
function calculateProfileCompletion(user) {
  if (!user) return 0;
  const checks = [
    Boolean(user.name && user.name.trim().length >= 2),
    Boolean(user.avatarUrl),
    Boolean(user.bio && user.bio.trim().length >= 10),
    Boolean(user.age),
    Boolean(user.gender),
    Boolean(user.city && user.city.trim()),
    Array.isArray(user.interests) && user.interests.length >= 1,
    Boolean(user.isEmailVerified),
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

/**
 * Compute a deterministic compatibility score (55-99) between viewer and candidate.
 */
function calculateCompatibility(viewer, candidate) {
  if (!viewer || !candidate) return 70;
  let score = 58;

  const viewerInterests = new Set(
    (viewer.interests || []).map((i) => String(i).trim().toLowerCase()).filter(Boolean)
  );
  const candidateInterests = (candidate.interests || [])
    .map((i) => String(i).trim().toLowerCase())
    .filter(Boolean);

  const sharedCount = candidateInterests.filter((i) => viewerInterests.has(i)).length;
  score += Math.min(sharedCount * 10, 26);

  if (
    viewer.city &&
    candidate.city &&
    viewer.city.trim().toLowerCase() === candidate.city.trim().toLowerCase()
  ) {
    score += 9;
  }

  if (viewer.age && candidate.age) {
    const diff = Math.abs(Number(viewer.age) - Number(candidate.age));
    if (diff <= 3) score += 5;
    else if (diff <= 6) score += 3;
  }

  if (candidate.isVerified) score += 2;

  return Math.min(99, Math.max(55, score));
}

/**
 * Normalize gender labels/filter values ('Men' -> 'Male', 'Women' -> 'Female', etc.).
 */
function normalizeGenderValue(value = '') {
  const clean = String(value).trim().toLowerCase();
  if (!clean || clean === 'all' || clean === 'everyone') return '';
  if (clean === 'male' || clean === 'men' || clean === 'man' || clean === 'boy') {
    return 'Male';
  }
  if (clean === 'female' || clean === 'women' || clean === 'woman' || clean === 'girl') {
    return 'Female';
  }
  if (clean === 'other' || clean === 'non-binary' || clean === 'nonbinary') {
    return 'Other';
  }
  return String(value).trim();
}

/**
 * Case-insensitive exact regex matcher for MongoDB gender filtering.
 */
function buildGenderMatch(value = '') {
  const normalized = normalizeGenderValue(value);
  if (!normalized) return null;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { $regex: `^${escaped}$`, $options: 'i' };
}

/**
 * Default target gender when no explicit gender filter is passed:
 * saved preference -> opposite gender (Male->Female, Female->Male) -> everyone.
 */
function getDefaultTargetGender(viewer = {}) {
  const prefGender = normalizeGenderValue(viewer?.preferences?.gender || '');
  if (prefGender) return prefGender;
  const selfGender = normalizeGenderValue(viewer?.gender || '');
  if (selfGender === 'Male') return 'Female';
  if (selfGender === 'Female') return 'Male';
  return '';
}

/**
 * Apply shared discovery filters to a MongoDB query object.
 */
function applyDiscoveryFilters(query, rawParams = {}, viewer = {}) {
  const { city, gender, minAge, maxAge, interests, verifiedOnly } = rawParams;

  if (city && String(city).trim()) {
    query.city = { $regex: String(city).trim(), $options: 'i' };
  }

  // Respect explicit gender='all'/'everyone' to show everyone;
  // otherwise fall back to saved preference or opposite gender.
  const rawGender = gender !== undefined ? String(gender).trim().toLowerCase() : undefined;
  let effectiveGender = '';
  if (rawGender === 'all' || rawGender === 'everyone') {
    effectiveGender = '';
  } else if (rawGender) {
    effectiveGender = String(gender).trim();
  } else {
    effectiveGender = getDefaultTargetGender(viewer);
  }

  const genderMatch = buildGenderMatch(effectiveGender);
  if (genderMatch) {
    query.gender = genderMatch;
  }

  if (minAge || maxAge) {
    query.age = {};
    if (minAge) query.age.$gte = Number(minAge);
    if (maxAge) query.age.$lte = Number(maxAge);
  }

  if (interests && String(interests).trim()) {
    const tags = String(interests)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    if (tags.length > 0) {
      query.interests = { $in: tags };
    }
  }

  if (verifiedOnly === 'true' || verifiedOnly === true) {
    query.isVerified = true;
  }

  return query;
}

module.exports = {
  calculateProfileCompletion,
  calculateCompatibility,
  normalizeGenderValue,
  buildGenderMatch,
  getDefaultTargetGender,
  applyDiscoveryFilters,
};
