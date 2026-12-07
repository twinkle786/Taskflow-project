import React, { useState } from 'react'
import { Trash2, Sparkles, CheckSquare, Clock, Circle, Pin, PinOff, Edit2, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

const PROJECT_GRADIENTS = [
  'from-purple-600 to-pink-600', 'from-blue-600 to-cyan-600', 'from-green-600 to-teal-600',
  'from-orange-600 to-red-600', 'from-indigo-600 to-purple-600', 'from-rose-600 to-pink-600',
]

export default function ProjectCard({ project, tasks = [], onDelete, onAISuggest, onEdit, onPin }) {
  const projectTasks = tasks.filter(t => (t.project?._id || t.project) === project._id)
  const total = project.taskCount ?? projectTasks.length
  const done = project.doneCount ?? projectTasks.filter(t => t.status === 'done').length
  const inProgress = projectTasks.filter(t => t.status === 'in-progress').length
  const todo = projectTasks.filter(t => t.status === 'todo').length
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  const isOverdue = project.deadline && new Date(project.deadline) < new Date() && project.status !== 'completed'

  const colorIndex = project.name.length % PROJECT_GRADIENTS.length
  const gradient = PROJECT_GRADIENTS[colorIndex]

  const priorityBadge = { low: 'text-green-400 bg-green-500/10', medium: 'text-yellow-400 bg-yellow-500/10', high: 'text-red-400 bg-red-500/10' }

  return (
    <div className={`bg-gray-900 border rounded-2xl p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-900/10 group flex flex-col gap-4 ${project.pinned ? 'border-purple-500/40' : 'border-gray-800 hover:border-gray-700'}`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0`}>
            {project.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-white leading-tight truncate">{project.name}</h3>
              {project.pinned && <Pin className="w-3 h-3 text-purple-400 flex-shrink-0" />}
            </div>
            {project.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{project.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          {onAISuggest && (
            <button onClick={() => onAISuggest(project)} title="AI suggestions" className="p-1.5 text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 rounded-lg transition-all">
              <Sparkles className="w-4 h-4" />
            </button>
          )}
          {onPin && (
            <button onClick={() => onPin(project._id)} title={project.pinned ? 'Unpin' : 'Pin'} className="p-1.5 text-gray-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-all">
              {project.pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
            </button>
          )}
          {onEdit && (
            <button onClick={() => onEdit(project)} title="Edit" className="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
              <Edit2 className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(project._id)} title="Delete" className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="flex items-center flex-wrap gap-2">
        {project.priority && (
          <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${priorityBadge[project.priority]}`}>
            {project.priority === 'high' ? '🔴' : project.priority === 'medium' ? '🟡' : '🟢'} {project.priority}
          </span>
        )}
        {project.deadline && (
          <span className={`text-xs flex items-center gap-1 ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
            {isOverdue ? <AlertTriangle className="w-3 h-3" /> : '📅'}
            {new Date(project.deadline).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-gray-400">Progress</span>
          <span className="text-xs font-semibold text-gray-300">{percent}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div className={`h-full bg-gradient-to-r ${gradient} rounded-full transition-all duration-700`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      {/* Task counts */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: <Circle className="w-3 h-3 text-gray-400" />, label: 'Todo', count: todo || (total - done - inProgress) },
          { icon: <Clock className="w-3 h-3 text-yellow-400" />, label: 'Active', count: inProgress },
          { icon: <CheckSquare className="w-3 h-3 text-green-400" />, label: 'Done', count: done },
        ].map(({ icon, label, count }) => (
          <div key={label} className="bg-gray-800/60 rounded-xl p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 mb-0.5">{icon}<span className="text-xs text-gray-500">{label}</span></div>
            <span className="text-sm font-bold text-white">{count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
