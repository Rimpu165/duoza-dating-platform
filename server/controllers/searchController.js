const User = require('../models/User');
const {
  calculateCompatibility,
  buildGenderMatch,
} = require('../utils/profileHelpers');

// GET /api/users/search — Dynamic Multi-Field Filtering, Sorting, Compatibility & Pagination
const searchUsers = async (req, res, next) => {
  try {
    const me = await User.findById(req.user.id).select(
      'city age interests blockedUsers'
    );
    const {
      q,
      city,
      gender,
      minAge,
      maxAge,
      interests,
      verifiedOnly,
      sortBy = 'newest',
      page = 1,
      limit = 8,
    } = req.query;

    const query = {
      _id: { $nin: [req.user.id, ...(me?.blockedUsers || [])] },
      blockedUsers: { $ne: req.user.id },
      isBlocked: { $ne: true },
      isProfileVisible: { $ne: false },
      role: { $ne: 'admin' },
      name: { $not: /^(test|platform admin)$/i },
      // Exclude empty incomplete shell accounts that have no profile details at all
      $and: [
        {
          $or: [
            { age: { $exists: true, $ne: null } },
            { bio: { $exists: true, $ne: '' } },
            { city: { $exists: true, $ne: '' } },
            { avatarUrl: { $exists: true, $ne: '' } },
          ],
        },
      ],
    };

    if (q && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = { $regex: escaped, $options: 'i' };
      query.$and.push({
        $or: [
          { name: regex },
          { bio: regex },
          { city: regex },
          { profession: regex },
          { interests: regex },
        ],
      });
    }

    if (city && city.trim()) {
      query.city = { $regex: city.trim(), $options: 'i' };
    }

    const genderMatch = buildGenderMatch(gender);
    if (genderMatch) {
      query.gender = genderMatch;
    }

    if (verifiedOnly === 'true') {
      query.isVerified = true;
    }

    if (minAge || maxAge) {
      query.age = {};
      if (minAge) query.age.$gte = Number(minAge);
      if (maxAge) query.age.$lte = Number(maxAge);
    }

    if (interests && interests.trim()) {
      const tags = interests
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
      if (tags.length > 0) {
        query.interests = { $in: tags };
      }
    }

    const sortMap = {
      ageAsc: { age: 1, _id: 1 },
      ageDesc: { age: -1, _id: -1 },
      recent: { updatedAt: -1, _id: -1 },
      newest: { createdAt: -1, _id: -1 },
      recommended: { updatedAt: -1, _id: -1 },
    };
    const sortOrder = sortMap[sortBy] || { createdAt: -1, _id: -1 };

    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 50);
    const skip = (safePage - 1) * safeLimit;

    const [rawUsers, total] = await Promise.all([
      User.find(query)
        .select(
          'name bio age gender city profession interests avatarUrl isVerified isPremium plan showAge showCity showOnlineStatus createdAt updatedAt'
        )
        .sort(sortOrder)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      User.countDocuments(query),
    ]);

    // Deduplicate strictly by _id string
    const seen = new Set();
    const users = [];
    for (const u of rawUsers) {
      const id = String(u._id);
      if (seen.has(id) || id === String(req.user.id)) continue;
      seen.add(id);
      users.push({
        ...u,
        compatibilityScore: calculateCompatibility(me, u),
      });
    }

    res.status(200).json({
      success: true,
      users,
      total,
      page: safePage,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/preferences — Read Saved Search Preferences
const getPreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('preferences');
    res.status(200).json({
      success: true,
      preferences: user?.preferences || {},
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/preferences — Save Preferred Search Filters
const savePreferences = async (req, res, next) => {
  try {
    const { city = '', gender = '', minAge, maxAge, interests = [] } = req.body;
    const normalizedInterests = Array.isArray(interests)
      ? interests
      : String(interests)
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const updated = await User.findByIdAndUpdate(
      req.user.id,
      {
        preferences: {
          city,
          gender,
          minAge: minAge ? Number(minAge) : undefined,
          maxAge: maxAge ? Number(maxAge) : undefined,
          interests: normalizedInterests,
        },
      },
      { new: true }
    ).select('preferences');

    res.status(200).json({
      success: true,
      message: 'Preferences saved successfully',
      preferences: updated.preferences,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { searchUsers, getPreferences, savePreferences };
