import React, { useState, useEffect, useCallback } from 'react'
import { Bell, Check, CheckCheck, Trash2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'

const typeEmoji = {
  task_due: '📅', task_overdue: '⚠️', task_assigned: '✋', task_completed: '✅',
  comment: '💬', project_completed: '🏆', workspace_invite: '👥', achievement: '🏅',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const fetchNotifs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/notifications')
      setNotifications(res.data.data)
    } catch { toast.error('Failed to load notifications.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchNotifs() }, [fetchNotifs])

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n))
    } catch { toast.error('Failed to mark read.') }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      toast.success('All notifications marked as read! ✅')
    } catch { toast.error('Failed to mark all as read.') }
  }

  const deleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`)
      setNotifications(prev => prev.filter(n => n._id !== id))
    } catch { toast.error('Failed to delete.') }
  }

  const filtered = filter === 'all' ? notifications : filter === 'unread' ? notifications.filter(n => !n.read) : notifications.filter(n => n.read)
  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <MainLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">🔔 Notifications</h1>
          <p className="text-gray-400 text-sm mt-1">{unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchNotifs} className="p-2.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-xl transition-all border border-gray-700">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold py-2.5 px-4 rounded-xl border border-gray-700 transition-all text-sm">
              <CheckCheck className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-gray-900 border border-gray-800 rounded-xl w-fit mb-6">
        {['all', 'unread', 'read'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${filter === f ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white' : 'text-gray-400 hover:text-white'}`}>
            {f === 'all' ? `All (${notifications.length})` : f === 'unread' ? `Unread (${unreadCount})` : 'Read'}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-20 bg-gray-800/50 rounded-2xl animate-pulse" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24">
          <Bell className="w-16 h-16 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-300 font-medium text-lg">No notifications{filter !== 'all' ? ` (${filter})` : ''}!</p>
          <p className="text-gray-500 text-sm mt-1">{filter === 'unread' ? "You're all caught up! 🎉" : "Nothing to show here."}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(notif => (
            <div key={notif._id} className={`bg-gray-900 border rounded-2xl p-4 flex items-start gap-4 transition-all hover:border-gray-700 ${!notif.read ? 'border-purple-500/30 bg-purple-500/5' : 'border-gray-800'}`}>
              <div className="text-2xl flex-shrink-0">{typeEmoji[notif.type] || '🔔'}</div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${notif.read ? 'text-gray-300' : 'text-white'}`}>{notif.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                <p className="text-xs text-gray-600 mt-1">{new Date(notif.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {!notif.read && (
                  <button onClick={() => markRead(notif._id)} title="Mark as read" className="p-1.5 text-gray-500 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-all">
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => deleteNotif(notif._id)} title="Delete" className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </MainLayout>
  )
}
