const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User'
  },
  title: {
    type: String,
    required: [true, "Please add a task title"],
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    enum: ['DSA', 'Core Subject', 'Revision', 'Mock Interview', 'Company Prep', 'Aptitude', 'Math', 'Custom'],
    default: 'Custom'
  },
  relatedSubject: {
    type: String,
    default: ''
  },
  relatedTopic: {
    type: String,
    default: ''
  },
  date: {
    type: Date,
    required: [true, "Task date is required"]
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['pending', 'completed'],
    default: 'pending'
  },
  shouldGenerateRevision: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  },
  
  // ------------------------------------
  // Revision Auto-Generation Fields
  // (Used later in PRH-3 for spaced repetition mapping)
  // ------------------------------------
  isRevision: {
    type: Boolean,
    default: false
  },
  sourceTaskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null
  },
  revisionStage: {
    type: Number,
    default: 0 // 1: 2-days, 2: 7-days, 3: 15-days
  },
  snoozedUntil: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Task", taskSchema);
