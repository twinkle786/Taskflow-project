import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'
import AddTaskModal from '../components/AddTaskModal'

const priorityColors = { urgent: 'bg-pink-500', high: 'bg-red-500', medium: 'bg-yellow-500', low: 'bg-green-500' }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export default function CalendarPage() {
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(null)
  const [showAdd, setShowAdd] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [tr, pr] = await Promise.all([api.get('/tasks'), api.get('/projects')])
      setTasks(tr.data.data)
      setProjects(pr.data.data)
    } catch { toast.error('Failed to load calendar.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchData() }, [fetchData])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const getTasksForDate = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return tasks.filter(t => t.dueDate && t.dueDate.startsWith(dateStr))
  }

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const today = new Date()
  const isToday = (day) => day === today.getDate() && month === today.getMonth() && year === today.getFullYear()

  const selectedTasks = selectedDate ? getTasksForDate(selectedDate) : []

  const calendarCells = []
  for (let i = 0; i < firstDay; i++) calendarCells.push(null)
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d)

  return (
    <MainLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">📅 Calendar</h1>
          <p className="text-gray-400 text-sm mt-1">View and manage tasks by date</p>
        </div>
        <button onClick={() => setShowAdd(true)} disabled={!projects.length} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-5 rounded-xl transition-all shadow-lg text-sm disabled:opacity-50">
          <Plus className="w-4 h-4" /> Add Task
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="xl:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-5">
          {/* Nav */}
          <div className="flex items-center justify-between mb-5">
            <button onClick={prevMonth} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"><ChevronLeft className="w-5 h-5" /></button>
            <h2 className="text-lg font-bold text-white">{MONTHS[month]} {year}</h2>
            <button onClick={nextMonth} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all"><ChevronRight className="w-5 h-5" /></button>
          </div>
          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {DAYS.map(d => <div key={d} className="text-center text-xs font-medium text-gray-500 py-2">{d}</div>)}
          </div>
          {/* Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />
              const dayTasks = getTasksForDate(day)
              const hasOverdue = dayTasks.some(t => t.status !== 'done')
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(day === selectedDate ? null : day)}
                  className={`relative p-2 rounded-xl text-sm transition-all min-h-14 flex flex-col items-start ${
                    isToday(day) ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white font-bold' :
                    selectedDate === day ? 'bg-purple-500/20 border border-purple-500/50 text-purple-300' :
                    'hover:bg-gray-800 text-gray-300'
                  }`}
                >
                  <span className="text-xs font-medium">{day}</span>
                  {dayTasks.length > 0 && (
                    <div className="flex flex-wrap gap-0.5 mt-1">
                      {dayTasks.slice(0, 3).map(t => (
                        <div key={t._id} className={`w-1.5 h-1.5 rounded-full ${priorityColors[t.priority]}`} />
                      ))}
                      {dayTasks.length > 3 && <span className="text-[9px] text-gray-400">+{dayTasks.length - 3}</span>}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected day tasks */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">
            {selectedDate ? `📅 ${MONTHS[month]} ${selectedDate}` : '📅 Select a date'}
          </h3>
          {!selectedDate ? (
            <p className="text-gray-500 text-sm text-center py-8">Click a date to see its tasks</p>
          ) : selectedTasks.length === 0 ? (
            <div className="text-center py-8">
              <span className="text-3xl mb-2 block">🎉</span>
              <p className="text-gray-400 text-sm">No tasks on this day</p>
              <button onClick={() => setShowAdd(true)} disabled={!projects.length} className="mt-3 text-xs text-purple-400 hover:text-purple-300 transition-colors">+ Add task</button>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedTasks.map(task => (
                <div key={task._id} className={`p-3 rounded-xl border border-l-4 ${priorityColors[task.priority].replace('bg-', 'border-l-')} border-gray-700 bg-gray-800/50`}>
                  <p className={`text-sm font-medium ${task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-200'}`}>{task.title}</p>
                  {task.project && <p className="text-xs text-purple-400 mt-1">{task.project.name}</p>}
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${task.status === 'done' ? 'bg-green-500/10 text-green-400' : task.status === 'in-progress' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-gray-700 text-gray-400'}`}>
                      {task.status === 'in-progress' ? '🔄' : task.status === 'done' ? '✅' : '⭕'} {task.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upcoming tasks legend */}
          <div className="mt-6 pt-4 border-t border-gray-800">
            <h4 className="text-xs font-medium text-gray-500 mb-3 uppercase tracking-wide">Priority Legend</h4>
            {[['urgent', '🚨 Urgent'],['high','🔴 High'],['medium','🟡 Medium'],['low','🟢 Low']].map(([p, l]) => (
              <div key={p} className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                <div className={`w-2 h-2 rounded-full ${priorityColors[p]}`} />
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>

      {showAdd && projects.length > 0 && (
        <AddTaskModal onClose={() => setShowAdd(false)} onTaskAdded={(t) => setTasks(prev => [t, ...prev])} projects={projects} />
      )}
    </MainLayout>
  )
}
