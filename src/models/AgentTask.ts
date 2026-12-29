import mongoose, { Schema, models } from 'mongoose';

const AgentTaskSchema = new Schema({
  title: { type: String, required: true, maxlength: 140, trim: true },
  description: { type: String, required: true, maxlength: 3000, trim: true },
  agentId: {
    type: String,
    required: true,
    enum: ['coordinator', 'github', 'vercel', 'design', 'engineering', 'security', 'qa', 'database', 'commerce', 'payments', 'shipping', 'identity', 'frontend', 'backend', 'performance', 'seo', 'accessibility', 'observability', 'compliance', 'content'],
  },
  status: { type: String, enum: ['awaiting_approval', 'queued', 'in_progress', 'blocked', 'completed', 'failed', 'rejected', 'cancelled'], default: 'awaiting_approval' },
  actionScope: { type: String, enum: ['analysis', 'read', 'code_change', 'data_change', 'deployment', 'payment'], default: 'analysis' },
  needsApproval: { type: Boolean, default: true },
  reviewedBy: { type: String, maxlength: 254, default: '' },
  reviewedAt: { type: Date },
  reviewReason: { type: String, maxlength: 1000, default: '' },
  priority: { type: String, enum: ['low', 'normal', 'high', 'critical'], default: 'normal' },
  createdBy: { type: String, required: true, maxlength: 254 },
  runGroupId: { type: String, maxlength: 64, default: '' },
  result: { type: String, maxlength: 5000, default: '' },
}, { timestamps: true });

AgentTaskSchema.index({ status: 1, createdAt: -1 });
AgentTaskSchema.index({ agentId: 1, createdAt: -1 });
AgentTaskSchema.index({ runGroupId: 1, createdAt: -1 }, { sparse: true });

export default models.AgentTask || mongoose.model('AgentTask', AgentTaskSchema);
