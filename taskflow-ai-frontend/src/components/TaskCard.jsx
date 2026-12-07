import React, { useState } from 'react'
import { Trash2, Calendar, ChevronDown, Edit2 } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

const statusConfig = {
  'todo': { label: 'To Do', emoji: '⭕', color: 'text-gray-400' },
  'in-progress': { label: 'In Progress', emoji: '🔄', color: 'text-yellow-400' },
  'done': { label: 'Done', emoji: '✅', color: 'text-green-400' },
}
const priorityConfig = {
  'low': { label: 'Low', color: 'text-green-400 bg-green-500/10', emoji: '🟢' },
  'medium': { label: 'Medium', color: 'text-yellow-400 bg-yellow-500/10', emoji: '🟡' },
  'high': { label: 'High', color: 'text-red-400 bg-red-500/10', emoji: '🔴' },
  'urgent': { label: 'Urgent', color: 'text-pink-400 bg-pink-500/10', emoji: '🚨' },
}

export default function TaskCard({ task, onDelete, onStatusChange, onEdit, compact = false }) {
  const [updating, setUpdating] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const handleStatus = async (newStatus) => {
    setShowMenu(false)
    setUpdating(true)
    try {
      const res = await api.patch(`/tasks/${task._id}/status`, { status: newStatus })
      onStatusChange && onStatusChange(res.data.data)
      toast.success(`Task moved to ${statusConfig[newStatus].label}`)
    } catch {
      toast.error('Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  const status = statusConfig[task.status] || statusConfig.todo
  const priority = priorityConfig[task.priority] || priorityConfig.medium
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done'

  if (compact) {
    return (
      <div className={`flex items-center gap-3 p-3 bg-gray-800/60 rounded-xl border border-gray-700/50 hover:border-gray-600 transition-all group`}>
        <span className="text-base cursor-pointer hover:scale-125 transition-transform flex-shrink-0" onClick={() => setShowMenu(!showMenu)} title="Change status">
          {updating ? '⏳' : status.emoji}
        </span>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate ${task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-200'}`}>{task.title}</p>
        </div>
        <span className={`text-xs px-1.5 py-0.5 rounded flex-shrink-0 ${priority.color}`}>{priority.emoji}</span>
        {showMenu && (
          <div className="absolute left-8 mt-20 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-20 overflow-hidden min-w-36">
            {Object.entries(statusConfig).map(([key, cfg]) => (
              <button key={key} onClick={() => handleStatus(key)} className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-700 transition-colors ${key === task.status ? 'text-purple-400' : 'text-gray-300'}`}>
                {cfg.emoji} {cfg.label}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={`bg-gray-900 border rounded-xl p-4 transition-all duration-200 hover:border-gray-700 relative ${task.status === 'done' ? 'border-gray-800 opacity-70' : 'border-gray-800'}`}>
      <div className="flex items-start gap-3">
        {/* Status */}
        <div className="relative flex-shrink-0 mt-0.5">
          <button onClick={() => setShowMenu(!showMenu)} disabled={updating} className="text-lg hover:scale-110 transition-transform disabled:opacity-50" title="Change status">
            {updating ? '⏳' : status.emoji}
          </button>
          {showMenu && (
            <div className="absolute left-0 top-9 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-20 overflow-hidden min-w-36">
              {Object.entries(statusConfig).map(([key, cfg]) => (
                <button key={key} onClick={() => handleStatus(key)} className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-700 transition-colors ${key === task.status ? 'text-purple-400' : 'text-gray-300'}`}>
                  {cfg.emoji} {cfg.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium leading-tight ${task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-100'}`}>{task.title}</p>
          {task.description && <p className="text-xs text-gray-500 mt-1 line-clamp-1">{task.description}</p>}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {task.project && <span className="text-xs text-purple-400 bg-purple-500/10 rounded-lg px-2 py-0.5">📁 {task.project.name || task.project}</span>}
            <span className={`text-xs rounded-lg px-2 py-0.5 ${priority.color}`}>{priority.emoji} {priority.label}</span>
            {task.dueDate && (
              <span className={`text-xs flex items-center gap-1 ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
                <Calendar className="w-3 h-3" />
                {new Date(task.dueDate).toLocaleDateString()}
                {isOverdue && ' ⚠️'}
              </span>
            )}
            {task.subtasks?.length > 0 && (
              <span className="text-xs text-gray-500">
                ☑️ {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length}
              </span>
            )}
          </div>
        </div>
        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {onEdit && (
            <button onClick={() => onEdit(task)} className="p-1.5 text-gray-600 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(task._id)} className="p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
