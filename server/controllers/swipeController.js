const User = require('../models/User');
const {
  calculateCompatibility,
  applyDiscoveryFilters,
} = require('../utils/profileHelpers');

// GET /api/users/feed — Fetch unseen profiles with advanced filters, sort mode & compatibility score
const getDiscoveryFeed = async (req, res, next) => {
  try {
    const me = await User.findById(req.user.id);
    if (!me) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const excludedIds = [
      me._id,
      ...(me.likedUsers || []),
      ...(me.dislikedUsers || []),
      ...(me.blockedUsers || []),
    ];

    const query = {
      _id: { $nin: excludedIds },
      blockedUsers: { $ne: me._id },
      isBlocked: { $ne: true },
      isProfileVisible: { $ne: false },
      role: { $ne: 'admin' },
    };

    const { sortBy } = req.query || {};
    applyDiscoveryFilters(query, req.query || {}, me);

    const projection = {
      password: 0,
      email: 0,
      phone: 0,
      resetPasswordToken: 0,
      emailVerificationToken: 0,
    };

    const pipeline = [{ $match: query }];
    if (sortBy === 'recent') {
      pipeline.push({ $sort: { updatedAt: -1, createdAt: -1 } }, { $limit: 20 });
    } else {
      pipeline.push({ $sample: { size: 20 } });
    }
    pipeline.push({ $project: projection });

    const candidates = await User.aggregate(pipeline);

    let profiles = candidates.map((c) => ({
      ...c,
      compatibilityScore: calculateCompatibility(me, c),
    }));

    if (sortBy === 'compatible') {
      profiles = profiles.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    }

    res.status(200).json({ success: true, profiles });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/recommendations — Top compatibility smart matches
const getSmartRecommendations = async (req, res, next) => {
  try {
    const me = await User.findById(req.user.id);
    if (!me) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const excludedIds = [
      me._id,
      ...(me.likedUsers || []),
      ...(me.dislikedUsers || []),
      ...(me.blockedUsers || []),
    ];

    const query = {
      _id: { $nin: excludedIds },
      blockedUsers: { $ne: me._id },
      isBlocked: { $ne: true },
      isProfileVisible: { $ne: false },
      role: { $ne: 'admin' },
    };

    applyDiscoveryFilters(query, req.query || {}, me);

    const candidates = await User.find(query)
      .select('name bio age gender city profession interests avatarUrl isVerified isPremium plan')
      .limit(30)
      .lean();

    const ranked = candidates
      .map((c) => ({
        ...c,
        compatibilityScore: calculateCompatibility(me, c),
      }))
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
      .slice(0, 6);

    res.status(200).json({ success: true, recommendations: ranked });
  } catch (err) {
    next(err);
  }
};

// POST /api/swipes — Record left/right swipe without duplicates
const recordSwipe = async (req, res, next) => {
  try {
    const { targetUserId, direction } = req.body || {};

    if (!['left', 'right'].includes(direction)) {
      return res
        .status(400)
        .json({ success: false, message: 'Direction must be left or right' });
    }
    if (!targetUserId) {
      return res
        .status(400)
        .json({ success: false, message: 'targetUserId is required' });
    }
    if (targetUserId === req.user.id) {
      return res
        .status(400)
        .json({ success: false, message: 'Cannot swipe on yourself' });
    }

    const field = direction === 'right' ? 'likedUsers' : 'dislikedUsers';
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { [field]: targetUserId },
    });

    res.status(200).json({ success: true, direction, targetUserId });
  } catch (err) {
    next(err);
  }
};

// POST /api/swipes/undo — Undo last swipe (Like, Dislike, or Super Like)
const undoLastSwipe = async (req, res, next) => {
  try {
    const { targetUserId } = req.body || {};
    if (!targetUserId) {
      return res
        .status(400)
        .json({ success: false, message: 'targetUserId is required' });
    }

    await User.findByIdAndUpdate(req.user.id, {
      $pull: {
        likedUsers: targetUserId,
        dislikedUsers: targetUserId,
        superLikedUsers: targetUserId,
      },
    });

    res.status(200).json({ success: true, message: 'Swipe undone' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDiscoveryFeed,
  getSmartRecommendations,
  recordSwipe,
  undoLastSwipe,
};
