import TrafficEvent from '../models/TrafficEvent.js';

export async function ingestTelemetry(req, res, next) {
  try {
    const { serviceName, method, path, statusCode, responseTime, requestId, timestamp } =
      req.body;

    const event = await TrafficEvent.create({
      serviceName: serviceName.trim(),
      method,
      path: path.trim(),
      statusCode,
      responseTime,
      requestId: requestId ? requestId.trim() : null,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
    });

    res.status(201).json({
      status: 'success',
      data: {
        id: event._id,
        timestamp: event.timestamp,
      },
    });
  } catch (error) {
    next(error);
  }
}
