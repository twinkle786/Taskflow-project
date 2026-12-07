import React, { useState } from 'react'
import { X, Sparkles, CheckSquare, Plus, Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function AISuggestModal({ project, onClose, onTasksAdded }) {
  const [description, setDescription] = useState(project.description || '')
  const [suggestions, setSuggestions] = useState([])
  const [selected, setSelected] = useState([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  const [step, setStep] = useState('input')

  const handleSuggest = async () => {
    if (!description.trim()) { toast.error('Please describe your project first.'); return }
    setLoading(true)
    try {
      const res = await api.post('/ai/suggest-tasks', { projectId: project._id, description })
      setSuggestions(res.data.data)
      setSelected(res.data.data.map((_, i) => i))
      setStep('select')
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI suggestion failed. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const toggleSelect = (i) => setSelected(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])

  const handleAdd = async () => {
    if (!selected.length) { toast.error('Select at least one task.'); return }
    setAdding(true)
    const created = []
    try {
      for (const i of selected) {
        const res = await api.post('/tasks', { title: suggestions[i], project: project._id, priority: 'medium' })
        created.push(res.data.data)
      }
      onTasksAdded(created)
      toast.success(`${created.length} tasks added! 🎉`)
      onClose()
    } catch (err) {
      toast.error('Failed to add some tasks.')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">AI Task Suggestions ✨</h2>
              <p className="text-xs text-gray-400">{project.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"><X className="w-5 h-5" /></button>
        </div>

        {step === 'input' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Describe your project 📝</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g., Building an e-commerce mobile app with user authentication, product catalog, shopping cart, and payment integration..." className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 resize-none h-32" maxLength={1000} />
              <p className="text-xs text-gray-500 mt-1">Be specific for better AI suggestions</p>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={onClose} className="bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2.5 px-5 rounded-xl transition-all border border-gray-700">Cancel</button>
              <button onClick={handleSuggest} disabled={loading} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg disabled:opacity-60 flex items-center gap-2">
                {loading ? <><Loader className="w-4 h-4 animate-spin" />AI is thinking...</> : <><Sparkles className="w-4 h-4" />Suggest Tasks</>}
              </button>
            </div>
          </div>
        )}

        {step === 'select' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Select tasks to add:</p>
              <button onClick={() => setSelected(selected.length === suggestions.length ? [] : suggestions.map((_, i) => i))} className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
                {selected.length === suggestions.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {suggestions.map((task, i) => (
                <button key={i} onClick={() => toggleSelect(i)} className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${selected.includes(i) ? 'border-purple-500/50 bg-purple-500/10 text-white' : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:border-gray-600'}`}>
                  <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 ${selected.includes(i) ? 'border-purple-400 bg-purple-500' : 'border-gray-600'}`}>
                    {selected.includes(i) && <CheckSquare className="w-3 h-3 text-white" />}
                  </div>
                  <span className="text-sm">{task}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-700">
              <button onClick={() => { setStep('input'); setSuggestions([]); setSelected([]) }} className="bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2 px-4 rounded-xl transition-all border border-gray-700 text-sm">← Try again</button>
              <button onClick={handleAdd} disabled={adding || !selected.length} className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg disabled:opacity-60 flex items-center gap-2">
                {adding ? <><Loader className="w-4 h-4 animate-spin" />Adding...</> : <><Plus className="w-4 h-4" />Add {selected.length} Task{selected.length !== 1 ? 's' : ''}</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
