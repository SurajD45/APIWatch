import mongoose from 'mongoose';
import MonitoredEndpoint from '../models/MonitoredEndpoint.js';
import HealthCheck from '../models/HealthCheck.js';
import { checkEndpoint } from '../services/monitoringService.js';

export async function triggerEndpointCheck(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error('Invalid endpoint ID format');
      error.statusCode = 400;
      return next(error);
    }

    const endpoint = await MonitoredEndpoint.findById(id);
    if (!endpoint) {
      const error = new Error('Endpoint not found');
      error.statusCode = 404;
      return next(error);
    }

    const healthCheck = await checkEndpoint(endpoint, { isManual: true });

    res.status(200).json({
      status: 'success',
      data: healthCheck,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEndpointHealth(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error('Invalid endpoint ID format');
      error.statusCode = 400;
      return next(error);
    }

    const endpoint = await MonitoredEndpoint.findById(id);
    if (!endpoint) {
      const error = new Error('Endpoint not found');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      status: 'success',
      data: {
        endpointId: endpoint._id,
        name: endpoint.name,
        url: endpoint.url,
        method: endpoint.method,
        isActive: endpoint.isActive,
        status: endpoint.latestStatus,
        responseTime: endpoint.latestResponseTime,
        httpStatusCode: endpoint.latestHttpStatusCode,
        errorMessage: endpoint.latestErrorMessage,
        lastCheckedAt: endpoint.lastCheckedAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getEndpointHistory(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error('Invalid endpoint ID format');
      error.statusCode = 400;
      return next(error);
    }

    const endpointExists = await MonitoredEndpoint.exists({ _id: id });
    if (!endpointExists) {
      const error = new Error('Endpoint not found');
      error.statusCode = 404;
      return next(error);
    }

    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

    const history = await HealthCheck.find({ endpointId: id })
      .sort({ checkedAt: -1 })
      .limit(limit);

    res.status(200).json({
      status: 'success',
      count: history.length,
      data: history,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMonitoringSummary(_req, res, next) {
  try {
    const endpoints = await MonitoredEndpoint.find(
      {},
      { isActive: 1, latestStatus: 1, lastCheckedAt: 1 }
    ).lean();

    let activeEndpoints = 0;
    let upCount = 0;
    let slowCount = 0;
    let downCount = 0;
    let uncheckedCount = 0;
    let latestCheckAt = null;

    for (const ep of endpoints) {
      if (ep.isActive) activeEndpoints += 1;

      if (ep.latestStatus === 'UP') upCount += 1;
      else if (ep.latestStatus === 'SLOW') slowCount += 1;
      else if (ep.latestStatus === 'DOWN') downCount += 1;
      else uncheckedCount += 1;

      if (ep.lastCheckedAt) {
        const checkedTime = new Date(ep.lastCheckedAt);
        if (!latestCheckAt || checkedTime > latestCheckAt) {
          latestCheckAt = checkedTime;
        }
      }
    }

    res.status(200).json({
      status: 'success',
      data: {
        totalEndpoints: endpoints.length,
        activeEndpoints,
        upCount,
        slowCount,
        downCount,
        uncheckedCount,
        latestCheckAt,
      },
    });
  } catch (error) {
    next(error);
  }
}
