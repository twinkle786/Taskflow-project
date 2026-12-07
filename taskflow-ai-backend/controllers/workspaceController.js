const Workspace = require('../models/Workspace');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await Workspace.find({ $or: [{ owner: req.user._id }, { 'members.user': req.user._id }] }).populate('owner', 'name avatar').lean();
  res.status(200).json({ success: true, data: workspaces });
});

const createWorkspace = asyncHandler(async (req, res, next) => {
  const { name, description, color } = req.body;
  if (!name) return next(new ApiError('Workspace name is required.', 400));
  const ws = await Workspace.create({
    name, description, color: color || '#8B5CF6',
    owner: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }],
  });
  res.status(201).json({ success: true, data: ws });
});

const getWorkspace = asyncHandler(async (req, res, next) => {
  const ws = await Workspace.findOne({ _id: req.params.id, $or: [{ owner: req.user._id }, { 'members.user': req.user._id }] }).populate('members.user', 'name email avatar');
  if (!ws) return next(new ApiError('Workspace not found.', 404));
  res.status(200).json({ success: true, data: ws });
});

const updateWorkspace = asyncHandler(async (req, res, next) => {
  const ws = await Workspace.findOne({ _id: req.params.id, owner: req.user._id });
  if (!ws) return next(new ApiError('Workspace not found or unauthorized.', 404));
  Object.assign(ws, req.body);
  await ws.save();
  res.status(200).json({ success: true, data: ws });
});

const deleteWorkspace = asyncHandler(async (req, res, next) => {
  const ws = await Workspace.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!ws) return next(new ApiError('Workspace not found.', 404));
  res.status(200).json({ success: true, message: 'Workspace deleted.' });
});

module.exports = { getWorkspaces, createWorkspace, getWorkspace, updateWorkspace, deleteWorkspace };
