const Task = require('../models/Task');
const Project = require('../models/Project');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getTasks = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.search) filter.title = { $regex: req.query.search, $options: 'i' };
  if (req.query.overdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.status = { $ne: 'done' };
  }
  const sortField = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const tasks = await Task.find(filter).populate('project', 'name color').sort({ [sortField]: sortOrder });
  res.status(200).json({ success: true, data: tasks });
});

const createTask = asyncHandler(async (req, res, next) => {
  const { title, description, project, priority, dueDate, startDate, estimatedHours, tags, subtasks } = req.body;
  if (!title || !project) return next(new ApiError('Title and project are required.', 400));
  const proj = await Project.findOne({ _id: project, owner: req.user._id });
  if (!proj) return next(new ApiError('Project not found or access denied.', 404));
  const task = await Task.create({
    title, description, project, priority: priority || 'medium',
    dueDate: dueDate || null, startDate: startDate || null,
    estimatedHours: estimatedHours || null, tags: tags || [],
    subtasks: subtasks || [], owner: req.user._id,
  });
  const populated = await task.populate('project', 'name color');
  res.status(201).json({ success: true, data: populated });
});

const getTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id }).populate('project', 'name color').populate('assignedTo', 'name email avatar');
  if (!task) return next(new ApiError('Task not found.', 404));
  res.status(200).json({ success: true, data: task });
});

const updateTask = asyncHandler(async (req, res, next) => {
  const update = { ...req.body };
  if (update.status === 'done') update.completedAt = new Date();
  else if (update.status && update.status !== 'done') update.completedAt = null;
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    update,
    { new: true, runValidators: true }
  ).populate('project', 'name color');
  if (!task) return next(new ApiError('Task not found.', 404));
  res.status(200).json({ success: true, data: task });
});

const updateTaskStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;
  if (!['todo', 'in-progress', 'done'].includes(status)) return next(new ApiError('Invalid status.', 400));
  const update = { status };
  if (status === 'done') update.completedAt = new Date();
  else update.completedAt = null;
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    update,
    { new: true }
  ).populate('project', 'name color');
  if (!task) return next(new ApiError('Task not found.', 404));
  res.status(200).json({ success: true, data: task });
});

const deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!task) return next(new ApiError('Task not found.', 404));
  res.status(200).json({ success: true, message: 'Task deleted successfully.' });
});

const updateSubtask = asyncHandler(async (req, res, next) => {
  const { subtaskId } = req.params;
  const { completed } = req.body;
  const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
  if (!task) return next(new ApiError('Task not found.', 404));
  const subtask = task.subtasks.id(subtaskId);
  if (!subtask) return next(new ApiError('Subtask not found.', 404));
  subtask.completed = completed;
  await task.save();
  res.status(200).json({ success: true, data: task });
});

module.exports = { getTasks, createTask, getTask, updateTask, updateTaskStatus, deleteTask, updateSubtask };
