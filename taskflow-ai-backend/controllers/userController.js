const User = require('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: req.user });
});

const updateProfile = asyncHandler(async (req, res, next) => {
  const allowed = ['name', 'bio', 'avatar', 'timezone', 'theme', 'notificationPrefs'];
  const updates = {};
  allowed.forEach(field => { if (req.body[field] !== undefined) updates[field] = req.body[field]; });
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.status(200).json({ success: true, data: user, message: 'Profile updated successfully! ✨' });
});

const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return next(new ApiError('Both current and new password are required.', 400));
  if (newPassword.length < 6) return next(new ApiError('New password must be at least 6 characters.', 400));
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) return next(new ApiError('Current password is incorrect.', 401));
  user.password = newPassword;
  await user.save();
  res.status(200).json({ success: true, message: 'Password changed successfully! 🔒' });
});

const deleteAccount = asyncHandler(async (req, res, next) => {
  const { password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!await user.matchPassword(password)) return next(new ApiError('Password is incorrect.', 401));
  await Task.deleteMany({ owner: req.user._id });
  await Project.deleteMany({ owner: req.user._id });
  await User.findByIdAndDelete(req.user._id);
  res.status(200).json({ success: true, message: 'Account deleted. We hope to see you again someday! 👋' });
});

module.exports = { getProfile, updateProfile, changePassword, deleteAccount };
