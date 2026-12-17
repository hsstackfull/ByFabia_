import mongoose, { Schema, models } from 'mongoose';

const AgentAuditLogSchema = new Schema({
  actorEmail: { type: String, required: true, maxlength: 254, lowercase: true },
  action: { type: String, required: true, enum: ['task_created', 'task_approved', 'task_rejected', 'task_cancelled', 'task_started', 'task_completed', 'task_failed'] },
  taskId: { type: Schema.Types.ObjectId, ref: 'AgentTask', required: true },
  agentId: { type: String, required: true, maxlength: 40 },
  details: { type: String, maxlength: 1200, default: '' },
  ipAddress: { type: String, maxlength: 64, default: '' },
}, { timestamps: true });

AgentAuditLogSchema.index({ taskId: 1, createdAt: -1 });
AgentAuditLogSchema.index({ actorEmail: 1, createdAt: -1 });

export default models.AgentAuditLog || mongoose.model('AgentAuditLog', AgentAuditLogSchema);
