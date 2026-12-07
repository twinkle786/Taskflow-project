const mongoose = require('mongoose');

const focusSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    duration: { type: Number, required: true, min: 1 }, // minutes
    type: { type: String, enum: ['focus', 'short-break', 'long-break'], default: 'focus' },
    completedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

focusSessionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('FocusSession', focusSessionSchema);
