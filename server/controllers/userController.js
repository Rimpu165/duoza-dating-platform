const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../validators/userValidator');
const { calculateProfileCompletion } = require('../utils/profileHelpers');
const {
  sendVerificationEmail,
  sendPasswordResetEmail,
} = require('../utils/sendEmail');

const SAFE_PUBLIC_SELECT =
  '-password -resetPasswordToken -resetPasswordExpires -emailVerificationToken -emailVerificationExpires';

const generateSixDigitCode = () =>
  String(crypto.randomInt(100000, 999999));

// CREATE — POST /api/users/register (Encrypt password with bcrypt + issue verification code)
const registerUser = async (req, res, next) => {
  try {
    const { error } = registerSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const verificationCode = generateSixDigitCode();

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      emailVerificationToken: verificationCode,
      emailVerificationExpires: new Date(Date.now() + 30 * 60 * 1000),
    });

    const mailResult = await sendVerificationEmail(
      user.email,
      user.name,
      verificationCode
    ).catch(() => ({ skipped: true }));

    res.status(201).json({
      success: true,
      message: 'User registered securely in MongoDB',
      ...(mailResult?.skipped ? { devVerificationCode: verificationCode } : {}),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getOptionalAuthId = (req) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    return decoded?.id || null;
  } catch {
    return null;
  }
};

// POST /api/users/verify-email/send
const sendVerificationCode = async (req, res, next) => {
  try {
    const authId = req.user?.id || getOptionalAuthId(req);
    const emailInput = req.body?.email?.toLowerCase()?.trim();
    const user = authId
      ? await User.findById(authId)
      : await User.findOne({ email: emailInput });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: 'Email is already verified',
        isEmailVerified: true,
      });
    }

    const code = generateSixDigitCode();
    user.emailVerificationToken = code;
    user.emailVerificationExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const mailResult = await sendVerificationEmail(user.email, user.name, code).catch(
      () => ({ skipped: true })
    );

    res.status(200).json({
      success: true,
      message: mailResult?.skipped
        ? 'Verification code generated (SMTP not configured in dev)'
        : 'Verification code sent to your email',
      ...(mailResult?.skipped ? { devVerificationCode: code } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/verify-email/confirm
const confirmEmailVerification = async (req, res, next) => {
  try {
    const { email, code } = req.body || {};
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is required',
      });
    }

    const authId = req.user?.id || getOptionalAuthId(req);
    const query = email
      ? { email: String(email).toLowerCase().trim() }
      : { _id: authId };
    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (
      user.emailVerificationToken !== String(code).trim() ||
      !user.emailVerificationExpires ||
      user.emailVerificationExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code',
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully!',
      isEmailVerified: true,
      completionPercentage: calculateProfileCompletion(user),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { error } = forgotPasswordSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If that email exists, a reset code has been sent.',
      });
    }

    const resetCode = generateSixDigitCode();
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = new Date(Date.now() + 20 * 60 * 1000);
    await user.save();

    const mailResult = await sendPasswordResetEmail(
      user.email,
      user.name,
      resetCode
    ).catch(() => ({ skipped: true }));

    res.status(200).json({
      success: true,
      message: mailResult?.skipped
        ? 'Reset code generated (SMTP not configured in dev)'
        : 'Password reset code sent to your email.',
      ...(mailResult?.skipped ? { devResetCode: resetCode } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/users/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { error } = resetPasswordSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { email, code, newPassword } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (
      !user ||
      user.resetPasswordToken !== String(code).trim() ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code',
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can sign in now.',
    });
  } catch (err) {
    next(err);
  }
};

// LOGIN — POST /api/users/login (Compare bcrypt hash & issue JWT)
const loginUser = async (req, res, next) => {
  try {
    const { error } = loginSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: 'Account has been blocked by administrator',
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isEmailVerified: user.isEmailVerified,
        isVerified: user.isVerified,
        isPremium: user.isPremium,
        plan: user.plan,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PROTECTED — GET /api/users/profile (Requires valid Bearer JWT)
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(SAFE_PUBLIC_SELECT);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      user,
      completionPercentage: calculateProfileCompletion(user),
    });
  } catch (err) {
    next(err);
  }
};

// READ — GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({ isProfileVisible: { $ne: false } }).select(
      SAFE_PUBLIC_SELECT
    );
    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    next(err);
  }
};

// UPDATE — PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name: req.body?.name },
      { returnDocument: 'after', runValidators: true }
    ).select(SAFE_PUBLIC_SELECT);

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, user: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE — DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: 'User deleted from MongoDB',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerUser,
  sendVerificationCode,
  confirmEmailVerification,
  forgotPassword,
  resetPassword,
  loginUser,
  getProfile,
  getAllUsers,
  updateUser,
  deleteUser,
};
