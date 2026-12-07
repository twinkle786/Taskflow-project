const Project = require('../models/Project');
const Task = require('../models/Task');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getProjects = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) filter.name = { $regex: req.query.search, $options: 'i' };
  const projects = await Project.find(filter).sort({ pinned: -1, createdAt: -1 });
  // Attach task counts
  const projectIds = projects.map(p => p._id);
  const taskCounts = await Task.aggregate([
    { $match: { project: { $in: projectIds }, owner: req.user._id } },
    { $group: { _id: '$project', total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
  ]);
  const countMap = {};
  taskCounts.forEach(tc => { countMap[tc._id.toString()] = tc; });
  const enriched = projects.map(p => {
    const counts = countMap[p._id.toString()] || { total: 0, done: 0 };
    return { ...p.toObject(), taskCount: counts.total, doneCount: counts.done };
  });
  res.status(200).json({ success: true, data: enriched });
});

const createProject = asyncHandler(async (req, res, next) => {
  const { name, description, color, priority, deadline, tags } = req.body;
  if (!name) return next(new ApiError('Project name is required.', 400));
  const project = await Project.create({ name, description, color: color || '#8B5CF6', priority, deadline, tags, owner: req.user._id });
  res.status(201).json({ success: true, data: { ...project.toObject(), taskCount: 0, doneCount: 0 } });
});

const getProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) return next(new ApiError('Project not found.', 404));
  const tasks = await Task.find({ project: project._id, owner: req.user._id });
  res.status(200).json({ success: true, data: { ...project.toObject(), tasks } });
});

const updateProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!project) return next(new ApiError('Project not found.', 404));
  res.status(200).json({ success: true, data: project });
});

const deleteProject = asyncHandler(async (req, res, next) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) return next(new ApiError('Project not found.', 404));
  await Task.deleteMany({ project: req.params.id, owner: req.user._id });
  res.status(200).json({ success: true, message: 'Project and its tasks deleted successfully.' });
});

const togglePin = asyncHandler(async (req, res, next) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) return next(new ApiError('Project not found.', 404));
  project.pinned = !project.pinned;
  await project.save();
  res.status(200).json({ success: true, data: project });
});

module.exports = { getProjects, createProject, getProject, updateProject, deleteProject, togglePin };
