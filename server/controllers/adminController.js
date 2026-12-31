const User = require('../models/User');
const Match = require('../models/Match');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

// GET /api/admin/stats — Aggregate Platform & Moderation KPIs
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalMatches,
      totalMessages,
      blockedUsers,
      pendingVerifications,
      openReports,
      premiumUsers,
    ] = await Promise.all([
      User.countDocuments(),
      Match.countDocuments(),
      Message.countDocuments(),
      User.countDocuments({ isBlocked: true }),
      User.countDocuments({ verificationStatus: 'pending' }),
      Report.countDocuments({ status: 'open' }),
      User.countDocuments({ isPremium: true }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalMatches,
        totalMessages,
        blockedUsers,
        pendingVerifications,
        openReports,
        premiumUsers,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users — List All Users for Admin Table & Verification Queue
const getAllUsersAdmin = async (req, res, next) => {
  try {
    const users = await User.find()
      .select(
        'name email role isBlocked isVerified verificationStatus verificationNote isEmailVerified isPremium plan city age gender avatarUrl createdAt'
      )
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/verify — Approve or Reject Profile Verification
const updateVerificationStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Verification status must be verified or rejected',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        isVerified: status === 'verified',
        verificationStatus: status,
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await Notification.create({
      userId: user._id,
      type: 'system',
      text:
        status === 'verified'
          ? 'Your Duoza profile has been Verified!'
          : 'Your profile verification request needs clearer photo/details.',
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: `Profile ${status}`,
      user,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/block — Toggle Account Block Status
const toggleBlockUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res
        .status(400)
        .json({ success: false, message: 'Admin cannot block themselves' });
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.status(200).json({
      success: true,
      message: user.isBlocked ? 'User blocked' : 'User unblocked',
      user,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/users/:id — Delete User & Related Data Safely
const deleteUserAdmin = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res
        .status(400)
        .json({ success: false, message: 'Admin cannot delete themselves' });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await Promise.all([
      Match.deleteMany({ users: req.params.id }),
      Message.deleteMany({ senderId: req.params.id }),
      Notification.deleteMany({ userId: req.params.id }),
      Report.deleteMany({
        $or: [{ reporterId: req.params.id }, { reportedUserId: req.params.id }],
      }),
    ]);

    res.status(200).json({
      success: true,
      message: 'User and related records deleted',
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/reports — Moderation Queue
const getReportsAdmin = async (req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('reporterId', 'name email')
      .populate('reportedUserId', 'name email isBlocked')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, reports });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/reports/:id — Update Report Status
const updateReportStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['reviewed', 'dismissed', 'open'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid report status' });
    }
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate('reporterId', 'name email')
      .populate('reportedUserId', 'name email isBlocked');

    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    res.status(200).json({ success: true, report });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminStats,
  getAllUsersAdmin,
  updateVerificationStatus,
  toggleBlockUser,
  deleteUserAdmin,
  getReportsAdmin,
  updateReportStatus,
};
