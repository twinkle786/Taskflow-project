const FocusSession = require('../models/FocusSession');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const createSession = asyncHandler(async (req, res, next) => {
  const { duration, type, task, notes } = req.body;
  if (!duration) return next(new ApiError('Duration is required.', 400));
  const session = await FocusSession.create({ user: req.user._id, duration, type: type || 'focus', task: task || null, notes: notes || '' });
  res.status(201).json({ success: true, data: session });
});

const getSessions = asyncHandler(async (req, res) => {
  const sessions = await FocusSession.find({ user: req.user._id }).populate('task', 'title').sort({ createdAt: -1 }).limit(50);
  res.status(200).json({ success: true, data: sessions });
});

const getStats = asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const sessions = await FocusSession.find({ user: uid }).lean();
  const totalSessions = sessions.filter(s => s.type === 'focus').length;
  const totalMinutes = sessions.filter(s => s.type === 'focus').reduce((acc, s) => acc + s.duration, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayMinutes = sessions.filter(s => s.type === 'focus' && new Date(s.createdAt) >= today).reduce((acc, s) => acc + s.duration, 0);
  res.status(200).json({ success: true, data: { totalSessions, totalMinutes, todayMinutes, totalHours: Math.floor(totalMinutes / 60) } });
});

module.exports = { createSession, getSessions, getStats };
