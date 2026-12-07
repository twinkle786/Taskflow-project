const axios = require('axios');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { ApiError } = require('../middleware/errorMiddleware');
const asyncHandler = require('../utils/asyncHandler');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';

const groqCall = async (messages, maxTokens = 800) => {
  try {
    const res = await axios.post(GROQ_URL,
      { model: MODEL, messages, temperature: 0.7, max_tokens: maxTokens },
      { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' }, timeout: 30000 }
    );
    const content = res.data?.choices?.[0]?.message?.content || '';
    return content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  } catch (err) {
    const apiMsg = err.response?.data?.error?.message;
    if (apiMsg) {
      throw new ApiError(apiMsg, err.response.status || 502);
    }
    throw err;
  }
};

const safeParseJson = (content) => {
  try { return JSON.parse(content); } catch {}
  const match = content.match(/\[[\s\S]*\]/);
  if (match) { try { return JSON.parse(match[0]); } catch {} }
  const objMatch = content.match(/\{[\s\S]*\}/);
  if (objMatch) { try { return JSON.parse(objMatch[0]); } catch {} }
  return null;
};

const suggestTasks = asyncHandler(async (req, res, next) => {
  const { projectId, description } = req.body;
  if (!projectId || !description) return next(new ApiError('Project ID and description are required.', 400));
  const project = await Project.findOne({ _id: projectId, owner: req.user._id });
  if (!project) return next(new ApiError('Project not found.', 404));
  const content = await groqCall([{
    role: 'user',
    content: `You are a project management expert. For this project, suggest exactly 6 specific, actionable task titles as a JSON array of strings only. No explanation, no markdown, no code blocks.\n\nProject: ${project.name}\nDescription: ${description}\n\nRespond with ONLY: ["task1", "task2", "task3", "task4", "task5", "task6"]`
  }]);
  const tasks = safeParseJson(content);
  if (!Array.isArray(tasks)) return next(new ApiError('AI returned unexpected format. Please try again.', 500));
  const filtered = tasks.filter(t => typeof t === 'string' && t.trim()).slice(0, 6);
  res.status(200).json({ success: true, data: filtered });
});

const chat = asyncHandler(async (req, res, next) => {
  const { message, conversationHistory = [] } = req.body;
  if (!message) return next(new ApiError('Message is required.', 400));
  const tasks = await Task.find({ owner: req.user._id }).populate('project', 'name').limit(50).lean();
  const projects = await Project.find({ owner: req.user._id }).limit(20).lean();
  const overdue = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done');
  const inProgress = tasks.filter(t => t.status === 'in-progress');
  const todo = tasks.filter(t => t.status === 'todo');
  const done = tasks.filter(t => t.status === 'done');
  const context = `You are TaskFlow AI Assistant - a friendly, helpful productivity coach. Here is the user's current data:\n\nProjects: ${projects.map(p => p.name).join(', ') || 'None'}\nTotal tasks: ${tasks.length} (${done.length} done, ${inProgress.length} in progress, ${todo.length} to do)\nOverdue tasks: ${overdue.map(t => t.title).join(', ') || 'None'}\nHigh priority pending: ${tasks.filter(t => t.priority === 'high' && t.status !== 'done').map(t => t.title).slice(0, 5).join(', ') || 'None'}\n\nBe concise, positive and actionable. Use emoji sparingly.`;
  const messages = [
    { role: 'system', content: context },
    ...conversationHistory.slice(-8),
    { role: 'user', content: message },
  ];
  const reply = await groqCall(messages, 600);
  res.status(200).json({ success: true, data: { reply } });
});

const predictPriority = asyncHandler(async (req, res, next) => {
  const { taskTitle, dueDate, estimatedHours, projectName } = req.body;
  if (!taskTitle) return next(new ApiError('Task title is required.', 400));
  const now = new Date();
  const due = dueDate ? new Date(dueDate) : null;
  const daysUntilDue = due ? Math.ceil((due - now) / (1000 * 60 * 60 * 24)) : null;
  const userTasks = await Task.find({ owner: req.user._id, status: { $ne: 'done' } }).countDocuments();
  const content = await groqCall([{
    role: 'user',
    content: `Analyze this task and recommend a priority level. Respond ONLY with a valid JSON object.\n\nTask: "${taskTitle}"\nProject: ${projectName || 'General'}\nDue in: ${daysUntilDue !== null ? daysUntilDue + ' days' : 'No deadline'}\nEstimated effort: ${estimatedHours ? estimatedHours + ' hours' : 'Unknown'}\nUser's current workload: ${userTasks} pending tasks\n\nRespond with ONLY: {"priority": "low|medium|high|urgent", "explanation": "one sentence reason", "confidence": 0.0-1.0}`
  }]);
  const result = safeParseJson(content);
  if (!result || !result.priority) return next(new ApiError('AI returned unexpected format.', 500));
  res.status(200).json({ success: true, data: result });
});

const projectHealthReport = asyncHandler(async (req, res, next) => {
  const { projectId } = req.body;
  if (!projectId) return next(new ApiError('Project ID is required.', 400));
  const project = await Project.findOne({ _id: projectId, owner: req.user._id });
  if (!project) return next(new ApiError('Project not found.', 404));
  const tasks = await Task.find({ project: projectId, owner: req.user._id }).lean();
  const total = tasks.length, done = tasks.filter(t => t.status === 'done').length;
  const overdue = tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done');
  const inProgress = tasks.filter(t => t.status === 'in-progress');
  const content = await groqCall([{
    role: 'user',
    content: `Generate a brief project health report as JSON.\n\nProject: "${project.name}"\nDescription: ${project.description || 'N/A'}\nDeadline: ${project.deadline ? new Date(project.deadline).toDateString() : 'None'}\nTasks: ${total} total, ${done} done, ${inProgress.length} in progress\nOverdue tasks: ${overdue.map(t => t.title).join(', ') || 'None'}\nCompletion: ${total > 0 ? Math.round((done / total) * 100) : 0}%\n\nRespond with ONLY: {"health": "good|at-risk|critical", "summary": "2-3 sentences", "risks": ["risk1","risk2"], "recommendations": ["action1","action2","action3"], "nextSteps": ["step1","step2"]}`
  }]);
  const result = safeParseJson(content);
  if (!result) return next(new ApiError('AI returned unexpected format.', 500));
  res.status(200).json({ success: true, data: { ...result, stats: { total, done, inProgress: inProgress.length, overdue: overdue.length, completion: total > 0 ? Math.round((done / total) * 100) : 0 } } });
});

const dailyPlan = asyncHandler(async (req, res, next) => {
  const tasks = await Task.find({ owner: req.user._id, status: { $ne: 'done' } }).populate('project', 'name').sort({ dueDate: 1, priority: -1 }).limit(20).lean();
  if (tasks.length === 0) {
    return res.status(200).json({ success: true, data: { plan: [], message: "🎉 You have no pending tasks! Great work! Enjoy your day or create new goals." } });
  }
  const taskList = tasks.map(t => `- "${t.title}" (${t.priority} priority, project: ${t.project?.name || 'N/A'}, due: ${t.dueDate ? new Date(t.dueDate).toDateString() : 'No deadline'})`).join('\n');
  const content = await groqCall([{
    role: 'user',
    content: `Create a smart daily plan from these tasks. Respond ONLY with valid JSON.\n\nPending tasks:\n${taskList}\n\nRespond with ONLY: {"plan": [{"time": "9:00 AM", "task": "task title", "duration": "45 min", "reason": "why now"}], "summary": "one sentence overview", "focusTip": "one productivity tip"}`
  }], 1000);
  const result = safeParseJson(content);
  if (!result) return next(new ApiError('AI returned unexpected format.', 500));
  res.status(200).json({ success: true, data: result });
});

const generateDescription = asyncHandler(async (req, res, next) => {
  const { title, projectName } = req.body;
  if (!title) return next(new ApiError('Task title is required.', 400));
  const content = await groqCall([{
    role: 'user',
    content: `Generate a clear, professional task description (3-5 sentences) for this task title. Be specific and actionable.\n\nTask: "${title}"\nProject: ${projectName || 'General'}\n\nRespond with ONLY the description text, no extra formatting.`
  }], 300);
  res.status(200).json({ success: true, data: { description: content } });
});

const suggestDeadline = asyncHandler(async (req, res, next) => {
  const { taskTitle, estimatedHours, priority, projectDeadline } = req.body;
  if (!taskTitle) return next(new ApiError('Task title is required.', 400));
  const pendingCount = await Task.countDocuments({ owner: req.user._id, status: { $ne: 'done' } });
  const content = await groqCall([{
    role: 'user',
    content: `Suggest a realistic deadline for this task. Respond ONLY with valid JSON.\n\nTask: "${taskTitle}"\nPriority: ${priority || 'medium'}\nEstimated effort: ${estimatedHours ? estimatedHours + ' hours' : 'Unknown'}\nProject deadline: ${projectDeadline || 'None'}\nUser's current workload: ${pendingCount} pending tasks\nToday: ${new Date().toDateString()}\n\nRespond with ONLY: {"suggestedDate": "YYYY-MM-DD", "reasoning": "one sentence", "confidence": "high|medium|low"}`
  }]);
  const result = safeParseJson(content);
  if (!result) return next(new ApiError('AI returned unexpected format.', 500));
  res.status(200).json({ success: true, data: result });
});

const weeklySummary = asyncHandler(async (req, res, next) => {
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const completedThisWeek = await Task.find({ owner: req.user._id, status: 'done', completedAt: { $gte: weekAgo } }).lean();
  const pending = await Task.find({ owner: req.user._id, status: { $ne: 'done' } }).lean();
  const overdue = pending.filter(t => t.dueDate && new Date(t.dueDate) < new Date());
  const content = await groqCall([{
    role: 'user',
    content: `Generate an encouraging weekly productivity summary as JSON.\n\nThis week's stats:\n- Completed tasks: ${completedThisWeek.length}\n- Pending tasks: ${pending.length}\n- Overdue tasks: ${overdue.length}\n- Completed task titles: ${completedThisWeek.map(t => t.title).slice(0, 5).join(', ') || 'None'}\n\nRespond with ONLY: {"highlights": ["achievement1","achievement2"], "challenges": ["challenge1"], "recommendations": ["tip1","tip2","tip3"], "motivationalMessage": "one encouraging sentence", "productivityRating": "1-10", "nextWeekFocus": "one sentence"}`
  }]);
  const result = safeParseJson(content);
  if (!result) return next(new ApiError('AI returned unexpected format.', 500));
  res.status(200).json({ success: true, data: { ...result, stats: { completed: completedThisWeek.length, pending: pending.length, overdue: overdue.length } } });
});

module.exports = { suggestTasks, chat, predictPriority, projectHealthReport, dailyPlan, generateDescription, suggestDeadline, weeklySummary };
