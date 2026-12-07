import React, { useState, useEffect, useCallback } from 'react'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler)

const chartBase = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#9ca3af', font: { size: 11 } } } },
  scales: { x: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1f2937' } }, y: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1f2937' }, beginAtZero: true } }
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState(30)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/analytics/dashboard')
      setAnalytics(res.data.data)
    } catch { toast.error('Failed to load analytics.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchData() }, [fetchData])

  if (loading) return (
    <MainLayout>
      <div className="flex items-center justify-center h-64">
        <div className="text-center"><div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" /><p className="text-gray-400">Loading analytics...</p></div>
      </div>
    </MainLayout>
  )

  if (!analytics) return (
    <MainLayout>
      <div className="text-center py-16"><span className="text-5xl mb-4 block">📊</span><p className="text-gray-400">No analytics data yet. Start adding tasks!</p></div>
    </MainLayout>
  )

  const { stats, weeklyData = [], monthlyData = [], priorityDist = {}, statusDist = {} } = analytics

  const weeklyChart = {
    labels: weeklyData.map(d => d.date),
    datasets: [{ label: 'Completed', data: weeklyData.map(d => d.completed), backgroundColor: 'rgba(139,92,246,0.5)', borderColor: '#8B5CF6', borderWidth: 2, borderRadius: 4 }]
  }
  const monthlyChart = {
    labels: monthlyData.map(d => d.week),
    datasets: [{ label: 'Completed', data: monthlyData.map(d => d.completed), borderColor: '#EC4899', backgroundColor: 'rgba(236,72,153,0.1)', borderWidth: 2, fill: true, tension: 0.4, pointBackgroundColor: '#EC4899' }]
  }
  const priorityChart = {
    labels: ['Low', 'Medium', 'High', 'Urgent'],
    datasets: [{ data: [priorityDist.low || 0, priorityDist.medium || 0, priorityDist.high || 0, priorityDist.urgent || 0], backgroundColor: ['#10B981','#F59E0B','#EF4444','#EC4899'], borderWidth: 0 }]
  }
  const statusChart = {
    labels: ['To Do', 'In Progress', 'Done'],
    datasets: [{ data: [statusDist.todo || 0, statusDist['in-progress'] || 0, statusDist.done || 0], backgroundColor: ['#6B7280','#F59E0B','#10B981'], borderWidth: 0 }]
  }

  return (
    <MainLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">📊 Analytics</h1>
        <p className="text-gray-400 text-sm mt-1">Track your productivity trends and project insights</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Projects', value: stats?.totalProjects, emoji: '📁', color: 'text-purple-400' },
          { label: 'Total Tasks', value: stats?.totalTasks, emoji: '📝', color: 'text-blue-400' },
          { label: 'Completed', value: stats?.doneTasks, emoji: '✅', color: 'text-green-400' },
          { label: 'Focus Minutes', value: stats?.focusMinutes || 0, emoji: '⏱️', color: 'text-pink-400' },
        ].map(({ label, value, emoji, color }) => (
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
            <div className="text-2xl mb-1">{emoji}</div>
            <div className={`text-2xl font-bold ${color}`}>{value ?? 0}</div>
            <div className="text-xs text-gray-500 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">📅 Weekly Task Completion</h3>
          <div className="h-48"><Bar data={weeklyChart} options={chartBase} /></div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">📈 Monthly Trend</h3>
          <div className="h-48"><Line data={monthlyChart} options={{ ...chartBase, scales: { ...chartBase.scales, y: { ...chartBase.scales.y, min: 0 } } }} /></div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">🎯 Priority Distribution</h3>
          <div className="h-48 flex items-center justify-center"><Doughnut data={priorityChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#9ca3af', font: { size: 11 }, boxWidth: 12 } } } }} /></div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">📊 Status Distribution</h3>
          <div className="h-48 flex items-center justify-center"><Doughnut data={statusChart} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#9ca3af', font: { size: 11 }, boxWidth: 12 } } } }} /></div>
        </div>
      </div>

      {/* Completion rate */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">🏆 Overall Completion Rate</h3>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-full transition-all duration-1000"
                style={{ width: `${stats?.totalTasks > 0 ? Math.round((stats.doneTasks / stats.totalTasks) * 100) : 0}%` }}
              />
            </div>
          </div>
          <span className="text-2xl font-bold text-white flex-shrink-0">
            {stats?.totalTasks > 0 ? Math.round((stats.doneTasks / stats.totalTasks) * 100) : 0}%
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-2">{stats?.doneTasks} of {stats?.totalTasks} tasks completed</p>
      </div>
    </MainLayout>
  )
}
