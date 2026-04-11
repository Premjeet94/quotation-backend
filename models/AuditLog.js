import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'PRIORITY_CHANGE']
  },
  resourceType: {
    type: String,
    required: true,
    default: 'LocationPricing'
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'resourceType'
  },
  previousValue: {
    type: mongoose.Schema.Types.Mixed
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Index for auditing lookups
auditLogSchema.index({ resourceId: 1, timestamp: -1 });
auditLogSchema.index({ performedBy: 1, timestamp: -1 });

export default mongoose.model('AuditLog', auditLogSchema);
