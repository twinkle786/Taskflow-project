import React, { useState, useRef, useEffect } from 'react'
import { Bot, Send, Sparkles, RefreshCw, Loader, TrendingUp, Calendar, AlertTriangle, Lightbulb } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import MainLayout from '../components/MainLayout'

const QUICK_PROMPTS = [
  { icon: '📋', text: 'What should I work on today?' },
  { icon: '⚠️', text: 'Which tasks are overdue?' },
  { icon: '📊', text: 'Summarize my current workload' },
  { icon: '🎯', text: 'Which project needs more attention?' },
  { icon: '⚡', text: 'What should I complete first?' },
  { icon: '📈', text: 'How can I improve my productivity?' },
]

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "👋 Hi! I'm your TaskFlow AI assistant. I have access to your projects and tasks. Ask me anything about your work, priorities, or productivity! ✨" }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState([])
  const [weeklyData, setWeeklyData] = useState(null)
  const [loadingWeekly, setLoadingWeekly] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  useEffect(() => { api.get('/projects').then(r => setProjects(r.data.data)).catch(() => {}) }, [])

  const sendMessage = async (text) => {
    const msg = text || input.trim()
    if (!msg) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }))
      const res = await api.post('/ai/chat', { message: msg, conversationHistory: history })
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.data.reply }])
    } catch (err) {
      toast.error('AI is unavailable. Please try again.')
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm having trouble connecting right now. Please try again in a moment! 🔄" }])
    } finally {
      setLoading(false)
    }
  }

  const loadWeeklySummary = async () => {
    setLoadingWeekly(true)
    try {
      const res = await api.get('/ai/weekly-summary')
      setWeeklyData(res.data.data)
    } catch { toast.error('Failed to load weekly summary.') } finally { setLoadingWeekly(false) }
  }

  return (
    <MainLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">🤖 AI Assistant</h1>
        <p className="text-gray-400 text-sm mt-1">Your intelligent productivity coach, powered by Groq AI</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Chat */}
        <div className="xl:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl flex flex-col" style={{ height: '70vh' }}>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${msg.role === 'assistant' ? 'bg-gradient-to-br from-purple-600 to-pink-600' : 'bg-gray-700'}`}>
                  {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-white" /> : <span className="text-sm">👤</span>}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'assistant' ? 'bg-gray-800 text-gray-200 rounded-tl-sm' : 'bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-tr-sm'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-gray-800 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1">
                    {[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-800 flex-shrink-0">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
                placeholder="Ask about your tasks, priorities, or productivity..."
                className="flex-1 bg-gray-800 border border-gray-700 text-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
                disabled={loading}
              />
              <button onClick={() => sendMessage()} disabled={loading || !input.trim()} className="p-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl transition-all disabled:opacity-50">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-5">
          {/* Quick prompts */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">⚡ Quick Prompts</h3>
            <div className="space-y-2">
              {QUICK_PROMPTS.map((p, i) => (
                <button key={i} onClick={() => sendMessage(p.text)} disabled={loading} className="w-full text-left flex items-center gap-3 px-3 py-2.5 bg-gray-800/50 hover:bg-gray-800 border border-gray-700 hover:border-gray-600 rounded-xl text-sm text-gray-300 transition-all disabled:opacity-50">
                  <span>{p.icon}</span>
                  <span className="text-xs">{p.text}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Weekly Summary */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-300">📊 Weekly Summary</h3>
              <button onClick={loadWeeklySummary} disabled={loadingWeekly} className="p-1.5 text-gray-400 hover:text-purple-400 hover:bg-gray-800 rounded-lg transition-all">
                {loadingWeekly ? <Loader className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              </button>
            </div>
            {!weeklyData ? (
              <div className="text-center py-4">
                <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                <p className="text-gray-500 text-xs">Click refresh to generate your weekly AI summary</p>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[['✅', weeklyData.stats?.completed, 'Done'],['⏳', weeklyData.stats?.pending, 'Pending'],['⚠️', weeklyData.stats?.overdue, 'Overdue']].map(([e, v, l]) => (
                    <div key={l} className="bg-gray-800 rounded-xl p-2">
                      <div className="text-lg">{e}</div>
                      <div className="font-bold text-white text-lg">{v || 0}</div>
                      <div className="text-xs text-gray-500">{l}</div>
                    </div>
                  ))}
                </div>
                {weeklyData.motivationalMessage && <p className="text-purple-300 text-xs italic border-l-2 border-purple-500 pl-3">{weeklyData.motivationalMessage}</p>}
                {weeklyData.recommendations?.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-400 font-medium mb-1">Recommendations:</p>
                    {weeklyData.recommendations.slice(0, 3).map((r, i) => <p key={i} className="text-xs text-gray-300 mb-1">• {r}</p>)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reset */}
          <button onClick={() => setMessages([{ role: 'assistant', content: "👋 Fresh start! How can I help you today? ✨" }])} className="w-full py-2 text-xs text-gray-500 hover:text-gray-300 transition-colors">
            Clear conversation
          </button>
        </div>
      </div>
    </MainLayout>
  )
}
