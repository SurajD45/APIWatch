import mongoose from 'mongoose';
import MonitoredEndpoint from '../models/MonitoredEndpoint.js';
import HealthCheck from '../models/HealthCheck.js';

export async function createEndpoint(req, res, next) {
  try {
    const { name, url, method, slowThresholdMs, isActive } = req.body;

    const endpoint = await MonitoredEndpoint.create({
      name: name.trim(),
      url: url.trim(),
      ...(method !== undefined && { method }),
      ...(slowThresholdMs !== undefined && { slowThresholdMs }),
      ...(isActive !== undefined && { isActive }),
    });

    res.status(201).json({
      status: 'success',
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEndpoints(_req, res, next) {
  try {
    const endpoints = await MonitoredEndpoint.find().sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      count: endpoints.length,
      data: endpoints,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEndpointById(req, res, next) {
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
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteEndpoint(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error('Invalid endpoint ID format');
      error.statusCode = 400;
      return next(error);
    }

    const endpoint = await MonitoredEndpoint.findByIdAndDelete(id);

    if (!endpoint) {
      const error = new Error('Endpoint not found');
      error.statusCode = 404;
      return next(error);
    }

    await HealthCheck.deleteMany({ endpointId: id });

    res.status(200).json({
      status: 'success',
      message: 'Endpoint deleted successfully',
      data: endpoint,
    });
  } catch (error) {
    next(error);
  }
}
