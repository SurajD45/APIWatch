import mongoose from 'mongoose';

const healthCheckSchema = new mongoose.Schema({
  endpointId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MonitoredEndpoint',
    required: true,
  },
  status: {
    type: String,
    enum: ['UP', 'SLOW', 'DOWN'],
    required: true,
  },
  responseTime: {
    type: Number,
    required: true,
  },
  httpStatusCode: {
    type: Number,
    default: null,
  },
  errorMessage: {
    type: String,
    default: null,
  },
  checkedAt: {
    type: Date,
    default: Date.now,
  },
});

healthCheckSchema.index({ endpointId: 1, checkedAt: -1 });
healthCheckSchema.index({ checkedAt: -1 });

const HealthCheck = mongoose.model('HealthCheck', healthCheckSchema);

export default HealthCheck;
