import React, { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Pin, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'
import ProjectCard from '../components/ProjectCard'
import AddProjectModal from '../components/AddProjectModal'
import AISuggestModal from '../components/AISuggestModal'
import AddTaskModal from '../components/AddTaskModal'

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [aiProject, setAiProject] = useState(null)
  const [showAddTask, setShowAddTask] = useState(false)
  const [editProject, setEditProject] = useState(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [pr, tr] = await Promise.all([api.get('/projects'), api.get('/tasks')])
      setProjects(pr.data.data)
      setTasks(tr.data.data)
    } catch { toast.error('Failed to load projects.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchData() }, [fetchData])

  const filtered = projects
    .filter(p => filter === 'all' || p.status === filter || (filter === 'pinned' && p.pinned))
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase()))

  const handleDelete = async (id) => {
    if (!confirm('Delete this project and all its tasks?')) return
    try { await api.delete(`/projects/${id}`); setProjects(prev => prev.filter(p => p._id !== id)); setTasks(prev => prev.filter(t => (t.project?._id || t.project) !== id)); toast.success('Project deleted.') }
    catch { toast.error('Failed to delete project.') }
  }

  const handlePin = async (id) => {
    try { const res = await api.patch(`/projects/${id}/pin`); setProjects(prev => prev.map(p => p._id === id ? { ...p, pinned: res.data.data.pinned } : p)); toast.success(res.data.data.pinned ? 'Project pinned! 📌' : 'Project unpinned.') }
    catch { toast.error('Failed to update pin.') }
  }

  return (
    <MainLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">📁 My Projects</h1>
          <p className="text-gray-400 text-sm mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''} total</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg text-sm">
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search projects..." className="w-full bg-gray-900 border border-gray-700 text-gray-100 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'active', 'completed', 'on-hold', 'pinned'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-xl text-sm font-medium transition-all capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-gray-900 border border-gray-700 text-gray-400 hover:text-white'}`}>
              {f === 'pinned' ? '📌 Pinned' : f === 'all' ? '🔷 All' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-56 bg-gray-800/50 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24">
          {search || filter !== 'all' ? (
            <><span className="text-5xl mb-4 block">🔍</span><p className="text-gray-400">No projects match your filters.</p></>
          ) : (
            <><span className="text-5xl mb-4 block">📁</span><p className="text-gray-300 font-medium text-lg mb-2">No projects yet!</p><p className="text-gray-500 mb-6 text-sm">Create your first project to get started.</p>
              <button onClick={() => setShowAdd(true)} className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-2.5 px-6 rounded-xl text-sm">Create Project 🚀</button></>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(p => (
            <ProjectCard key={p._id} project={p} tasks={tasks} onDelete={handleDelete} onAISuggest={setAiProject} onPin={handlePin} />
          ))}
        </div>
      )}

      {showAdd && <AddProjectModal onClose={() => setShowAdd(false)} onProjectAdded={(p) => setProjects(prev => [p, ...prev])} />}
      {aiProject && <AISuggestModal project={aiProject} onClose={() => setAiProject(null)} onTasksAdded={(newTasks) => setTasks(prev => [...newTasks, ...prev])} />}
      {showAddTask && <AddTaskModal onClose={() => setShowAddTask(false)} onTaskAdded={(t) => setTasks(prev => [t, ...prev])} projects={projects} />}
    </MainLayout>
  )
}
