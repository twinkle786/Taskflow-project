import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Search, Filter, SortDesc } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'
import TaskCard from '../components/TaskCard'
import AddTaskModal from '../components/AddTaskModal'

export default function Tasks() {
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: 'all', priority: 'all', project: 'all' })
  const [sortBy, setSortBy] = useState('createdAt')
  const [showAdd, setShowAdd] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [tr, pr] = await Promise.all([api.get('/tasks'), api.get('/projects')])
      setTasks(tr.data.data)
      setProjects(pr.data.data)
    } catch { toast.error('Failed to load tasks.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchData() }, [fetchData])

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(t => filters.status === 'all' || t.status === filters.status)
      .filter(t => filters.priority === 'all' || t.priority === filters.priority)
      .filter(t => filters.project === 'all' || (t.project?._id || t.project) === filters.project)
      .filter(t => !search || t.title.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => {
        if (sortBy === 'dueDate') return new Date(a.dueDate || '9999') - new Date(b.dueDate || '9999')
        if (sortBy === 'priority') { const ord = { urgent: 0, high: 1, medium: 2, low: 3 }; return ord[a.priority] - ord[b.priority] }
        return new Date(b.createdAt) - new Date(a.createdAt)
      })
  }, [tasks, filters, search, sortBy])

  const setFilter = (key) => (e) => setFilters(prev => ({ ...prev, [key]: e.target.value }))

  const handleDelete = async (id) => {
    try { await api.delete(`/tasks/${id}`); setTasks(prev => prev.filter(t => t._id !== id)); toast.success('Task deleted.') }
    catch { toast.error('Failed to delete.') }
  }

  const handleStatusChange = (updated) => setTasks(prev => prev.map(t => t._id === updated._id ? updated : t))

  const statusGroups = { 'todo': '⭕ To Do', 'in-progress': '🔄 In Progress', 'done': '✅ Done' }

  return (
    <MainLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">✅ My Tasks</h1>
          <p className="text-gray-400 text-sm mt-1">{tasks.length} total tasks</p>
        </div>
        <button onClick={() => projects.length ? setShowAdd(true) : toast.error('Create a project first!')} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg text-sm">
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="w-full bg-gray-900 border border-gray-700 text-gray-100 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'status', opts: [['all','All Status'],['todo','To Do'],['in-progress','In Progress'],['done','Done']] },
            { key: 'priority', opts: [['all','All Priority'],['urgent','🚨 Urgent'],['high','🔴 High'],['medium','🟡 Medium'],['low','🟢 Low']] },
          ].map(({ key, opts }) => (
            <select key={key} value={filters[key]} onChange={setFilter(key)} className="bg-gray-900 border border-gray-700 text-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
              {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}
          <select value={filters.project} onChange={setFilter('project')} className="bg-gray-900 border border-gray-700 text-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="all">All Projects</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-gray-900 border border-gray-700 text-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="createdAt">Sort: Newest</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
          </select>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {Object.entries(statusGroups).map(([status, label]) => {
          const count = tasks.filter(t => t.status === status).length
          return (
            <button key={status} onClick={() => setFilters(prev => ({ ...prev, status: filters.status === status ? 'all' : status }))}
              className={`p-3 rounded-xl border text-center transition-all ${filters.status === status ? 'border-purple-500 bg-purple-500/10' : 'border-gray-800 bg-gray-900 hover:border-gray-700'}`}>
              <div className="text-xl font-bold text-white">{count}</div>
              <div className="text-xs text-gray-400 mt-0.5">{label}</div>
            </button>
          )
        })}
      </div>

      {/* Task list */}
      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-gray-800/50 rounded-xl animate-pulse" />)}</div>
      ) : filteredTasks.length === 0 ? (
        <div className="text-center py-16">
          <span className="text-5xl mb-4 block">{search || Object.values(filters).some(v => v !== 'all') ? '🔍' : '✅'}</span>
          <p className="text-gray-300 font-medium mb-2">{search ? `No tasks match "${search}"` : 'No tasks found!'}</p>
          {!search && <p className="text-gray-500 text-sm mb-6">Create your first task to get started.</p>}
          {!search && projects.length > 0 && <button onClick={() => setShowAdd(true)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-2 px-5 rounded-xl text-sm">Add Task</button>}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map(task => (
            <TaskCard key={task._id} task={task} onDelete={handleDelete} onStatusChange={handleStatusChange} />
          ))}
        </div>
      )}

      {showAdd && <AddTaskModal onClose={() => setShowAdd(false)} onTaskAdded={(t) => setTasks(prev => [t, ...prev])} projects={projects} />}
    </MainLayout>
  )
}
