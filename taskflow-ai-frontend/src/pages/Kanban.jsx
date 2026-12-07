import React, { useState, useEffect, useCallback } from 'react'
import { Plus } from 'lucide-react'
import { DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors, useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'
import AddTaskModal from '../components/AddTaskModal'

const priorityColors = { urgent: 'border-l-pink-500', high: 'border-l-red-500', medium: 'border-l-yellow-500', low: 'border-l-green-500' }
const priorityEmoji = { urgent: '🚨', high: '🔴', medium: '🟡', low: '🟢' }

function SortableTask({ task }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task._id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }
  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      className={`bg-gray-800 border border-l-4 ${priorityColors[task.priority] || 'border-l-gray-700'} border-gray-700 rounded-xl p-3 cursor-grab active:cursor-grabbing hover:border-gray-600 transition-all`}>
      <p className={`text-sm font-medium leading-tight ${task.status === 'done' ? 'line-through text-gray-500' : 'text-gray-100'}`}>{task.title}</p>
      <div className="flex items-center gap-2 mt-2">
        {task.project && <span className="text-xs text-purple-400 bg-purple-500/10 rounded px-1.5 py-0.5">{task.project.name}</span>}
        <span className="text-xs text-gray-500">{priorityEmoji[task.priority]} {task.priority}</span>
        {task.dueDate && <span className="text-xs text-gray-500">📅 {new Date(task.dueDate).toLocaleDateString()}</span>}
      </div>
    </div>
  )
}

function DroppableColumn({ col, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id })
  return (
    <div ref={setNodeRef} className={`bg-gray-900/50 border-2 ${isOver ? 'border-purple-500' : col.color} rounded-2xl flex flex-col min-h-96 transition-colors`}>
      {children}
    </div>
  )
}

const COLUMNS = [
  { id: 'todo', label: 'To Do', emoji: '⭕', color: 'border-gray-600' },
  { id: 'in-progress', label: 'In Progress', emoji: '🔄', color: 'border-yellow-500/50' },
  { id: 'done', label: 'Done', emoji: '✅', color: 'border-green-500/50' },
]

export default function Kanban() {
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTask, setActiveTask] = useState(null)
  const [filterProject, setFilterProject] = useState('all')
  const [showAdd, setShowAdd] = useState(false)
  const [addColumn, setAddColumn] = useState('')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [tr, pr] = await Promise.all([api.get('/tasks'), api.get('/projects')])
      setTasks(tr.data.data)
      setProjects(pr.data.data)
    } catch { toast.error('Failed to load board.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchData() }, [fetchData])

  const filteredTasks = filterProject === 'all' ? tasks : tasks.filter(t => (t.project?._id || t.project) === filterProject)

  const getColumnTasks = (status) => filteredTasks.filter(t => t.status === status)

  const handleDragStart = (e) => setActiveTask(tasks.find(t => t._id === e.active.id))

  const handleDragEnd = async (e) => {
    const { active, over } = e
    setActiveTask(null)
    if (!over) return
    const task = tasks.find(t => t._id === active.id)
    if (!task) return
    // Determine target column
    const targetColumn = COLUMNS.find(c => c.id === over.id)?.id || tasks.find(t => t._id === over.id)?.status
    if (!targetColumn || task.status === targetColumn) return
    // Optimistic update
    setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: targetColumn } : t))
    try {
      await api.patch(`/tasks/${task._id}/status`, { status: targetColumn })
      toast.success(`Moved to ${targetColumn === 'in-progress' ? 'In Progress' : targetColumn === 'done' ? 'Done' : 'To Do'}`)
    } catch {
      setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: task.status } : t))
      toast.error('Failed to update task.')
    }
  }

  return (
    <MainLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">🗂️ Kanban Board</h1>
          <p className="text-gray-400 text-sm mt-1">Drag and drop tasks to update their status</p>
        </div>
        <div className="flex gap-3">
          <select value={filterProject} onChange={(e) => setFilterProject(e.target.value)} className="bg-gray-900 border border-gray-700 text-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="all">All Projects</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <button onClick={() => { setAddColumn('todo'); setShowAdd(true) }} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2 px-4 rounded-xl transition-all shadow-lg text-sm">
            <Plus className="w-4 h-4" /> Add Task
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUMNS.map(c => <div key={c.id} className="h-96 bg-gray-800/30 rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COLUMNS.map(col => {
              const colTasks = getColumnTasks(col.id)
              return (
                <DroppableColumn key={col.id} col={col}>
                  <div className="p-4 border-b border-gray-800 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{col.emoji}</span>
                      <h3 className="font-semibold text-white text-sm">{col.label}</h3>
                    </div>
                    <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">{colTasks.length}</span>
                  </div>
                  <SortableContext items={colTasks.map(t => t._id)} strategy={verticalListSortingStrategy} id={col.id}>
                    <div className="p-3 flex-1 space-y-2 min-h-16">
                      {colTasks.length === 0 && (
                        <div className="flex items-center justify-center h-20 border-2 border-dashed border-gray-700 rounded-xl text-gray-600 text-sm">
                          Drop tasks here
                        </div>
                      )}
                      {colTasks.map(task => <SortableTask key={task._id} task={task} />)}
                    </div>
                  </SortableContext>
                  <div className="p-3 border-t border-gray-800 flex-shrink-0">
                    <button onClick={() => { setAddColumn(col.id); setShowAdd(true) }} className="w-full flex items-center justify-center gap-2 py-2 text-xs text-gray-500 hover:text-purple-400 hover:bg-purple-500/5 rounded-xl transition-all border border-dashed border-gray-700 hover:border-purple-500/40">
                      <Plus className="w-3 h-3" /> Add task
                    </button>
                  </div>
                </DroppableColumn>
              )
            })}
          </div>
          <DragOverlay>
            {activeTask && (
              <div className={`bg-gray-800 border border-l-4 ${priorityColors[activeTask.priority]} border-gray-700 rounded-xl p-3 shadow-2xl opacity-90`}>
                <p className="text-sm font-medium text-gray-100">{activeTask.title}</p>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {showAdd && projects.length > 0 && (
        <AddTaskModal onClose={() => setShowAdd(false)} onTaskAdded={(t) => setTasks(prev => [t, ...prev])} projects={projects} />
      )}
    </MainLayout>
  )
}
