import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, RefreshCw, TrendingUp, CheckSquare, Clock, AlertTriangle } from 'lucide-react'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import MainLayout from '../components/MainLayout'
import StatCard from '../components/StatCard'
import ProjectCard from '../components/ProjectCard'
import TaskCard from '../components/TaskCard'
import AddProjectModal from '../components/AddProjectModal'
import AddTaskModal from '../components/AddTaskModal'
import AISuggestModal from '../components/AISuggestModal'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend)

const chartDefaults = {
  responsive: true,
  plugins: { legend: { labels: { color: '#9ca3af', font: { size: 12 } } } },
  scales: { x: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } }, y: { ticks: { color: '#6b7280' }, grid: { color: '#1f2937' } } },
}

export default function Dashboard() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddProject, setShowAddProject] = useState(false)
  const [showAddTask, setShowAddTask] = useState(false)
  const [aiProject, setAiProject] = useState(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [projRes, taskRes, analyticsRes, notifRes] = await Promise.all([
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/analytics/dashboard').catch(() => ({ data: { data: null } })),
        api.get('/notifications').catch(() => ({ data: { data: [], unreadCount: 0 } })),
      ])
      setProjects(projRes.data.data)
      setTasks(taskRes.data.data)
      setAnalytics(analyticsRes.data.data)
      setNotifications(notifRes.data.data)
    } catch (err) {
      toast.error('Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const stats = useMemo(() => analytics?.stats || {
    totalProjects: projects.length,
    totalTasks: tasks.length,
    doneTasks: tasks.filter(t => t.status === 'done').length,
    inProgressTasks: tasks.filter(t => t.status === 'in-progress').length,
    todoTasks: tasks.filter(t => t.status === 'todo').length,
    overdueTasks: tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'done').length,
  }, [analytics, projects, tasks])

  const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  }

  const weeklyChartData = analytics?.weeklyData ? {
    labels: analytics.weeklyData.map(d => d.date),
    datasets: [{ label: 'Tasks Completed', data: analytics.weeklyData.map(d => d.completed), backgroundColor: 'rgba(139, 92, 246, 0.6)', borderColor: '#8B5CF6', borderWidth: 2, borderRadius: 6 }]
  } : null

  const priorityChartData = analytics?.priorityDist ? {
    labels: ['Low', 'Medium', 'High', 'Urgent'],
    datasets: [{ data: [analytics.priorityDist.low, analytics.priorityDist.medium, analytics.priorityDist.high, analytics.priorityDist.urgent || 0], backgroundColor: ['#10B981', '#F59E0B', '#EF4444', '#EC4899'], borderWidth: 0 }]
  } : null

  const recentTasks = useMemo(() => tasks.slice(0, 8), [tasks])
  const upcomingDeadlines = useMemo(() => tasks.filter(t => t.dueDate && new Date(t.dueDate) > new Date() && t.status !== 'done').sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5), [tasks])

  return (
    <MainLayout searchQuery={searchQuery} setSearchQuery={setSearchQuery} notifications={notifications} unreadCount={notifications.filter(n => !n.read).length}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-gray-400 mt-1">Here's your productivity overview for today.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowAddProject(true)} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2 px-4 rounded-xl transition-all shadow-lg text-sm">
            <Plus className="w-4 h-4" /> New Project
          </button>
          <button onClick={() => projects.length ? setShowAddTask(true) : toast.error('Create a project first!')} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2 px-4 rounded-xl border border-gray-700 transition-all text-sm">
            <CheckSquare className="w-4 h-4" /> New Task
          </button>
          <button onClick={fetchAll} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all border border-gray-700" title="Refresh">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Projects" value={stats.totalProjects} icon="📁" gradient="from-purple-600 to-pink-600" description="All projects" />
        <StatCard title="Tasks Done" value={stats.doneTasks} icon="✅" gradient="from-green-600 to-teal-600" description="Completed" />
        <StatCard title="In Progress" value={stats.inProgressTasks} icon="🔄" gradient="from-yellow-600 to-orange-600" description="Active tasks" />
        <StatCard title="Overdue" value={stats.overdueTasks} icon="⚠️" gradient="from-red-600 to-rose-600" description="Need attention" />
      </div>

      {/* Charts row */}
      {(weeklyChartData || priorityChartData) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {weeklyChartData && (
            <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4">📈 Weekly Task Completion</h3>
              <Bar data={weeklyChartData} options={{ ...chartDefaults, maintainAspectRatio: true, aspectRatio: 2.5 }} />
            </div>
          )}
          {priorityChartData && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4">🎯 Priority Distribution</h3>
              <Doughnut data={priorityChartData} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', font: { size: 11 } } } } }} />
            </div>
          )}
        </div>
      )}

      {/* Projects + Tasks */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Projects */}
        <div className="xl:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">📁 Recent Projects</h2>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => <div key={i} className="h-48 bg-gray-800/50 rounded-2xl animate-pulse" />)}
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-16 bg-gray-900 border border-gray-800 rounded-2xl">
              <span className="text-5xl mb-4 block">📁</span>
              <p className="text-gray-300 font-medium text-lg mb-2">No projects yet!</p>
              <p className="text-gray-500 mb-6 text-sm">Create your first project to get started.</p>
              <button onClick={() => setShowAddProject(true)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-2 px-5 rounded-xl text-sm">Create Project</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.slice(0, 4).map(p => (
                <ProjectCard key={p._id} project={p} tasks={tasks}
                  onDelete={async (id) => { if (!confirm('Delete this project and all tasks?')) return; await api.delete(`/projects/${id}`); setProjects(prev => prev.filter(x => x._id !== id)); setTasks(prev => prev.filter(t => (t.project?._id || t.project) !== id)); toast.success('Project deleted.') }}
                  onAISuggest={setAiProject}
                  onPin={async (id) => { const res = await api.patch(`/projects/${id}/pin`); setProjects(prev => prev.map(x => x._id === id ? res.data.data : x)) }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="xl:col-span-2 space-y-6">
          {/* Upcoming deadlines */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">📅 Upcoming Deadlines</h3>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">No upcoming deadlines 🎉</p>
            ) : (
              <div className="space-y-3">
                {upcomingDeadlines.map(task => (
                  <div key={task._id} className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-200 truncate">{task.title}</span>
                    <span className="text-xs text-gray-500 flex-shrink-0">{new Date(task.dueDate).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent tasks */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">🕒 Recent Tasks</h3>
            {recentTasks.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">No tasks yet. Create your first one!</p>
            ) : (
              <div className="space-y-2">
                {recentTasks.slice(0, 5).map(task => (
                  <TaskCard key={task._id} task={task} compact
                    onStatusChange={(updated) => setTasks(prev => prev.map(t => t._id === updated._id ? updated : t))}
                    onDelete={async (id) => { await api.delete(`/tasks/${id}`); setTasks(prev => prev.filter(t => t._id !== id)); toast.success('Task deleted.') }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAddProject && <AddProjectModal onClose={() => setShowAddProject(false)} onProjectAdded={(p) => setProjects(prev => [p, ...prev])} />}
      {showAddTask && <AddTaskModal onClose={() => setShowAddTask(false)} onTaskAdded={(t) => setTasks(prev => [t, ...prev])} projects={projects} />}
      {aiProject && <AISuggestModal project={aiProject} onClose={() => setAiProject(null)} onTasksAdded={(newTasks) => setTasks(prev => [...newTasks, ...prev])} />}
    </MainLayout>
  )
}
