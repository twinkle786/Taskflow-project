import React, { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw, Coffee, Timer, CheckSquare } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'

const MODES = {
  focus: { label: 'Focus', duration: 25 * 60, color: 'from-purple-600 to-pink-600', emoji: '🎯' },
  short: { label: 'Short Break', duration: 5 * 60, color: 'from-green-600 to-teal-600', emoji: '☕' },
  long: { label: 'Long Break', duration: 15 * 60, color: 'from-blue-600 to-cyan-600', emoji: '🌴' },
}

export default function FocusMode() {
  const [mode, setMode] = useState('focus')
  const [timeLeft, setTimeLeft] = useState(MODES.focus.duration)
  const [running, setRunning] = useState(false)
  const [sessions, setSessions] = useState([])
  const [stats, setStats] = useState(null)
  const [tasks, setTasks] = useState([])
  const [selectedTask, setSelectedTask] = useState('')
  const intervalRef = useRef(null)

  useEffect(() => {
    api.get('/focus/sessions').then(r => setSessions(r.data.data)).catch(() => {})
    api.get('/focus/stats').then(r => setStats(r.data.data)).catch(() => {})
    api.get('/tasks?status=in-progress').then(r => setTasks(r.data.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setTimeLeft(MODES[mode].duration)
    setRunning(false)
    clearInterval(intervalRef.current)
  }, [mode])

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current)
            setRunning(false)
            handleSessionComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running])

  const handleSessionComplete = async () => {
    toast.success(mode === 'focus' ? '🎉 Focus session complete! Great work!' : '⏰ Break time is over!')
    if (mode === 'focus') {
      try {
        const res = await api.post('/focus/sessions', {
          duration: MODES.focus.duration / 60,
          type: 'focus',
          task: selectedTask || null,
        })
        setSessions(prev => [res.data.data, ...prev])
        setStats(prev => prev ? { ...prev, totalSessions: (prev.totalSessions || 0) + 1, totalMinutes: (prev.totalMinutes || 0) + 25, todayMinutes: (prev.todayMinutes || 0) + 25 } : prev)
      } catch {}
    }
  }

  const reset = () => { clearInterval(intervalRef.current); setTimeLeft(MODES[mode].duration); setRunning(false) }

  const mins = Math.floor(timeLeft / 60)
  const secs = timeLeft % 60
  const progress = ((MODES[mode].duration - timeLeft) / MODES[mode].duration) * 100
  const circumference = 2 * Math.PI * 90

  return (
    <MainLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">🎯 Focus Mode</h1>
        <p className="text-gray-400 text-sm mt-1">Pomodoro timer to boost your productivity</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Timer */}
        <div className="xl:col-span-2">
          {/* Mode selector */}
          <div className="flex gap-2 p-1 bg-gray-900 border border-gray-800 rounded-xl w-fit mb-8 mx-auto">
            {Object.entries(MODES).map(([key, m]) => (
              <button key={key} onClick={() => setMode(key)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === key ? `bg-gradient-to-r ${m.color} text-white` : 'text-gray-400 hover:text-white'}`}>
                {m.emoji} {m.label}
              </button>
            ))}
          </div>

          {/* Timer circle */}
          <div className="flex flex-col items-center mb-8">
            <div className="relative w-56 h-56">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
                <circle cx="100" cy="100" r="90" fill="none" stroke="#1f2937" strokeWidth="8" />
                <circle
                  cx="100" cy="100" r="90" fill="none"
                  stroke="url(#timerGrad)" strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (progress / 100) * circumference}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
                <defs>
                  <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8B5CF6" /><stop offset="100%" stopColor="#EC4899" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-white tabular-nums">{String(mins).padStart(2,'0')}:{String(secs).padStart(2,'0')}</span>
                <span className="text-sm text-gray-400 mt-1">{MODES[mode].label}</span>
              </div>
            </div>
          </div>

          {/* Task selector */}
          {mode === 'focus' && tasks.length > 0 && (
            <div className="mb-6 mx-auto max-w-xs">
              <label className="block text-xs text-gray-400 mb-1.5 text-center">Focus on task:</label>
              <select value={selectedTask} onChange={(e) => setSelectedTask(e.target.value)} className="w-full bg-gray-900 border border-gray-700 text-gray-100 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
                <option value="">No specific task</option>
                {tasks.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}
              </select>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            <button onClick={reset} className="p-3 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all border border-gray-700">
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              onClick={() => setRunning(!running)}
              className={`flex items-center gap-2 bg-gradient-to-r ${MODES[mode].color} text-white font-semibold py-3 px-10 rounded-2xl transition-all shadow-lg hover:shadow-xl text-sm`}
            >
              {running ? <><Pause className="w-5 h-5" />Pause</> : <><Play className="w-5 h-5" />Start</>}
            </button>
          </div>

          {/* Quick stats */}
          {stats && (
            <div className="grid grid-cols-3 gap-4 mt-8">
              {[['⏱️', stats.todayMinutes, 'Min Today'],['🎯', stats.totalSessions, 'Sessions'],['⚡', stats.totalHours, 'Total Hours']].map(([e, v, l]) => (
                <div key={l} className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center">
                  <div className="text-2xl">{e}</div>
                  <div className="text-xl font-bold text-white">{v || 0}</div>
                  <div className="text-xs text-gray-500">{l}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Session history */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">📋 Session History</h3>
          {sessions.length === 0 ? (
            <div className="text-center py-8">
              <Timer className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No sessions yet.</p>
              <p className="text-gray-600 text-xs mt-1">Start your first focus session!</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sessions.map(s => (
                <div key={s._id} className="p-3 bg-gray-800/50 rounded-xl border border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-200">{s.type === 'focus' ? '🎯 Focus' : s.type === 'short' ? '☕ Short break' : '🌴 Long break'}</span>
                    <span className="text-xs text-gray-500">{s.duration} min</span>
                  </div>
                  {s.task && <p className="text-xs text-purple-400 mt-1">{s.task.title}</p>}
                  <p className="text-xs text-gray-600 mt-1">{new Date(s.completedAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
