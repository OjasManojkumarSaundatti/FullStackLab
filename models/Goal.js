import mongoose from 'mongoose';

const GoalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: { 
    type: String,
    required: true,
    trim: true
  },
  targetAmount: {
    type: Number,
    required: true
  },
  currentAmount: {
    type: Number,
    default: 0
  },
  targetDate: { 
    type: Date,
    required: true
  },
  priority: { 
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  fundAccountName: { 
    type: String,
    required: true
  }
}, { timestamps: true });

// Prevent model overwrite errors during development
const Goal = mongoose.models.Goal || mongoose.model('Goal', GoalSchema);
export default Goal;