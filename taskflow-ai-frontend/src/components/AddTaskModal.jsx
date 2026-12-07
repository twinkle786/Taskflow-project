import React, { useState } from 'react'
import { X, CheckSquare, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function AddTaskModal({ onClose, onTaskAdded, projects, defaultProjectId = '' }) {
  const [form, setForm] = useState({
    title: '', description: '', project: defaultProjectId || projects[0]?._id || '',
    priority: 'medium', dueDate: '', estimatedHours: '', tags: '',
    subtasks: []
  })
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [newSubtask, setNewSubtask] = useState('')

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) { toast.error('Task title is required.'); return }
    if (!form.project) { toast.error('Please select a project.'); return }
    setLoading(true)
    try {
      const payload = {
        title: form.title.trim(), description: form.description.trim(),
        project: form.project, priority: form.priority,
        dueDate: form.dueDate || null,
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        subtasks: form.subtasks.map(s => ({ title: s, completed: false })),
      }
      const res = await api.post('/tasks', payload)
      onTaskAdded(res.data.data)
      toast.success('Task created! ✅')
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task.')
    } finally {
      setLoading(false)
    }
  }

  const generateDescription = async () => {
    if (!form.title.trim()) { toast.error('Enter a task title first.'); return }
    setGenerating(true)
    try {
      const proj = projects.find(p => p._id === form.project)
      const res = await api.post('/ai/generate-description', { title: form.title, projectName: proj?.name })
      setForm(prev => ({ ...prev, description: res.data.data.description }))
      toast.success('Description generated! ✨')
    } catch {
      toast.error('AI generation failed.')
    } finally {
      setGenerating(false)
    }
  }

  const addSubtask = () => {
    if (!newSubtask.trim()) return
    setForm(prev => ({ ...prev, subtasks: [...prev.subtasks, newSubtask.trim()] }))
    setNewSubtask('')
  }

  const removeSubtask = (i) => setForm(prev => ({ ...prev, subtasks: prev.subtasks.filter((_, idx) => idx !== i) }))

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
              <CheckSquare className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-white">New Task</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Task Title *</label>
            <input type="text" value={form.title} onChange={set('title')} placeholder="e.g., Design landing page wireframes" className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" maxLength={200} autoFocus />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-300">Description</label>
              <button type="button" onClick={generateDescription} disabled={generating} className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300 transition-colors">
                <Sparkles className="w-3 h-3" /> {generating ? 'Generating...' : 'AI Generate'}
              </button>
            </div>
            <textarea value={form.description} onChange={set('description')} placeholder="Describe the task..." className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 resize-none h-20" maxLength={2000} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Project *</label>
            <select value={form.project} onChange={set('project')} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500">
              <option value="">-- Select project --</option>
              {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Priority</label>
              <select value={form.priority} onChange={set('priority')} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500">
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
                <option value="urgent">🚨 Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Due Date</label>
              <input type="date" value={form.dueDate} onChange={set('dueDate')} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500" min={new Date().toISOString().split('T')[0]} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Est. Hours</label>
              <input type="number" value={form.estimatedHours} onChange={set('estimatedHours')} placeholder="e.g., 4" className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" min="0" step="0.5" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Tags</label>
              <input type="text" value={form.tags} onChange={set('tags')} placeholder="design, frontend" className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" />
            </div>
          </div>
          {/* Subtasks */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Subtasks</label>
            <div className="flex gap-2 mb-2">
              <input type="text" value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())} placeholder="Add a subtask..." className="flex-1 bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" />
              <button type="button" onClick={addSubtask} className="px-3 py-2 bg-purple-600 text-white rounded-xl text-sm hover:bg-purple-500 transition-colors">Add</button>
            </div>
            {form.subtasks.map((s, i) => (
              <div key={i} className="flex items-center gap-2 py-1">
                <span className="text-gray-400 text-sm flex-1">• {s}</span>
                <button type="button" onClick={() => removeSubtask(i)} className="text-gray-500 hover:text-red-400 text-xs">✕</button>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2.5 px-5 rounded-xl transition-all border border-gray-700">Cancel</button>
            <button type="submit" disabled={loading || !form.project} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg disabled:opacity-60">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Adding...</span> : 'Add Task ✅'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
