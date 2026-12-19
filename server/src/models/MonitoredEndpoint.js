import mongoose from 'mongoose';

const monitoredEndpointSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Endpoint name is required'],
      trim: true,
    },
    url: {
      type: String,
      required: [true, 'Endpoint URL is required'],
      trim: true,
    },
    method: {
      type: String,
      enum: ['GET', 'POST', 'PUT', 'DELETE'],
      default: 'GET',
    },
    slowThresholdMs: {
      type: Number,
      default: 2000,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    latestStatus: {
      type: String,
      enum: ['UP', 'SLOW', 'DOWN', null],
      default: null,
    },
    latestResponseTime: {
      type: Number,
      default: null,
    },
    latestHttpStatusCode: {
      type: Number,
      default: null,
    },
    latestErrorMessage: {
      type: String,
      default: null,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const MonitoredEndpoint = mongoose.model('MonitoredEndpoint', monitoredEndpointSchema);

export default MonitoredEndpoint;
