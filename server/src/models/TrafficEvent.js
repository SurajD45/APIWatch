import mongoose from 'mongoose';

const trafficEventSchema = new mongoose.Schema({
  serviceName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 64,
  },
  method: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
  },
  path: {
    type: String,
    required: true,
    trim: true,
    maxlength: 256,
  },
  statusCode: {
    type: Number,
    required: true,
    min: 100,
    max: 599,
  },
  responseTime: {
    type: Number,
    required: true,
    min: 0,
  },
  requestId: {
    type: String,
    trim: true,
    maxlength: 128,
    default: null,
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

trafficEventSchema.index({ timestamp: -1 });
trafficEventSchema.index({ serviceName: 1, timestamp: -1 });
trafficEventSchema.index({ path: 1, timestamp: -1 });

const TrafficEvent = mongoose.model('TrafficEvent', trafficEventSchema);

export default TrafficEvent;
