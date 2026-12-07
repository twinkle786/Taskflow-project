const Comment = require('../models/Comment');
const Task = require('../models/Task');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getComments = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.taskId, owner: req.user._id });
  if (!task) return next(new ApiError('Task not found.', 404));
  const comments = await Comment.find({ task: req.params.taskId }).populate('author', 'name avatar').sort({ createdAt: 1 });
  res.status(200).json({ success: true, data: comments });
});

const createComment = asyncHandler(async (req, res, next) => {
  const { content } = req.body;
  if (!content) return next(new ApiError('Comment content is required.', 400));
  const task = await Task.findOne({ _id: req.params.taskId, owner: req.user._id });
  if (!task) return next(new ApiError('Task not found.', 404));
  const comment = await Comment.create({ task: req.params.taskId, author: req.user._id, content });
  const populated = await comment.populate('author', 'name avatar');
  res.status(201).json({ success: true, data: populated });
});

const deleteComment = asyncHandler(async (req, res, next) => {
  const comment = await Comment.findOne({ _id: req.params.id, author: req.user._id });
  if (!comment) return next(new ApiError('Comment not found.', 404));
  await comment.deleteOne();
  res.status(200).json({ success: true, message: 'Comment deleted.' });
});

module.exports = { getComments, createComment, deleteComment };
