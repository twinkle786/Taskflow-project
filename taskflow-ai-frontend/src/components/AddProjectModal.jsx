import React, { useState } from 'react'
import { X, FolderPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function AddProjectModal({ onClose, onProjectAdded }) {
  const [form, setForm] = useState({ name: '', description: '', color: '#8B5CF6', priority: 'medium', deadline: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Project name is required.'); return }
    setLoading(true)
    try {
      const payload = { ...form, deadline: form.deadline || null }
      const res = await api.post('/projects', payload)
      onProjectAdded(res.data.data)
      toast.success('Project created! 🚀')
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project.')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
              <FolderPlus className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-lg font-semibold text-white">New Project</h2>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Project Name *</label>
            <input type="text" value={form.name} onChange={set('name')} placeholder="e.g., Mobile App Redesign" className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" maxLength={100} autoFocus />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
            <textarea value={form.description} onChange={set('description')} placeholder="What is this project about?" className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 resize-none h-20" maxLength={500} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Priority</label>
              <select value={form.priority} onChange={set('priority')} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500">
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Deadline</label>
              <input type="date" value={form.deadline} onChange={set('deadline')} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500" min={new Date().toISOString().split('T')[0]} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2.5 px-5 rounded-xl transition-all border border-gray-700">Cancel</button>
            <button type="submit" disabled={loading} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg disabled:opacity-60">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating...</span> : 'Create Project 🚀'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
