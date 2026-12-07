import React from 'react'

export default function StatCard({ title, value, icon, gradient, description, change }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-all duration-300 hover:shadow-xl hover:shadow-purple-900/10">
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-400 text-sm font-medium">{title}</span>
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-xl shadow-lg flex-shrink-0`}>
          {icon}
        </div>
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      {description && <p className="text-xs text-gray-500">{description}</p>}
      {change !== undefined && (
        <div className={`text-xs mt-1 font-medium ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {change >= 0 ? '↑' : '↓'} {Math.abs(change)} from last week
        </div>
      )}
    </div>
  )
}
