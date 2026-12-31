const User = require('../models/User');
const Match = require('../models/Match');
const Report = require('../models/Report');
const cloudinary = require('../config/cloudinary');
const { calculateProfileCompletion } = require('../utils/profileHelpers');

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'mern_profiles' },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(buffer);
  });

const parseBoolean = (val) => val === true || val === 'true';

// PUT /api/users/profile — Edit Profile Info, Visibility Controls + Photo Upload
const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      bio,
      age,
      gender,
      city,
      profession,
      interests,
      phone,
      showEmail,
      showPhone,
      showAge,
      showCity,
      isProfileVisible,
      showOnlineStatus,
    } = req.body || {};
    const updates = {};

    if (name !== undefined && name.trim()) updates.name = name.trim();
    if (bio !== undefined) updates.bio = bio;
    if (age !== undefined && age !== '') updates.age = Number(age);
    if (gender !== undefined) updates.gender = gender;
    if (city !== undefined) updates.city = String(city).trim();
    if (profession !== undefined) updates.profession = String(profession).trim();
    if (phone !== undefined) updates.phone = phone;
    if (showEmail !== undefined) updates.showEmail = parseBoolean(showEmail);
    if (showPhone !== undefined) updates.showPhone = parseBoolean(showPhone);
    if (showAge !== undefined) updates.showAge = parseBoolean(showAge);
    if (showCity !== undefined) updates.showCity = parseBoolean(showCity);
    if (isProfileVisible !== undefined)
      updates.isProfileVisible = parseBoolean(isProfileVisible);
    if (showOnlineStatus !== undefined)
      updates.showOnlineStatus = parseBoolean(showOnlineStatus);

    if (interests !== undefined) {
      updates.interests = Array.isArray(interests)
        ? interests
        : String(interests)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (req.file) {
      if (
        process.env.CLOUD_NAME &&
        process.env.CLOUD_API_KEY &&
        process.env.CLOUD_API_SECRET
      ) {
        updates.avatarUrl = await uploadToCloudinary(req.file.buffer);
      } else {
        updates.avatarUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      }
    }

    const updated = await User.findByIdAndUpdate(req.user.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-password -resetPasswordToken -emailVerificationToken');

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user: updated,
      completionPercentage: calculateProfileCompletion(updated),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/public/:id — Strip Hidden Fields & Track Profile Views
const getPublicProfile = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $inc: { profileViews: 1 } },
      { new: true }
    )
      .select('-password -resetPasswordToken -emailVerificationToken')
      .lean();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!user.showEmail) delete user.email;
    if (!user.showPhone) delete user.phone;
    if (user.showAge === false) delete user.age;
    if (user.showCity === false) delete user.city;

    res.status(200).json({
      success: true,
      user,
      completionPercentage: calculateProfileCompletion(user),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/verify-profile — Request Admin Profile Verification
const requestProfileVerification = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.isVerified) {
      return res.status(200).json({
        success: true,
        message: 'Profile is already verified!',
        verificationStatus: 'verified',
      });
    }
    if (!user.avatarUrl || !user.bio || !user.city) {
      return res.status(400).json({
        success: false,
        message: 'Add a profile photo, bio, and city before requesting verification.',
      });
    }

    user.verificationStatus = 'pending';
    user.verificationNote = req.body?.note ? String(req.body.note).slice(0, 200) : '';
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Verification request submitted for admin review!',
      verificationStatus: user.verificationStatus,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/analytics — Personal Profile Insights
const getProfileAnalytics = async (req, res, next) => {
  try {
    const [user, likesReceived, superLikesReceived, totalMatches] = await Promise.all([
      User.findById(req.user.id).select('-password'),
      User.countDocuments({ likedUsers: req.user.id }),
      User.countDocuments({ superLikedUsers: req.user.id }),
      Match.countDocuments({ users: req.user.id }),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      analytics: {
        completionPercentage: calculateProfileCompletion(user),
        profileViews: user.profileViews || 0,
        likesReceived,
        superLikesReceived,
        totalMatches,
        likedCount: (user.likedUsers || []).length,
        isVerified: Boolean(user.isVerified),
        verificationStatus: user.verificationStatus || 'none',
        isEmailVerified: Boolean(user.isEmailVerified),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/blocked — List Users Blocked by Current User
const getBlockedUsers = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate(
      'blockedUsers',
      'name age city avatarUrl'
    );
    res.status(200).json({
      success: true,
      blockedUsers: user?.blockedUsers || [],
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/block/:targetId — Block User & Unmatch
const blockUser = async (req, res, next) => {
  try {
    const { targetId } = req.params;
    if (targetId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot block yourself' });
    }

    await Promise.all([
      User.findByIdAndUpdate(req.user.id, {
        $addToSet: { blockedUsers: targetId },
      }),
      Match.deleteMany({ users: { $all: [req.user.id, targetId] } }),
    ]);

    res.status(200).json({ success: true, message: 'User blocked safely' });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/block/:targetId — Unblock User
const unblockUser = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { blockedUsers: req.params.targetId },
    });
    res.status(200).json({ success: true, message: 'User unblocked' });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/report/:targetId — Report User for Moderation
const reportUser = async (req, res, next) => {
  try {
    const { targetId } = req.params;
    const { reason, details = '' } = req.body || {};

    if (targetId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot report yourself' });
    }
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Report reason is required' });
    }

    const report = await Report.create({
      reporterId: req.user.id,
      reportedUserId: targetId,
      reason,
      details,
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted to moderation team',
      report,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  updateProfile,
  getPublicProfile,
  requestProfileVerification,
  getProfileAnalytics,
  getBlockedUsers,
  blockUser,
  unblockUser,
  reportUser,
};
