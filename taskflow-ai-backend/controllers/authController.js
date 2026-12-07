const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);
  res.status(statusCode).json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, theme: user.theme },
  });
};

const register = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return next(new ApiError('Please provide name, email, and password.', 400));
  if (password.length < 6) return next(new ApiError('Password must be at least 6 characters.', 400));
  const exists = await User.findOne({ email });
  if (exists) return next(new ApiError('An account with this email already exists.', 409));
  const user = await User.create({ name, email, password });
  sendTokenResponse(user, 201, res);
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) return next(new ApiError('Please provide email and password.', 400));
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) return next(new ApiError('Invalid email or password.', 401));
  sendTokenResponse(user, 200, res);
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});

const logout = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
});

module.exports = { register, login, getMe, logout };
