const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false });
  res.status(200).json({ success: true, data: notifications, unreadCount });
});

const markRead = asyncHandler(async (req, res, next) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true }, { new: true }
  );
  if (!notif) return next(new ApiError('Notification not found.', 404));
  res.status(200).json({ success: true, data: notif });
});

const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});

const deleteNotification = asyncHandler(async (req, res, next) => {
  const notif = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!notif) return next(new ApiError('Notification not found.', 404));
  res.status(200).json({ success: true, message: 'Notification deleted.' });
});

module.exports = { getNotifications, markRead, markAllRead, deleteNotification };
