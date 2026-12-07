const Task = require('../models/Task');
const Project = require('../models/Project');
const FocusSession = require('../models/FocusSession');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
  const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 30);

  const [projects, tasks, focusSessions] = await Promise.all([
    Project.find({ owner: uid }).lean(),
    Task.find({ owner: uid }).lean(),
    FocusSession.find({ user: uid, createdAt: { $gte: weekAgo } }).lean(),
  ]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;
  const todoTasks = tasks.filter(t => t.status === 'todo').length;
  const overdueTasks = tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done').length;

  // Weekly completion (last 7 days)
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now); day.setDate(day.getDate() - i);
    const start = new Date(day); start.setHours(0, 0, 0, 0);
    const end = new Date(day); end.setHours(23, 59, 59, 999);
    const count = tasks.filter(t => t.completedAt && new Date(t.completedAt) >= start && new Date(t.completedAt) <= end).length;
    weeklyData.push({ date: day.toLocaleDateString('en-US', { weekday: 'short' }), completed: count });
  }

  // Monthly completion (last 30 days, grouped by week)
  const monthlyData = [];
  for (let i = 3; i >= 0; i--) {
    const weekStart = new Date(now); weekStart.setDate(weekStart.getDate() - (i + 1) * 7);
    const weekEnd = new Date(now); weekEnd.setDate(weekEnd.getDate() - i * 7);
    const count = tasks.filter(t => t.completedAt && new Date(t.completedAt) >= weekStart && new Date(t.completedAt) <= weekEnd).length;
    monthlyData.push({ week: `Week ${4 - i}`, completed: count });
  }

  // Priority distribution
  const priorityDist = { low: 0, medium: 0, high: 0, urgent: 0 };
  tasks.filter(t => t.status !== 'done').forEach(t => { priorityDist[t.priority] = (priorityDist[t.priority] || 0) + 1; });

  // Status distribution
  const statusDist = { todo: todoTasks, 'in-progress': inProgressTasks, done: doneTasks };

  // Focus minutes this week
  const focusMinutes = focusSessions.filter(s => s.type === 'focus').reduce((acc, s) => acc + s.duration, 0);

  res.status(200).json({
    success: true, data: {
      stats: { totalProjects: projects.length, totalTasks, doneTasks, inProgressTasks, todoTasks, overdueTasks, focusMinutes },
      weeklyData, monthlyData, priorityDist, statusDist,
      upcomingDeadlines: tasks.filter(t => t.dueDate && new Date(t.dueDate) > now && t.status !== 'done').sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5),
      recentTasks: tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
    }
  });
});

const getProductivityAnalytics = asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const { days = 30 } = req.query;
  const since = new Date(); since.setDate(since.getDate() - parseInt(days));
  const tasks = await Task.find({ owner: uid, completedAt: { $gte: since } }).lean();
  const focusSessions = await FocusSession.find({ user: uid, createdAt: { $gte: since } }).lean();
  const totalFocusMinutes = focusSessions.filter(s => s.type === 'focus').reduce((acc, s) => acc + s.duration, 0);
  const score = Math.min(100, tasks.length * 5 + Math.floor(totalFocusMinutes / 10));
  res.status(200).json({ success: true, data: { completedTasks: tasks.length, focusSessions: focusSessions.length, totalFocusMinutes, productivityScore: score } });
});

module.exports = { getDashboardAnalytics, getProductivityAnalytics };
