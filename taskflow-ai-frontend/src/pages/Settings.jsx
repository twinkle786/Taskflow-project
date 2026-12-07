import React, { useState } from 'react'
import { User, Lock, Bell, Palette, Trash2, Save, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import MainLayout from '../components/MainLayout'

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'password', label: 'Password', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'danger', label: 'Danger Zone', icon: Trash2 },
]

export default function Settings() {
  const { user, updateUser, logout } = useAuth()
  const [tab, setTab] = useState('profile')
  const [profile, setProfile] = useState({ name: user?.name || '', bio: user?.bio || '', timezone: user?.timezone || 'UTC' })
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' })
  const [showPw, setShowPw] = useState({ current: false, new: false })
  const [loading, setLoading] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.put('/users/profile', profile)
      updateUser(res.data.data)
      toast.success('Profile updated! ✨')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.')
    } finally { setLoading(false) }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (passwords.new !== passwords.confirm) { toast.error('New passwords do not match.'); return }
    if (passwords.new.length < 6) { toast.error('Password must be at least 6 characters.'); return }
    setLoading(true)
    try {
      await api.patch('/users/change-password', { currentPassword: passwords.current, newPassword: passwords.new })
      toast.success('Password changed! 🔒')
      setPasswords({ current: '', new: '', confirm: '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.')
    } finally { setLoading(false) }
  }

  const handleDeleteAccount = async () => {
    if (!confirm('Are you absolutely sure? This will permanently delete your account, all projects, and all tasks. This cannot be undone.')) return
    setLoading(true)
    try {
      await api.delete('/users/account', { data: { password: deletePassword } })
      toast.success('Account deleted. Goodbye! 👋')
      logout()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete account.')
    } finally { setLoading(false) }
  }

  return (
    <MainLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">⚙️ Settings</h1>
        <p className="text-gray-400 text-sm mt-1">Manage your account and preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-52 flex-shrink-0">
          <nav className="space-y-1 bg-gray-900 border border-gray-800 rounded-2xl p-2">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${tab === id ? 'bg-gradient-to-r from-purple-600/20 to-pink-600/20 text-purple-400' : 'text-gray-400 hover:text-white hover:bg-gray-800'} ${id === 'danger' ? '!text-red-400 hover:!bg-red-500/10' : ''}`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 bg-gray-900 border border-gray-800 rounded-2xl p-6">
          {/* Profile */}
          {tab === 'profile' && (
            <form onSubmit={handleProfileSave} className="space-y-5">
              <h2 className="text-lg font-semibold text-white">Profile Information</h2>
              {/* Avatar */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-3xl">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm text-gray-300 font-medium">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
              </div>
              {[
                { label: 'Full Name', field: 'name', type: 'text', placeholder: 'Your name' },
                { label: 'Bio', field: 'bio', type: 'textarea', placeholder: 'Tell us about yourself...' },
                { label: 'Timezone', field: 'timezone', type: 'text', placeholder: 'UTC' },
              ].map(({ label, field, type, placeholder }) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
                  {type === 'textarea' ? (
                    <textarea value={profile[field]} onChange={(e) => setProfile(p => ({ ...p, [field]: e.target.value }))} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 resize-none h-24" maxLength={300} />
                  ) : (
                    <input type={type} value={profile[field]} onChange={(e) => setProfile(p => ({ ...p, [field]: e.target.value }))} placeholder={placeholder} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" />
                  )}
                </div>
              ))}
              <button type="submit" disabled={loading} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-lg disabled:opacity-60">
                <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {/* Password */}
          {tab === 'password' && (
            <form onSubmit={handlePasswordChange} className="space-y-5">
              <h2 className="text-lg font-semibold text-white">Change Password</h2>
              {[
                { label: 'Current Password', field: 'current', show: showPw.current, toggle: () => setShowPw(p => ({ ...p, current: !p.current })) },
                { label: 'New Password', field: 'new', show: showPw.new, toggle: () => setShowPw(p => ({ ...p, new: !p.new })) },
                { label: 'Confirm New Password', field: 'confirm', show: showPw.new, toggle: () => {} },
              ].map(({ label, field, show, toggle }) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
                  <div className="relative">
                    <input type={show ? 'text' : 'password'} value={passwords[field]} onChange={(e) => setPasswords(p => ({ ...p, [field]: e.target.value }))} placeholder={label} className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500" required minLength={field !== 'current' ? 6 : undefined} />
                    <button type="button" onClick={toggle} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200">
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}
              <button type="submit" disabled={loading} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-lg disabled:opacity-60">
                <Lock className="w-4 h-4" /> {loading ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          )}

          {/* Notifications */}
          {tab === 'notifications' && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-white">Notification Preferences</h2>
              <p className="text-gray-400 text-sm">In-app notification settings for TaskFlow AI.</p>
              {[
                { key: 'taskDue', label: 'Task due reminders', desc: 'Get notified when a task is about to be due' },
                { key: 'taskAssigned', label: 'Task assignments', desc: 'When a task is assigned to you' },
                { key: 'comments', label: 'New comments', desc: 'When someone comments on your task' },
                { key: 'achievements', label: 'Achievements', desc: 'When you unlock a new achievement' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between py-3 border-b border-gray-800">
                  <div>
                    <p className="text-sm font-medium text-gray-200">{label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:ring-purple-500 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
                  </label>
                </div>
              ))}
            </div>
          )}

          {/* Danger Zone */}
          {tab === 'danger' && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-red-400">⚠️ Danger Zone</h2>
              <div className="border border-red-500/30 bg-red-500/5 rounded-2xl p-5">
                <h3 className="font-medium text-red-400 mb-2">Delete Account</h3>
                <p className="text-sm text-gray-400 mb-4">Permanently delete your account and all associated data. This action cannot be undone.</p>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirm with your password:</label>
                  <input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} placeholder="Enter your password" className="w-full bg-gray-800 border border-red-500/30 text-gray-100 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500 placeholder-gray-500" />
                </div>
                <button onClick={handleDeleteAccount} disabled={!deletePassword || loading} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 px-5 rounded-xl transition-all disabled:opacity-50 text-sm">
                  <Trash2 className="w-4 h-4" /> {loading ? 'Deleting...' : 'Delete My Account'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
