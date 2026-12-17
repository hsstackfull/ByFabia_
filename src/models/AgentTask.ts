import mongoose, { Schema, models } from 'mongoose';

const AgentTaskSchema = new Schema({
  title: { type: String, required: true, maxlength: 140, trim: true },
  description: { type: String, required: true, maxlength: 3000, trim: true },
  agentId: {
    type: String,
    required: true,
    enum: ['coordinator', 'github', 'vercel', 'design', 'engineering', 'security', 'qa', 'database'],
  },
  status: { type: String, enum: ['queued', 'in_progress', 'blocked', 'completed', 'failed'], default: 'queued' },
  priority: { type: String, enum: ['low', 'normal', 'high', 'critical'], default: 'normal' },
  createdBy: { type: String, required: true, maxlength: 254 },
  result: { type: String, maxlength: 5000, default: '' },
}, { timestamps: true });

AgentTaskSchema.index({ status: 1, createdAt: -1 });
AgentTaskSchema.index({ agentId: 1, createdAt: -1 });

export default models.AgentTask || mongoose.model('AgentTask', AgentTaskSchema);
